import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { apiRequest } from '../services/apiClient.ts';
import { formatINR } from '../utils/currency.ts';
import type { Booking, CabSlot, Trip } from '../types/index.ts';

interface BookingModalProps {
  trips: Trip[];
  slots: CabSlot[];
  defaultTripId?: string;
  defaultSlotId?: string;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}

export function BookingModal({
  trips,
  slots,
  defaultTripId,
  defaultSlotId,
  onClose,
  onBooked,
}: BookingModalProps) {
  const activeTrips = trips.filter((t) => t.status !== 'cancelled');
  const availableSlots = slots.filter((s) => s.status === 'active' && s.availableSeats > 0);

  const [tripId, setTripId] = useState(defaultTripId || activeTrips[0]?.id || '');
  const [cabSlotId, setCabSlotId] = useState(defaultSlotId || availableSlots[0]?.id || '');
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropoffLocation, setDropoffLocation] = useState('');
  const [pickupTime, setPickupTime] = useState('2026-12-08 09:00');
  const [seatsReserved, setSeatsReserved] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedSlot = slots.find((s) => s.id === cabSlotId);
  const estimatedFare = selectedSlot ? Math.round(selectedSlot.baseFare * seatsReserved * 100) / 100 : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<Booking>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          tripId,
          cabSlotId,
          pickupLocation,
          dropoffLocation,
          pickupTime,
          seatsReserved,
        }),
      });
      onBooked(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-slate-900">Book Cab Reservation</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activeTrips.length === 0 ? (
          <div className="py-6 text-sm text-slate-600">
            Create an active trip first before attaching a cab booking.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">1. Assign to Trip</label>
              <select
                value={tripId}
                onChange={(e) => setTripId(e.target.value)}
                required
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-teal-700 focus:outline-none"
              >
                {activeTrips.map((trip) => (
                  <option key={trip.id} value={trip.id}>
                    {trip.tripCode} — {trip.title} ({trip.origin} → {trip.destination})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">2. Select Cab Slot</label>
              <select
                value={cabSlotId}
                onChange={(e) => setCabSlotId(e.target.value)}
                required
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-teal-700 focus:outline-none"
              >
                {availableSlots.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.slotCode} · {slot.vehicleName} ({slot.availableSeats} seats left · {formatINR(slot.baseFare, 0)}/seat)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pickup Point</label>
                <input
                  type="text"
                  required
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder="Airport Terminal 2"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Dropoff Point</label>
                <input
                  type="text"
                  required
                  value={dropoffLocation}
                  onChange={(e) => setDropoffLocation(e.target.value)}
                  placeholder="Tech Park Main Gate"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pickup Date & Time</label>
                <input
                  type="text"
                  required
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  placeholder="2026-12-08 09:00"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Seats Reserved</label>
                <input
                  type="number"
                  min={1}
                  max={selectedSlot?.availableSeats || 4}
                  required
                  value={seatsReserved}
                  onChange={(e) => setSeatsReserved(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-b border-slate-200 py-3 text-sm">
              <span className="text-slate-600">
                Calculated Fare (auto-logged to Trip Expenses)
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {formatINR(estimatedFare)}
              </span>
            </div>

            {error ? (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
            ) : null}

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || availableSlots.length === 0}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
