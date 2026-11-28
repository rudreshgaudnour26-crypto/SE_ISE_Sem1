package com.cabbooking.service;

import com.cabbooking.dto.Dtos.CabSlotDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.CabSlot;
import com.cabbooking.exception.ConflictException;
import com.cabbooking.repository.CabSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class CabSlotService {

  private final CabSlotRepository cabSlotRepository;
  private final AuditService auditService;

  public CabSlotService(CabSlotRepository cabSlotRepository, AuditService auditService) {
    this.cabSlotRepository = cabSlotRepository;
    this.auditService = auditService;
  }

  public List<CabSlotDto> list(String tier, String search) {
    String cleanTier = tier == null ? null : tier.trim();
    String cleanSearch = search == null ? null : search.trim();
    return cabSlotRepository.findFiltered(cleanTier, cleanSearch).stream()
        .map(CabSlotService::toDto)
        .toList();
  }

  @Transactional
  public CabSlotDto create(
      UserDto actor,
      String slotCode,
      String vehicleName,
      String vehicleTier,
      String driverName,
      String routeZone,
      String departureWindow,
      int capacity,
      double baseFare
  ) {
    String normalizedCode = slotCode.toUpperCase(Locale.ROOT);
    if (cabSlotRepository.existsBySlotCode(normalizedCode)) {
      throw new ConflictException("Cab slot code " + normalizedCode + " already exists");
    }

    CabSlot slot = new CabSlot();
    slot.setId(UUID.randomUUID().toString());
    slot.setSlotCode(normalizedCode);
    slot.setVehicleName(vehicleName);
    slot.setVehicleTier(vehicleTier);
    slot.setDriverName(driverName);
    slot.setRouteZone(routeZone);
    slot.setDepartureWindow(departureWindow);
    slot.setCapacity(capacity);
    slot.setAvailableSeats(capacity);
    slot.setBaseFare(baseFare);
    slot.setStatus("active");
    slot.setCreatedAt(Instant.now().toString());

    CabSlot saved = cabSlotRepository.save(slot);
    auditService.log(actor, "create", "cab_slot", saved.getId(), "Added cab slot " + saved.getSlotCode());
    return toDto(saved);
  }

  public static CabSlotDto toDto(CabSlot slot) {
    return new CabSlotDto(
        slot.getId(),
        slot.getSlotCode(),
        slot.getVehicleName(),
        slot.getVehicleTier(),
        slot.getDriverName(),
        slot.getRouteZone(),
        slot.getDepartureWindow(),
        slot.getCapacity(),
        slot.getAvailableSeats(),
        slot.getBaseFare(),
        slot.getStatus(),
        slot.getCreatedAt()
    );
  }
}
