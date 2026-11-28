import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { apiRequest } from '../services/apiClient.ts';
import { formatINR } from '../utils/currency.ts';
import type {
  Booking,
  CabSlot,
  ExpenseCategory,
  ExpenseItem,
  ExpenseSummary,
  ItineraryCategory,
  ItineraryItem,
  Trip,
  TripStatus,
} from '../types/index.ts';

interface TripDetailPageProps {
  tripId: string;
  slots: CabSlot[];
  onBack: () => void;
  onEditTrip: (trip: Trip) => void;
  onBookCabForTrip: (tripId: string) => void;
  onDataChanged: () => void;
}

type DetailTab = 'bookings' | 'itinerary' | 'expenses';

export function TripDetailPage({
  tripId,
  slots,
  onBack,
  onEditTrip,
  onBookCabForTrip,
  onDataChanged,
}: TripDetailPageProps) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [expenseSummary, setExpenseSummary] = useState<ExpenseSummary | null>(null);
  const [tab, setTab] = useState<DetailTab>('bookings');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Itinerary form state
  const [itinTitle, setItinTitle] = useState('');
  const [itinDay, setItinDay] = useState(1);
  const [itinTime, setItinTime] = useState('09:00');
  const [itinLocation, setItinLocation] = useState('');
  const [itinCategory, setItinCategory] = useState<ItineraryCategory>('checklist');

  // Expense form state
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Meals');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));

  // Cancel / Reschedule inline states
  const [cancelBookingId, setCancelBookingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [rescheduleBooking, setRescheduleBooking] = useState<Booking | null>(null);
  const [rescheduleSlotId, setRescheduleSlotId] = useState('');
  const [rescheduleTime, setRescheduleTime] = useState('');

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [tripRes, bookingsRes, itinRes, expRes] = await Promise.all([
        apiRequest<Trip>(`/trips/${tripId}`),
        apiRequest<Booking[]>(`/bookings?tripId=${encodeURIComponent(tripId)}`),
        apiRequest<ItineraryItem[]>(`/trips/${tripId}/itinerary`),
        apiRequest<{ items: ExpenseItem[]; summary: ExpenseSummary }>(`/trips/${tripId}/expenses`),
      ]);
      setTrip(tripRes.data);
      setBookings(bookingsRes.data);
      setItinerary(itinRes.data);
      setExpenses(expRes.data.items);
      setExpenseSummary(expRes.data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load trip details');
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const handleStatusChange = async (nextStatus: TripStatus) => {
    if (!trip) return;
    try {
      await apiRequest<Trip>(`/trips/${trip.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDeleteTrip = async () => {
    if (!trip) return;
    try {
      await apiRequest(`/trips/${trip.id}`, { method: 'DELETE' });
      onDataChanged();
      onBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete trip');
    }
  };

  const handleAddItinerary = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(`/trips/${tripId}/itinerary`, {
        method: 'POST',
        body: JSON.stringify({
          dayNumber: itinDay,
          title: itinTitle,
          scheduledTime: itinTime,
          location: itinLocation,
          category: itinCategory,
        }),
      });
      setItinTitle('');
      setItinLocation('');
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add itinerary item');
    }
  };

  const handleToggleItinerary = async (item: ItineraryItem) => {
    try {
      await apiRequest(`/itinerary/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isCompleted: !item.isCompleted }),
      });
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update item');
    }
  };

  const handleDeleteItinerary = async (itemId: string) => {
    try {
      await apiRequest(`/itinerary/${itemId}`, { method: 'DELETE' });
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove item');
    }
  };

  const handleAddExpense = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest(`/trips/${tripId}/expenses`, {
        method: 'POST',
        body: JSON.stringify({
          title: expTitle,
          category: expCategory,
          amount: Number(expAmount),
          expenseDate: expDate,
        }),
      });
      setExpTitle('');
      setExpAmount('');
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log expense');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      await apiRequest(`/expenses/${expenseId}`, { method: 'DELETE' });
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove expense');
    }
  };

  const handleConfirmCancel = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelBookingId) return;
    setError('');
    try {
      await apiRequest(`/bookings/${cancelBookingId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason }),
      });
      setCancelBookingId(null);
      setCancelReason('');
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed');
    }
  };

  const handleConfirmReschedule = async (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduleBooking) return;
    setError('');
    try {
      await apiRequest(`/bookings/${rescheduleBooking.id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({
          cabSlotId: rescheduleSlotId,
          pickupTime: rescheduleTime,
        }),
      });
      setRescheduleBooking(null);
      await loadDetails();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reschedule failed');
    }
  };

  if (loading && !trip) {
    return <p className="text-sm text-slate-600">Loading trip workspace...</p>;
  }

  if (!trip) {
    return (
      <div className="space-y-4">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-teal-700 font-medium">
          <ArrowLeft className="h-4 w-4" />
          Back to Trips
        </button>
        <p className="text-sm text-red-700">{error || 'Trip not found'}</p>
      </div>
    );
  }

  const remaining = expenseSummary?.remaining ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trips Dashboard</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onEditTrip(trip)}
            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
          >
            Edit Trip
          </button>
          <button
            type="button"
            onClick={handleDeleteTrip}
            className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 whitespace-nowrap"
          >
            Delete Trip
          </button>
        </div>
      </div>

      {/* Trip Header Summary */}
      <section className="border border-slate-200 bg-white rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums font-semibold text-slate-700">{trip.tripCode}</span>
              <span aria-hidden="true">·</span>
              <span>
                {trip.origin} → {trip.destination}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {trip.startDate} to {trip.endDate}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{trip.title}</h1>
            {trip.notes ? <p className="mt-1 text-sm text-slate-600">{trip.notes}</p> : null}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              aria-label="Trip Status"
              value={trip.status}
              onChange={(e) => handleStatusChange(e.target.value as TripStatus)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 focus:border-teal-700 focus:outline-none"
            >
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="past">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={() => onBookCabForTrip(trip.id)}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap shrink-0"
            >
              Book Cab
            </button>
          </div>
        </div>
      </section>

      {error ? (
        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-4 py-3">{error}</p>
      ) : null}

      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md w-fit">
        <button
          type="button"
          onClick={() => setTab('bookings')}
          className={`px-4 py-2 text-xs font-medium rounded whitespace-nowrap ${
            tab === 'bookings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Cab Bookings ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('itinerary')}
          className={`px-4 py-2 text-xs font-medium rounded whitespace-nowrap ${
            tab === 'itinerary' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Itinerary & Checklist ({itinerary.filter((i) => i.isCompleted).length}/{itinerary.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('expenses')}
          className={`px-4 py-2 text-xs font-medium rounded whitespace-nowrap ${
            tab === 'expenses' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Expenses &amp; Budget ({formatINR(expenseSummary?.totalSpent ?? 0, 0)})
        </button>
      </div>

      {/* Tab 1: Cab Bookings */}
      {tab === 'bookings' ? (
        <section className="border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
          {bookings.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-600">No cab reservations linked to this trip yet.</p>
              <button
                type="button"
                onClick={() => onBookCabForTrip(trip.id)}
                className="mt-3 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
              >
                Book First Cab
              </button>
            </div>
          ) : (
            bookings.map((b) => (
              <div key={b.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">{b.bookingCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-medium text-slate-700">{b.bookingStatus}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{b.pickupTime}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {b.pickupLocation} → {b.dropoffLocation}
                  </p>
                  <p className="text-xs text-slate-600">
                    {b.vehicleName} ({b.slotCode}) · Driver: {b.driverName} · {b.seatsReserved} seat(s)
                  </p>
                  {b.bookingStatus === 'cancelled' ? (
                    <p className="text-xs text-red-700">
                      Cancelled: {b.cancellationReason} · Refund issued: {formatINR(b.refundAmount)}
                    </p>
                  ) : null}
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
                          setRescheduleBooking(b);
                          setRescheduleSlotId(b.cabSlotId);
                          setRescheduleTime(b.pickupTime);
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCancelBookingId(b.id);
                          setCancelReason('');
                        }}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-md hover:bg-red-50 whitespace-nowrap"
                      >
                        Cancel
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </section>
      ) : null}

      {/* Inline Reschedule Form */}
      {rescheduleBooking ? (
        <form onSubmit={handleConfirmReschedule} className="border border-slate-200 bg-white rounded-lg p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Reschedule Booking {rescheduleBooking.bookingCode}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Cab Slot</label>
              <select
                value={rescheduleSlotId}
                onChange={(e) => setRescheduleSlotId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.slotCode} · {s.vehicleName} ({formatINR(s.baseFare, 0)}/seat · {s.availableSeats} open)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">New Pickup Time</label>
              <input
                type="text"
                required
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRescheduleBooking(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
            >
              Close
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
            >
              Update Schedule
            </button>
          </div>
        </form>
      ) : null}

      {/* Inline Cancel Form */}
      {cancelBookingId ? (
        <form onSubmit={handleConfirmCancel} className="border border-red-200 bg-white rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Confirm Cancellation (85% Automatic Refund Policy)
          </h3>
          <input
            type="text"
            required
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation (e.g., Flight rescheduled)"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelBookingId(null)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-md"
            >
              Keep Booking
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-md hover:bg-red-800"
            >
              Confirm Cancel & Refund
            </button>
          </div>
        </form>
      ) : null}

      {/* Tab 2: Itinerary & Checklist */}
      {tab === 'itinerary' ? (
        <div className="space-y-4">
          <form onSubmit={handleAddItinerary} className="border border-slate-200 bg-white rounded-lg p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Task / Stop Title</label>
              <input
                type="text"
                required
                value={itinTitle}
                onChange={(e) => setItinTitle(e.target.value)}
                placeholder="e.g., Check in at hotel"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Day #</label>
              <input
                type="number"
                min={1}
                value={itinDay}
                onChange={(e) => setItinDay(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Time</label>
              <input
                type="text"
                value={itinTime}
                onChange={(e) => setItinTime(e.target.value)}
                placeholder="09:00"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
              <select
                value={itinCategory}
                onChange={(e) => setItinCategory(e.target.value as ItineraryCategory)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="checklist">Checklist</option>
                <option value="transit">Transit</option>
                <option value="lodging">Lodging</option>
                <option value="activity">Activity</option>
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add Item</span>
            </button>
          </form>

          <div className="border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
            {itinerary.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No itinerary stops or checklist items added yet.</p>
            ) : (
              itinerary.map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => handleToggleItinerary(item)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    {item.isCompleted ? (
                      <CheckSquare className="h-5 w-5 text-teal-700 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className={`text-sm font-medium ${item.isCompleted ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        Day {item.dayNumber}
                        {item.scheduledTime ? ` · ${item.scheduledTime}` : ''}
                        {item.location ? ` · ${item.location}` : ''}
                        {' · '}
                        <span className="capitalize">{item.category}</span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItinerary(item.id)}
                    aria-label="Delete itinerary item"
                    className="p-2 text-slate-400 hover:text-red-700 rounded-md"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : null}

      {/* Tab 3: Expenses & Budget Tracker */}
      {tab === 'expenses' ? (
        <div className="space-y-4">
          <div className="border border-slate-200 bg-white rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Budget Limit</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatINR(expenseSummary?.budgetLimit ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Logged Spend</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                {formatINR(expenseSummary?.totalSpent ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Remaining Balance</p>
              <p className={`mt-1 text-xl font-bold font-mono tabular-nums ${remaining < 0 ? 'text-red-700' : 'text-teal-700'}`}>
                {formatINR(remaining)}
              </p>
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="border border-slate-200 bg-white rounded-lg p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">Expense Description</label>
              <input
                type="text"
                required
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Highway Toll / Hotel Stay"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Cab Fare">Cab Fare</option>
                <option value="Lodging">Lodging</option>
                <option value="Meals">Meals</option>
                <option value="Tolls & Parking">Tolls &amp; Parking</option>
                <option value="Misc">Misc</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR ₹)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="450.00"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Log Expense</span>
            </button>
          </form>

          <div className="border border-slate-200 bg-white rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Description</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 px-4 text-center text-slate-500">
                      No expenses logged for this trip yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">{exp.expenseDate}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{exp.title}</td>
                      <td className="py-3 px-4 text-slate-600">{exp.category}</td>
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-900 tabular-nums">
                        {formatINR(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteExpense(exp.id)}
                          aria-label="Delete expense"
                          className="p-1.5 text-slate-400 hover:text-red-700 rounded-md"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
