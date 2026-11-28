import { useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { apiRequest } from '../services/apiClient.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { VehicleTier } from '../types/index.ts';

type AuthMode = 'login' | 'register' | 'admin';

interface FleetSlide {
  src: string;
  alt: string;
  tier: string;
  caption: string;
}

const FLEET_SLIDES: FleetSlide[] = [
  {
    src: '/src/assets/images/cab_fleet_sedan_1795599416508.jpg',
    alt: 'Executive silver sedan parked along a city avenue',
    tier: 'Executive Sedan',
    caption: 'City business transfers and point-to-point campus commutes starting at ₹1,450.',
  },
  {
    src: '/src/assets/images/cab_suv_highway_1795600623224.jpg',
    alt: 'Executive SUV cruiser traveling on an intercity expressway bridge at dawn',
    tier: 'SUV Cruiser',
    caption: 'Intercity highway corridors with 6-seat capacity and verified trip tracking.',
  },
  {
    src: '/src/assets/images/cab_airport_shuttle_1795600622552.jpg',
    alt: 'Airport shuttle van parked outside a modern terminal arrival bay',
    tier: 'Airport Shuttle',
    caption: 'Scheduled terminal pickups aligned to your trip itinerary and expense ledger.',
  },
];

interface AuthPageProps {
  onBackToHome?: () => void;
}

export function AuthPage({ onBackToHome }: AuthPageProps) {
  const { login, register, bootstrapAdmin, enterDemoWorkspace } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredTier, setPreferredTier] = useState<VehicleTier>('Executive Sedan');
  const [passcode, setPasscode] = useState('');
  const [adminClaimed, setAdminClaimed] = useState(true);
  const [requiresEnvPasscode, setRequiresEnvPasscode] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [slideIndex, setSlideIndex] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiRequest<{ adminClaimed: boolean; requiresEnvPasscode: boolean }>('/auth/bootstrap-status');
        setAdminClaimed(res.data.adminClaimed);
        setRequiresEnvPasscode(res.data.requiresEnvPasscode);
      } catch {
        // Ignore bootstrap status fetch failure
      }
    })();
  }, []);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (carouselPaused || prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % FLEET_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [carouselPaused]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else if (mode === 'register') {
        await register({ email, password, displayName, phone, preferredTier });
      } else {
        await bootstrapAdmin({ email, password, displayName, passcode });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setBusy(true);
    try {
      await enterDemoWorkspace();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo workspace');
    } finally {
      setBusy(false);
    }
  };

  const currentSlide = FLEET_SLIDES[slideIndex];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Left Brand & Fleet Carousel Column */}
        <section className="lg:w-1/2 bg-slate-900 text-white p-8 sm:p-12 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <svg
                width="26"
                height="26"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="28" height="28" rx="6" fill="#0F766E" />
                <path
                  d="M7 18.5L11.5 9.5H16.5L21 18.5M9.5 15.5H18.5"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="text-lg font-bold tracking-tight text-white">TripRoute</span>
            </div>

            <h1 className="mt-10 text-3xl sm:text-4xl font-bold tracking-tight text-balance leading-tight max-w-xl">
              Coordinated cab reservations, trip itineraries, and expense tracking.
            </h1>
            <p className="mt-4 text-base text-slate-300 max-w-lg leading-relaxed">
              Plan upcoming journeys, reserve verified fleet slots in Indian Rupees, track checklists, and export audited trip ledgers.
            </p>
          </div>

          {/* Interactive Fleet Carousel */}
          <div
            className="mt-8 max-w-xl"
            onMouseEnter={() => setCarouselPaused(true)}
            onMouseLeave={() => setCarouselPaused(false)}
          >
            <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-700 bg-slate-800">
              {FLEET_SLIDES.map((slide, idx) => (
                <img
                  key={slide.src}
                  src={slide.src}
                  alt={slide.alt}
                  referrerPolicy="no-referrer"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    idx === slideIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ))}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-teal-300">{currentSlide.tier}</p>
                  <p className="mt-0.5 text-sm text-white leading-snug">{currentSlide.caption}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label="Previous fleet vehicle"
                    onClick={() =>
                      setSlideIndex((prev) => (prev - 1 + FLEET_SLIDES.length) % FLEET_SLIDES.length)
                    }
                    className="p-2 rounded-md bg-slate-900/75 text-white border border-slate-600 hover:bg-slate-800 transition-colors"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next fleet vehicle"
                    onClick={() => setSlideIndex((prev) => (prev + 1) % FLEET_SLIDES.length)}
                    className="p-2 rounded-md bg-slate-900/75 text-white border border-slate-600 hover:bg-slate-800 transition-colors"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-2" role="tablist" aria-label="Fleet showcase slides">
                {FLEET_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.tier}
                    type="button"
                    role="tab"
                    aria-selected={idx === slideIndex}
                    aria-label={`Show ${slide.tier}`}
                    onClick={() => setSlideIndex(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIndex ? 'w-8 bg-teal-400' : 'w-3 bg-slate-600 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                0{slideIndex + 1} / 0{FLEET_SLIDES.length}
              </span>
            </div>
          </div>

          <p className="mt-8 text-xs text-slate-400">
            TripRoute Mobility Portal · Indian Rupee (INR) Billing &amp; Audited Fleet Operations
          </p>
        </section>

        {/* Right Authentication Form */}
        <section className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md space-y-4">
            {onBackToHome ? (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Back to Home</span>
              </button>
            ) : null}
            <div className="w-full bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
              {!adminClaimed || requiresEnvPasscode ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('admin');
                    setError('');
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                    mode === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Coordinator Claim
                </button>
              ) : null}
            </div>

            <h2 className="text-xl font-semibold text-slate-900">
              {mode === 'login'
                ? 'Sign in to your account'
                : mode === 'register'
                  ? 'Create a traveler account'
                  : 'Claim coordinator admin access'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {mode === 'admin'
                ? 'One-time setup to register the fleet coordinator account.'
                : 'Access your trip dashboard, cab reservations, and expense tracker.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode !== 'login' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
              ) : null}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                />
              </div>

              {mode === 'register' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Phone (Optional)</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Preferred Cab</label>
                    <select
                      value={preferredTier}
                      onChange={(e) => setPreferredTier(e.target.value as VehicleTier)}
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm bg-white focus:border-teal-700 focus:outline-none"
                    >
                      <option value="Executive Sedan">Executive Sedan</option>
                      <option value="Compact Hatch">Compact Hatch</option>
                      <option value="SUV Cruiser">SUV Cruiser</option>
                      <option value="Airport Shuttle">Airport Shuttle</option>
                    </select>
                  </div>
                </div>
              ) : null}

              {mode === 'admin' && requiresEnvPasscode ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Coordinator Passcode</label>
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
              ) : null}

              {error ? (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>
              ) : null}

              <button
                type="submit"
                disabled={busy}
                className="w-full px-4 py-2.5 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 disabled:opacity-60 transition-colors"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                      ? 'Create Traveler Account'
                      : 'Claim Coordinator Account'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <p className="text-xs text-slate-500 mb-3">
                Explore the seeded upcoming, ongoing, and past trips immediately using the sample traveler profile.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleDemo}
                className="w-full px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors"
              >
                Continue as Demo Traveler
              </button>
            </div>
            </div>
          </div>
        </section>
      </div>

      {/* Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white px-6 sm:px-12 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© 2026 TripRoute · Cab Booking &amp; Trip Management Portal</span>
          <span>Software Engineering Reengineering Assignment · Currency: INR (₹)</span>
        </div>
      </footer>
    </div>
  );
}
