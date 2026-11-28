package com.cabbooking.repository;

import com.cabbooking.entity.Trip;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TripRepository extends JpaRepository<Trip, String> {

  @Query("""
      SELECT t FROM Trip t
      WHERE (:includeAll = true OR t.userId = :userId)
        AND (:status IS NULL OR :status = '' OR :status = 'all' OR t.status = :status)
        AND (:search IS NULL OR :search = ''
             OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(t.destination) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(t.origin) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(t.tripCode) LIKE LOWER(CONCAT('%', :search, '%')))
      ORDER BY t.startDate DESC, t.createdAt DESC
      """)
  List<Trip> findFiltered(
      @Param("userId") String userId,
      @Param("includeAll") boolean includeAll,
      @Param("status") String status,
      @Param("search") String search
  );
}
