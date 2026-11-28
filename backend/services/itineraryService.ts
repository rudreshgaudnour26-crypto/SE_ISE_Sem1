import crypto from 'node:crypto';
import { ForbiddenError, NotFoundError } from '../middleware/errorMiddleware.ts';
import { itineraryModel } from '../models/itineraryModel.ts';
import { tripModel } from '../models/tripModel.ts';
import type { ItineraryCategory, ItineraryItemDTO, UserDTO } from '../models/types.ts';
import { auditService } from './auditService.ts';

function assertTripOwnership(tripId: string, actor: UserDTO): void {
  const trip = tripModel.findById(tripId);
  if (!trip) {
    throw new NotFoundError('Trip not found');
  }
  if (trip.userId !== actor.id && actor.role !== 'admin') {
    throw new ForbiddenError('You can only modify your own trip itinerary');
  }
}

export const itineraryService = {
  listByTrip(actor: UserDTO, tripId: string): ItineraryItemDTO[] {
    assertTripOwnership(tripId, actor);
    return itineraryModel.findByTrip(tripId);
  },

  addItem(
    actor: UserDTO,
    tripId: string,
    input: {
      dayNumber: number;
      title: string;
      scheduledTime: string;
      location: string;
      category: ItineraryCategory;
      notes: string;
    }
  ): ItineraryItemDTO {
    assertTripOwnership(tripId, actor);
    const created = itineraryModel.create({
      id: crypto.randomUUID(),
      tripId,
      userId: actor.id,
      dayNumber: input.dayNumber,
      title: input.title,
      scheduledTime: input.scheduledTime,
      location: input.location,
      category: input.category,
      isCompleted: false,
      notes: input.notes,
      createdAt: new Date().toISOString(),
    });

    auditService.log(actor, 'create', 'itinerary_item', created.id, `Added "${created.title}" to trip ${tripId}`);
    return created;
  },

  toggleComplete(actor: UserDTO, itemId: string, isCompleted: boolean): ItineraryItemDTO {
    const item = itineraryModel.findById(itemId);
    if (!item) {
      throw new NotFoundError('Itinerary item not found');
    }
    assertTripOwnership(item.tripId, actor);
    const updated = itineraryModel.toggleComplete(itemId, isCompleted)!;
    auditService.log(
      actor,
      'toggle',
      'itinerary_item',
      itemId,
      `Marked "${updated.title}" as ${isCompleted ? 'completed' : 'pending'}`
    );
    return updated;
  },

  removeItem(actor: UserDTO, itemId: string): void {
    const item = itineraryModel.findById(itemId);
    if (!item) {
      throw new NotFoundError('Itinerary item not found');
    }
    assertTripOwnership(item.tripId, actor);
    itineraryModel.delete(itemId);
    auditService.log(actor, 'delete', 'itinerary_item', itemId, `Removed itinerary item "${item.title}"`);
  },
};
