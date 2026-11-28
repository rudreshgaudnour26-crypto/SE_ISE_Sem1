package com.cabbooking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "expenses")
public class Expense {

  @Id
  private String id;

  @Column(name = "trip_id", nullable = false)
  private String tripId;

  @Column(name = "user_id", nullable = false)
  private String userId;

  @Column(nullable = false)
  private String title;

  @Column(nullable = false)
  private String category;

  @Column(nullable = false)
  private double amount;

  @Column(name = "expense_date", nullable = false)
  private String expenseDate;

  @Column(nullable = false)
  private String notes = "";

  @Column(name = "created_at", nullable = false)
  private String createdAt;

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getTripId() { return tripId; }
  public void setTripId(String tripId) { this.tripId = tripId; }

  public String getUserId() { return userId; }
  public void setUserId(String userId) { this.userId = userId; }

  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }

  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }

  public double getAmount() { return amount; }
  public void setAmount(double amount) { this.amount = amount; }

  public String getExpenseDate() { return expenseDate; }
  public void setExpenseDate(String expenseDate) { this.expenseDate = expenseDate; }

  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
