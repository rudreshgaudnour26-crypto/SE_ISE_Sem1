import crypto from 'node:crypto';
import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  requireEnum,
  requireNonEmptyString,
  requirePositiveInteger,
  requirePositiveNumber,
} from '../middleware/validateMiddleware.ts';
import { cabSlotModel } from '../models/cabSlotModel.ts';
import { auditService } from '../services/auditService.ts';

const VEHICLE_TIERS = ['Compact Hatch', 'Executive Sedan', 'SUV Cruiser', 'Airport Shuttle'] as const;

export const cabSlotController = {
  list(req: AuthenticatedRequest, res: Response): void {
    const tier = typeof req.query.tier === 'string' ? req.query.tier : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const slots = cabSlotModel.findAll({ tier, search });
    res.json({ success: true, data: slots });
  },

  create(req: AuthenticatedRequest, res: Response): void {
    const slotCode = requireNonEmptyString(req.body?.slotCode, 'Slot code', 24).toUpperCase();
    const vehicleName = requireNonEmptyString(req.body?.vehicleName, 'Vehicle name', 80);
    const vehicleTier = requireEnum(req.body?.vehicleTier, VEHICLE_TIERS, 'Vehicle tier');
    const driverName = requireNonEmptyString(req.body?.driverName, 'Driver name', 80);
    const routeZone = requireNonEmptyString(req.body?.routeZone, 'Route zone', 120);
    const departureWindow = requireNonEmptyString(req.body?.departureWindow, 'Departure window', 40);
    const capacity = requirePositiveInteger(req.body?.capacity, 'Capacity', 20);
    const baseFare = requirePositiveNumber(req.body?.baseFare, 'Base fare');

    const created = cabSlotModel.create({
      id: crypto.randomUUID(),
      slotCode,
      vehicleName,
      vehicleTier,
      driverName,
      routeZone,
      departureWindow,
      capacity,
      availableSeats: capacity,
      baseFare,
      createdAt: new Date().toISOString(),
    });

    auditService.log(req.user!, 'create', 'cab_slot', created.id, `Added cab slot ${created.slotCode}`);
    res.status(201).json({ success: true, data: created });
  },
};
