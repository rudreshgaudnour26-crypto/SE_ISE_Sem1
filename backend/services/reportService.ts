import { bookingModel } from '../models/bookingModel.ts';
import { cabSlotModel } from '../models/cabSlotModel.ts';
import { tripModel } from '../models/tripModel.ts';
import type { UserDTO } from '../models/types.ts';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}

export const reportService = {
  getDashboardSummary(actor: UserDTO) {
    const includeAll = actor.role === 'admin';
    const trips = tripModel.findForUser(actor.id, includeAll);
    const bookings = bookingModel.findForUser(actor.id, includeAll);
    const slots = cabSlotModel.findAll();

    const upcomingTrips = trips.filter((t) => t.status === 'upcoming').length;
    const ongoingTrips = trips.filter((t) => t.status === 'ongoing').length;
    const pastTrips = trips.filter((t) => t.status === 'past').length;
    const activeBookings = bookings.filter((b) => b.bookingStatus !== 'cancelled').length;
    const totalBudget = Math.round(trips.reduce((sum, t) => sum + t.budgetLimit, 0) * 100) / 100;
    const totalSpent = Math.round(trips.reduce((sum, t) => sum + (t.totalSpent || 0), 0) * 100) / 100;
    const availableCabSlots = slots.filter((s) => s.status === 'active' && s.availableSeats > 0).length;

    return {
      tripsCount: trips.length,
      upcomingTrips,
      ongoingTrips,
      pastTrips,
      activeBookings,
      availableCabSlots,
      totalBudget,
      totalSpent,
    };
  },

  exportTripsCsv(actor: UserDTO): string {
    const trips = tripModel.findForUser(actor.id, actor.role === 'admin');
    const headers = [
      'Trip Code',
      'Title',
      'Origin',
      'Destination',
      'Start Date',
      'End Date',
      'Status',
      'Budget Limit (INR)',
      'Total Spent (INR)',
      'Active Cab Bookings',
    ];
    const rows = trips.map((t) => [
      escapeCsvCell(t.tripCode),
      escapeCsvCell(t.title),
      escapeCsvCell(t.origin),
      escapeCsvCell(t.destination),
      escapeCsvCell(t.startDate),
      escapeCsvCell(t.endDate),
      escapeCsvCell(t.status),
      escapeCsvCell(t.budgetLimit.toFixed(2)),
      escapeCsvCell((t.totalSpent ?? 0).toFixed(2)),
      escapeCsvCell(t.bookingCount ?? 0),
    ]);

    return [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  },
};
