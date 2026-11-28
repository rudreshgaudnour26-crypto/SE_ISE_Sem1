import { useCallback, useEffect, useState } from 'react';
import { AppShell, type ActiveNav } from './components/AppShell.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { TripModal } from './components/TripModal.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CabBookingsPage } from './pages/CabBookingsPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { ReportsAuditPage } from './pages/ReportsAuditPage.tsx';
import { TripDetailPage } from './pages/TripDetailPage.tsx';
import { apiRequest } from './services/apiClient.ts';
import type { Booking, CabSlot, DashboardSummary, Trip } from './types/index.ts';

function isLoginRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/login';
}

function Workspace() {
  const { user } = useAuth();
  const [showLoginPage, setShowLoginPage] = useState<boolean>(() => isLoginRoute());
  const [activeNav, setActiveNav] = useState<ActiveNav>('dashboard');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);

  const [trips, setTrips] = useState<Trip[]>([]);
  const [slots, setSlots] = useState<CabSlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const [showTripModal, setShowTripModal] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [bookingModalContext, setBookingModalContext] = useState<{
    open: boolean;
    tripId?: string;
    slotId?: string;
  }>({ open: false });

  useEffect(() => {
    const onPopState = () => {
      setShowLoginPage(isLoginRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToLogin = useCallback(() => {
    if (window.location.pathname !== '/login') {
      window.history.pushState({}, '', '/login');
    }
    setShowLoginPage(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToHome = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    setShowLoginPage(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [tripsRes, slotsRes, bookingsRes, summaryRes] = await Promise.all([
        apiRequest<Trip[]>('/trips'),
        apiRequest<CabSlot[]>('/cab-slots'),
        apiRequest<Booking[]>('/bookings'),
        apiRequest<DashboardSummary>('/reports/summary'),
      ]);
      setTrips(tripsRes.data);
      setSlots(slotsRes.data);
      setBookings(bookingsRes.data);
      setSummary(summaryRes.data);
    } catch {
      // Errors handled inside individual detail actions
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  if (!user) {
    return showLoginPage ? (
      <AuthPage onBackToHome={navigateToHome} />
    ) : (
      <LandingPage onNavigateToLogin={navigateToLogin} />
    );
  }

  const breadcrumb =
    activeNav === 'dashboard'
      ? selectedTripId
        ? 'Trips Dashboard / Trip Workspace'
        : 'Trips Dashboard / Overview'
      : activeNav === 'bookings'
        ? 'Cab Bookings / Fleet & Reservations'
        : activeNav === 'reports'
          ? 'Reports & Audit / Activity Ledger'
          : 'Account / Profile Preferences';

  const primaryAction =
    activeNav === 'bookings'
      ? {
          label: 'Book Cab Slot',
          onClick: () => setBookingModalContext({ open: true }),
        }
      : {
          label: 'New Trip',
          onClick: () => {
            setEditingTrip(null);
            setShowTripModal(true);
          },
        };

  return (
    <AppShell
      activeNav={activeNav}
      breadcrumb={breadcrumb}
      primaryAction={primaryAction}
      onNavigate={(nav) => {
        setActiveNav(nav);
        if (nav !== 'dashboard') {
          setSelectedTripId(null);
        }
      }}
    >
      {activeNav === 'dashboard' ? (
        selectedTripId ? (
          <TripDetailPage
            tripId={selectedTripId}
            slots={slots}
            onBack={() => setSelectedTripId(null)}
            onEditTrip={(trip) => {
              setEditingTrip(trip);
              setShowTripModal(true);
            }}
            onBookCabForTrip={(tripId) => setBookingModalContext({ open: true, tripId })}
            onDataChanged={() => {
              void loadWorkspaceData();
            }}
          />
        ) : (
          <DashboardPage
            trips={trips}
            summary={summary}
            loading={loading}
            onSelectTrip={(id) => setSelectedTripId(id)}
            onCreateTrip={() => {
              setEditingTrip(null);
              setShowTripModal(true);
            }}
            onQuickBook={(tripId) => setBookingModalContext({ open: true, tripId })}
          />
        )
      ) : null}

      {activeNav === 'bookings' ? (
        <CabBookingsPage
          slots={slots}
          bookings={bookings}
          onBookSlot={(slotId) => setBookingModalContext({ open: true, slotId })}
          onRefresh={loadWorkspaceData}
        />
      ) : null}

      {activeNav === 'reports' ? <ReportsAuditPage /> : null}

      {activeNav === 'profile' ? (
        <ProfilePage trips={trips} bookings={bookings} slots={slots} />
      ) : null}

      {showTripModal ? (
        <TripModal
          initialTrip={editingTrip}
          onClose={() => {
            setShowTripModal(false);
            setEditingTrip(null);
          }}
          onSaved={(saved) => {
            setShowTripModal(false);
            setEditingTrip(null);
            setSelectedTripId(saved.id);
            setActiveNav('dashboard');
            void loadWorkspaceData();
          }}
        />
      ) : null}

      {bookingModalContext.open ? (
        <BookingModal
          trips={trips}
          slots={slots}
          defaultTripId={bookingModalContext.tripId}
          defaultSlotId={bookingModalContext.slotId}
          onClose={() => setBookingModalContext({ open: false })}
          onBooked={() => {
            setBookingModalContext({ open: false });
            void loadWorkspaceData();
          }}
        />
      ) : null}
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Workspace />
    </AuthProvider>
  );
}
