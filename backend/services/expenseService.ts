import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError } from '../middleware/errorMiddleware.ts';
import { expenseModel } from '../models/expenseModel.ts';
import { tripModel } from '../models/tripModel.ts';
import type { ExpenseCategory, ExpenseDTO, UserDTO } from '../models/types.ts';
import { auditService } from './auditService.ts';

function assertTripOwnership(tripId: string, actor: UserDTO): void {
  const trip = tripModel.findById(tripId);
  if (!trip) {
    throw new NotFoundError('Trip not found');
  }
  if (trip.userId !== actor.id && actor.role !== 'admin') {
    throw new ForbiddenError('You can only manage expenses on your own trips');
  }
}

export const expenseService = {
  listByTrip(actor: UserDTO, tripId: string): {
    items: ExpenseDTO[];
    summary: { totalSpent: number; budgetLimit: number; remaining: number; byCategory: Record<string, number> };
  } {
    const trip = tripModel.findById(tripId);
    if (!trip) throw new NotFoundError('Trip not found');
    if (trip.userId !== actor.id && actor.role !== 'admin') {
      throw new ForbiddenError('You can only view expenses on your own trips');
    }

    const items = expenseModel.findByTrip(tripId);
    const byCategory: Record<string, number> = {};
    let totalSpent = 0;

    for (const item of items) {
      totalSpent += item.amount;
      byCategory[item.category] = Math.round(((byCategory[item.category] || 0) + item.amount) * 100) / 100;
    }

    totalSpent = Math.round(totalSpent * 100) / 100;
    const remaining = Math.round((trip.budgetLimit - totalSpent) * 100) / 100;

    return {
      items,
      summary: {
        totalSpent,
        budgetLimit: trip.budgetLimit,
        remaining,
        byCategory,
      },
    };
  },

  addExpense(
    actor: UserDTO,
    tripId: string,
    input: {
      title: string;
      category: ExpenseCategory;
      amount: number;
      expenseDate: string;
      notes: string;
    }
  ): ExpenseDTO {
    assertTripOwnership(tripId, actor);
    const created = expenseModel.create({
      id: crypto.randomUUID(),
      tripId,
      userId: actor.id,
      title: input.title,
      category: input.category,
      amount: input.amount,
      expenseDate: input.expenseDate,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    });

    auditService.log(
      actor,
      'create',
      'expense',
      created.id,
      `Logged ₹${created.amount} (${created.category}) on trip ${tripId}`
    );
    return created;
  },

  removeExpense(actor: UserDTO, expenseId: string): void {
    const item = expenseModel.findById(expenseId);
    if (!item) {
      throw new NotFoundError('Expense entry not found');
    }
    assertTripOwnership(item.tripId, actor);
    expenseModel.delete(expenseId);
    auditService.log(actor, 'delete', 'expense', expenseId, `Deleted expense "${item.title}" (₹${item.amount})`);
  },
};
