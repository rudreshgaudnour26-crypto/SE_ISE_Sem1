package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.DeletedDto;
import com.cabbooking.dto.Dtos.ItineraryItemDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.service.ItineraryService;
import com.cabbooking.validation.InputValidator;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequireAuth
public class ItineraryController {

  private final ItineraryService itineraryService;

  public ItineraryController(ItineraryService itineraryService) {
    this.itineraryService = itineraryService;
  }

  @GetMapping("/trips/{tripId}/itinerary")
  public ApiEnvelope<List<ItineraryItemDto>> list(HttpServletRequest request, @PathVariable String tripId) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanTripId = InputValidator.requireNonEmptyString(tripId, "Trip ID", 80);
    return ApiEnvelope.ok(itineraryService.listByTrip(actor, cleanTripId));
  }

  @PostMapping("/trips/{tripId}/itinerary")
  public ResponseEntity<ApiEnvelope<ItineraryItemDto>> create(
      HttpServletRequest request,
      @PathVariable String tripId,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanTripId = InputValidator.requireNonEmptyString(tripId, "Trip ID", 80);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    Object rawDay = safeBody.get("dayNumber");
    int dayNumber = InputValidator.requirePositiveInteger(rawDay != null ? rawDay : 1, "Day number", 60);
    String title = InputValidator.requireNonEmptyString(safeBody.get("title"), "Item title", 140);
    String scheduledTime = InputValidator.optionalString(safeBody.get("scheduledTime"), "Scheduled time", 24);
    String location = InputValidator.optionalString(safeBody.get("location"), "Location", 120);
    Object rawCategory = safeBody.get("category");
    String category = rawCategory != null
        ? InputValidator.requireEnum(rawCategory, InputValidator.ITINERARY_CATEGORIES, "Category")
        : "checklist";
    String notes = InputValidator.optionalString(safeBody.get("notes"), "Notes", 300);

    ItineraryItemDto created = itineraryService.addItem(
        actor, cleanTripId, dayNumber, title, scheduledTime, location, category, notes);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(created));
  }

  @PatchMapping("/itinerary/{itemId}")
  public ApiEnvelope<ItineraryItemDto> toggle(
      HttpServletRequest request,
      @PathVariable String itemId,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanItemId = InputValidator.requireNonEmptyString(itemId, "Itinerary item ID", 80);
    Object rawCompleted = body != null ? body.get("isCompleted") : null;
    boolean isCompleted = toBoolean(rawCompleted);
    return ApiEnvelope.ok(itineraryService.toggleComplete(actor, cleanItemId, isCompleted));
  }

  @DeleteMapping("/itinerary/{itemId}")
  public ApiEnvelope<DeletedDto> remove(HttpServletRequest request, @PathVariable String itemId) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanItemId = InputValidator.requireNonEmptyString(itemId, "Itinerary item ID", 80);
    itineraryService.removeItem(actor, cleanItemId);
    return ApiEnvelope.ok(new DeletedDto(true));
  }

  private static boolean toBoolean(Object value) {
    if (value instanceof Boolean b) return b;
    if (value instanceof Number n) return n.doubleValue() != 0;
    if (value instanceof String s) return !s.isEmpty() && !"false".equalsIgnoreCase(s) && !"0".equals(s);
    return false;
  }
}
