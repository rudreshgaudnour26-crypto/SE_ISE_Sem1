import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { formatINR } from '../utils/currency.ts';
import type { Booking, CabSlot, Trip, VehicleTier } from '../types/index.ts';

interface ProfilePageProps {
  trips: Trip[];
  bookings: Booking[];
  slots: CabSlot[];
}

const VEHICLE_TIERS: VehicleTier[] = [
  'Executive Sedan',
  'Airport Shuttle',
  'SUV Cruiser',
  'Compact Hatch',
];

function getInitials(name?: string): string {
  const parts = (name || 'TR').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || 'TR').slice(0, 2).toUpperCase();
}

function calcTripDays(startDate: string, endDate: string): number {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 1;
  }
  return Math.max(1, Math.round((end - start) / 86_400_000) + 1);
}

export function ProfilePage({ trips, bookings, slots }: ProfilePageProps) {
  const { user, updateProfile, uploadAvatar, removeAvatar } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [preferredTier, setPreferredTier] = useState<VehicleTier>(
    user?.preferredTier || 'Executive Sedan',
  );
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeBookings = useMemo(
    () => bookings.filter((b) => b.bookingStatus !== 'cancelled'),
    [bookings],
  );

  const settlementStats = useMemo(() => {
    const netFaresSettled = activeBookings.reduce((sum, b) => sum + b.fareAmount, 0);
    const totalRefundsIssued = bookings
      .filter((b) => b.bookingStatus === 'cancelled')
      .reduce((sum, b) => sum + b.refundAmount, 0);
    const totalSeatsReserved = activeBookings.reduce((sum, b) => sum + b.seatsReserved, 0);
    const cancelledCount = bookings.filter((b) => b.bookingStatus === 'cancelled').length;

    return {
      netFaresSettled,
      totalRefundsIssued,
      totalSeatsReserved,
      cancelledCount,
    };
  }, [activeBookings, bookings]);

  const tierBreakdown = useMemo(() => {
    const totalActiveRides = activeBookings.length;
    const rows = VEHICLE_TIERS.map((tier) => {
      const matchingBookings = activeBookings.filter((b) => b.vehicleTier === tier);
      const rides = matchingBookings.length;
      const fareTotal = matchingBookings.reduce((sum, b) => sum + b.fareAmount, 0);
      const tierSlots = slots.filter((s) => s.vehicleTier === tier);
      const openSlots = tierSlots.filter(
        (s) => s.status === 'active' && s.availableSeats > 0,
      ).length;
      const fares = tierSlots.map((s) => s.baseFare);
      const minFare = fares.length > 0 ? Math.min(...fares) : 0;
      const maxFare = fares.length > 0 ? Math.max(...fares) : 0;

      return {
        tier,
        rides,
        sharePct: totalActiveRides > 0 ? Math.round((rides / totalActiveRides) * 100) : 0,
        fareTotal,
        openSlots,
        minFare,
        maxFare,
      };
    });

    const preferredRow = rows.find((r) => r.tier === preferredTier);
    return {
      rows,
      totalActiveRides,
      preferredMatchPct: preferredRow?.sharePct ?? 0,
      preferredOpenSlots: preferredRow?.openSlots ?? 0,
    };
  }, [activeBookings, slots, preferredTier]);

  const destinationFootprint = useMemo(() => {
    const map = new Map<
      string,
      {
        destination: string;
        tripCount: number;
        totalDays: number;
        totalSpent: number;
        totalBudget: number;
        checklistDone: number;
        checklistTotal: number;
        latestStart: string;
      }
    >();

    for (const trip of trips) {
      const key = trip.destination.trim();
      const existing = map.get(key);
      const days = calcTripDays(trip.startDate, trip.endDate);
      if (existing) {
        existing.tripCount += 1;
        existing.totalDays += days;
        existing.totalSpent += trip.totalSpent;
        existing.totalBudget += trip.budgetLimit;
        existing.checklistDone += trip.checklistDone;
        existing.checklistTotal += trip.checklistTotal;
        if (trip.startDate > existing.latestStart) {
          existing.latestStart = trip.startDate;
        }
      } else {
        map.set(key, {
          destination: key,
          tripCount: 1,
          totalDays: days,
          totalSpent: trip.totalSpent,
          totalBudget: trip.budgetLimit,
          checklistDone: trip.checklistDone,
          checklistTotal: trip.checklistTotal,
          latestStart: trip.startDate,
        });
      }
    }

    return Array.from(map.values()).sort(
      (a, b) => b.tripCount - a.tripCount || b.totalSpent - a.totalSpent,
    );
  }, [trips]);

  const driverHistory = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        driverName: string;
        vehicleName: string;
        vehicleTier: string;
        rides: number;
        totalFare: number;
        lastCorridor: string;
      }
    >();

    for (const b of bookings) {
      const driverName = b.driverName || 'Assigned Driver';
      const vehicleName = b.vehicleName || 'Fleet Vehicle';
      const key = `${driverName}::${vehicleName}`;
      const corridor = `${b.pickupLocation} -> ${b.dropoffLocation}`;
      const existing = map.get(key);
      if (existing) {
        existing.rides += 1;
        existing.totalFare += b.bookingStatus === 'cancelled' ? 0 : b.fareAmount;
      } else {
        map.set(key, {
          key,
          driverName,
          vehicleName,
          vehicleTier: b.vehicleTier || 'Standard',
          rides: 1,
          totalFare: b.bookingStatus === 'cancelled' ? 0 : b.fareAmount,
          lastCorridor: corridor,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.rides - a.rides);
  }, [bookings]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSavedMsg('');
    setError('');

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please choose a PNG, JPEG, or WebP photo.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Selected photo must be smaller than 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      setAvatarBusy(true);
      try {
        await uploadAvatar(reader.result);
        setSavedMsg('Profile photo uploaded and path saved.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to upload photo');
      } finally {
        setAvatarBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = async () => {
    setSavedMsg('');
    setError('');
    setAvatarBusy(true);
    try {
      await removeAvatar();
      setSavedMsg('Profile photo removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove photo');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    setError('');
    setBusy(true);
    try {
      await updateProfile({ displayName, phone, preferredTier });
      setSavedMsg('Profile preferences updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Traveler Profile
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your identity, booking preferences, destination footprint, and fare settlement summary.
        </p>
      </div>

      {/* 1. Identity, Photo Upload & Preferences */}
      <section className="w-full border border-slate-200 bg-white rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4 min-w-0">
            {user?.avatarPath ? (
              <img
                src={user.avatarPath}
                alt={user.displayName || 'Traveler avatar'}
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0"
              />
            ) : (
              <div
                aria-label={user?.displayName || 'Traveler initials'}
                className="h-14 w-14 rounded-full border border-slate-300 bg-slate-100 text-slate-700 font-semibold text-base flex items-center justify-center shrink-0"
              >
                {getInitials(user?.displayName)}
              </div>
            )}

            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-900 truncate">{user?.displayName}</h2>
              <p className="text-sm text-slate-500 truncate">
                {user?.email} · {user?.role === 'admin' ? 'Coordinator Admin' : 'Traveler'}
              </p>
              {user?.avatarPath ? (
                <p className="mt-0.5 text-xs font-mono text-slate-400 truncate">
                  {user.avatarPath}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Choose profile photo from computer"
            />
            <button
              type="button"
              disabled={avatarBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{avatarBusy ? 'Uploading...' : user?.avatarPath ? 'Change Photo' : 'Upload Photo'}</span>
            </button>
            {user?.avatarPath ? (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={handleRemovePhoto}
                className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 disabled:opacity-60 whitespace-nowrap"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 00000"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Cab Tier</label>
              <select
                value={preferredTier}
                onChange={(e) => setPreferredTier(e.target.value as VehicleTier)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-teal-700 focus:outline-none"
              >
                <option value="Executive Sedan">Executive Sedan</option>
                <option value="Airport Shuttle">Airport Shuttle</option>
                <option value="SUV Cruiser">SUV Cruiser</option>
                <option value="Compact Hatch">Compact Hatch</option>
              </select>
            </div>
          </div>

          {savedMsg ? (
            <p className="text-sm text-teal-800 bg-teal-50 border border-teal-200 rounded-md px-3 py-2">
              {savedMsg}
            </p>
          ) : null}
          {error ? (
            <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
              {error}
            </p>
          ) : null}

          <div className="pt-1">
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60"
            >
              {busy ? 'Saving...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Account & Fare Policy Ledger */}
      <section className="w-full border border-slate-200 bg-white rounded-lg p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Account &amp; Fare Policy Ledger</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Membership metadata and INR cab settlement totals across your reservations.
          </p>
        </div>

        <dl className="divide-y divide-slate-200 text-sm">
          <div className="py-3 flex items-center justify-between gap-4">
            <dt className="text-slate-600">Member Since</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {user?.createdAt ? user.createdAt.slice(0, 10) : '—'}
            </dd>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <dt className="text-slate-600">Account Scope</dt>
            <dd className="font-medium text-slate-900 text-right">
              {user?.role === 'admin'
                ? 'Coordinator Admin (Fleet + Workspace)'
                : user?.isDemo
                  ? 'Demo Traveler Workspace'
                  : 'Standard Traveler Workspace'}
            </dd>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <dt className="text-slate-600">Seats Reserved (Active)</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {settlementStats.totalSeatsReserved}
            </dd>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <dt className="text-slate-600">Net Cab Fares Settled</dt>
            <dd className="font-mono tabular-nums font-semibold text-slate-900">
              {formatINR(settlementStats.netFaresSettled)}
            </dd>
          </div>
          <div className="py-3 flex items-center justify-between gap-4">
            <dt className="text-slate-600">
              Refunds Issued ({settlementStats.cancelledCount} cancelled)
            </dt>
            <dd className="font-mono tabular-nums font-medium text-teal-800">
              {formatINR(settlementStats.totalRefundsIssued)}
            </dd>
          </div>
          <div className="pt-3 flex items-center justify-between gap-4">
            <dt className="text-slate-600">Cancellation Rule</dt>
            <dd className="text-xs text-slate-700 font-medium text-right">
              85% automatic refund · 15% retention
            </dd>
          </div>
        </dl>
      </section>

      {/* 3. Preferred Tier Alignment vs Fleet Availability */}
      <section className="w-full border border-slate-200 bg-white rounded-lg p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cab Tier Preference Alignment
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Compares your saved tier preference ({preferredTier}) against active bookings and live fleet inventory.
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
              {tierBreakdown.preferredMatchPct}% match
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              {tierBreakdown.preferredOpenSlots} open {preferredTier} slot(s)
            </p>
          </div>
        </div>

        <div className="space-y-3.5">
          {tierBreakdown.rows.map((row) => {
            const isPreferred = row.tier === preferredTier;
            return (
              <div key={row.tier} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900">{row.tier}</span>
                    {isPreferred ? (
                      <span className="font-semibold text-teal-700">Preferred</span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-3 text-slate-600 font-mono tabular-nums">
                    <span>{row.rides} ride(s)</span>
                    <span>·</span>
                    <span>{formatINR(row.fareTotal, 0)}</span>
                    <span>·</span>
                    <span>
                      {row.openSlots} open
                      {row.minFare > 0
                        ? ` (${formatINR(row.minFare, 0)}${row.maxFare > row.minFare ? `–${formatINR(row.maxFare, 0)}` : ''})`
                        : ''}
                    </span>
                  </div>
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isPreferred ? 'bg-teal-700' : 'bg-slate-400'}`}
                    style={{ width: `${row.sharePct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Travel Footprint by Destination */}
      <section className="w-full border border-slate-200 bg-white rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Travel Footprint by Destination
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            City-level trip volume, duration days, checklist progress, and INR spend vs. budget.
          </p>
        </div>

        {destinationFootprint.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No destination records available yet. Create a trip to populate city analytics.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Destination</th>
                  <th className="py-3 px-6 font-medium text-right">Trips</th>
                  <th className="py-3 px-6 font-medium text-right">Days</th>
                  <th className="py-3 px-6 font-medium text-right">Checklists</th>
                  <th className="py-3 px-6 font-medium text-right">Spend / Budget</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {destinationFootprint.map((city) => (
                  <tr key={city.destination} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6">
                      <p className="font-medium text-slate-900">{city.destination}</p>
                      <p className="text-xs font-mono tabular-nums text-slate-500">
                        Latest: {city.latestStart}
                      </p>
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-800">
                      {city.tripCount}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-700">
                      {city.totalDays}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-700">
                      {city.checklistDone}/{city.checklistTotal}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums">
                      <span className="font-medium text-slate-900">
                        {formatINR(city.totalSpent, 0)}
                      </span>
                      <span className="text-slate-400"> / </span>
                      <span className="text-slate-600">{formatINR(city.totalBudget, 0)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. Assigned Drivers & Route Corridors */}
      <section className="w-full border border-slate-200 bg-white rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Driver &amp; Corridor History
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Vehicles, drivers, and transfer corridors used across your cab bookings.
          </p>
        </div>

        {driverHistory.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            No cab transfers recorded yet. Book a cab slot to build your corridor history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Driver &amp; Vehicle</th>
                  <th className="py-3 px-6 font-medium">Recent Corridor</th>
                  <th className="py-3 px-6 font-medium text-right">Bookings</th>
                  <th className="py-3 px-6 font-medium text-right">Settled Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {driverHistory.map((item) => (
                  <tr key={item.key} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6">
                      <p className="font-medium text-slate-900">{item.driverName}</p>
                      <p className="text-xs text-slate-500">
                        {item.vehicleName} · {item.vehicleTier}
                      </p>
                    </td>
                    <td className="py-3 px-6 text-slate-700 text-xs sm:text-sm">
                      {item.lastCorridor}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-slate-800">
                      {item.rides}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums font-medium text-slate-900">
                      {formatINR(item.totalFare, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
