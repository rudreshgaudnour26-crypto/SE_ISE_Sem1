package com.cabbooking.repository;

import com.cabbooking.entity.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, String> {
  List<Expense> findByTripIdOrderByExpenseDateDescCreatedAtDesc(String tripId);

  @Query("SELECT COALESCE(SUM(e.amount), 0) FROM Expense e WHERE e.tripId = :tripId")
  double sumAmountByTripId(@Param("tripId") String tripId);
}
