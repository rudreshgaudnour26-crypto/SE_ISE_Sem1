import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../services/apiClient.ts';
import { formatINR } from '../utils/currency.ts';
import type { Booking, CabSlot, VehicleTier } from '../types/index.ts';

interface CabBookingsPageProps {
  slots: CabSlot[];
  bookings: Booking[];
  onBookSlot: (slotId: string) => void;
  onRefresh: () => Promise<void>;
}

const TIERS: ('all' | VehicleTier)[] = [
  'all',
  'Executive Sedan',
  'Airport Shuttle',
  'SUV Cruiser',
  'Compact Hatch',
];

export function CabBookingsPage({ slots, bookings, onBookSlot, onRefresh }: CabBookingsPageProps) {
  const { user } = useAuth();
  const [tierFilter, setTierFilter] = useState<'all' | VehicleTier>('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  // Reschedule / cancel controls
  const [rescheduleTarget, setRescheduleTarget] = useState<Booking | null>(null);
  const [targetSlotId, setTargetSlotId] = useState('');
  const [newTime, setNewTime] = useState('');
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Coordinator slot creation
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [slotCode, setSlotCode] = useState('');
  const [vehicleName, setVehicleName] = useState('');
  const [vehicleTier, setVehicleTier] = useState<VehicleTier>('Executive Sedan');
  const [driverName, setDriverName] = useState('');
  const [routeZone, setRouteZone] = useState('');
  const [departureWindow, setDepartureWindow] = useState('09:00 – 12:00');
  const [capacity, setCapacity] = useState(4);
  const [baseFare, setBaseFare] = useState(1250);

  const filteredSlots = slots.filter((slot) => {
    const matchesTier = tierFilter === 'all' || slot.vehicleTier === tierFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      slot.vehicleName.toLowerCase().includes(q) ||
      slot.routeZone.toLowerCase().includes(q) ||
      slot.slotCode.toLowerCase().includes(q);
    return matchesTier && matchesSearch;
  });

  const handleReschedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    setError('');
    try {
      await apiRequest(`/bookings/${rescheduleTarget.id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ cabSlotId: targetSlotId, pickupTime: newTime }),
      });
      setRescheduleTarget(null);
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reschedule booking');
    }
  };

  const handleCancel = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelTargetId) return;
    setError('');
    try {
      await apiRequest(`/bookings/${cancelTargetId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason }),
      });
      setCancelTargetId(null);
      setCancelReason('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel booking');
    }
  };

  const handleAddSlot = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/cab-slots', {
        method: 'POST',
        body: JSON.stringify({
          slotCode,
          vehicleName,
          vehicleTier,
          driverName,
          routeZone,
          departureWindow,
          capacity,
          baseFare,
        }),
      });
      setShowAddSlot(false);
      setSlotCode('');
      setVehicleName('');
      setDriverName('');
      setRouteZone('');
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add cab slot');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Cab Fleet &amp; Reservations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse live cab slot capacity, book trip transfers, reschedule pickups, or process cancellations.
          </p>
        </div>

        {user?.role === 'admin' ? (
          <button
            type="button"
            onClick={() => setShowAddSlot((v) => !v)}
            className="px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            {showAddSlot ? 'Close Slot Form' : 'Add Fleet Slot'}
          </button>
        ) : null}
      </div>

      {error ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3">{error}</p>
      ) : null}

      {showAddSlot && user?.role === 'admin' ? (
        <form onSubmit={handleAddSlot} className="border border-slate-200 bg-white rounded-lg p-5 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Slot Code (e.g. SLOT-S09)"
            value={slotCode}
            onChange={(e) => setSlotCode(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-mono"
          />
          <input
            type="text"
            required
            placeholder="Vehicle Name"
            value={vehicleName}
            onChange={(e) => setVehicleName(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={vehicleTier}
            onChange={(e) => setVehicleTier(e.target.value as VehicleTier)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="Executive Sedan">Executive Sedan</option>
            <option value="Airport Shuttle">Airport Shuttle</option>
            <option value="SUV Cruiser">SUV Cruiser</option>
            <option value="Compact Hatch">Compact Hatch</option>
          </select>
          <input
            type="text"
            required
            placeholder="Driver Name"
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            required
            placeholder="Route Zone"
            value={routeZone}
            onChange={(e) => setRouteZone(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm md:col-span-2"
          />
          <input
            type="number"
            min={1}
            max={20}
            required
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-mono"
          />
          <input
            type="number"
            min={1}
            step="0.5"
            required
            value={baseFare}
            onChange={(e) => setBaseFare(Number(e.target.value))}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-mono"
          />
          <input
            type="text"
            required
            placeholder="Departure Window"
            value={departureWindow}
            onChange={(e) => setDepartureWindow(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm font-mono md:col-span-3"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
          >
            Save Fleet Slot
          </button>
        </form>
      ) : null}

      {/* Fleet Slots Filter */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap ${
                  tierFilter === tier ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tier === 'all' ? 'All Tiers' : tier}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vehicle, zone, or slot..."
              aria-label="Search cab slots"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-teal-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-lg overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4 font-medium">Slot</th>
                <th className="py-3 px-4 font-medium">Vehicle &amp; Driver</th>
                <th className="py-3 px-4 font-medium">Route Zone &amp; Window</th>
                <th className="py-3 px-4 font-medium text-right">Seats Open</th>
                <th className="py-3 px-4 font-medium text-right">Fare / Seat</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSlots.map((slot) => (
                <tr key={slot.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                    {slot.slotCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-slate-900">{slot.vehicleName}</p>
                    <p className="text-xs text-slate-500">
                      {slot.vehicleTier} · Driver: {slot.driverName}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="text-slate-800">{slot.routeZone}</p>
                    <p className="text-xs font-mono text-slate-500 tabular-nums">{slot.departureWindow}</p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    <span className={slot.availableSeats === 0 ? 'text-red-700 font-medium' : 'text-slate-800'}>
                      {slot.availableSeats} / {slot.capacity}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                    {formatINR(slot.baseFare)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      disabled={slot.status !== 'active' || slot.availableSeats === 0}
                      onClick={() => onBookSlot(slot.id)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap"
                    >
                      {slot.availableSeats === 0 ? 'Full' : 'Reserve'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active & Historical Reservations */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Your Cab Reservations</h2>

        {rescheduleTarget ? (
          <form onSubmit={handleReschedule} className="border border-slate-200 bg-white rounded-lg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Reschedule {rescheduleTarget.bookingCode}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <select
                value={targetSlotId}
                onChange={(e) => setTargetSlotId(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.slotCode} · {s.vehicleName} ({s.availableSeats} open · {formatINR(s.baseFare, 0)})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
              >
                Confirm Reschedule
              </button>
            </div>
          </form>
        ) : null}

        {cancelTargetId ? (
          <form onSubmit={handleCancel} className="border border-red-200 bg-white rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Cancel Reservation (85% Refund Issued Automatically)
            </h3>
            <input
              type="text"
              required
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Provide cancellation reason..."
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTargetId(null)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
              >
                Keep Booking
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
              >
                Confirm Cancellation
              </button>
            </div>
          </form>
        ) : null}

        <div className="border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
          {bookings.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No cab reservations found.</p>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">{b.bookingCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-medium text-slate-700">{b.bookingStatus}</span>
                    <span aria-hidden="true">·</span>
                    <span>{b.tripTitle || 'Trip'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{b.pickupTime}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {b.pickupLocation} → {b.dropoffLocation}
                  </p>
                  <p className="text-xs text-slate-600">
                    {b.vehicleName} · {b.seatsReserved} seat(s) · Payment: {b.paymentStatus}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono font-semibold text-sm text-slate-900 tabular-nums">
                    {formatINR(b.fareAmount)}
                  </span>
                  {b.bookingStatus !== 'cancelled' && b.bookingStatus !== 'completed' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(b);
                          setTargetSlotId(b.cabSlotId);
                          setNewTime(b.pickupTime);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTargetId(b.id);
                          setCancelReason('');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
