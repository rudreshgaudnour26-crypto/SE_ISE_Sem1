package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.DeletedDto;
import com.cabbooking.dto.Dtos.TripDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.service.TripService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/trips")
@RequireAuth
public class TripController {

  private final TripService tripService;

  public TripController(TripService tripService) {
    this.tripService = tripService;
  }

  @GetMapping
  public ApiEnvelope<List<TripDto>> list(
      HttpServletRequest request,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String search
  ) {
    UserDto actor = AuthContext.requireUser(request);
    return ApiEnvelope.ok(tripService.list(actor, status, search));
  }

  @GetMapping("/{id}")
  public ApiEnvelope<TripDto> getById(HttpServletRequest request, @PathVariable String id) {
    UserDto actor = AuthContext.requireUser(request);
    String tripId = InputValidator.requireNonEmptyString(id, "Trip ID", 80);
    return ApiEnvelope.ok(tripService.getById(actor, tripId));
  }

  @PostMapping
  public ResponseEntity<ApiEnvelope<TripDto>> create(
      HttpServletRequest request,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String title = InputValidator.requireNonEmptyString(safeBody.get("title"), "Trip title", 120);
    String origin = InputValidator.requireNonEmptyString(safeBody.get("origin"), "Origin", 80);
    String destination = InputValidator.requireNonEmptyString(safeBody.get("destination"), "Destination", 80);
    String startDate = InputValidator.requireIsoDate(safeBody.get("startDate"), "Start date");
    String endDate = InputValidator.requireIsoDate(safeBody.get("endDate"), "End date");
    Object rawStatus = safeBody.get("status");
    String status = rawStatus != null
        ? InputValidator.requireEnum(rawStatus, InputValidator.TRIP_STATUSES, "Status")
        : "upcoming";
    Object rawBudget = safeBody.get("budgetLimit");
    double budgetLimit = InputValidator.requirePositiveNumber(
        rawBudget != null ? rawBudget : 0, "Budget limit", true);
    String notes = InputValidator.optionalString(safeBody.get("notes"), "Notes", 600);

    TripDto created = tripService.create(
        actor, title, origin, destination, startDate, endDate, status, budgetLimit, notes);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(created));
  }

  @PatchMapping("/{id}")
  public ApiEnvelope<TripDto> update(
      HttpServletRequest request,
      @PathVariable String id,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    String tripId = InputValidator.requireNonEmptyString(id, "Trip ID", 80);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String title = safeBody.containsKey("title")
        ? InputValidator.requireNonEmptyString(safeBody.get("title"), "Trip title", 120) : null;
    String origin = safeBody.containsKey("origin")
        ? InputValidator.requireNonEmptyString(safeBody.get("origin"), "Origin", 80) : null;
    String destination = safeBody.containsKey("destination")
        ? InputValidator.requireNonEmptyString(safeBody.get("destination"), "Destination", 80) : null;
    String startDate = safeBody.containsKey("startDate")
        ? InputValidator.requireIsoDate(safeBody.get("startDate"), "Start date") : null;
    String endDate = safeBody.containsKey("endDate")
        ? InputValidator.requireIsoDate(safeBody.get("endDate"), "End date") : null;
    String status = safeBody.containsKey("status")
        ? InputValidator.requireEnum(safeBody.get("status"), InputValidator.TRIP_STATUSES, "Status") : null;
    Double budgetLimit = safeBody.containsKey("budgetLimit")
        ? InputValidator.requirePositiveNumber(safeBody.get("budgetLimit"), "Budget limit", true) : null;
    String notes = safeBody.containsKey("notes")
        ? InputValidator.optionalString(safeBody.get("notes"), "Notes", 600) : null;

    return ApiEnvelope.ok(tripService.update(
        actor, tripId, title, origin, destination, startDate, endDate, status, budgetLimit, notes));
  }

  @DeleteMapping("/{id}")
  public ApiEnvelope<DeletedDto> remove(HttpServletRequest request, @PathVariable String id) {
    UserDto actor = AuthContext.requireUser(request);
    String tripId = InputValidator.requireNonEmptyString(id, "Trip ID", 80);
    tripService.remove(actor, tripId);
    return ApiEnvelope.ok(new DeletedDto(true));
  }
}
