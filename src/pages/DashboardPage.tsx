import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { SkeletonRows } from '../components/SkeletonRows.tsx';
import { formatINR } from '../utils/currency.ts';
import type { DashboardSummary, Trip, TripStatus } from '../types/index.ts';

interface DashboardPageProps {
  trips: Trip[];
  summary: DashboardSummary | null;
  loading: boolean;
  onSelectTrip: (tripId: string) => void;
  onCreateTrip: () => void;
  onQuickBook: (tripId?: string) => void;
}

const STATUS_TABS: { id: 'all' | TripStatus; label: string }[] = [
  { id: 'all', label: 'All Trips' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'past', label: 'Past' },
  { id: 'cancelled', label: 'Cancelled' },
];

const STATUS_STYLES: Record<TripStatus, { label: string; className: string }> = {
  ongoing: { label: 'Ongoing', className: 'text-amber-700' },
  upcoming: { label: 'Upcoming', className: 'text-teal-700' },
  past: { label: 'Completed', className: 'text-slate-600' },
  cancelled: { label: 'Cancelled', className: 'text-red-700' },
};

export function DashboardPage({
  trips,
  summary,
  loading,
  onSelectTrip,
  onCreateTrip,
  onQuickBook,
}: DashboardPageProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | TripStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTrips = trips.filter((trip) => {
    const matchesStatus = statusFilter === 'all' || trip.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      trip.title.toLowerCase().includes(q) ||
      trip.destination.toLowerCase().includes(q) ||
      trip.origin.toLowerCase().includes(q) ||
      trip.tripCode.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            User Trip Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track upcoming, ongoing, and past trips alongside cab reservations, itineraries, and budgets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onQuickBook()}
          className="px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Book Cab Slot
        </button>
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Upcoming & Ongoing</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {(summary?.upcomingTrips ?? 0) + (summary?.ongoingTrips ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary?.ongoingTrips ?? 0} ongoing · {summary?.upcomingTrips ?? 0} upcoming
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Completed Trips</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary?.pastTrips ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary?.tripsCount ?? 0} total trips recorded
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Active Cab Bookings</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {summary?.activeBookings ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary?.availableCabSlots ?? 0} fleet slots open
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Spend vs. Budget</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatINR(summary?.totalSpent ?? 0, 0)}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            of {formatINR(summary?.totalBudget ?? 0, 0)} allocated
          </p>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search destination, title, or code..."
            aria-label="Search trips"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:border-teal-700 focus:outline-none"
          />
        </div>
      </section>

      {/* Trip List */}
      {loading ? (
        <SkeletonRows count={4} />
      ) : filteredTrips.length === 0 ? (
        <div className="border border-slate-200 bg-white rounded-lg p-10 text-center">
          <h3 className="text-base font-semibold text-slate-900">No matching trips found</h3>
          <p className="mt-1 text-sm text-slate-600">
            {searchQuery || statusFilter !== 'all'
              ? 'Try clearing your status filter or search query.'
              : 'Create your first trip to begin planning itineraries, cab slots, and expenses.'}
          </p>
          <button
            type="button"
            onClick={onCreateTrip}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
          >
            Create First Trip
          </button>
        </div>
      ) : (
        <div className="border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
          {filteredTrips.map((trip) => {
            const statusMeta = STATUS_STYLES[trip.status];
            const budgetPct =
              trip.budgetLimit > 0 ? Math.min(100, Math.round((trip.totalSpent / trip.budgetLimit) * 100)) : 0;
            const overBudget = trip.budgetLimit > 0 && trip.totalSpent > trip.budgetLimit;

            return (
              <article
                key={trip.id}
                className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono tabular-nums text-slate-700 font-medium">{trip.tripCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-semibold ${statusMeta.className}`}>{statusMeta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {trip.startDate} to {trip.endDate}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900 truncate">{trip.title}</h2>

                  <p className="text-sm text-slate-600">
                    {trip.origin} → {trip.destination}
                    {trip.notes ? ` · ${trip.notes}` : ''}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-5 shrink-0">
                  <div className="w-44">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-slate-500">Budget</span>
                      <span className={`font-mono tabular-nums font-medium ${overBudget ? 'text-red-700' : 'text-slate-800'}`}>
                        {formatINR(trip.totalSpent, 0)} / {formatINR(trip.budgetLimit, 0)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${overBudget ? 'bg-red-600' : 'bg-teal-700'}`}
                        style={{ width: `${budgetPct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-slate-500 tabular-nums">
                      {trip.bookingCount} cab(s) · {trip.checklistDone}/{trip.checklistTotal} checklist
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTrip(trip.id)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    <span>Open Trip</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
