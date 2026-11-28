package com.cabbooking.config;

import com.cabbooking.entity.AuditLog;
import com.cabbooking.entity.Booking;
import com.cabbooking.entity.CabSlot;
import com.cabbooking.entity.Expense;
import com.cabbooking.entity.ItineraryItem;
import com.cabbooking.entity.Trip;
import com.cabbooking.entity.UserAccount;
import com.cabbooking.repository.AuditLogRepository;
import com.cabbooking.repository.BookingRepository;
import com.cabbooking.repository.CabSlotRepository;
import com.cabbooking.repository.ExpenseRepository;
import com.cabbooking.repository.ItineraryItemRepository;
import com.cabbooking.repository.TripRepository;
import com.cabbooking.repository.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Component
@Order(2)
public class SeedService implements ApplicationRunner {

  private final AppProperties appProperties;
  private final CabSlotRepository cabSlotRepository;
  private final UserRepository userRepository;
  private final TripRepository tripRepository;
  private final BookingRepository bookingRepository;
  private final ItineraryItemRepository itineraryItemRepository;
  private final ExpenseRepository expenseRepository;
  private final AuditLogRepository auditLogRepository;

  public SeedService(
      AppProperties appProperties,
      CabSlotRepository cabSlotRepository,
      UserRepository userRepository,
      TripRepository tripRepository,
      BookingRepository bookingRepository,
      ItineraryItemRepository itineraryItemRepository,
      ExpenseRepository expenseRepository,
      AuditLogRepository auditLogRepository
  ) {
    this.appProperties = appProperties;
    this.cabSlotRepository = cabSlotRepository;
    this.userRepository = userRepository;
    this.tripRepository = tripRepository;
    this.bookingRepository = bookingRepository;
    this.itineraryItemRepository = itineraryItemRepository;
    this.expenseRepository = expenseRepository;
    this.auditLogRepository = auditLogRepository;
  }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    if (appProperties.isSkipSeed()) {
      return;
    }

    String now = Instant.now().toString();

    if (cabSlotRepository.count() == 0) {
      cabSlotRepository.saveAll(List.of(
          slot("slot-sedan-01", "SLOT-S01", "Honda City ZX Sedan", "Executive Sedan",
              "Vikram Nair", "Airport Express — Downtown", "06:30 – 09:30", 4, 3, 1450, now),
          slot("slot-shuttle-02", "SLOT-A02", "Toyota HiAce Airport Shuttle", "Airport Shuttle",
              "Ramesh Kulkarni", "International Terminal — Tech Park", "08:00 – 11:30", 8, 6, 650, now),
          slot("slot-suv-03", "SLOT-X03", "Toyota Innova Hycross SUV", "SUV Cruiser",
              "Suresh Menon", "Intercity Highway Corridor", "10:00 – 15:00", 6, 5, 2800, now),
          slot("slot-hatch-04", "SLOT-C04", "Hyundai i20 Urban Hatch", "Compact Hatch",
              "Deepak Joshi", "Central Business District", "13:00 – 17:00", 3, 3, 850, now),
          slot("slot-sedan-05", "SLOT-S05", "Skoda Octavia Executive", "Executive Sedan",
              "Anil Deshmukh", "Coastal Highway & Resort Zone", "17:30 – 21:30", 4, 4, 1950, now)
      ));
    }

