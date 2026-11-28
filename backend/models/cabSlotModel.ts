import { getDatabase } from '../config/database.ts';
import type { CabSlotDTO, VehicleTier } from './types.ts';

interface CabSlotRow {
  id: string;
  slot_code: string;
  vehicle_name: string;
  vehicle_tier: VehicleTier;
  driver_name: string;
  route_zone: string;
  departure_window: string;
  capacity: number;
  available_seats: number;
  base_fare: number;
  status: 'active' | 'maintenance' | 'full';
  created_at: string;
}

function mapSlot(row: CabSlotRow): CabSlotDTO {
  return {
    id: row.id,
    slotCode: row.slot_code,
    vehicleName: row.vehicle_name,
    vehicleTier: row.vehicle_tier,
    driverName: row.driver_name,
    routeZone: row.route_zone,
    departureWindow: row.departure_window,
    capacity: row.capacity,
    availableSeats: row.available_seats,
    baseFare: row.base_fare,
    status: row.status,
    createdAt: row.created_at,
  };
}

export const cabSlotModel = {
  findAll(filters?: { tier?: string; search?: string }): CabSlotDTO[] {
    const db = getDatabase();
    const clauses: string[] = [];
    const params: string[] = [];

    if (filters?.tier && filters.tier !== 'all') {
      clauses.push('vehicle_tier = ?');
      params.push(filters.tier);
    }
    if (filters?.search) {
      const q = `%${filters.search.trim()}%`;
      clauses.push('(slot_code LIKE ? OR vehicle_name LIKE ? OR route_zone LIKE ? OR driver_name LIKE ?)');
      params.push(q, q, q, q);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`SELECT * FROM cab_slots ${whereSql} ORDER BY departure_window ASC, slot_code ASC`)
      .all(...params) as unknown as CabSlotRow[];

    return rows.map(mapSlot);
  },

  findById(id: string): CabSlotDTO | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM cab_slots WHERE id = ?').get(id) as CabSlotRow | undefined;
    return row ? mapSlot(row) : null;
  },

  create(input: Omit<CabSlotDTO, 'status'> & { status?: 'active' | 'maintenance' | 'full' }): CabSlotDTO {
    const db = getDatabase();
    const status = input.status ?? (input.availableSeats === 0 ? 'full' : 'active');
    db.prepare(
      `INSERT INTO cab_slots (id, slot_code, vehicle_name, vehicle_tier, driver_name, route_zone, departure_window, capacity, available_seats, base_fare, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.id,
      input.slotCode,
      input.vehicleName,
      input.vehicleTier,
      input.driverName,
      input.routeZone,
      input.departureWindow,
      input.capacity,
      input.availableSeats,
      input.baseFare,
      status,
      input.createdAt
    );
    return this.findById(input.id)!;
  },

  adjustSeats(id: string, delta: number): CabSlotDTO | null {
    const db = getDatabase();
    const slot = this.findById(id);
    if (!slot) return null;
    const nextSeats = Math.max(0, Math.min(slot.capacity, slot.availableSeats + delta));
    const nextStatus = slot.status === 'maintenance' ? 'maintenance' : nextSeats === 0 ? 'full' : 'active';
    db.prepare('UPDATE cab_slots SET available_seats = ?, status = ? WHERE id = ?').run(nextSeats, nextStatus, id);
    return this.findById(id);
  },

  countAll(): number {
    const db = getDatabase();
    const row = db.prepare('SELECT COUNT(*) as cnt FROM cab_slots').get() as { cnt: number };
    return row.cnt;
  },
};
