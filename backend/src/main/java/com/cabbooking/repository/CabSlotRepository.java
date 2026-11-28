package com.cabbooking.repository;

import com.cabbooking.entity.CabSlot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CabSlotRepository extends JpaRepository<CabSlot, String> {

  boolean existsBySlotCode(String slotCode);

  @Query("""
      SELECT c FROM CabSlot c
      WHERE (:tier IS NULL OR :tier = '' OR :tier = 'all' OR c.vehicleTier = :tier)
        AND (:search IS NULL OR :search = ''
             OR LOWER(c.slotCode) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(c.vehicleName) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(c.routeZone) LIKE LOWER(CONCAT('%', :search, '%'))
             OR LOWER(c.driverName) LIKE LOWER(CONCAT('%', :search, '%')))
      ORDER BY c.departureWindow ASC, c.slotCode ASC
      """)
  List<CabSlot> findFiltered(@Param("tier") String tier, @Param("search") String search);
}