    String demoEmail = "traveler.demo@triproute.local";
    if (userRepository.findByEmailIgnoreCase(demoEmail).isEmpty()) {
      UserAccount demo = new UserAccount();
      demo.setId("user-demo-traveler");
      demo.setEmail(demoEmail);
      demo.setDisplayName("Aarav Sharma");
      demo.setPhone("+91 98201 44510");
      demo.setPreferredTier("Executive Sedan");
      demo.setAvatarPath("");
      demo.setRole("traveler");
      demo.setPasswordHash("!demo-session-only");
      demo.setDemo(true);
      demo.setCreatedAt(now);
      userRepository.save(demo);

      tripRepository.saveAll(List.of(
          trip("trip-ongoing-01", demo.getId(), "TRP-2026-104A", "Pune Engineering Summit",
              "Mumbai", "Pune", "2026-11-24", "2026-11-26", "ongoing", 18500,
              "Two-day architecture review and university partner visit near Baner.", now),
          trip("trip-upcoming-02", demo.getId(), "TRP-2026-208B", "Bengaluru Tech Park Sprint",
              "Mumbai", "Bengaluru", "2026-12-08", "2026-12-11", "upcoming", 28000,
              "Airport transfer plus daily shuttle between Whitefield and Indiranagar.", now),
          trip("trip-upcoming-03", demo.getId(), "TRP-2026-312C", "Jaipur Heritage Weekend",
              "Delhi", "Jaipur", "2026-12-20", "2026-12-22", "upcoming", 22000,
              "Intercity SUV cruiser booked for Amber Fort and Johari Bazaar loop.", now),
          trip("trip-past-04", demo.getId(), "TRP-2026-081P", "Goa Coastal Retreat",
              "Mumbai", "Panaji", "2026-10-12", "2026-10-15", "past", 24500,
              "Completed autumn retreat with coastal sedan transfers.", now)
      ));

      bookingRepository.saveAll(List.of(
          booking("bkg-01", "CAB-2026-881A", "trip-ongoing-01", demo.getId(), "slot-sedan-01",
              "Dadar East Terminal", "Baner Tech Plaza, Pune", "2026-11-24 07:15", 1, 1450,
              "paid", "confirmed", now),
          booking("bkg-02", "CAB-2026-892B", "trip-upcoming-02", demo.getId(), "slot-shuttle-02",
              "Kempegowda Terminal 2", "Whitefield Campus Gate 3", "2026-12-08 09:00", 2, 1300,
              "paid", "confirmed", now),
          booking("bkg-03", "CAB-2026-740P", "trip-past-04", demo.getId(), "slot-sedan-05",
              "Mopa Airport Arrival Bay", "Fontainhas Boutique Stay", "2026-10-12 18:00", 1, 1950,
              "paid", "completed", now)
      ));

      itineraryItemRepository.saveAll(List.of(
          itinerary("itin-01", "trip-ongoing-01", demo.getId(), 1, "Board morning express sedan to Pune",
              "07:15", "Dadar East Terminal", "transit", true,
              "Driver Vikram Nair confirmed plate MH-12-TR-4410", now),
          itinerary("itin-02", "trip-ongoing-01", demo.getId(), 1, "Check in at Courtyard Baner and prep slide deck",
              "11:30", "Baner Road", "lodging", true,
              "Confirm conference room HDMI adapter", now),
          itinerary("itin-03", "trip-ongoing-01", demo.getId(), 2, "Collect return toll receipt and expense invoice",
              "17:00", "Expressway Toll Plaza", "checklist", false,
              "Needed for semester reimbursement", now),
          itinerary("itin-04", "trip-upcoming-02", demo.getId(), 1, "Verify flight boarding pass and airport shuttle slot",
              "06:00", "Mumbai Terminal 2", "checklist", false,
              "Carry college ID badge", now)
      ));

      expenseRepository.saveAll(List.of(
          expense("exp-01", "trip-ongoing-01", demo.getId(), "Cab Booking CAB-2026-881A (Honda City ZX Sedan)",
              "Cab Fare", 1450, "2026-11-24", "Dadar East Terminal to Baner Tech Plaza, Pune", now),
          expense("exp-02", "trip-ongoing-01", demo.getId(), "Courtyard Baner 2-Night Stay",
              "Lodging", 9600, "2026-11-24", "Academic partner rate", now),
          expense("exp-03", "trip-ongoing-01", demo.getId(), "Team Lunch and Coffee",
              "Meals", 1850, "2026-11-24", "Balewadi High Street", now),
          expense("exp-04", "trip-upcoming-02", demo.getId(), "Cab Booking CAB-2026-892B (Toyota HiAce Shuttle)",
              "Cab Fare", 1300, "2026-11-25", "2 seats reserved for airport transfer", now),
          expense("exp-05", "trip-past-04", demo.getId(), "Cab Booking CAB-2026-740P (Skoda Octavia)",
              "Cab Fare", 1950, "2026-10-12", "Airport transfer", now),
          expense("exp-06", "trip-past-04", demo.getId(), "Fontainhas Heritage Hotel (3 Nights)",
              "Lodging", 14200, "2026-10-12", "Paid at checkout", now)
      ));

      AuditLog log = new AuditLog();
      log.setId(UUID.randomUUID().toString());
      log.setActorId(demo.getId());
      log.setActorEmail(demo.getEmail());
      log.setAction("seed");
      log.setEntity("workspace");
      log.setEntityId("triproute-demo");
      log.setSummary("Initialized demo traveler trips, cab slots, itinerary checklists, and INR expense ledger");
      log.setCreatedAt(now);
      auditLogRepository.save(log);
    }
  }

  private CabSlot slot(
      String id, String code, String vehicleName, String tier, String driverName,
      String routeZone, String departureWindow, int capacity, int availableSeats,
      double baseFare, String createdAt
  ) {
    CabSlot s = new CabSlot();
    s.setId(id);
    s.setSlotCode(code);
    s.setVehicleName(vehicleName);
    s.setVehicleTier(tier);
    s.setDriverName(driverName);
    s.setRouteZone(routeZone);
    s.setDepartureWindow(departureWindow);
    s.setCapacity(capacity);
    s.setAvailableSeats(availableSeats);
    s.setBaseFare(baseFare);
    s.setStatus(availableSeats == 0 ? "full" : "active");
    s.setCreatedAt(createdAt);
    return s;
  }

  private Trip trip(
      String id, String userId, String tripCode, String title, String origin, String destination,
      String startDate, String endDate, String status, double budgetLimit, String notes, String now
  ) {
    Trip t = new Trip();
    t.setId(id);
    t.setUserId(userId);
    t.setTripCode(tripCode);
    t.setTitle(title);
    t.setOrigin(origin);
    t.setDestination(destination);
    t.setStartDate(startDate);
    t.setEndDate(endDate);
    t.setStatus(status);
    t.setBudgetLimit(budgetLimit);
    t.setNotes(notes);
    t.setCreatedAt(now);
    t.setUpdatedAt(now);
    return t;
  }

  private Booking booking(
      String id, String bookingCode, String tripId, String userId, String cabSlotId,
      String pickup, String dropoff, String pickupTime, int seats, double fare,
      String paymentStatus, String bookingStatus, String now
  ) {
    Booking b = new Booking();
    b.setId(id);
    b.setBookingCode(bookingCode);
    b.setTripId(tripId);
    b.setUserId(userId);
    b.setCabSlotId(cabSlotId);
    b.setPickupLocation(pickup);
    b.setDropoffLocation(dropoff);
    b.setPickupTime(pickupTime);
    b.setSeatsReserved(seats);
    b.setFareAmount(fare);
    b.setPaymentStatus(paymentStatus);
    b.setBookingStatus(bookingStatus);
    b.setCancellationReason("");
    b.setRefundAmount(0);
    b.setCreatedAt(now);
    b.setUpdatedAt(now);
    return b;
  }

  private ItineraryItem itinerary(
      String id, String tripId, String userId, int dayNumber, String title,
      String scheduledTime, String location, String category, boolean completed,
      String notes, String now
  ) {
    ItineraryItem item = new ItineraryItem();
    item.setId(id);
    item.setTripId(tripId);
    item.setUserId(userId);
    item.setDayNumber(dayNumber);
    item.setTitle(title);
    item.setScheduledTime(scheduledTime);
    item.setLocation(location);
    item.setCategory(category);
    item.setCompleted(completed);
    item.setNotes(notes);
    item.setCreatedAt(now);
    return item;
  }

  private Expense expense(
      String id, String tripId, String userId, String title, String category,
      double amount, String expenseDate, String notes, String now
  ) {
    Expense e = new Expense();
    e.setId(id);
    e.setTripId(tripId);
    e.setUserId(userId);
    e.setTitle(title);
    e.setCategory(category);
    e.setAmount(amount);
    e.setExpenseDate(expenseDate);
    e.setNotes(notes);
    e.setCreatedAt(now);
    return e;
  }
}
