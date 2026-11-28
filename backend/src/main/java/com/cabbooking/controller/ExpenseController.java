package com.cabbooking.controller;

import com.cabbooking.dto.ApiEnvelope;
import com.cabbooking.dto.Dtos.DeletedDto;
import com.cabbooking.dto.Dtos.ExpenseDto;
import com.cabbooking.dto.Dtos.ExpenseListResponseDto;
import com.cabbooking.dto.Dtos.UserDto;
import com.cabbooking.security.AuthContext;
import com.cabbooking.security.RequireAuth;
import com.cabbooking.service.ExpenseService;
import com.cabbooking.validation.InputValidator;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequireAuth
public class ExpenseController {

  private final ExpenseService expenseService;

  public ExpenseController(ExpenseService expenseService) {
    this.expenseService = expenseService;
  }

  @GetMapping("/trips/{tripId}/expenses")
  public ApiEnvelope<ExpenseListResponseDto> list(HttpServletRequest request, @PathVariable String tripId) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanTripId = InputValidator.requireNonEmptyString(tripId, "Trip ID", 80);
    return ApiEnvelope.ok(expenseService.listByTrip(actor, cleanTripId));
  }

  @PostMapping("/trips/{tripId}/expenses")
  public ResponseEntity<ApiEnvelope<ExpenseDto>> create(
      HttpServletRequest request,
      @PathVariable String tripId,
      @RequestBody(required = false) Map<String, Object> body
  ) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanTripId = InputValidator.requireNonEmptyString(tripId, "Trip ID", 80);
    Map<String, Object> safeBody = body != null ? body : Map.of();

    String title = InputValidator.requireNonEmptyString(safeBody.get("title"), "Expense title", 120);
    String category = InputValidator.requireEnum(
        safeBody.get("category"), InputValidator.EXPENSE_CATEGORIES, "Expense category");
    double amount = InputValidator.requirePositiveNumber(safeBody.get("amount"), "Amount", false);
    Object rawDate = safeBody.get("expenseDate");
    String dateStr = (rawDate instanceof String s && !s.isBlank()) ? s : LocalDate.now().toString();
    String expenseDate = InputValidator.requireIsoDate(dateStr, "Expense date");
    String notes = InputValidator.optionalString(safeBody.get("notes"), "Notes", 300);

    ExpenseDto created = expenseService.addExpense(actor, cleanTripId, title, category, amount, expenseDate, notes);
    return ResponseEntity.status(HttpStatus.CREATED).body(ApiEnvelope.ok(created));
  }

  @DeleteMapping("/expenses/{expenseId}")
  public ApiEnvelope<DeletedDto> remove(HttpServletRequest request, @PathVariable String expenseId) {
    UserDto actor = AuthContext.requireUser(request);
    String cleanExpenseId = InputValidator.requireNonEmptyString(expenseId, "Expense ID", 80);
    expenseService.removeExpense(actor, cleanExpenseId);
    return ApiEnvelope.ok(new DeletedDto(true));
  }
}
