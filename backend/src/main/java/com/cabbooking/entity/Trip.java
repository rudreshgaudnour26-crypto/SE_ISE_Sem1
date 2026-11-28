package com.cabbooking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "trips")
public class Trip {

  @Id
  private String id;

  @Column(name = "user_id", nullable = false)
  private String userId;

  @Column(name = "trip_code", nullable = false, unique = true)
  private String tripCode;

  @Column(nullable = false)
  private String title;

  @Column(nullable = false)
  private String destination;

  @Column(nullable = false)
  private String origin;

  @Column(name = "start_date", nullable = false)
  private String startDate;

  @Column(name = "end_date", nullable = false)
  private String endDate;

  @Column(nullable = false)
  private String status = "upcoming";

  @Column(name = "budget_limit", nullable = false)
  private double budgetLimit = 0;

  @Column(nullable = false)
  private String notes = "";

  @Column(name = "created_at", nullable = false)
  private String createdAt;

  @Column(name = "updated_at", nullable = false)
  private String updatedAt;

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getUserId() { return userId; }
  public void setUserId(String userId) { this.userId = userId; }

  public String getTripCode() { return tripCode; }
  public void setTripCode(String tripCode) { this.tripCode = tripCode; }

  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }

  public String getDestination() { return destination; }
  public void setDestination(String destination) { this.destination = destination; }

  public String getOrigin() { return origin; }
  public void setOrigin(String origin) { this.origin = origin; }

  public String getStartDate() { return startDate; }
  public void setStartDate(String startDate) { this.startDate = startDate; }

  public String getEndDate() { return endDate; }
  public void setEndDate(String endDate) { this.endDate = endDate; }

  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }

  public double getBudgetLimit() { return budgetLimit; }
  public void setBudgetLimit(double budgetLimit) { this.budgetLimit = budgetLimit; }

  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

  public String getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
