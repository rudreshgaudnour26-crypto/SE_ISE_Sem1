import { getDatabase } from '../config/database.ts';
import type { BookingDTO, BookingStatus, PaymentStatus, VehicleTier } from './types.ts';

interface BookingRow {
  id: string;
  booking_code: string;
  trip_id: string;
  trip_title?: string;
  user_id: string;
  cab_slot_id: string;
  slot_code?: string;
  vehicle_name?: string;
  vehicle_tier?: VehicleTier;
  driver_name?: string;
  pickup_location: string;
  dropoff_location: string;
  pickup_time: string;
  seats_reserved: number;
  fare_amount: number;
  payment_status: PaymentStatus;
  booking_status: BookingStatus;
  cancellation_reason: string;
  refund_amount: number;
  created_at: string;
  updated_at: string;
}

function mapBooking(row: BookingRow): BookingDTO {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    tripId: row.trip_id,
    tripTitle: row.trip_title,
    userId: row.user_id,
    cabSlotId: row.cab_slot_id,
    slotCode: row.slot_code,
    vehicleName: row.vehicle_name,
    vehicleTier: row.vehicle_tier,
    driverName: row.driver_name,
    pickupLocation: row.pickup_location,
    dropoffLocation: row.dropoff_location,
    pickupTime: row.pickup_time,
    seatsReserved: row.seats_reserved,
    fareAmount: row.fare_amount,
    paymentStatus: row.payment_status,
    bookingStatus: row.booking_status,
    cancellationReason: row.cancellation_reason,
    refundAmount: row.refund_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const JOINED_BOOKING_SELECT = `
  SELECT b.*,
    t.title AS trip_title,
    c.slot_code AS slot_code,
    c.vehicle_name AS vehicle_name,
    c.vehicle_tier AS vehicle_tier,
    c.driver_name AS driver_name
  FROM bookings b
  LEFT JOIN trips t ON t.id = b.trip_id
  LEFT JOIN cab_slots c ON c.id = b.cab_slot_id
`;

export const bookingModel = {
  findForUser(
    userId: string,
    includeAll: boolean,
    filters?: { tripId?: string; status?: string }
  ): BookingDTO[] {
    const db = getDatabase();
    const clauses: string[] = [];
    const params: string[] = [];

    if (!includeAll) {
      clauses.push('b.user_id = ?');
      params.push(userId);
    }
    if (filters?.tripId) {
      clauses.push('b.trip_id = ?');
      params.push(filters.tripId);
    }
    if (filters?.status && filters.status !== 'all') {
      clauses.push('b.booking_status = ?');
      params.push(filters.status);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`${JOINED_BOOKING_SELECT} ${whereSql} ORDER BY b.created_at DESC`)
      .all(...params) as unknown as BookingRow[];

    return rows.map(mapBooking);
  },

  findById(id: string): BookingDTO | null {
    const db = getDatabase();
    const row = db.prepare(`${JOINED_BOOKING_SELECT} WHERE b.id = ?`).get(id) as BookingRow | undefined;
    return row ? mapBooking(row) : null;
  },

  create(input: Omit<BookingDTO, 'tripTitle' | 'slotCode' | 'vehicleName' | 'vehicleTier' | 'driverName'>): BookingDTO {
    const db = getDatabase();
    db.prepare(
      `INSERT INTO bookings (
        id, booking_code, trip_id, user_id, cab_slot_id, pickup_location, dropoff_location,
        pickup_time, seats_reserved, fare_amount, payment_status, booking_status,
        cancellation_reason, refund_amount, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.id,
      input.bookingCode,
      input.tripId,
      input.userId,
      input.cabSlotId,
      input.pickupLocation,
      input.dropoffLocation,
      input.pickupTime,
      input.seatsReserved,
      input.fareAmount,
      input.paymentStatus,
      input.bookingStatus,
      input.cancellationReason,
      input.refundAmount,
      input.createdAt,
      input.updatedAt
    );
    return this.findById(input.id)!;
  },

  updateSchedule(
    id: string,
    input: { cabSlotId: string; pickupTime: string; fareAmount: number; updatedAt: string }
  ): BookingDTO | null {
    const db = getDatabase();
    db.prepare(
      `UPDATE bookings
       SET cab_slot_id = ?, pickup_time = ?, fare_amount = ?, booking_status = 'rescheduled', updated_at = ?
       WHERE id = ?`
    ).run(input.cabSlotId, input.pickupTime, input.fareAmount, input.updatedAt, id);
    return this.findById(id);
  },

  cancel(
    id: string,
    input: { reason: string; refundAmount: number; updatedAt: string }
  ): BookingDTO | null {
    const db = getDatabase();
    db.prepare(
      `UPDATE bookings
       SET booking_status = 'cancelled', payment_status = 'refunded', cancellation_reason = ?, refund_amount = ?, updated_at = ?
       WHERE id = ?`
    ).run(input.reason, input.refundAmount, input.updatedAt, id);
    return this.findById(id);
  },
};
