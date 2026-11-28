package com.cabbooking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "bookings")
public class Booking {

  @Id
  private String id;

  @Column(name = "booking_code", nullable = false, unique = true)
  private String bookingCode;

  @Column(name = "trip_id", nullable = false)
  private String tripId;

  @Column(name = "user_id", nullable = false)
  private String userId;

  @Column(name = "cab_slot_id", nullable = false)
  private String cabSlotId;

  @Column(name = "pickup_location", nullable = false)
  private String pickupLocation;

  @Column(name = "dropoff_location", nullable = false)
  private String dropoffLocation;

  @Column(name = "pickup_time", nullable = false)
  private String pickupTime;

  @Column(name = "seats_reserved", nullable = false)
  private int seatsReserved = 1;

  @Column(name = "fare_amount", nullable = false)
  private double fareAmount;

  @Column(name = "payment_status", nullable = false)
  private String paymentStatus = "paid";

  @Column(name = "booking_status", nullable = false)
  private String bookingStatus = "confirmed";

  @Column(name = "cancellation_reason", nullable = false)
  private String cancellationReason = "";

  @Column(name = "refund_amount", nullable = false)
  private double refundAmount = 0;

  @Column(name = "created_at", nullable = false)
  private String createdAt;

  @Column(name = "updated_at", nullable = false)
  private String updatedAt;

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getBookingCode() { return bookingCode; }
  public void setBookingCode(String bookingCode) { this.bookingCode = bookingCode; }

  public String getTripId() { return tripId; }
  public void setTripId(String tripId) { this.tripId = tripId; }

  public String getUserId() { return userId; }
  public void setUserId(String userId) { this.userId = userId; }

  public String getCabSlotId() { return cabSlotId; }
  public void setCabSlotId(String cabSlotId) { this.cabSlotId = cabSlotId; }

  public String getPickupLocation() { return pickupLocation; }
  public void setPickupLocation(String pickupLocation) { this.pickupLocation = pickupLocation; }

  public String getDropoffLocation() { return dropoffLocation; }
  public void setDropoffLocation(String dropoffLocation) { this.dropoffLocation = dropoffLocation; }

  public String getPickupTime() { return pickupTime; }
  public void setPickupTime(String pickupTime) { this.pickupTime = pickupTime; }

  public int getSeatsReserved() { return seatsReserved; }
  public void setSeatsReserved(int seatsReserved) { this.seatsReserved = seatsReserved; }

  public double getFareAmount() { return fareAmount; }
  public void setFareAmount(double fareAmount) { this.fareAmount = fareAmount; }

  public String getPaymentStatus() { return paymentStatus; }
  public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }

  public String getBookingStatus() { return bookingStatus; }
  public void setBookingStatus(String bookingStatus) { this.bookingStatus = bookingStatus; }

  public String getCancellationReason() { return cancellationReason; }
  public void setCancellationReason(String cancellationReason) { this.cancellationReason = cancellationReason; }

  public double getRefundAmount() { return refundAmount; }
  public void setRefundAmount(double refundAmount) { this.refundAmount = refundAmount; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }

  public String getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(String updatedAt) { this.updatedAt = updatedAt; }
}
