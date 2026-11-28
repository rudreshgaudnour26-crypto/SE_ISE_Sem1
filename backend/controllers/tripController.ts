import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  optionalString,
  requireEnum,
  requireIsoDate,
  requireNonEmptyString,
  requirePositiveNumber,
} from '../middleware/validateMiddleware.ts';
import { tripService } from '../services/tripService.ts';

const TRIP_STATUSES = ['upcoming', 'ongoing', 'past', 'cancelled'] as const;

export const tripController = {
  list(req: AuthenticatedRequest, res: Response): void {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const trips = tripService.list(req.user!, { status, search });
    res.json({ success: true, data: trips });
  },

  getById(req: AuthenticatedRequest, res: Response): void {
    const id = requireNonEmptyString(req.params.id, 'Trip ID', 80);
    const trip = tripService.getById(req.user!, id);
    res.json({ success: true, data: trip });
  },

  create(req: AuthenticatedRequest, res: Response): void {
    const title = requireNonEmptyString(req.body?.title, 'Trip title', 120);
    const origin = requireNonEmptyString(req.body?.origin, 'Origin', 80);
    const destination = requireNonEmptyString(req.body?.destination, 'Destination', 80);
    const startDate = requireIsoDate(req.body?.startDate, 'Start date');
    const endDate = requireIsoDate(req.body?.endDate, 'End date');
    const status = req.body?.status
      ? requireEnum(req.body.status, TRIP_STATUSES, 'Status')
      : 'upcoming';
    const budgetLimit = requirePositiveNumber(req.body?.budgetLimit ?? 0, 'Budget limit', true);
    const notes = optionalString(req.body?.notes, 'Notes', 600);

    const created = tripService.create(req.user!, {
      title,
      origin,
      destination,
      startDate,
      endDate,
      status,
      budgetLimit,
      notes,
    });
    res.status(201).json({ success: true, data: created });
  },

  update(req: AuthenticatedRequest, res: Response): void {
    const id = requireNonEmptyString(req.params.id, 'Trip ID', 80);
    const patch: Record<string, unknown> = {};

    if (req.body?.title !== undefined) patch.title = requireNonEmptyString(req.body.title, 'Trip title', 120);
    if (req.body?.origin !== undefined) patch.origin = requireNonEmptyString(req.body.origin, 'Origin', 80);
    if (req.body?.destination !== undefined) patch.destination = requireNonEmptyString(req.body.destination, 'Destination', 80);
    if (req.body?.startDate !== undefined) patch.startDate = requireIsoDate(req.body.startDate, 'Start date');
    if (req.body?.endDate !== undefined) patch.endDate = requireIsoDate(req.body.endDate, 'End date');
    if (req.body?.status !== undefined) patch.status = requireEnum(req.body.status, TRIP_STATUSES, 'Status');
    if (req.body?.budgetLimit !== undefined) patch.budgetLimit = requirePositiveNumber(req.body.budgetLimit, 'Budget limit', true);
    if (req.body?.notes !== undefined) patch.notes = optionalString(req.body.notes, 'Notes', 600);

    const updated = tripService.update(req.user!, id, patch);
    res.json({ success: true, data: updated });
  },

  remove(req: AuthenticatedRequest, res: Response): void {
    const id = requireNonEmptyString(req.params.id, 'Trip ID', 80);
    tripService.remove(req.user!, id);
    res.json({ success: true, data: { deleted: true } });
  },
};
