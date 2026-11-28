import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  optionalString,
  requireEmail,
  requireEnum,
  requireNonEmptyString,
} from '../middleware/validateMiddleware.ts';
import { authService } from '../services/authService.ts';

const VEHICLE_TIERS = ['Compact Hatch', 'Executive Sedan', 'SUV Cruiser', 'Airport Shuttle'] as const;

export const authController = {
  bootstrapStatus(_req: AuthenticatedRequest, res: Response): void {
    res.json({ success: true, data: authService.getBootstrapStatus() });
  },

  register(req: AuthenticatedRequest, res: Response): void {
    const email = requireEmail(req.body?.email);
    const password = requireNonEmptyString(req.body?.password, 'Password', 128);
    const displayName = requireNonEmptyString(req.body?.displayName, 'Display name', 80);
    const phone = optionalString(req.body?.phone, 'Phone', 32);
    const preferredTier = req.body?.preferredTier
      ? requireEnum(req.body.preferredTier, VEHICLE_TIERS, 'Preferred tier')
      : 'Executive Sedan';

    const result = authService.register({ email, password, displayName, phone, preferredTier });
    res.status(201).json({ success: true, data: result });
  },

  login(req: AuthenticatedRequest, res: Response): void {
    const email = requireEmail(req.body?.email);
    const password = requireNonEmptyString(req.body?.password, 'Password', 128);
    const result = authService.login(email, password);
    res.json({ success: true, data: result });
  },

  bootstrapAdmin(req: AuthenticatedRequest, res: Response): void {
    const email = requireEmail(req.body?.email);
    const password = requireNonEmptyString(req.body?.password, 'Password', 128);
    const displayName = requireNonEmptyString(req.body?.displayName, 'Display name', 80);
    const passcode = optionalString(req.body?.passcode, 'Coordinator passcode', 128);
    const result = authService.bootstrapAdmin({ email, password, displayName, passcode });
    res.status(201).json({ success: true, data: result });
  },

  demoSession(_req: AuthenticatedRequest, res: Response): void {
    const result = authService.issueDemoSession();
    res.json({ success: true, data: result });
  },

  me(req: AuthenticatedRequest, res: Response): void {
    res.json({ success: true, data: req.user });
  },

  updateProfile(req: AuthenticatedRequest, res: Response): void {
    const displayName = requireNonEmptyString(req.body?.displayName, 'Display name', 80);
    const phone = optionalString(req.body?.phone, 'Phone', 32);
    const preferredTier = requireEnum(req.body?.preferredTier, VEHICLE_TIERS, 'Preferred tier');
    const updated = authService.updateProfile(req.user!.id, { displayName, phone, preferredTier });
    res.json({ success: true, data: updated });
  },

  uploadAvatar(req: AuthenticatedRequest, res: Response): void {
    const imageDataUrl = requireNonEmptyString(req.body?.imageDataUrl, 'Profile photo', 3 * 1024 * 1024);
    const updated = authService.saveAvatar(req.user!.id, imageDataUrl);
    res.json({ success: true, data: updated });
  },

  removeAvatar(req: AuthenticatedRequest, res: Response): void {
    const updated = authService.removeAvatar(req.user!.id);
    res.json({ success: true, data: updated });
  },
};
