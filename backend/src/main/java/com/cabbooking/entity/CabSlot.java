package com.cabbooking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "cab_slots")
public class CabSlot {

  @Id
  private String id;

  @Column(name = "slot_code", nullable = false, unique = true)
  private String slotCode;

  @Column(name = "vehicle_name", nullable = false)
  private String vehicleName;

  @Column(name = "vehicle_tier", nullable = false)
  private String vehicleTier;

  @Column(name = "driver_name", nullable = false)
  private String driverName;

  @Column(name = "route_zone", nullable = false)
  private String routeZone;

  @Column(name = "departure_window", nullable = false)
  private String departureWindow;

  @Column(nullable = false)
  private int capacity;

  @Column(name = "available_seats", nullable = false)
  private int availableSeats;

  @Column(name = "base_fare", nullable = false)
  private double baseFare;

  @Column(nullable = false)
  private String status = "active";

  @Column(name = "created_at", nullable = false)
  private String createdAt;

  public String getId() { return id; }
  public void setId(String id) { this.id = id; }

  public String getSlotCode() { return slotCode; }
  public void setSlotCode(String slotCode) { this.slotCode = slotCode; }

  public String getVehicleName() { return vehicleName; }
  public void setVehicleName(String vehicleName) { this.vehicleName = vehicleName; }

  public String getVehicleTier() { return vehicleTier; }
  public void setVehicleTier(String vehicleTier) { this.vehicleTier = vehicleTier; }

  public String getDriverName() { return driverName; }
  public void setDriverName(String driverName) { this.driverName = driverName; }

  public String getRouteZone() { return routeZone; }
  public void setRouteZone(String routeZone) { this.routeZone = routeZone; }

  public String getDepartureWindow() { return departureWindow; }
  public void setDepartureWindow(String departureWindow) { this.departureWindow = departureWindow; }

  public int getCapacity() { return capacity; }
  public void setCapacity(int capacity) { this.capacity = capacity; }

  public int getAvailableSeats() { return availableSeats; }
  public void setAvailableSeats(int availableSeats) { this.availableSeats = availableSeats; }

  public double getBaseFare() { return baseFare; }
  public void setBaseFare(double baseFare) { this.baseFare = baseFare; }

  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }

  public String getCreatedAt() { return createdAt; }
  public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
}
