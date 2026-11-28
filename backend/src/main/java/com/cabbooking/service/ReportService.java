package com.cabbooking.service;

import com.cabbooking.dto.Dtos.BookingDto;
import com.cabbooking.dto.Dtos.CabSlotDto;
import com.cabbooking.dto.Dtos.DashboardSummaryDto;
import com.cabbooking.dto.Dtos.TripDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.validation.InputValidator;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
public class ReportService {

  private static final Pattern FORMULA_PREFIX = Pattern.compile("^[=+\\-@\\t\\r]");

  private final TripService tripService;
  private final BookingService bookingService;
  private final CabSlotService cabSlotService;

  public ReportService(
      TripService tripService,
      BookingService bookingService,
      CabSlotService cabSlotService
  ) {
    this.tripService = tripService;
    this.bookingService = bookingService;
    this.cabSlotService = cabSlotService;
  }

  public DashboardSummaryDto getDashboardSummary(UserDto actor) {
    List<TripDto> trips = tripService.list(actor, null, null);
    List<BookingDto> bookings = bookingService.list(actor, null, null);
    List<CabSlotDto> slots = cabSlotService.list(null, null);

    int upcomingTrips = (int) trips.stream().filter(t -> "upcoming".equals(t.status())).count();
    int ongoingTrips = (int) trips.stream().filter(t -> "ongoing".equals(t.status())).count();
    int pastTrips = (int) trips.stream().filter(t -> "past".equals(t.status())).count();
    int activeBookings = (int) bookings.stream().filter(b -> !"cancelled".equals(b.bookingStatus())).count();
    double totalBudget = InputValidator.roundTwo(trips.stream().mapToDouble(TripDto::budgetLimit).sum());
    double totalSpent = InputValidator.roundTwo(trips.stream().mapToDouble(TripDto::totalSpent).sum());
    int availableCabSlots = (int) slots.stream()
        .filter(s -> "active".equals(s.status()) && s.availableSeats() > 0)
        .count();

    return new DashboardSummaryDto(
        trips.size(),
        upcomingTrips,
        ongoingTrips,
        pastTrips,
        activeBookings,
        availableCabSlots,
        totalBudget,
        totalSpent
    );
  }

  public String exportTripsCsv(UserDto actor) {
    List<TripDto> trips = tripService.list(actor, null, null);
    List<String> headers = List.of(
        "Trip Code",
        "Title",
        "Origin",
        "Destination",
        "Start Date",
        "End Date",
        "Status",
        "Budget Limit (INR)",
        "Total Spent (INR)",
        "Active Cab Bookings"
    );

    List<String> lines = new ArrayList<>();
    lines.add(String.join(",", headers.stream().map(ReportService::escapeCsvCell).toList()));

    for (TripDto t : trips) {
      List<String> row = List.of(
          escapeCsvCell(t.tripCode()),
          escapeCsvCell(t.title()),
          escapeCsvCell(t.origin()),
          escapeCsvCell(t.destination()),
          escapeCsvCell(t.startDate()),
          escapeCsvCell(t.endDate()),
          escapeCsvCell(t.status()),
          escapeCsvCell(String.format(Locale.US, "%.2f", t.budgetLimit())),
          escapeCsvCell(String.format(Locale.US, "%.2f", t.totalSpent())),
          escapeCsvCell(String.valueOf(t.bookingCount()))
      );
      lines.add(String.join(",", row));
    }

    return String.join("\n", lines);
  }

  private static String escapeCsvCell(String value) {
    String str = value == null ? "" : value;
    String sanitized = FORMULA_PREFIX.matcher(str).find() ? "'" + str : str;
    return "\"" + sanitized.replace("\"", "\"\"") + "\"";
  }
}
