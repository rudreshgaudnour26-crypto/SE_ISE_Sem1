package com.cabbooking.service;

import com.cabbooking.dto.Dtos.BookingDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.Booking;
import com.cabbooking.entity.CabSlot;
import com.cabbooking.entity.Expense;
import com.cabbooking.entity.Trip;
import com.cabbooking.exception.ConflictException;
import com.cabbooking.exception.ForbiddenException;
import com.cabbooking.exception.NotFoundException;
import com.cabbooking.exception.ValidationException;
import com.cabbooking.repository.BookingRepository;
import com.cabbooking.repository.CabSlotRepository;
import com.cabbooking.repository.ExpenseRepository;
import com.cabbooking.repository.TripRepository;
import com.cabbooking.validation.InputValidator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.Year;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {

  private static final SecureRandom RANDOM = new SecureRandom();

  private final BookingRepository bookingRepository;
  private final CabSlotRepository cabSlotRepository;
  private final TripRepository tripRepository;
  private final ExpenseRepository expenseRepository;
  private final AuditService auditService;

  public BookingService(
      BookingRepository bookingRepository,
      CabSlotRepository cabSlotRepository,
      TripRepository tripRepository,
      ExpenseRepository expenseRepository,
      AuditService auditService
  ) {
    this.bookingRepository = bookingRepository;
    this.cabSlotRepository = cabSlotRepository;
    this.tripRepository = tripRepository;
    this.expenseRepository = expenseRepository;
    this.auditService = auditService;
  }

  public List<BookingDto> list(UserDto actor, String tripId, String status) {
    boolean includeAll = "admin".equals(actor.role());
    String cleanTripId = tripId == null ? null : tripId.trim();
    String cleanStatus = status == null ? null : status.trim();
    return bookingRepository.findFiltered(actor.id(), includeAll, cleanTripId, cleanStatus)
        .stream()
        .map(this::enrichBooking)
        .toList();
  }

  @Transactional
  public BookingDto create(
      UserDto actor,
      String tripId,
      String cabSlotId,
      String pickupLocation,
      String dropoffLocation,
      String pickupTime,
      int seatsReserved
  ) {
    Trip trip = tripRepository.findById(tripId)
        .orElseThrow(() -> new NotFoundException("Selected trip not found"));
    if (!trip.getUserId().equals(actor.id()) && !"admin".equals(actor.role())) {
      throw new ForbiddenException("Cannot create a booking on another traveler’s trip");
    }
    if ("cancelled".equals(trip.getStatus())) {
      throw new ConflictException("Cannot attach a cab booking to a cancelled trip");
    }

    CabSlot slot = cabSlotRepository.findById(cabSlotId)
        .orElseThrow(() -> new NotFoundException("Selected cab slot not found"));
    if ("maintenance".equals(slot.getStatus())) {
      throw new ConflictException("Selected cab slot is currently under maintenance");
    }
    if (slot.getAvailableSeats() < seatsReserved) {
      throw new ConflictException("Only " + slot.getAvailableSeats() + " seat(s) remaining in slot " + slot.getSlotCode());
    }

    double fareAmount = InputValidator.roundTwo(slot.getBaseFare() * seatsReserved);
    String now = Instant.now().toString();
    String suffix = String.format("%04X", RANDOM.nextInt(0x10000));

    adjustSeats(slot, -seatsReserved);

    Booking booking = new Booking();
    booking.setId(UUID.randomUUID().toString());
    booking.setBookingCode("CAB-" + Year.now().getValue() + "-" + suffix);
    booking.setTripId(trip.getId());
    booking.setUserId(actor.id());
    booking.setCabSlotId(slot.getId());
    booking.setPickupLocation(pickupLocation);
    booking.setDropoffLocation(dropoffLocation);
    booking.setPickupTime(pickupTime);
    booking.setSeatsReserved(seatsReserved);
    booking.setFareAmount(fareAmount);
    booking.setPaymentStatus("paid");
    booking.setBookingStatus("confirmed");
    booking.setCancellationReason("");
    booking.setRefundAmount(0);
    booking.setCreatedAt(now);
    booking.setUpdatedAt(now);

    Booking saved = bookingRepository.save(booking);

    Expense fareExpense = new Expense();
    fareExpense.setId(UUID.randomUUID().toString());
    fareExpense.setTripId(trip.getId());
    fareExpense.setUserId(actor.id());
    fareExpense.setTitle("Cab Booking " + saved.getBookingCode() + " (" + slot.getVehicleName() + ")");
    fareExpense.setCategory("Cab Fare");
    fareExpense.setAmount(fareAmount);
    fareExpense.setExpenseDate(now.substring(0, 10));
    fareExpense.setNotes(pickupLocation + " → " + dropoffLocation);
    fareExpense.setCreatedAt(now);
    expenseRepository.save(fareExpense);

    auditService.log(actor, "create", "booking", saved.getId(),
        "Booked " + saved.getBookingCode() + " on slot " + slot.getSlotCode()
            + " (" + seatsReserved + " seat(s), ₹" + fareAmount + ")");

    return enrichBooking(saved);
  }

  @Transactional
  public BookingDto reschedule(UserDto actor, String bookingId, String cabSlotId, String pickupTime) {
    Booking existing = assertBookingAccess(bookingId, actor);
    if ("cancelled".equals(existing.getBookingStatus()) || "completed".equals(existing.getBookingStatus())) {
      throw new ConflictException("Cannot reschedule a " + existing.getBookingStatus() + " booking");
    }

    CabSlot targetSlot = cabSlotRepository.findById(cabSlotId)
        .orElseThrow(() -> new NotFoundException("Target cab slot not found"));
    if ("maintenance".equals(targetSlot.getStatus())) {
      throw new ConflictException("Target cab slot is under maintenance");
    }

    if (!targetSlot.getId().equals(existing.getCabSlotId())) {
      if (targetSlot.getAvailableSeats() < existing.getSeatsReserved()) {
        throw new ConflictException(
            "Target slot " + targetSlot.getSlotCode() + " lacks " + existing.getSeatsReserved() + " available seat(s)");
      }
      cabSlotRepository.findById(existing.getCabSlotId())
          .ifPresent(oldSlot -> adjustSeats(oldSlot, existing.getSeatsReserved()));
      adjustSeats(targetSlot, -existing.getSeatsReserved());
    }

    double nextFare = InputValidator.roundTwo(targetSlot.getBaseFare() * existing.getSeatsReserved());
    existing.setCabSlotId(targetSlot.getId());
    existing.setPickupTime(pickupTime);
    existing.setFareAmount(nextFare);
    existing.setBookingStatus("rescheduled");
    existing.setUpdatedAt(Instant.now().toString());

    Booking saved = bookingRepository.save(existing);
    auditService.log(actor, "reschedule", "booking", saved.getId(),
        "Rescheduled " + saved.getBookingCode() + " to slot " + targetSlot.getSlotCode() + " at " + pickupTime);
    return enrichBooking(saved);
  }

  @Transactional
  public BookingDto cancel(UserDto actor, String bookingId, String reason) {
    Booking existing = assertBookingAccess(bookingId, actor);
    if ("cancelled".equals(existing.getBookingStatus())) {
      throw new ConflictException("Booking is already cancelled");
    }
    if ("completed".equals(existing.getBookingStatus())) {
      throw new ValidationException("Completed bookings cannot be cancelled");
    }

    double refundAmount = InputValidator.roundTwo(existing.getFareAmount() * 0.85);
    cabSlotRepository.findById(existing.getCabSlotId())
        .ifPresent(slot -> adjustSeats(slot, existing.getSeatsReserved()));

    existing.setBookingStatus("cancelled");
    existing.setPaymentStatus("refunded");
    existing.setCancellationReason(reason);
    existing.setRefundAmount(refundAmount);
    existing.setUpdatedAt(Instant.now().toString());

    Booking saved = bookingRepository.save(existing);
    auditService.log(actor, "cancel", "booking", saved.getId(),
        "Cancelled " + saved.getBookingCode() + " (refund ₹" + refundAmount + "): " + reason);
    return enrichBooking(saved);
  }

  private Booking assertBookingAccess(String bookingId, UserDto actor) {
    Booking booking = bookingRepository.findById(bookingId)
        .orElseThrow(() -> new NotFoundException("Booking not found"));
    if (!booking.getUserId().equals(actor.id()) && !"admin".equals(actor.role())) {
      throw new ForbiddenException("You can only manage your own bookings");
    }
    return booking;
  }

  private void adjustSeats(CabSlot slot, int delta) {
    int nextSeats = Math.max(0, Math.min(slot.getCapacity(), slot.getAvailableSeats() + delta));
    String nextStatus = "maintenance".equals(slot.getStatus())
        ? "maintenance"
        : (nextSeats == 0 ? "full" : "active");
    slot.setAvailableSeats(nextSeats);
    slot.setStatus(nextStatus);
    cabSlotRepository.save(slot);
  }

  private BookingDto enrichBooking(Booking booking) {
    String tripTitle = tripRepository.findById(booking.getTripId()).map(Trip::getTitle).orElse(null);
    CabSlot slot = cabSlotRepository.findById(booking.getCabSlotId()).orElse(null);

    return new BookingDto(
        booking.getId(),
        booking.getBookingCode(),
        booking.getTripId(),
        tripTitle,
        booking.getUserId(),
        booking.getCabSlotId(),
        slot != null ? slot.getSlotCode() : null,
        slot != null ? slot.getVehicleName() : null,
        slot != null ? slot.getVehicleTier() : null,
        slot != null ? slot.getDriverName() : null,
        booking.getPickupLocation(),
        booking.getDropoffLocation(),
        booking.getPickupTime(),
        booking.getSeatsReserved(),
        booking.getFareAmount(),
        booking.getPaymentStatus(),
        booking.getBookingStatus(),
        booking.getCancellationReason() == null ? "" : booking.getCancellationReason(),
        booking.getRefundAmount(),
        booking.getCreatedAt(),
        booking.getUpdatedAt()
    );
  }
}
