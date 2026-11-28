package com.cabbooking.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.Map;

public final class Dtos {

  private Dtos() {}

  public record HealthDto(String status, String service) {}

  public record BootstrapStatusDto(boolean adminClaimed, boolean requiresEnvPasscode) {}

  public record UserDto(
      String id,
      String email,
      String displayName,
      String phone,
      String preferredTier,
      String avatarPath,
      String role,
      @JsonProperty("isDemo") boolean isDemo,
      String createdAt
  ) {}

  public record AuthResponseDto(String accessToken, UserDto user) {}

  public record CabSlotDto(
      String id,
      String slotCode,
      String vehicleName,
      String vehicleTier,
      String driverName,
      String routeZone,
      String departureWindow,
      int capacity,
      int availableSeats,
      double baseFare,
      String status,
      String createdAt
  ) {}

  public record TripDto(
      String id,
      String userId,
      String tripCode,
      String title,
      String destination,
      String origin,
      String startDate,
      String endDate,
      String status,
      double budgetLimit,
      String notes,
      String createdAt,
      String updatedAt,
      double totalSpent,
      long bookingCount,
      long checklistDone,
      long checklistTotal
  ) {}

  @JsonInclude(JsonInclude.Include.NON_NULL)
  public record BookingDto(
      String id,
      String bookingCode,
      String tripId,
      String tripTitle,
      String userId,
      String cabSlotId,
      String slotCode,
      String vehicleName,
      String vehicleTier,
      String driverName,
      String pickupLocation,
      String dropoffLocation,
      String pickupTime,
      int seatsReserved,
      double fareAmount,
      String paymentStatus,
      String bookingStatus,
      String cancellationReason,
      double refundAmount,
      String createdAt,
      String updatedAt
  ) {}

  public record ItineraryItemDto(
      String id,
      String tripId,
      String userId,
      int dayNumber,
      String title,
      String scheduledTime,
      String location,
      String category,
      @JsonProperty("isCompleted") boolean isCompleted,
      String notes,
      String createdAt
  ) {}

  public record ExpenseDto(
      String id,
      String tripId,
      String userId,
      String title,
      String category,
      double amount,
      String expenseDate,
      String notes,
      String createdAt
  ) {}

  public record ExpenseSummaryDto(
      double totalSpent,
      double budgetLimit,
      double remaining,
      Map<String, Double> byCategory
  ) {}

  public record ExpenseListResponseDto(
      List<ExpenseDto> items,
      ExpenseSummaryDto summary
  ) {}

  public record DashboardSummaryDto(
      int tripsCount,
      int upcomingTrips,
      int ongoingTrips,
      int pastTrips,
      int activeBookings,
      int availableCabSlots,
      double totalBudget,
      double totalSpent
  ) {}

  public record AuditLogDto(
      String id,
      String actorId,
      String actorEmail,
      String action,
      String entity,
      String entityId,
      String summary,
      String createdAt
  ) {}

  public record DeletedDto(boolean deleted) {}
}
