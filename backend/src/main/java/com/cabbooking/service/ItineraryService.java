package com.cabbooking.service;

import com.cabbooking.dto.Dtos.ItineraryItemDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.ItineraryItem;
import com.cabbooking.exception.NotFoundException;
import com.cabbooking.repository.ItineraryItemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class ItineraryService {

  private final ItineraryItemRepository itineraryItemRepository;
  private final TripService tripService;
  private final AuditService auditService;

  public ItineraryService(
      ItineraryItemRepository itineraryItemRepository,
      TripService tripService,
      AuditService auditService
  ) {
    this.itineraryItemRepository = itineraryItemRepository;
    this.tripService = tripService;
    this.auditService = auditService;
  }

  public List<ItineraryItemDto> listByTrip(UserDto actor, String tripId) {
    tripService.requireAccessibleTrip(actor, tripId, "You can only modify your own trip itinerary");
    return itineraryItemRepository
        .findByTripIdOrderByDayNumberAscScheduledTimeAscCreatedAtAsc(tripId)
        .stream()
        .map(ItineraryService::toDto)
        .toList();
  }

  @Transactional
  public ItineraryItemDto addItem(
      UserDto actor,
      String tripId,
      int dayNumber,
      String title,
      String scheduledTime,
      String location,
      String category,
      String notes
  ) {
    tripService.requireAccessibleTrip(actor, tripId, "You can only modify your own trip itinerary");

    ItineraryItem item = new ItineraryItem();
    item.setId(UUID.randomUUID().toString());
    item.setTripId(tripId);
    item.setUserId(actor.id());
    item.setDayNumber(dayNumber);
    item.setTitle(title);
    item.setScheduledTime(scheduledTime);
    item.setLocation(location);
    item.setCategory(category);
    item.setCompleted(false);
    item.setNotes(notes);
    item.setCreatedAt(Instant.now().toString());

    ItineraryItem saved = itineraryItemRepository.save(item);
    auditService.log(actor, "create", "itinerary_item", saved.getId(),
        "Added \"" + saved.getTitle() + "\" to trip " + tripId);
    return toDto(saved);
  }

  @Transactional
  public ItineraryItemDto toggleComplete(UserDto actor, String itemId, boolean isCompleted) {
    ItineraryItem item = itineraryItemRepository.findById(itemId)
        .orElseThrow(() -> new NotFoundException("Itinerary item not found"));
    tripService.requireAccessibleTrip(actor, item.getTripId(), "You can only modify your own trip itinerary");

    item.setCompleted(isCompleted);
    ItineraryItem saved = itineraryItemRepository.save(item);
    auditService.log(actor, "toggle", "itinerary_item", itemId,
        "Marked \"" + saved.getTitle() + "\" as " + (isCompleted ? "completed" : "pending"));
    return toDto(saved);
  }

  @Transactional
  public void removeItem(UserDto actor, String itemId) {
    ItineraryItem item = itineraryItemRepository.findById(itemId)
        .orElseThrow(() -> new NotFoundException("Itinerary item not found"));
    tripService.requireAccessibleTrip(actor, item.getTripId(), "You can only modify your own trip itinerary");

    itineraryItemRepository.delete(item);
    auditService.log(actor, "delete", "itinerary_item", itemId,
        "Removed itinerary item \"" + item.getTitle() + "\"");
  }

  private static ItineraryItemDto toDto(ItineraryItem row) {
    return new ItineraryItemDto(
        row.getId(),
        row.getTripId(),
        row.getUserId(),
        row.getDayNumber(),
        row.getTitle(),
        row.getScheduledTime() == null ? "" : row.getScheduledTime(),
        row.getLocation() == null ? "" : row.getLocation(),
        row.getCategory(),
        row.isCompleted(),
        row.getNotes() == null ? "" : row.getNotes(),
        row.getCreatedAt()
    );
  }
}
