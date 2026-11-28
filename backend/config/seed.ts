import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { getDatabase } from './database.ts';
import { cabSlotModel } from '../models/cabSlotModel.ts';
import { tripModel } from '../models/tripModel.ts';
import { userModel } from '../models/userModel.ts';
import { bookingModel } from '../models/bookingModel.ts';
import { itineraryModel } from '../models/itineraryModel.ts';
import { expenseModel } from '../models/expenseModel.ts';
import { auditLogModel } from '../models/auditLogModel.ts';

export function seedDatabase(): void {
  const db = getDatabase();
  const now = new Date().toISOString();

  // 1. Seed Cab Slots if empty
  if (cabSlotModel.countAll() === 0) {
    const slots = [
      {
        id: 'slot-sedan-01',
        slotCode: 'SLOT-S01',
        vehicleName: 'Honda City ZX Sedan',
        vehicleTier: 'Executive Sedan' as const,
        driverName: 'Vikram Nair',
        routeZone: 'Airport Express — Downtown',
        departureWindow: '06:30 – 09:30',
        capacity: 4,
        availableSeats: 3,
        baseFare: 1450,
        createdAt: now,
      },
      {
        id: 'slot-shuttle-02',
        slotCode: 'SLOT-A02',
        vehicleName: 'Toyota HiAce Airport Shuttle',
        vehicleTier: 'Airport Shuttle' as const,
        driverName: 'Ramesh Kulkarni',
        routeZone: 'International Terminal — Tech Park',
        departureWindow: '08:00 – 11:30',
        capacity: 8,
        availableSeats: 6,
        baseFare: 650,
        createdAt: now,
      },
      {
        id: 'slot-suv-03',
        slotCode: 'SLOT-X03',
        vehicleName: 'Toyota Innova Hycross SUV',
        vehicleTier: 'SUV Cruiser' as const,
        driverName: 'Suresh Menon',
        routeZone: 'Intercity Highway Corridor',
        departureWindow: '10:00 – 15:00',
        capacity: 6,
        availableSeats: 5,
        baseFare: 2800,
        createdAt: now,
      },
      {
        id: 'slot-hatch-04',
        slotCode: 'SLOT-C04',
        vehicleName: 'Hyundai i20 Urban Hatch',
        vehicleTier: 'Compact Hatch' as const,
        driverName: 'Deepak Joshi',
        routeZone: 'Central Business District',
        departureWindow: '13:00 – 17:00',
        capacity: 3,
        availableSeats: 3,
        baseFare: 850,
        createdAt: now,
      },
      {
        id: 'slot-sedan-05',
        slotCode: 'SLOT-S05',
        vehicleName: 'Skoda Octavia Executive',
        vehicleTier: 'Executive Sedan' as const,
        driverName: 'Anil Deshmukh',
        routeZone: 'Coastal Highway & Resort Zone',
        departureWindow: '17:30 – 21:30',
        capacity: 4,
        availableSeats: 4,
        baseFare: 1950,
        createdAt: now,
      },
    ];

    for (const slot of slots) {
      cabSlotModel.create(slot);
    }
  }

  // 2. Seed Demo Traveler Workspace (accessed via POST /api/auth/demo-session)
  const demoEmail = 'traveler.demo@triproute.local';
  const existingDemo = userModel.findByEmailWithSecret(demoEmail);
  if (!existingDemo) {
    const demoUser = userModel.create({
      id: 'user-demo-traveler',
      email: demoEmail,
      displayName: 'Aarav Sharma',
      phone: '+91 98201 44510',
      preferredTier: 'Executive Sedan',
      role: 'traveler',
      passwordHash: '!demo-session-only',
      isDemo: true,
      createdAt: now,
    });

    const trips = [
      {
        id: 'trip-ongoing-01',
        userId: demoUser.id,
        tripCode: 'TRP-2026-104A',
        title: 'Pune Engineering Summit',
        origin: 'Mumbai',
        destination: 'Pune',
        startDate: '2026-11-24',
        endDate: '2026-11-26',
        status: 'ongoing' as const,
        budgetLimit: 18500,
        notes: 'Two-day architecture review and university partner visit near Baner.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'trip-upcoming-02',
        userId: demoUser.id,
        tripCode: 'TRP-2026-208B',
        title: 'Bengaluru Tech Park Sprint',
        origin: 'Mumbai',
        destination: 'Bengaluru',
        startDate: '2026-12-08',
        endDate: '2026-12-11',
        status: 'upcoming' as const,
        budgetLimit: 28000,
        notes: 'Airport transfer plus daily shuttle between Whitefield and Indiranagar.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'trip-upcoming-03',
        userId: demoUser.id,
        tripCode: 'TRP-2026-312C',
        title: 'Jaipur Heritage Weekend',
        origin: 'Delhi',
        destination: 'Jaipur',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
        status: 'upcoming' as const,
        budgetLimit: 22000,
        notes: 'Intercity SUV cruiser booked for Amber Fort and Johari Bazaar loop.',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'trip-past-04',
        userId: demoUser.id,
        tripCode: 'TRP-2026-081P',
        title: 'Goa Coastal Retreat',
        origin: 'Mumbai',
        destination: 'Panaji',
        startDate: '2026-10-12',
        endDate: '2026-10-15',
        status: 'past' as const,
        budgetLimit: 24500,
        notes: 'Completed autumn retreat with coastal sedan transfers.',
        createdAt: now,
        updatedAt: now,
      },
    ];

    for (const trip of trips) {
      tripModel.create(trip);
    }

    bookingModel.create({
      id: 'bkg-01',
      bookingCode: 'CAB-2026-881A',
      tripId: 'trip-ongoing-01',
      userId: demoUser.id,
      cabSlotId: 'slot-sedan-01',
      pickupLocation: 'Dadar East Terminal',
      dropoffLocation: 'Baner Tech Plaza, Pune',
      pickupTime: '2026-11-24 07:15',
      seatsReserved: 1,
      fareAmount: 1450,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      cancellationReason: '',
      refundAmount: 0,
      createdAt: now,
      updatedAt: now,
    });

    bookingModel.create({
      id: 'bkg-02',
      bookingCode: 'CAB-2026-892B',
      tripId: 'trip-upcoming-02',
      userId: demoUser.id,
      cabSlotId: 'slot-shuttle-02',
      pickupLocation: 'Kempegowda Terminal 2',
      dropoffLocation: 'Whitefield Campus Gate 3',
      pickupTime: '2026-12-08 09:00',
      seatsReserved: 2,
      fareAmount: 1300,
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      cancellationReason: '',
      refundAmount: 0,
      createdAt: now,
      updatedAt: now,
    });

    bookingModel.create({
      id: 'bkg-03',
      bookingCode: 'CAB-2026-740P',
      tripId: 'trip-past-04',
      userId: demoUser.id,
      cabSlotId: 'slot-sedan-05',
      pickupLocation: 'Mopa Airport Arrival Bay',
      dropoffLocation: 'Fontainhas Boutique Stay',
      pickupTime: '2026-10-12 18:00',
      seatsReserved: 1,
      fareAmount: 1950,
      paymentStatus: 'paid',
      bookingStatus: 'completed',
      cancellationReason: '',
      refundAmount: 0,
      createdAt: now,
      updatedAt: now,
    });

    const itineraryItems = [
      {
        id: 'itin-01',
        tripId: 'trip-ongoing-01',
        userId: demoUser.id,
        dayNumber: 1,
        title: 'Board morning express sedan to Pune',
        scheduledTime: '07:15',
        location: 'Dadar East Terminal',
        category: 'transit' as const,
        isCompleted: true,
        notes: 'Driver Vikram Nair confirmed plate MH-12-TR-4410',
        createdAt: now,
      },
      {
        id: 'itin-02',
        tripId: 'trip-ongoing-01',
        userId: demoUser.id,
        dayNumber: 1,
        title: 'Check in at Courtyard Baner and prep slide deck',
        scheduledTime: '11:30',
        location: 'Baner Road',
        category: 'lodging' as const,
        isCompleted: true,
        notes: 'Confirm conference room HDMI adapter',
        createdAt: now,
      },
      {
        id: 'itin-03',
        tripId: 'trip-ongoing-01',
        userId: demoUser.id,
        dayNumber: 2,
        title: 'Collect return toll receipt and expense invoice',
        scheduledTime: '17:00',
        location: 'Expressway Toll Plaza',
        category: 'checklist' as const,
        isCompleted: false,
        notes: 'Needed for semester reimbursement',
        createdAt: now,
      },
      {
        id: 'itin-04',
        tripId: 'trip-upcoming-02',
        userId: demoUser.id,
        dayNumber: 1,
        title: 'Verify flight boarding pass and airport shuttle slot',
        scheduledTime: '06:00',
        location: 'Mumbai Terminal 2',
        category: 'checklist' as const,
        isCompleted: false,
        notes: 'Carry college ID badge',
        createdAt: now,
      },
    ];

    for (const item of itineraryItems) {
      itineraryModel.create(item);
    }

    const expenses = [
      {
        id: 'exp-01',
        tripId: 'trip-ongoing-01',
        userId: demoUser.id,
        title: 'Cab Booking CAB-2026-881A (Honda City ZX Sedan)',
        category: 'Cab Fare' as const,
        amount: 1450,
        expenseDate: '2026-11-24',
        notes: 'Dadar East Terminal to Baner Tech Plaza, Pune',
        createdAt: now,
      },
      {
        id: 'exp-02',
        tripId: 'trip-ongoing-01',
        userId: demoUser.id,
        title: 'Courtyard Baner 2-Night Stay',
        category: 'Lodging' as const,
        amount: 9600,
        expenseDate: '2026-11-24',
        notes: 'Academic partner rate',
        createdAt: now,
      },
      {
        id: 'exp-03',
        tripId: 'trip-ongoing-01',
        userId: demoUser.id,
        title: 'Team Lunch and Coffee',
        category: 'Meals' as const,
        amount: 1850,
        expenseDate: '2026-11-24',
        notes: 'Balewadi High Street',
        createdAt: now,
      },
      {
        id: 'exp-04',
        tripId: 'trip-upcoming-02',
        userId: demoUser.id,
        title: 'Cab Booking CAB-2026-892B (Toyota HiAce Shuttle)',
        category: 'Cab Fare' as const,
        amount: 1300,
        expenseDate: '2026-11-25',
        notes: '2 seats reserved for airport transfer',
        createdAt: now,
      },
      {
        id: 'exp-05',
        tripId: 'trip-past-04',
        userId: demoUser.id,
        title: 'Cab Booking CAB-2026-740P (Skoda Octavia)',
        category: 'Cab Fare' as const,
        amount: 1950,
        expenseDate: '2026-10-12',
        notes: 'Airport transfer',
        createdAt: now,
      },
      {
        id: 'exp-06',
        tripId: 'trip-past-04',
        userId: demoUser.id,
        title: 'Fontainhas Heritage Hotel (3 Nights)',
        category: 'Lodging' as const,
        amount: 14200,
        expenseDate: '2026-10-12',
        notes: 'Paid at checkout',
        createdAt: now,
      },
    ];

    for (const exp of expenses) {
      expenseModel.create(exp);
    }

    auditLogModel.record({
      id: crypto.randomUUID(),
      actorId: demoUser.id,
      actorEmail: demoUser.email,
      action: 'seed',
      entity: 'workspace',
      entityId: 'triproute-demo',
      summary: 'Initialized demo traveler trips, cab slots, itinerary checklists, and INR expense ledger',
      createdAt: now,
    });
  }

  void db;
}

const isMainModule =
  typeof process !== 'undefined' &&
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  seedDatabase();
  console.log('Database seeded successfully.');
}
