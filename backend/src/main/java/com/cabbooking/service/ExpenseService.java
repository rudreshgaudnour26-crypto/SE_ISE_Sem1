package com.cabbooking.service;

import com.cabbooking.dto.Dtos.ExpenseDto;
import com.cabbooking.dto.Dtos.ExpenseListResponseDto;
import com.cabbooking.dto.Dtos.ExpenseSummaryDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.entity.Expense;
import com.cabbooking.entity.Trip;
import com.cabbooking.exception.NotFoundException;
import com.cabbooking.repository.ExpenseRepository;
import com.cabbooking.validation.InputValidator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class ExpenseService {

  private final ExpenseRepository expenseRepository;
  private final TripService tripService;
  private final AuditService auditService;

  public ExpenseService(
      ExpenseRepository expenseRepository,
      TripService tripService,
      AuditService auditService
  ) {
    this.expenseRepository = expenseRepository;
    this.tripService = tripService;
    this.auditService = auditService;
  }

  public ExpenseListResponseDto listByTrip(UserDto actor, String tripId) {
    Trip trip = tripService.requireAccessibleTrip(actor, tripId, "You can only view expenses on your own trips");
    List<ExpenseDto> items = expenseRepository.findByTripIdOrderByExpenseDateDescCreatedAtDesc(tripId)
        .stream()
        .map(ExpenseService::toDto)
        .toList();

    Map<String, Double> byCategory = new LinkedHashMap<>();
    double totalSpent = 0;
    for (ExpenseDto item : items) {
      totalSpent += item.amount();
      double current = byCategory.getOrDefault(item.category(), 0.0);
      byCategory.put(item.category(), InputValidator.roundTwo(current + item.amount()));
    }

    totalSpent = InputValidator.roundTwo(totalSpent);
    double remaining = InputValidator.roundTwo(trip.getBudgetLimit() - totalSpent);

    return new ExpenseListResponseDto(
        items,
        new ExpenseSummaryDto(totalSpent, trip.getBudgetLimit(), remaining, byCategory)
    );
  }

  @Transactional
  public ExpenseDto addExpense(
      UserDto actor,
      String tripId,
      String title,
      String category,
      double amount,
      String expenseDate,
      String notes
  ) {
    tripService.requireAccessibleTrip(actor, tripId, "You can only manage expenses on your own trips");

    Expense expense = new Expense();
    expense.setId(UUID.randomUUID().toString());
    expense.setTripId(tripId);
    expense.setUserId(actor.id());
    expense.setTitle(title);
    expense.setCategory(category);
    expense.setAmount(amount);
    expense.setExpenseDate(expenseDate);
    expense.setNotes(notes);
    expense.setCreatedAt(Instant.now().toString());

    Expense saved = expenseRepository.save(expense);
    auditService.log(actor, "create", "expense", saved.getId(),
        "Logged ₹" + formatAmount(saved.getAmount()) + " (" + saved.getCategory() + ") on trip " + tripId);
    return toDto(saved);
  }

  @Transactional
  public void removeExpense(UserDto actor, String expenseId) {
    Expense item = expenseRepository.findById(expenseId)
        .orElseThrow(() -> new NotFoundException("Expense entry not found"));
    tripService.requireAccessibleTrip(actor, item.getTripId(), "You can only manage expenses on your own trips");

    expenseRepository.delete(item);
    auditService.log(actor, "delete", "expense", expenseId,
        "Deleted expense \"" + item.getTitle() + "\" (₹" + formatAmount(item.getAmount()) + ")");
  }

  private static String formatAmount(double amount) {
    if (amount == Math.floor(amount)) {
      return String.valueOf((long) amount);
    }
    return String.valueOf(amount);
  }

  private static ExpenseDto toDto(Expense row) {
    return new ExpenseDto(
        row.getId(),
        row.getTripId(),
        row.getUserId(),
        row.getTitle(),
        row.getCategory(),
        row.getAmount(),
        row.getExpenseDate(),
        row.getNotes() == null ? "" : row.getNotes(),
        row.getCreatedAt()
    );
  }
}
