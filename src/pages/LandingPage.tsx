import { useState } from 'react';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';

interface LandingPageProps {
  onNavigateToLogin: () => void;
}

interface CapabilityTab {
  id: string;
  index: string;
  label: string;
  title: string;
  description: string;
  points: string[];
  image: string;
  imageAlt: string;
  specLabel: string;
  specValue: string;
}

const CAPABILITY_TABS: CapabilityTab[] = [
  {
    id: 'dispatch',
    index: '01',
    label: 'Slot Dispatch',
    title: 'Slot-controlled cab booking with live seat inventory',
    description:
      'Replace ad-hoc phone calls and spreadsheets with pre-configured fleet slots. Travelers select pickup points, reserve seats atomically, and reschedule without double-booking vehicles.',
    points: [
      'Atomic seat locking prevents overbooking during peak shift or travel windows',
      'Self-service rescheduling across active Sedan, SUV, Hatch, and Shuttle slots',
      'Automated 85% fare refund calculation and instant seat release on cancellation',
    ],
    image: '/src/assets/images/executive_car_dispatch_1795769360904.jpg',
    imageAlt: 'Uniformed corporate chauffeur waiting beside a silver executive sedan',
    specLabel: 'Reservation Control',
    specValue: 'Transactional seat lock & 85% auto-refund policy',
  },
  {
    id: 'trips',
    index: '02',
    label: 'Trip Coordination',
    title: 'Unified trip dashboard for upcoming, active, and past travel',
    description:
      'Every outstation visit, plant inspection, or airport transfer stays grouped under one trip workspace with origin-destination tracking, dates, and status filters.',
    points: [
      'Filter journeys across Upcoming, Ongoing, Completed, and Cancelled states',
      'Day-by-day itinerary schedules for transit, lodging, and operational checklists',
      'Direct one-click cab reservation linked automatically to the selected trip',
    ],
    image: '/src/assets/images/cab_suv_highway_1795600623224.jpg',
    imageAlt: 'Corporate SUV cruiser traveling on an intercity expressway bridge',
    specLabel: 'Journey Lifecycle',
    specValue: 'Origin, destination, date windows & checklist progress',
  },
  {
    id: 'billing',
    index: '03',
    label: 'INR Expense Ledger',
    title: 'Real-time Indian Rupee budgeting across cabs and field expenses',
    description:
      'Cab fares, tolls, parking, lodging, and meal logs aggregate automatically against each trip budget limit so coordinators catch overruns early.',
    points: [
      'All fleet fares, budgets, and refunds standardized in Indian Rupees (INR)',
      'Category breakdown across Cab Fare, Lodging, Meals, and Tolls & Parking',
      'Immediate remaining-balance calculation inside every trip expense tab',
    ],
    image: '/src/assets/images/cab_fleet_sedan_1795599416508.jpg',
    imageAlt: 'Executive silver sedan parked along a city avenue',
    specLabel: 'Billing Currency',
    specValue: 'Indian Rupee (INR ₹) formatting & budget threshold alerts',
  },
  {
    id: 'audit',
    index: '04',
    label: 'Audit & CSV Reports',
    title: 'Actor-attributed audit trail and spreadsheet-ready CSV exports',
    description:
      'Every trip creation, cab reschedule, cancellation, and expense update records the authenticated user email and timestamp for transparent compliance review.',
    points: [
      'Paginated audit ledger attributing every mutation to the acting user account',
      'Formula-sanitized CSV trip summary downloads for finance reconciliation',
      'Role separation between Traveler workspaces and Coordinator Admin fleet controls',
    ],
    image: '/src/assets/images/cab_airport_shuttle_1795600622552.jpg',
    imageAlt: 'Corporate airport shuttle parked outside a modern arrival terminal',
    specLabel: 'Governance',
    specValue: 'Authenticated actor audit logs & one-click CSV export',
  },
];

