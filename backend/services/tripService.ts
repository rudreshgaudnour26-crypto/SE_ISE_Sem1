import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError, ValidationError } from '../middleware/errorMiddleware.ts';
import { tripModel } from '../models/tripModel.ts';
import type { TripDTO, TripStatus, UserDTO } from '../models/types.ts';
import { auditService } from './auditService.ts';

function assertTripAccess(trip: TripDTO | null, actor: UserDTO): TripDTO {
  if (!trip) {
    throw new NotFoundError('Trip not found');
  }
  if (trip.userId !== actor.id && actor.role !== 'admin') {
    throw new ForbiddenError('You can only access your own trips');
  }
  return trip;
}

export const tripService = {
  list(actor: UserDTO, filters?: { status?: string; search?: string }): TripDTO[] {
    const includeAll = actor.role === 'admin';
    return tripModel.findForUser(actor.id, includeAll, filters);
  },

  getById(actor: UserDTO, id: string): TripDTO {
    return assertTripAccess(tripModel.findById(id), actor);
  },

  create(
    actor: UserDTO,
    input: {
      title: string;
      origin: string;
      destination: string;
      startDate: string;
      endDate: string;
      status: TripStatus;
      budgetLimit: number;
      notes: string;
    }
  ): TripDTO {
    if (input.endDate < input.startDate) {
      throw new ValidationError('Trip end date cannot be earlier than start date');
    }

    const now = new Date().toISOString();
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const trip = tripModel.create({
      id: crypto.randomUUID(),
      userId: actor.id,
      tripCode: `TRP-${new Date().getFullYear()}-${suffix}`,
      title: input.title,
      origin: input.origin,
      destination: input.destination,
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status,
      budgetLimit: input.budgetLimit,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    });

    auditService.log(actor, 'create', 'trip', trip.id, `Created trip ${trip.tripCode}: ${trip.title}`);
    return trip;
  },

  update(
    actor: UserDTO,
    id: string,
    patch: Partial<Pick<TripDTO, 'title' | 'origin' | 'destination' | 'startDate' | 'endDate' | 'status' | 'budgetLimit' | 'notes'>>
  ): TripDTO {
    const existing = assertTripAccess(tripModel.findById(id), actor);
    const nextStart = patch.startDate ?? existing.startDate;
    const nextEnd = patch.endDate ?? existing.endDate;
    if (nextEnd < nextStart) {
      throw new ValidationError('Trip end date cannot be earlier than start date');
    }

    const updated = tripModel.update(id, {
      ...patch,
      updatedAt: new Date().toISOString(),
    })!;

    auditService.log(actor, 'update', 'trip', updated.id, `Updated trip ${updated.tripCode} (${updated.status})`);
    return updated;
  },

  remove(actor: UserDTO, id: string): void {
    const existing = assertTripAccess(tripModel.findById(id), actor);
    tripModel.delete(id);
    auditService.log(actor, 'delete', 'trip', id, `Deleted trip ${existing.tripCode}: ${existing.title}`);
  },
};
