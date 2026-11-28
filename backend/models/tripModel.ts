import { getDatabase } from '../config/database.ts';
import type { TripDTO, TripStatus } from './types.ts';

interface TripRow {
  id: string;
  user_id: string;
  trip_code: string;
  title: string;
  destination: string;
  origin: string;
  start_date: string;
  end_date: string;
  status: TripStatus;
  budget_limit: number;
  notes: string;
  created_at: string;
  updated_at: string;
  total_spent?: number;
  booking_count?: number;
  checklist_done?: number;
  checklist_total?: number;
}

function mapTrip(row: TripRow): TripDTO {
  return {
    id: row.id,
    userId: row.user_id,
    tripCode: row.trip_code,
    title: row.title,
    destination: row.destination,
    origin: row.origin,
    startDate: row.start_date,
    endDate: row.end_date,
    status: row.status,
    budgetLimit: row.budget_limit,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    totalSpent: Number(row.total_spent ?? 0),
    bookingCount: Number(row.booking_count ?? 0),
    checklistDone: Number(row.checklist_done ?? 0),
    checklistTotal: Number(row.checklist_total ?? 0),
  };
}

const AGGREGATED_TRIP_SELECT = `
  SELECT t.*,
    COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.trip_id = t.id), 0) AS total_spent,
    COALESCE((SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.booking_status != 'cancelled'), 0) AS booking_count,
    COALESCE((SELECT COUNT(*) FROM itinerary_items i WHERE i.trip_id = t.id AND i.is_completed = 1), 0) AS checklist_done,
    COALESCE((SELECT COUNT(*) FROM itinerary_items i WHERE i.trip_id = t.id), 0) AS checklist_total
  FROM trips t
`;

export const tripModel = {
  findForUser(
    userId: string,
    includeAll: boolean,
    filters?: { status?: string; search?: string }
  ): TripDTO[] {
    const db = getDatabase();
    const clauses: string[] = [];
    const params: string[] = [];

    if (!includeAll) {
      clauses.push('t.user_id = ?');
      params.push(userId);
    }
    if (filters?.status && filters.status !== 'all') {
      clauses.push('t.status = ?');
      params.push(filters.status);
    }
    if (filters?.search) {
      const q = `%${filters.search.trim()}%`;
      clauses.push('(t.title LIKE ? OR t.destination LIKE ? OR t.origin LIKE ? OR t.trip_code LIKE ?)');
      params.push(q, q, q, q);
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = db
      .prepare(`${AGGREGATED_TRIP_SELECT} ${whereSql} ORDER BY t.start_date DESC, t.created_at DESC`)
      .all(...params) as unknown as TripRow[];

    return rows.map(mapTrip);
  },

  findById(id: string): TripDTO | null {
    const db = getDatabase();
    const row = db.prepare(`${AGGREGATED_TRIP_SELECT} WHERE t.id = ?`).get(id) as TripRow | undefined;
    return row ? mapTrip(row) : null;
  },

  create(input: Omit<TripDTO, 'totalSpent' | 'bookingCount' | 'checklistDone' | 'checklistTotal'>): TripDTO {
    const db = getDatabase();
    db.prepare(
      `INSERT INTO trips (id, user_id, trip_code, title, destination, origin, start_date, end_date, status, budget_limit, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.id,
      input.userId,
      input.tripCode,
      input.title,
      input.destination,
      input.origin,
      input.startDate,
      input.endDate,
      input.status,
      input.budgetLimit,
      input.notes,
      input.createdAt,
      input.updatedAt
    );
    return this.findById(input.id)!;
  },

  update(
    id: string,
    patch: Partial<Pick<TripDTO, 'title' | 'destination' | 'origin' | 'startDate' | 'endDate' | 'status' | 'budgetLimit' | 'notes'>> & {
      updatedAt: string;
    }
  ): TripDTO | null {
    const existing = this.findById(id);
    if (!existing) return null;

    const db = getDatabase();
    db.prepare(
      `UPDATE trips
       SET title = ?, destination = ?, origin = ?, start_date = ?, end_date = ?, status = ?, budget_limit = ?, notes = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      patch.title ?? existing.title,
      patch.destination ?? existing.destination,
      patch.origin ?? existing.origin,
      patch.startDate ?? existing.startDate,
      patch.endDate ?? existing.endDate,
      patch.status ?? existing.status,
      patch.budgetLimit ?? existing.budgetLimit,
      patch.notes ?? existing.notes,
      patch.updatedAt,
      id
    );
    return this.findById(id);
  },

  delete(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM trips WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  },
};
