package com.cabbooking.repository;

import com.cabbooking.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, String> {

  @Query("""
      SELECT b FROM Booking b
      WHERE (:includeAll = true OR b.userId = :userId)
        AND (:tripId IS NULL OR :tripId = '' OR b.tripId = :tripId)
        AND (:status IS NULL OR :status = '' OR :status = 'all' OR b.bookingStatus = :status)
      ORDER BY b.createdAt DESC
      """)
  List<Booking> findFiltered(
      @Param("userId") String userId,
      @Param("includeAll") boolean includeAll,
      @Param("tripId") String tripId,
      @Param("status") String status
  );

  @Query("SELECT COUNT(b) FROM Booking b WHERE b.tripId = :tripId AND b.bookingStatus <> 'cancelled'")
  long countActiveByTripId(@Param("tripId") String tripId);
}
