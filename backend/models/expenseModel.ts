import { getDatabase } from '../config/database.ts';
import type { ExpenseCategory, ExpenseDTO } from './types.ts';

interface ExpenseRow {
  id: string;
  trip_id: string;
  user_id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expense_date: string;
  notes: string;
  created_at: string;
}

function mapExpense(row: ExpenseRow): ExpenseDTO {
  return {
    id: row.id,
    tripId: row.trip_id,
    userId: row.user_id,
    title: row.title,
    category: row.category,
    amount: row.amount,
    expenseDate: row.expense_date,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

export const expenseModel = {
  findByTrip(tripId: string): ExpenseDTO[] {
    const db = getDatabase();
    const rows = db
      .prepare('SELECT * FROM expenses WHERE trip_id = ? ORDER BY expense_date DESC, created_at DESC')
      .all(tripId) as unknown as ExpenseRow[];
    return rows.map(mapExpense);
  },

  findById(id: string): ExpenseDTO | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id) as ExpenseRow | undefined;
    return row ? mapExpense(row) : null;
  },

  create(input: ExpenseDTO): ExpenseDTO {
    const db = getDatabase();
    db.prepare(
      `INSERT INTO expenses (id, trip_id, user_id, title, category, amount, expense_date, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      input.id,
      input.tripId,
      input.userId,
      input.title,
      input.category,
      input.amount,
      input.expenseDate,
      input.notes,
      input.createdAt
    );
    return this.findById(input.id)!;
  },

  delete(id: string): boolean {
    const db = getDatabase();
    const result = db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  },
};
