package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.BookingDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.service.BookingService;
import com.cabbooking.validation.InputValidator;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
@RequireAuth
public class BookingController {

  private final BookingService bookingService;

  public BookingController(BookingService bookingService) {
    this.bookingService = bookingService;
  }

  @GetMapping
  public ApiEnvelope<List<BookingDto>> list(
      HttpServletRequest request,
      @RequestParam(required = false) String tripId,
      @RequestParam(required = false) String status
  ) {
    UserDto actor = AuthContext.requireUser(request);
    return ApiEnvelope.ok(bookingService.list(actor, tripId, status));
  }

  @PostMapping
  public ResponseEntity<ApiEnvelope<BookingDto>> create(
      HttpServletRequest request,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String tripId = InputValidator.requireNonEmptyString(safeBody.get("tripId"), "Trip ID", 80);
    String cabSlotId = InputValidator.requireNonEmptyString(safeBody.get("cabSlotId"), "Cab slot ID", 80);
    String pickupLocation = InputValidator.requireNonEmptyString(safeBody.get("pickupLocation"), "Pickup location", 140);
    String dropoffLocation = InputValidator.requireNonEmptyString(safeBody.get("dropoffLocation"), "Dropoff location", 140);
    String pickupTime = InputValidator.requireNonEmptyString(safeBody.get("pickupTime"), "Pickup time", 40);
    Object rawSeats = safeBody.get("seatsReserved");
    int seatsReserved = InputValidator.requirePositiveInteger(
        rawSeats != null ? rawSeats : 1, "Seats reserved", 8);

    BookingDto created = bookingService.create(
        actor, tripId, cabSlotId, pickupLocation, dropoffLocation, pickupTime, seatsReserved);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(created));
  }

  @PatchMapping("/{id}/reschedule")
  public ApiEnvelope<BookingDto> reschedule(
      HttpServletRequest request,
      @PathVariable String id,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    String bookingId = InputValidator.requireNonEmptyString(id, "Booking ID", 80);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String cabSlotId = InputValidator.requireNonEmptyString(safeBody.get("cabSlotId"), "Target cab slot ID", 80);
    String pickupTime = InputValidator.requireNonEmptyString(safeBody.get("pickupTime"), "New pickup time", 40);

    return ApiEnvelope.ok(bookingService.reschedule(actor, bookingId, cabSlotId, pickupTime));
  }

  @PostMapping("/{id}/cancel")
  public ApiEnvelope<BookingDto> cancel(
      HttpServletRequest request,
      @PathVariable String id,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    String bookingId = InputValidator.requireNonEmptyString(id, "Booking ID", 80);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String reason = InputValidator.requireNonEmptyString(safeBody.get("reason"), "Cancellation reason", 240);
    return ApiEnvelope.ok(bookingService.cancel(actor, bookingId, reason));
  }
}
