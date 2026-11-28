export type UserRole = 'traveler' | 'coordinator' | 'admin';
export type TripStatus = 'upcoming' | 'ongoing' | 'past' | 'cancelled';
export type VehicleTier = 'Compact Hatch' | 'Executive Sedan' | 'SUV Cruiser' | 'Airport Shuttle';
export type BookingStatus = 'confirmed' | 'rescheduled' | 'completed' | 'cancelled';
export type ItineraryCategory = 'transit' | 'lodging' | 'activity' | 'checklist';
export type ExpenseCategory = 'Cab Fare' | 'Lodging' | 'Meals' | 'Tolls & Parking' | 'Misc';

export interface User {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  preferredTier: VehicleTier;
  avatarPath: string;
  role: UserRole;
  isDemo: boolean;
  createdAt: string;
}

export interface CabSlot {
  id: string;
  slotCode: string;
  vehicleName: string;
  vehicleTier: VehicleTier;
  driverName: string;
  routeZone: string;
  departureWindow: string;
  capacity: number;
  availableSeats: number;
  baseFare: number;
  status: 'active' | 'maintenance' | 'full';
}

export interface Trip {
  id: string;
  userId: string;
  tripCode: string;
  title: string;
  destination: string;
  origin: string;
  startDate: string;
  endDate: string;
  status: TripStatus;
  budgetLimit: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  totalSpent: number;
  bookingCount: number;
  checklistDone: number;
  checklistTotal: number;
}

export interface Booking {
  id: string;
  bookingCode: string;
  tripId: string;
  tripTitle?: string;
  userId: string;
  cabSlotId: string;
  slotCode?: string;
  vehicleName?: string;
  vehicleTier?: VehicleTier;
  driverName?: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupTime: string;
  seatsReserved: number;
  fareAmount: number;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  bookingStatus: BookingStatus;
  cancellationReason: string;
  refundAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ItineraryItem {
  id: string;
  tripId: string;
  dayNumber: number;
  title: string;
  scheduledTime: string;
  location: string;
  category: ItineraryCategory;
  isCompleted: boolean;
  notes: string;
}

export interface ExpenseItem {
  id: string;
  tripId: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
  notes: string;
}

export interface ExpenseSummary {
  totalSpent: number;
  budgetLimit: number;
  remaining: number;
  byCategory: Record<string, number>;
}

export interface DashboardSummary {
  tripsCount: number;
  upcomingTrips: number;
  ongoingTrips: number;
  pastTrips: number;
  activeBookings: number;
  availableCabSlots: number;
  totalBudget: number;
  totalSpent: number;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
