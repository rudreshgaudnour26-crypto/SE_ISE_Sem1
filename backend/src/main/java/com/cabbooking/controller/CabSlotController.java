package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.CabSlotDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.security.RequireRole;
import com.cabbooking.service.CabSlotService;
import com.cabbooking.validation.InputValidator;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping("/api/cab-slots")
@RequireAuth
public class CabSlotController {

  private final CabSlotService cabSlotService;

  public CabSlotController(CabSlotService cabSlotService) {
    this.cabSlotService = cabSlotService;
  }

  @GetMapping
  public ApiEnvelope<List<CabSlotDto>> list(
      @RequestParam(required = false) String tier,
      @RequestParam(required = false) String search
  ) {
    return ApiEnvelope.ok(cabSlotService.list(tier, search));
  }

  @PostMapping
  @RequireRole({"admin", "coordinator"})
  public ResponseEntity<ApiEnvelope<CabSlotDto>> create(
      HttpServletRequest request,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String slotCode = InputValidator.requireNonEmptyString(safeBody.get("slotCode"), "Slot code", 24)
        .toUpperCase(Locale.ROOT);
    String vehicleName = InputValidator.requireNonEmptyString(safeBody.get("vehicleName"), "Vehicle name", 80);
    String vehicleTier = InputValidator.requireEnum(
        safeBody.get("vehicleTier"), InputValidator.VEHICLE_TIERS, "Vehicle tier");
    String driverName = InputValidator.requireNonEmptyString(safeBody.get("driverName"), "Driver name", 80);
    String routeZone = InputValidator.requireNonEmptyString(safeBody.get("routeZone"), "Route zone", 120);
    String departureWindow = InputValidator.requireNonEmptyString(safeBody.get("departureWindow"), "Departure window", 40);
    int capacity = InputValidator.requirePositiveInteger(safeBody.get("capacity"), "Capacity", 20);
    double baseFare = InputValidator.requirePositiveNumber(safeBody.get("baseFare"), "Base fare", false);

    CabSlotDto created = cabSlotService.create(
        actor, slotCode, vehicleName, vehicleTier, driverName, routeZone, departureWindow, capacity, baseFare);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(created));
  }
}
