import { useState, type ReactNode } from 'react';
import { CalendarDays, Car, FileSpreadsheet, LogOut, Menu, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export type ActiveNav = 'dashboard' | 'bookings' | 'reports' | 'profile';

interface AppShellProps {
  activeNav: ActiveNav;
  breadcrumb: string;
  onNavigate: (nav: ActiveNav) => void;
  primaryAction?: { label: string; onClick: () => void };
  children: ReactNode;
}

const NAV_ITEMS: { id: ActiveNav; label: string; icon: typeof CalendarDays }[] = [
  { id: 'dashboard', label: 'Trips Dashboard', icon: CalendarDays },
  { id: 'bookings', label: 'Cab Bookings', icon: Car },
  { id: 'reports', label: 'Reports & Audit', icon: FileSpreadsheet },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export function AppShell({ activeNav, breadcrumb, onNavigate, primaryAction, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (id: ActiveNav) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="h-16 flex items-center gap-2.5 px-6 border-b border-slate-200">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true" className="shrink-0">
            <rect width="28" height="28" rx="6" fill="#0F766E" />
            <path
              d="M7 18.5L11.5 9.5H16.5L21 18.5M9.5 15.5H18.5"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            TripRoute
          </span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            {user?.avatarPath ? (
              <img
                src={user.avatarPath}
                alt={user.displayName || 'Traveler profile'}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0"
              />
            ) : (
              <div className="h-9 w-9 rounded-full border border-slate-300 bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                {(user?.displayName || 'TR')
                  .trim()
                  .split(/\s+/)
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{user?.displayName}</p>
              <p className="text-xs text-slate-500 truncate">
                {user?.role === 'admin' ? 'Coordinator' : user?.isDemo ? 'Demo Traveler' : 'Traveler'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-2 sm:px-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-md"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="lg:hidden text-base font-bold text-slate-900 whitespace-nowrap shrink-0">
              TripRoute
            </span>
            <span className="hidden lg:inline text-sm text-slate-500 truncate">{breadcrumb}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {primaryAction ? (
              <button
                type="button"
                onClick={primaryAction.onClick}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                {primaryAction.label}
              </button>
            ) : null}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div className="lg:hidden border-b border-slate-200 bg-white px-2 sm:px-3 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-md ${
                    active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-md"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </button>
          </div>
        ) : null}

        <main className="flex-1 w-full py-8">{children}</main>

        {/* Professional SaaS Footer */}
        <footer className="border-t border-slate-200 bg-white mt-auto">
          <div className="w-full px-2 sm:px-3 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-slate-700">TripRoute</span>
              <span aria-hidden="true">·</span>
              <span>© 2026 Cab &amp; Trip Management System</span>
              <span aria-hidden="true">·</span>
              <span>All fares and budgets billed in INR (₹)</span>
            </div>

            <nav className="flex flex-wrap items-center gap-5" aria-label="Footer Navigation">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className="text-slate-600 hover:text-slate-900 hover:underline transition-colors whitespace-nowrap"
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
