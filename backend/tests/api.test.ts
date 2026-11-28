import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createBackendApp } from '../app.ts';
import { createDatabase, setDatabaseForTesting } from '../config/database.ts';
import { seedDatabase } from '../config/seed.ts';

let baseUrl = '';
let server: ReturnType<ReturnType<typeof createBackendApp>['listen']>;

async function request(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; json: any; text: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, json, text };
}

describe('TripRoute API Integration Tests (Normal, Edge & Failure Modes)', () => {
  let aliceToken = '';
  let bobToken = '';
  let createdTripId = '';
  let createdBookingId = '';

  before(async () => {
    const testDb = createDatabase(':memory:');
    setDatabaseForTesting(testDb);
    seedDatabase();

    const app = createBackendApp({ skipSeed: true });
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('FAIL-01: rejects unauthenticated access to protected trip routes', async () => {
    const res = await request('/trips');
    assert.equal(res.status, 401);
    assert.equal(res.json.success, false);
  });

  it('NORM-01: registers a new traveler with scrypt password hashing and returns Bearer token', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: 'alice@example.com',
        password: 'StrongPassword123',
        displayName: 'Alice Verma',
        phone: '+91 98000 11223',
        preferredTier: 'Executive Sedan',
      },
    });
    assert.equal(res.status, 201);
    assert.equal(res.json.success, true);
    assert.ok(res.json.data.accessToken);
    assert.equal(res.json.data.user.passwordHash, undefined);
    aliceToken = res.json.data.accessToken;
  });

  it('EDGE-01: rejects duplicate email registration with 409 Conflict', async () => {
    const res = await request('/auth/register', {
      method: 'POST',
      body: {
        email: 'alice@example.com',
        password: 'StrongPassword123',
        displayName: 'Alice Duplicate',
      },
    });
    assert.equal(res.status, 409);
  });

  it('FAIL-02: rejects trip creation when endDate is earlier than startDate', async () => {
    const res = await request('/trips', {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'Invalid Date Trip',
        origin: 'Mumbai',
        destination: 'Surat',
        startDate: '2026-12-15',
        endDate: '2026-12-10',
        budgetLimit: 300,
      },
    });
    assert.equal(res.status, 400);
    assert.match(res.json.error.message, /end date/i);
  });

  it('NORM-02: creates a valid trip, adds itinerary item & expense, and aggregates budget', async () => {
    const tripRes = await request('/trips', {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'Hyderabad Architecture Conference',
        origin: 'Mumbai',
        destination: 'Hyderabad',
        startDate: '2026-12-10',
        endDate: '2026-12-12',
        status: 'upcoming',
        budgetLimit: 250,
        notes: 'Speaker travel',
      },
    });
    assert.equal(tripRes.status, 201);
    createdTripId = tripRes.json.data.id;

    const itinRes = await request(`/trips/${createdTripId}/itinerary`, {
      method: 'POST',
      token: aliceToken,
      body: {
        dayNumber: 1,
        title: 'Pickup boarding pass',
        scheduledTime: '06:00',
        location: 'Home',
        category: 'checklist',
      },
    });
    assert.equal(itinRes.status, 201);

    const toggleRes = await request(`/itinerary/${itinRes.json.data.id}`, {
      method: 'PATCH',
      token: aliceToken,
      body: { isCompleted: true },
    });
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.json.data.isCompleted, true);

    const expRes = await request(`/trips/${createdTripId}/expenses`, {
      method: 'POST',
      token: aliceToken,
      body: {
        title: 'Hotel Deposit',
        category: 'Lodging',
        amount: 120,
        expenseDate: '2026-12-10',
      },
    });
    assert.equal(expRes.status, 201);

    const detailRes = await request(`/trips/${createdTripId}`, { token: aliceToken });
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.json.data.totalSpent, 120);
    assert.equal(detailRes.json.data.checklistDone, 1);
  });

  it('NORM-03 & EDGE-02: books cab slot atomically, decrements seats, and blocks over-capacity booking', async () => {
    const slotsRes = await request('/cab-slots', { token: aliceToken });
    assert.equal(slotsRes.status, 200);
    const compactSlot = slotsRes.json.data.find((s: any) => s.slotCode === 'SLOT-C04');
    assert.ok(compactSlot);

    const bookRes = await request('/bookings', {
      method: 'POST',
      token: aliceToken,
      body: {
        tripId: createdTripId,
        cabSlotId: compactSlot.id,
        pickupLocation: 'Rajiv Gandhi Airport',
        dropoffLocation: 'HITEC City Convention',
        pickupTime: '2026-12-10 09:00',
        seatsReserved: 2,
      },
    });
    assert.equal(bookRes.status, 201);
    createdBookingId = bookRes.json.data.id;
    assert.equal(bookRes.json.data.fareAmount, compactSlot.baseFare * 2);

    const overBookRes = await request('/bookings', {
      method: 'POST',
      token: aliceToken,
      body: {
        tripId: createdTripId,
        cabSlotId: compactSlot.id,
        pickupLocation: 'Airport',
        dropoffLocation: 'Downtown',
        pickupTime: '2026-12-10 10:00',
        seatsReserved: 2,
      },
    });
    assert.equal(overBookRes.status, 409);
  });

  it('FAIL-03: prevents cross-user IDOR access to another traveler trip or booking', async () => {
    const bobRes = await request('/auth/register', {
      method: 'POST',
      body: {
        email: 'bob@example.com',
        password: 'AnotherPassword123',
        displayName: 'Bob Patel',
      },
    });
    assert.equal(bobRes.status, 201);
    bobToken = bobRes.json.data.accessToken;

    const idorTrip = await request(`/trips/${createdTripId}`, { token: bobToken });
    assert.equal(idorTrip.status, 403);

    const idorCancel = await request(`/bookings/${createdBookingId}/cancel`, {
      method: 'POST',
      token: bobToken,
      body: { reason: 'Unauthorized attempt' },
    });
    assert.equal(idorCancel.status, 403);
  });

  it('NORM-04 & EDGE-03: reschedules and cancels booking with 85% refund and blocks double-cancellation', async () => {
    const slotsRes = await request('/cab-slots', { token: aliceToken });
    const sedanSlot = slotsRes.json.data.find((s: any) => s.slotCode === 'SLOT-S05');

    const reschedRes = await request(`/bookings/${createdBookingId}/reschedule`, {
      method: 'PATCH',
      token: aliceToken,
      body: {
        cabSlotId: sedanSlot.id,
        pickupTime: '2026-12-10 18:30',
      },
    });
    assert.equal(reschedRes.status, 200);
    assert.equal(reschedRes.json.data.bookingStatus, 'rescheduled');

    const cancelRes = await request(`/bookings/${createdBookingId}/cancel`, {
      method: 'POST',
      token: aliceToken,
      body: { reason: 'Conference moved to virtual format' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.json.data.bookingStatus, 'cancelled');
    assert.equal(cancelRes.json.data.refundAmount, Math.round(sedanSlot.baseFare * 2 * 0.85 * 100) / 100);

    const doubleCancelRes = await request(`/bookings/${createdBookingId}/cancel`, {
      method: 'POST',
      token: aliceToken,
      body: { reason: 'Duplicate cancel' },
    });
    assert.equal(doubleCancelRes.status, 409);
  });

  it('NORM-05: exports CSV report and records real actor-attributed audit logs', async () => {
    const csvRes = await request('/reports/export.csv', { token: aliceToken });
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.text, /Hyderabad Architecture Conference/);

    const auditRes = await request('/audit-logs', { token: aliceToken });
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.json.data.length > 0);
    assert.ok(auditRes.json.data.every((entry: any) => entry.actorEmail === 'alice@example.com'));
  });

  it('NORM-06 & FAIL-04: uploads valid PNG avatar path, rejects spoofed file, and removes avatar', async () => {
    const badRes = await request('/auth/avatar', {
      method: 'POST',
      token: aliceToken,
      body: { imageDataUrl: 'data:image/png;base64,bm90LWEtcG5nLWZpbGU=' },
    });
    assert.equal(badRes.status, 400);

    // Minimal valid 1x1 transparent PNG
    const validPngDataUrl =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const uploadRes = await request('/auth/avatar', {
      method: 'POST',
      token: aliceToken,
      body: { imageDataUrl: validPngDataUrl },
    });
    assert.equal(uploadRes.status, 200);
    assert.match(uploadRes.json.data.avatarPath, /^\/uploads\/avatars\/.+\.png$/);

    const removeRes = await request('/auth/avatar', {
      method: 'DELETE',
      token: aliceToken,
    });
    assert.equal(removeRes.status, 200);
    assert.equal(removeRes.json.data.avatarPath, '');
  });
});
