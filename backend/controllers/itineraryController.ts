import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  optionalString,
  requireEnum,
  requireNonEmptyString,
  requirePositiveInteger,
} from '../middleware/validateMiddleware.ts';
import { itineraryService } from '../services/itineraryService.ts';

const ITINERARY_CATEGORIES = ['transit', 'lodging', 'activity', 'checklist'] as const;

export const itineraryController = {
  list(req: AuthenticatedRequest, res: Response): void {
    const tripId = requireNonEmptyString(req.params.tripId, 'Trip ID', 80);
    const items = itineraryService.listByTrip(req.user!, tripId);
    res.json({ success: true, data: items });
  },

  create(req: AuthenticatedRequest, res: Response): void {
    const tripId = requireNonEmptyString(req.params.tripId, 'Trip ID', 80);
    const dayNumber = requirePositiveInteger(req.body?.dayNumber ?? 1, 'Day number', 60);
    const title = requireNonEmptyString(req.body?.title, 'Item title', 140);
    const scheduledTime = optionalString(req.body?.scheduledTime, 'Scheduled time', 24);
    const location = optionalString(req.body?.location, 'Location', 120);
    const category = req.body?.category
      ? requireEnum(req.body.category, ITINERARY_CATEGORIES, 'Category')
      : 'checklist';
    const notes = optionalString(req.body?.notes, 'Notes', 300);

    const created = itineraryService.addItem(req.user!, tripId, {
      dayNumber,
      title,
      scheduledTime,
      location,
      category,
      notes,
    });
    res.status(201).json({ success: true, data: created });
  },

  toggle(req: AuthenticatedRequest, res: Response): void {
    const itemId = requireNonEmptyString(req.params.itemId, 'Itinerary item ID', 80);
    const isCompleted = Boolean(req.body?.isCompleted);
    const updated = itineraryService.toggleComplete(req.user!, itemId, isCompleted);
    res.json({ success: true, data: updated });
  },

  remove(req: AuthenticatedRequest, res: Response): void {
    const itemId = requireNonEmptyString(req.params.itemId, 'Itinerary item ID', 80);
    itineraryService.removeItem(req.user!, itemId);
    res.json({ success: true, data: { deleted: true } });
  },
};
