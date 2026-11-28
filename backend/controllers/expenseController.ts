import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  optionalString,
  requireEnum,
  requireIsoDate,
  requireNonEmptyString,
  requirePositiveNumber,
} from '../middleware/validateMiddleware.ts';
import { expenseService } from '../services/expenseService.ts';

const EXPENSE_CATEGORIES = ['Cab Fare', 'Lodging', 'Meals', 'Tolls & Parking', 'Misc'] as const;

export const expenseController = {
  list(req: AuthenticatedRequest, res: Response): void {
    const tripId = requireNonEmptyString(req.params.tripId, 'Trip ID', 80);
    const result = expenseService.listByTrip(req.user!, tripId);
    res.json({ success: true, data: result });
  },

  create(req: AuthenticatedRequest, res: Response): void {
    const tripId = requireNonEmptyString(req.params.tripId, 'Trip ID', 80);
    const title = requireNonEmptyString(req.body?.title, 'Expense title', 120);
    const category = requireEnum(req.body?.category, EXPENSE_CATEGORIES, 'Expense category');
    const amount = requirePositiveNumber(req.body?.amount, 'Amount');
    const expenseDate = requireIsoDate(
      req.body?.expenseDate || new Date().toISOString().slice(0, 10),
      'Expense date'
    );
    const notes = optionalString(req.body?.notes, 'Notes', 300);

    const created = expenseService.addExpense(req.user!, tripId, {
      title,
      category,
      amount,
      expenseDate,
      notes,
    });
    res.status(201).json({ success: true, data: created });
  },

  remove(req: AuthenticatedRequest, res: Response): void {
    const expenseId = requireNonEmptyString(req.params.expenseId, 'Expense ID', 80);
    expenseService.removeExpense(req.user!, expenseId);
    res.json({ success: true, data: { deleted: true } });
  },
};
