package com.cabbooking.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@Order(1)
public class DatabaseInitializer implements ApplicationRunner {

  private final JdbcTemplate jdbcTemplate;

  public DatabaseInitializer(JdbcTemplate jdbcTemplate) {
    this.jdbcTemplate = jdbcTemplate;
  }

  @Override
  public void run(ApplicationArguments args) {
    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL,
          phone TEXT NOT NULL DEFAULT '',
          preferred_tier TEXT NOT NULL DEFAULT 'Executive Sedan',
          avatar_path TEXT NOT NULL DEFAULT '',
          role TEXT NOT NULL DEFAULT 'traveler' CHECK (role IN ('traveler', 'coordinator', 'admin')),
          password_hash TEXT NOT NULL,
          is_demo INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        )
        """);

    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS cab_slots (
          id TEXT PRIMARY KEY,
          slot_code TEXT NOT NULL UNIQUE,
          vehicle_name TEXT NOT NULL,
          vehicle_tier TEXT NOT NULL CHECK (vehicle_tier IN ('Compact Hatch', 'Executive Sedan', 'SUV Cruiser', 'Airport Shuttle')),
          driver_name TEXT NOT NULL,
          route_zone TEXT NOT NULL,
          departure_window TEXT NOT NULL,
          capacity INTEGER NOT NULL CHECK (capacity >= 1),
          available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
          base_fare REAL NOT NULL CHECK (base_fare >= 0),
          status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'maintenance', 'full')),
          created_at TEXT NOT NULL
        )
        """);

    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS trips (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          trip_code TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          destination TEXT NOT NULL,
          origin TEXT NOT NULL,
          start_date TEXT NOT NULL,
          end_date TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'ongoing', 'past', 'cancelled')),
          budget_limit REAL NOT NULL DEFAULT 0 CHECK (budget_limit >= 0),
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """);

    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS bookings (
          id TEXT PRIMARY KEY,
          booking_code TEXT NOT NULL UNIQUE,
          trip_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          cab_slot_id TEXT NOT NULL,
          pickup_location TEXT NOT NULL,
          dropoff_location TEXT NOT NULL,
          pickup_time TEXT NOT NULL,
          seats_reserved INTEGER NOT NULL DEFAULT 1 CHECK (seats_reserved >= 1),
          fare_amount REAL NOT NULL CHECK (fare_amount >= 0),
          payment_status TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('pending', 'paid', 'refunded')),
          booking_status TEXT NOT NULL DEFAULT 'confirmed' CHECK (booking_status IN ('confirmed', 'rescheduled', 'completed', 'cancelled')),
          cancellation_reason TEXT NOT NULL DEFAULT '',
          refund_amount REAL NOT NULL DEFAULT 0 CHECK (refund_amount >= 0),
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
          FOREIGN KEY (cab_slot_id) REFERENCES cab_slots(id) ON DELETE RESTRICT
        )
        """);

    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS itinerary_items (
          id TEXT PRIMARY KEY,
          trip_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          day_number INTEGER NOT NULL DEFAULT 1 CHECK (day_number >= 1),
          title TEXT NOT NULL,
          scheduled_time TEXT NOT NULL DEFAULT '',
          location TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT 'transit' CHECK (category IN ('transit', 'lodging', 'activity', 'checklist')),
          is_completed INTEGER NOT NULL DEFAULT 0,
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """);

    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS expenses (
          id TEXT PRIMARY KEY,
          trip_id TEXT NOT NULL,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          category TEXT NOT NULL CHECK (category IN ('Cab Fare', 'Lodging', 'Meals', 'Tolls & Parking', 'Misc')),
          amount REAL NOT NULL CHECK (amount > 0),
          expense_date TEXT NOT NULL,
          notes TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """);

    jdbcTemplate.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
          id TEXT PRIMARY KEY,
          actor_id TEXT NOT NULL,
          actor_email TEXT NOT NULL,
          action TEXT NOT NULL,
          entity TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          summary TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
        """);

    // Safe additive column check for legacy databases lacking avatar_path
    List<Map<String, Object>> columns = jdbcTemplate.queryForList("PRAGMA table_info(users)");
    boolean hasAvatarPath = columns.stream()
        .anyMatch(col -> "avatar_path".equalsIgnoreCase(String.valueOf(col.get("name"))));
    if (!hasAvatarPath) {
      jdbcTemplate.execute("ALTER TABLE users ADD COLUMN avatar_path TEXT NOT NULL DEFAULT ''");
    }
  }
}