const FLEET_USE_CASES = [
  {
    tier: 'Executive Sedan',
    useCase: 'Client Visits & Leadership Transfers',
    capacity: 'Up to 4 passengers',
    startingFare: 'From ₹1,450 / seat',
    detail:
      'Dedicated city and business-park sedans for visiting auditors, plant directors, and scheduled client meetings.',
    image: '/src/assets/images/cab_fleet_sedan_1795599416508.jpg',
    imageAlt: 'Executive Sedan fleet vehicle',
  },
  {
    tier: 'SUV Cruiser',
    useCase: 'Intercity Plant & Highway Corridors',
    capacity: 'Up to 6 passengers',
    startingFare: 'From ₹2,200 / seat',
    detail:
      'High-comfort highway SUVs suited for cross-city factory travel, multi-engineer site teams, and luggage capacity.',
    image: '/src/assets/images/cab_suv_highway_1795600623224.jpg',
    imageAlt: 'SUV Cruiser highway transport',
  },
  {
    tier: 'Airport Shuttle',
    useCase: 'Scheduled Terminal Pickups & Drops',
    capacity: 'Up to 8 passengers',
    startingFare: 'From ₹1,100 / seat',
    detail:
      'Coordinated morning and late-night airport loops aligned with arrival windows and shared group itineraries.',
    image: '/src/assets/images/cab_airport_shuttle_1795600622552.jpg',
    imageAlt: 'Airport Shuttle terminal vehicle',
  },
  {
    tier: 'Compact Hatch',
    useCase: 'Local Errands & Intra-City Commutes',
    capacity: 'Up to 4 passengers',
    startingFare: 'From ₹950 / seat',
    detail:
      'Cost-efficient point-to-point cabs for local supplier runs, city office shuttles, and single-day field visits.',
    image: '/src/assets/images/executive_car_dispatch_1795769360904.jpg',
    imageAlt: 'Compact city dispatch vehicle',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Create Trip & Budget',
    description:
      'Set origin, destination, travel dates, and an INR budget limit from the Trip Dashboard.',
  },
  {
    step: '02',
    title: 'Book Verified Cab Slot',
    description:
      'Pick a departure window across Sedan, SUV, Shuttle, or Hatch tiers with live seat availability.',
  },
  {
    step: '03',
    title: 'Track Stops & Expenses',
    description:
      'Manage day-wise checklist items and log cab fares, tolls, meals, and lodging in one place.',
  },
  {
    step: '04',
    title: 'Audit & Export CSV',
    description:
      'Review actor-attributed mutation logs and download reconciled trip summaries for finance.',
  },
];

const FAQ_ITEMS = [
  {
    question: 'How does TripRoute prevent double-booking on corporate cab slots?',
    answer:
      'Every cab slot carries an explicit seat capacity. When a booking is submitted, the backend verifies available seats inside an atomic database transaction before decrementing capacity and issuing a booking code.',
  },
  {
    question: 'What happens when a traveler reschedules or cancels a cab booking?',
    answer:
      'Rescheduling moves the reservation to another active slot with open seats while restoring seats on the previous vehicle. Cancelling releases the reserved seats back to the fleet and automatically records an 85% INR refund.',
  },
  {
    question: 'Do travelers and transport coordinators have different permissions?',
    answer:
      'Yes. Travelers manage their own trips, cab bookings, itineraries, and expenses, while Coordinator Admin accounts can also add new fleet slots and oversee workspace audit trails.',
  },
  {
    question: 'Can I explore the system immediately after clicking Login?',
    answer:
      'Yes. Clicking Login takes you to the authentication page where you can sign in, register a new account, or enter the seeded Demo Traveler workspace with sample Indian business trips.',
  },
];

