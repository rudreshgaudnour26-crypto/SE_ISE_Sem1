import crypto from 'node:crypto';
import { getDatabase } from '../config/database.ts';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../middleware/errorMiddleware.ts';
import { bookingModel } from '../models/bookingModel.ts';
import { cabSlotModel } from '../models/cabSlotModel.ts';
import { expenseModel } from '../models/expenseModel.ts';
import { tripModel } from '../models/tripModel.ts';
import type { BookingDTO, UserDTO } from '../models/types.ts';
import { auditService } from './auditService.ts';

function assertBookingAccess(booking: BookingDTO | null, actor: UserDTO): BookingDTO {
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  if (booking.userId !== actor.id && actor.role !== 'admin') {
    throw new ForbiddenError('You can only manage your own bookings');
  }
  return booking;
}

export const bookingService = {
  list(actor: UserDTO, filters?: { tripId?: string; status?: string }): BookingDTO[] {
    return bookingModel.findForUser(actor.id, actor.role === 'admin', filters);
  },

  create(
    actor: UserDTO,
    input: {
      tripId: string;
      cabSlotId: string;
      pickupLocation: string;
      dropoffLocation: string;
      pickupTime: string;
      seatsReserved: number;
    }
  ): BookingDTO {
    const trip = tripModel.findById(input.tripId);
    if (!trip) {
      throw new NotFoundError('Selected trip not found');
    }
    if (trip.userId !== actor.id && actor.role !== 'admin') {
      throw new ForbiddenError('Cannot create a booking on another traveler’s trip');
    }
    if (trip.status === 'cancelled') {
      throw new ConflictError('Cannot attach a cab booking to a cancelled trip');
    }

    const db = getDatabase();
    db.exec('BEGIN IMMEDIATE');
    try {
      const slot = cabSlotModel.findById(input.cabSlotId);
      if (!slot) {
        throw new NotFoundError('Selected cab slot not found');
      }
      if (slot.status === 'maintenance') {
        throw new ConflictError('Selected cab slot is currently under maintenance');
      }
      if (slot.availableSeats < input.seatsReserved) {
        throw new ConflictError(`Only ${slot.availableSeats} seat(s) remaining in slot ${slot.slotCode}`);
      }

      const fareAmount = Math.round(slot.baseFare * input.seatsReserved * 100) / 100;
      const now = new Date().toISOString();
      const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();

      cabSlotModel.adjustSeats(slot.id, -input.seatsReserved);

      const booking = bookingModel.create({
        id: crypto.randomUUID(),
        bookingCode: `CAB-${new Date().getFullYear()}-${suffix}`,
        tripId: trip.id,
        userId: actor.id,
        cabSlotId: slot.id,
        pickupLocation: input.pickupLocation,
        dropoffLocation: input.dropoffLocation,
        pickupTime: input.pickupTime,
        seatsReserved: input.seatsReserved,
        fareAmount,
        paymentStatus: 'paid',
        bookingStatus: 'confirmed',
        cancellationReason: '',
        refundAmount: 0,
        createdAt: now,
        updatedAt: now,
      });

      expenseModel.create({
        id: crypto.randomUUID(),
        tripId: trip.id,
        userId: actor.id,
        title: `Cab Booking ${booking.bookingCode} (${slot.vehicleName})`,
        category: 'Cab Fare',
        amount: fareAmount,
        expenseDate: now.slice(0, 10),
        notes: `${input.pickupLocation} → ${input.dropoffLocation}`,
        createdAt: now,
      });

      db.exec('COMMIT');

      auditService.log(
        actor,
        'create',
        'booking',
        booking.id,
        `Booked ${booking.bookingCode} on slot ${slot.slotCode} (${input.seatsReserved} seat(s), ₹${fareAmount})`
      );
      return booking;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  reschedule(
    actor: UserDTO,
    bookingId: string,
    input: { cabSlotId: string; pickupTime: string }
  ): BookingDTO {
    const existing = assertBookingAccess(bookingModel.findById(bookingId), actor);
    if (existing.bookingStatus === 'cancelled' || existing.bookingStatus === 'completed') {
      throw new ConflictError(`Cannot reschedule a ${existing.bookingStatus} booking`);
    }

    const db = getDatabase();
    db.exec('BEGIN IMMEDIATE');
    try {
      const targetSlot = cabSlotModel.findById(input.cabSlotId);
      if (!targetSlot) {
        throw new NotFoundError('Target cab slot not found');
      }
      if (targetSlot.status === 'maintenance') {
        throw new ConflictError('Target cab slot is under maintenance');
      }

      if (targetSlot.id !== existing.cabSlotId) {
        if (targetSlot.availableSeats < existing.seatsReserved) {
          throw new ConflictError(`Target slot ${targetSlot.slotCode} lacks ${existing.seatsReserved} available seat(s)`);
        }
        cabSlotModel.adjustSeats(existing.cabSlotId, existing.seatsReserved);
        cabSlotModel.adjustSeats(targetSlot.id, -existing.seatsReserved);
      }

      const nextFare = Math.round(targetSlot.baseFare * existing.seatsReserved * 100) / 100;
      const updated = bookingModel.updateSchedule(existing.id, {
        cabSlotId: targetSlot.id,
        pickupTime: input.pickupTime,
        fareAmount: nextFare,
        updatedAt: new Date().toISOString(),
      })!;

      db.exec('COMMIT');
      auditService.log(
        actor,
        'reschedule',
        'booking',
        updated.id,
        `Rescheduled ${updated.bookingCode} to slot ${targetSlot.slotCode} at ${input.pickupTime}`
      );
      return updated;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  cancel(actor: UserDTO, bookingId: string, reason: string): BookingDTO {
    const existing = assertBookingAccess(bookingModel.findById(bookingId), actor);
    if (existing.bookingStatus === 'cancelled') {
      throw new ConflictError('Booking is already cancelled');
    }
    if (existing.bookingStatus === 'completed') {
      throw new ValidationError('Completed bookings cannot be cancelled');
    }

    const refundAmount = Math.round(existing.fareAmount * 0.85 * 100) / 100;
    const db = getDatabase();
    db.exec('BEGIN IMMEDIATE');
    try {
      cabSlotModel.adjustSeats(existing.cabSlotId, existing.seatsReserved);
      const cancelled = bookingModel.cancel(existing.id, {
        reason,
        refundAmount,
        updatedAt: new Date().toISOString(),
      })!;

      db.exec('COMMIT');
      auditService.log(
        actor,
        'cancel',
        'booking',
        cancelled.id,
        `Cancelled ${cancelled.bookingCode} (refund ₹${refundAmount}): ${reason}`
      );
      return cancelled;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },
};
