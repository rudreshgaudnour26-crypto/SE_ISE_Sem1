package com.cabbooking.entity;

import com.cabbooking.config.BooleanIntegerConverter;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "itinerary_items")
public class ItineraryItem {

  @Id
  private String id;

  @Column(name = "trip_id", nullable = false)
  private String tripId;

  @Column(name = "user_id", nullable = false)
  private String userId;

  @Column(name = "day_number", nullable = false)
  private int dayNumber = 1;

  @Column(nullable = false)
  private String title;

  @Column(name = "scheduled_time", nullable = false)
  private String scheduledTime = "";

  @Column(nullable = false)
  private String location = "";

  @Column(nullable = false)
  private String category = "transit";

  @Convert(converter = BooleanIntegerConverter.class)
  @Column(name = "is_completed", nullable = false)
  private boolean completed = false;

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

  public int getDayNumber() { return dayNumber; }
  public void setDayNumber(int dayNumber) { this.dayNumber = dayNumber; }

  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }

  public String getScheduledTime() { return scheduledTime; }
  public void setScheduledTime(String scheduledTime) { this.scheduledTime = scheduledTime; }

  public String getLocation() { return location; }
  public void setLocation(String location) { this.location = location; }

  public String getCategory() { return category; }
  public void setCategory(String category) { this.category = category; }

  public boolean isCompleted() { return completed; }
  public void setCompleted(boolean completed) { this.completed = completed; }

  public String getNotes() { return notes; }
  public void setNotes(String notes) { this.notes = notes; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