export function LandingPage({ onNavigateToLogin }: LandingPageProps) {
  const [activeTabId, setActiveTabId] = useState<string>(CAPABILITY_TABS[0].id);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  const activeTab =
    CAPABILITY_TABS.find((item) => item.id === activeTabId) ?? CAPABILITY_TABS[0];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-white border-b border-slate-200">
        <div className="w-full h-full px-2 flex items-center justify-between gap-8">
          {/* Zone 1: Single clean wordmark */}
          <a
            href="#top"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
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
            <span>TripRoute</span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Landing Navigation">
            <a href="#solutions" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Solutions
            </a>
            <a href="#fleet" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Fleet Tiers
            </a>
            <a href="#workflow" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#faq" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          {/* Zone 3: Single primary Login action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onNavigateToLogin}
              className="px-5 py-2 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
            >
              Login
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-slate-200 bg-slate-50/70">
          <div className="w-full px-2 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-teal-800">
                Corporate Car Rentals · Manufacturing &amp; Enterprise Mobility
              </p>

              <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] text-balance max-w-xl">
                Centralized corporate cab booking and trip control.
              </h1>

              <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
                Built for plant operations, campus transfers, visiting engineers, and business travel. Replace fragmented phone dispatches and spreadsheets with slot-verified cab bookings, itinerary checklists, and audited INR expense tracking.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onNavigateToLogin}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Login to Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#solutions"
                  className="px-5 py-3 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Platform
                </a>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                <span>Intracity &amp; Intercity Rentals</span>
                <span aria-hidden="true">·</span>
                <span>Airport Transfers</span>
                <span aria-hidden="true">·</span>
                <span>INR (₹) Trip Reconciliation</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                <img
                  src="/src/assets/images/corporate_campus_fleet_1795769359380.jpg"
                  alt="Corporate sedan and utility vehicles waiting outside a modern business campus portico"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6">
                  <p className="text-xs font-medium text-teal-300">
                    Unified Fleet &amp; Trip Operations
                  </p>
                  <p className="mt-1 text-sm text-white max-w-md">
                    Coordinated campus arrivals, verified driver assignments, and real-time seat allocation across every corporate route.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Column Operational Metrics Strip */}
        <section className="border-b border-slate-200 bg-white">
          <div className="w-full px-2 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="py-7 sm:px-6 first:pl-0">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                4 Tiers
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Compact Hatch, Sedan, SUV &amp; Airport Shuttle
              </p>
            </div>
            <div className="py-7 pl-4 sm:px-6">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                85% Refund
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Automatic fare refund &amp; instant seat release
              </p>
            </div>
            <div className="py-7 sm:px-6">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                INR (₹)
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Single-currency cab fares &amp; trip expense budgets
              </p>
            </div>
            <div className="py-7 pl-4 sm:px-6 last:pr-0">
              <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900">
                100% Audited
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Actor-attributed logs and CSV trip summaries
              </p>
            </div>
          </div>
        </section>

        {/* Solutions & Platform Capabilities (Interactive Module Tabs) */}
        <section id="solutions" className="py-16 lg:py-20 border-b border-slate-200 bg-white">
          <div className="w-full px-2">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-teal-800">
                Platform Capabilities
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                One structured layer for corporate bookings, trips, and billing.
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600">
                Designed around practical manufacturing and enterprise travel needs without bloated menus or manual follow-ups.
              </p>
            </div>

            {/* Interactive Capability Selector */}
            <div className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-4" role="tablist" aria-label="Platform Capabilities">
              {CAPABILITY_TABS.map((tab) => {
                const active = tab.id === activeTab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTabId(tab.id)}
                    className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {tab.index}. {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Active Capability Panel */}
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-between border border-slate-200 bg-slate-50/60 rounded-lg p-6 sm:p-8">
                <div>
                  <p className="text-xs font-mono font-semibold text-teal-800">
                    Module {activeTab.index}
                  </p>
                  <h3 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900">
                    {activeTab.title}
                  </h3>
                  <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                    {activeTab.description}
                  </p>

                  <ul className="mt-6 space-y-3">
                    {activeTab.points.map((point) => (
                      <li key={point} className="flex items-start gap-3 text-sm text-slate-700">
                        <Check className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">{activeTab.specLabel}</p>
                    <p className="text-sm font-medium text-slate-900">{activeTab.specValue}</p>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateToLogin}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 hover:text-teal-900 hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Open in Portal</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="h-full min-h-[280px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                  <img
                    src={activeTab.image}
                    alt={activeTab.imageAlt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Corporate Fleet Tiers & Use Cases */}
        <section id="fleet" className="py-16 lg:py-20 border-b border-slate-200 bg-slate-50/70">
          <div className="w-full px-2">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-wide text-teal-800">
                  Fleet &amp; Travel Categories
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Vehicles matched to every corporate travel corridor.
                </h2>
              </div>
              <button
                type="button"
                onClick={onNavigateToLogin}
                className="px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                View Live Slot Capacity
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              {FLEET_USE_CASES.map((fleet) => (
                <article
                  key={fleet.tier}
                  className="border border-slate-200 bg-white rounded-lg overflow-hidden flex flex-col sm:flex-row"
                >
                  <div className="sm:w-48 h-48 sm:h-auto shrink-0 bg-slate-200">
                    <img
                      src={fleet.image}
                      alt={fleet.imageAlt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="p-6 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-teal-800">{fleet.tier}</span>
                        <span aria-hidden="true">·</span>
                        <span>{fleet.capacity}</span>
                      </div>
                      <h3 className="mt-1.5 text-lg font-semibold text-slate-900">
                        {fleet.useCase}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {fleet.detail}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums font-semibold text-slate-900">
                        {fleet.startingFare}
                      </span>
                      <button
                        type="button"
                        onClick={onNavigateToLogin}
                        className="font-medium text-teal-800 hover:underline whitespace-nowrap"
                      >
                        Reserve Slot
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Operational Workflow */}
        <section id="workflow" className="py-16 lg:py-20 border-b border-slate-200 bg-white">
          <div className="w-full px-2">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-teal-800">
                How It Works
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                From trip request to audited finance report in four steps.
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white">
              {WORKFLOW_STEPS.map((item) => (
                <div key={item.step} className="p-6">
                  <p className="text-xs font-mono font-semibold text-teal-800 tabular-nums">
                    Step {item.step}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Practical Corporate Operations FAQ */}
        <section id="faq" className="py-16 lg:py-20 border-b border-slate-200 bg-slate-50/70">
          <div className="w-full px-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-teal-800">
                Operations &amp; Policy FAQ
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Frequently asked questions
              </h2>
            </div>

            <div className="mt-10 border border-slate-200 bg-white rounded-lg divide-y divide-slate-200">
              {FAQ_ITEMS.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div key={faq.question}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                    >
                      <span className="text-sm sm:text-base font-medium text-slate-900">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen ? (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Conversion CTA Block */}
        <section className="bg-slate-900 text-white py-14 lg:py-16">
          <div className="w-full px-2 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Ready to manage corporate cab bookings and trip expenses in one place?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-300">
                Sign in with your traveler or coordinator account, or open the seeded demo workspace directly from the login portal.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onNavigateToLogin}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-slate-900 bg-white rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Go to Login Page</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="w-full px-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-slate-800">TripRoute</span>
            <span aria-hidden="true">·</span>
            <span>© 2026 Corporate Cab &amp; Trip Management Portal</span>
            <span aria-hidden="true">·</span>
            <span>Billing Currency: INR (₹)</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#solutions" className="text-slate-600 hover:text-slate-900 hover:underline">
              Solutions
            </a>
            <a href="#fleet" className="text-slate-600 hover:text-slate-900 hover:underline">
              Fleet Tiers
            </a>
            <a href="#workflow" className="text-slate-600 hover:text-slate-900 hover:underline">
              Workflow
            </a>
            <button
              type="button"
              onClick={onNavigateToLogin}
              className="font-medium text-teal-800 hover:underline"
            >
              Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
