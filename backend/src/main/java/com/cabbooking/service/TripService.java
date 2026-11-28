package com.cabbooking.service;

import com.cabbooking.dto.Dtos.TripDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.Trip;
import com.cabbooking.exception.ForbiddenException;
import com.cabbooking.exception.NotFoundException;
import com.cabbooking.exception.ValidationException;
import com.cabbooking.repository.BookingRepository;
import com.cabbooking.repository.ExpenseRepository;
import com.cabbooking.repository.ItineraryItemRepository;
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
public class TripService {

  private static final SecureRandom RANDOM = new SecureRandom();

  private final TripRepository tripRepository;
  private final ExpenseRepository expenseRepository;
  private final BookingRepository bookingRepository;
  private final ItineraryItemRepository itineraryItemRepository;
  private final AuditService auditService;

  public TripService(
      TripRepository tripRepository,
      ExpenseRepository expenseRepository,
      BookingRepository bookingRepository,
      ItineraryItemRepository itineraryItemRepository,
      AuditService auditService
  ) {
    this.tripRepository = tripRepository;
    this.expenseRepository = expenseRepository;
    this.bookingRepository = bookingRepository;
    this.itineraryItemRepository = itineraryItemRepository;
    this.auditService = auditService;
  }

  public List<TripDto> list(UserDto actor, String status, String search) {
    boolean includeAll = "admin".equals(actor.role());
    String cleanStatus = status == null ? null : status.trim();
    String cleanSearch = search == null ? null : search.trim();
    return tripRepository.findFiltered(actor.id(), includeAll, cleanStatus, cleanSearch).stream()
        .map(this::enrichTrip)
        .toList();
  }

  public TripDto getById(UserDto actor, String id) {
    Trip trip = requireAccessibleTrip(actor, id, "You can only access your own trips");
    return enrichTrip(trip);
  }

  @Transactional
  public TripDto create(
      UserDto actor,
      String title,
      String origin,
      String destination,
      String startDate,
      String endDate,
      String status,
      double budgetLimit,
      String notes
  ) {
    if (endDate.compareTo(startDate) < 0) {
      throw new ValidationException("Trip end date cannot be earlier than start date");
    }

    String now = Instant.now().toString();
    String suffix = String.format("%04X", RANDOM.nextInt(0x10000));

    Trip trip = new Trip();
    trip.setId(UUID.randomUUID().toString());
    trip.setUserId(actor.id());
    trip.setTripCode("TRP-" + Year.now().getValue() + "-" + suffix);
    trip.setTitle(title);
    trip.setOrigin(origin);
    trip.setDestination(destination);
    trip.setStartDate(startDate);
    trip.setEndDate(endDate);
    trip.setStatus(status);
    trip.setBudgetLimit(budgetLimit);
    trip.setNotes(notes);
    trip.setCreatedAt(now);
    trip.setUpdatedAt(now);

    Trip saved = tripRepository.save(trip);
    auditService.log(actor, "create", "trip", saved.getId(),
        "Created trip " + saved.getTripCode() + ": " + saved.getTitle());
    return enrichTrip(saved);
  }

  @Transactional
  public TripDto update(
      UserDto actor,
      String id,
      String title,
      String origin,
      String destination,
      String startDate,
      String endDate,
      String status,
      Double budgetLimit,
      String notes
  ) {
    Trip existing = requireAccessibleTrip(actor, id, "You can only access your own trips");

    String nextStart = startDate != null ? startDate : existing.getStartDate();
    String nextEnd = endDate != null ? endDate : existing.getEndDate();
    if (nextEnd.compareTo(nextStart) < 0) {
      throw new ValidationException("Trip end date cannot be earlier than start date");
    }

    if (title != null) existing.setTitle(title);
    if (origin != null) existing.setOrigin(origin);
    if (destination != null) existing.setDestination(destination);
    existing.setStartDate(nextStart);
    existing.setEndDate(nextEnd);
    if (status != null) existing.setStatus(status);
    if (budgetLimit != null) existing.setBudgetLimit(budgetLimit);
    if (notes != null) existing.setNotes(notes);
    existing.setUpdatedAt(Instant.now().toString());

    Trip saved = tripRepository.save(existing);
    auditService.log(actor, "update", "trip", saved.getId(),
        "Updated trip " + saved.getTripCode() + " (" + saved.getStatus() + ")");
    return enrichTrip(saved);
  }

  @Transactional
  public void remove(UserDto actor, String id) {
    Trip existing = requireAccessibleTrip(actor, id, "You can only access your own trips");
    tripRepository.delete(existing);
    auditService.log(actor, "delete", "trip", id,
        "Deleted trip " + existing.getTripCode() + ": " + existing.getTitle());
  }

  public Trip requireAccessibleTrip(UserDto actor, String tripId, String forbiddenMessage) {
    Trip trip = tripRepository.findById(tripId)
        .orElseThrow(() -> new NotFoundException("Trip not found"));
    if (!trip.getUserId().equals(actor.id()) && !"admin".equals(actor.role())) {
      throw new ForbiddenException(forbiddenMessage);
    }
    return trip;
  }

  public TripDto enrichTrip(Trip trip) {
    double totalSpent = InputValidator.roundTwo(expenseRepository.sumAmountByTripId(trip.getId()));
    long bookingCount = bookingRepository.countActiveByTripId(trip.getId());
    long checklistDone = itineraryItemRepository.countByTripIdAndCompletedTrue(trip.getId());
    long checklistTotal = itineraryItemRepository.countByTripId(trip.getId());

    return new TripDto(
        trip.getId(),
        trip.getUserId(),
        trip.getTripCode(),
        trip.getTitle(),
        trip.getDestination(),
        trip.getOrigin(),
        trip.getStartDate(),
        trip.getEndDate(),
        trip.getStatus(),
        trip.getBudgetLimit(),
        trip.getNotes() == null ? "" : trip.getNotes(),
        trip.getCreatedAt(),
        trip.getUpdatedAt(),
        totalSpent,
        bookingCount,
        checklistDone,
        checklistTotal
    );
  }
}
