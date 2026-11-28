package com.cabbooking.repository;

import com.cabbooking.entity.ItineraryItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ItineraryItemRepository extends JpaRepository<ItineraryItem, String> {
  List<ItineraryItem> findByTripIdOrderByDayNumberAscScheduledTimeAscCreatedAtAsc(String tripId);
  long countByTripId(String tripId);
  long countByTripIdAndCompletedTrue(String tripId);
}
