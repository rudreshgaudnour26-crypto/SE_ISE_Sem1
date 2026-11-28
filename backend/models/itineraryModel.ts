import { getDatabase } from '../config/database.ts';
import type { ItineraryCategory, ItineraryItemDTO } from './types.ts';

interface ItineraryRow {
  id: string;
  trip_id: string;
  user_id: string;
  day_number: number;
  title: string;
  scheduled_time: string;
  location: string;
  category: ItineraryCategory;
  is_completed: number;
  notes: string;
  created_at: string;
}

function mapItinerary(row: ItineraryRow): ItineraryItemDTO {
  return {
    id: row.id,
    tripId: row.trip_id,
    userId: row.user_id,
    dayNumber: row.day_number,
    title: row.title,
    scheduledTime: row.scheduled_time,
    location: row.location,
    category: row.category,
    isCompleted: Boolean(row.is_completed),
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export const itineraryModel = {
  findByTrip(tripId: string): ItineraryItemDTO[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM itinerary_items WHERE trip_id = ? ORDER BY day_number ASC, scheduled_time ASC, created_at ASC')
      .all(tripId) as unknown as ItineraryRow[];
    return rows.map(mapItinerary);
  },

  findById(id: string): ItineraryItemDTO | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM itinerary_items WHERE id = ?').get(id) as ItineraryRow | undefined;
    return row ? mapItinerary(row) : null;
  },

  create(input: ItineraryItemDTO): ItineraryItemDTO {
    const db = getDatabase();
    db.prepare(
      `INSERT INTO itinerary_items (id, trip_id, user_id, day_number, title, scheduled_time, location, category, is_completed, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.id,
      input.tripId,
      input.userId,
      input.dayNumber,
      input.title,
      input.scheduledTime,
      input.location,
      input.category,
      input.isCompleted ? 1 : 0,
      input.notes,
      input.createdAt
    );
    return this.findById(input.id)!;
  },

  toggleComplete(id: string, isCompleted: boolean): ItineraryItemDTO | null {
    const db = getDatabase();
    db.prepare('UPDATE itinerary_items SET is_completed = ? WHERE id = ?').run(isCompleted ? 1 : 0, id);
    return this.findById(id);
  },

  delete(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM itinerary_items WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  },
};
