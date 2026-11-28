import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  requireNonEmptyString,
  requirePositiveInteger,
} from '../middleware/validateMiddleware.ts';
import { bookingService } from '../services/bookingService.ts';

export const bookingController = {
  list(req: AuthenticatedRequest, res: Response): void {
    const tripId = typeof req.query.tripId === 'string' ? req.query.tripId : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const bookings = bookingService.list(req.user!, { tripId, status });
    res.json({ success: true, data: bookings });
  },

  create(req: AuthenticatedRequest, res: Response): void {
    const tripId = requireNonEmptyString(req.body?.tripId, 'Trip ID', 80);
    const cabSlotId = requireNonEmptyString(req.body?.cabSlotId, 'Cab slot ID', 80);
    const pickupLocation = requireNonEmptyString(req.body?.pickupLocation, 'Pickup location', 140);
    const dropoffLocation = requireNonEmptyString(req.body?.dropoffLocation, 'Dropoff location', 140);
    const pickupTime = requireNonEmptyString(req.body?.pickupTime, 'Pickup time', 40);
    const seatsReserved = requirePositiveInteger(req.body?.seatsReserved ?? 1, 'Seats reserved', 8);

    const created = bookingService.create(req.user!, {
      tripId,
      cabSlotId,
      pickupLocation,
      dropoffLocation,
      pickupTime,
      seatsReserved,
    });
    res.status(201).json({ success: true, data: created });
  },

  reschedule(req: AuthenticatedRequest, res: Response): void {
    const id = requireNonEmptyString(req.params.id, 'Booking ID', 80);
    const cabSlotId = requireNonEmptyString(req.body?.cabSlotId, 'Target cab slot ID', 80);
    const pickupTime = requireNonEmptyString(req.body?.pickupTime, 'New pickup time', 40);

    const updated = bookingService.reschedule(req.user!, id, { cabSlotId, pickupTime });
    res.json({ success: true, data: updated });
  },

  cancel(req: AuthenticatedRequest, res: Response): void {
    const id = requireNonEmptyString(req.params.id, 'Booking ID', 80);
    const reason = requireNonEmptyString(req.body?.reason, 'Cancellation reason', 240);

    const cancelled = bookingService.cancel(req.user!, id, reason);
    res.json({ success: true, data: cancelled });
  },
};
