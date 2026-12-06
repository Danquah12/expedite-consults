// Serverless Neon Postgres helper for Bazaar Delivery Hub (drivers & courier bookings).
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

const VALID_BOOKING_STATUSES = ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'];
const VALID_DRIVER_STATUSES = ['pending_approval', 'approved', 'suspended'];
const VALID_AVAILABILITIES = ['available', 'busy', 'offline'];
const VALID_VEHICLES = ['car', 'suv', 'van', 'truck', 'motorcycle'];
const VALID_PAYMENT_STATUSES = ['unpaid', 'paid_stripe', 'payout_authorized'];

function _getUrl() {
  return (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function isCourierDbConfigured() {
  return Boolean(_getUrl());
}

function _getSql() {
  if (!globalThis._bzrNeonSql) {
    const url = _getUrl();
    if (!url) throw new Error('DATABASE_URL is not configured.');
    globalThis._bzrNeonSql = neon(url);
  }
  return globalThis._bzrNeonSql;
}

async function ensureCourierTables() {
  const sql = _getSql();
  if (globalThis._bzrCourierSchemaReady) return sql;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_courier_drivers (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      email_lower TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      service_zip TEXT NOT NULL DEFAULT '',
      vehicle_type TEXT NOT NULL DEFAULT 'car',
      vehicle_details TEXT NOT NULL DEFAULT '',
      license_state TEXT NOT NULL DEFAULT '',
      insurance_provider TEXT NOT NULL DEFAULT '',
      consent_background BOOLEAN NOT NULL DEFAULT FALSE,
      consent_mvr BOOLEAN NOT NULL DEFAULT FALSE,
      consent_age BOOLEAN NOT NULL DEFAULT FALSE,
      consent_terms BOOLEAN NOT NULL DEFAULT FALSE,
      status TEXT NOT NULL DEFAULT 'pending_approval',
      availability TEXT NOT NULL DEFAULT 'offline',
      rating NUMERIC(3,2) NOT NULL DEFAULT 5.00,
      completed_deliveries INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_courier_bookings (
      booking_code TEXT PRIMARY KEY,
      store_name TEXT NOT NULL,
      pickup_address TEXT NOT NULL,
      pickup_zip TEXT NOT NULL DEFAULT '',
      items TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      delivery_zip TEXT NOT NULL DEFAULT '',
      preferred_time TEXT NOT NULL DEFAULT 'asap',
      special_instructions TEXT NOT NULL DEFAULT '',
      distance_miles NUMERIC(6,2) NOT NULL DEFAULT 0,
      route_summary TEXT NOT NULL DEFAULT '',
      delivery_fee NUMERIC(10,2) NOT NULL DEFAULT 8.99,
      status TEXT NOT NULL DEFAULT 'pending',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      stripe_session_id TEXT NOT NULL DEFAULT '',
      payout_authorized BOOLEAN NOT NULL DEFAULT FALSE,
      driver_id TEXT NULL,
      driver_name TEXT NOT NULL DEFAULT '',
      driver_phone TEXT NOT NULL DEFAULT '',
      driver_vehicle TEXT NOT NULL DEFAULT '',
      issue_note TEXT NOT NULL DEFAULT '',
      issue_reported_at TIMESTAMPTZ NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS order_number TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS pickup_phone TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS pickup_lat DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS pickup_lng DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS dropoff_lat DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS dropoff_lng DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS driver_lat DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS driver_lng DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS driver_heading DOUBLE PRECISION NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS driver_location_label TEXT NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS driver_updated_at TIMESTAMPTZ NULL`;
  await sql`ALTER TABLE bzr_courier_bookings ADD COLUMN IF NOT EXISTS eta_minutes INTEGER NULL`;

  await sql`
    CREATE TABLE IF NOT EXISTS bzr_courier_messages (
      id TEXT PRIMARY KEY,
      booking_code TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      sender_name TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_courier_bookings_status_created ON bzr_courier_bookings(status, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_courier_bookings_driver ON bzr_courier_bookings(driver_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_courier_bookings_email_lower ON bzr_courier_bookings(LOWER(customer_email))`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_courier_bookings_order_num ON bzr_courier_bookings(UPPER(order_number))`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_courier_bookings_stripe_sess ON bzr_courier_bookings(stripe_session_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_bzr_courier_messages_code_created ON bzr_courier_messages(UPPER(booking_code), created_at ASC)`;

  globalThis._bzrCourierSchemaReady = true;
  return sql;
}

function generateBookingCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return `BZR-DEL-${suffix}`;
}

function _initials(name) {
  const parts = String(name || 'DR').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function sanitizeDriver(r) {
  if (!r) return null;
  return {
    id: r.id,
    fullName: r.full_name || '',
    avatar: _initials(r.full_name),
    email: r.email || '',
    phone: r.phone || '',
    serviceZip: r.service_zip || '',
    vehicleType: r.vehicle_type || 'car',
    vehicleDetails: r.vehicle_details || '',
    licenseState: r.license_state || '',
    insuranceProvider: r.insurance_provider || '',
    consentBackground: Boolean(r.consent_background),
    consentMvr: Boolean(r.consent_mvr),
    consentAge: Boolean(r.consent_age),
    consentTerms: Boolean(r.consent_terms),
    status: r.status || 'pending_approval',
    availability: r.availability || 'offline',
    rating: Number(r.rating || 5),
    completedDeliveries: Number(r.completed_deliveries || 0),
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null
  };
}

function sanitizeBooking(r) {
  if (!r) return null;
  return {
    bookingCode: r.booking_code,
    orderNumber: r.order_number || '',
    storeName: r.store_name || '',
    pickupAddress: r.pickup_address || '',
    pickupPhone: r.pickup_phone || '',
    pickupZip: r.pickup_zip || '',
    pickupLat: r.pickup_lat != null ? Number(r.pickup_lat) : null,
    pickupLng: r.pickup_lng != null ? Number(r.pickup_lng) : null,
    items: r.items || '',
    customerName: r.customer_name || '',
    customerEmail: r.customer_email || '',
    customerPhone: r.customer_phone || '',
    deliveryAddress: r.delivery_address || '',
    deliveryZip: r.delivery_zip || '',
    dropoffLat: r.dropoff_lat != null ? Number(r.dropoff_lat) : null,
    dropoffLng: r.dropoff_lng != null ? Number(r.dropoff_lng) : null,
    preferredTime: r.preferred_time || 'asap',
    specialInstructions: r.special_instructions || '',
    distanceMiles: Number(r.distance_miles || 0),
    routeSummary: r.route_summary || '',
    deliveryFee: Number(r.delivery_fee || 0),
    status: r.status || 'pending',
    paymentStatus: r.payment_status || 'unpaid',
    stripeSessionId: r.stripe_session_id || '',
    payoutAuthorized: Boolean(r.payout_authorized),
    driverId: r.driver_id || null,
    driverName: r.driver_name || '',
    driverPhone: r.driver_phone || '',
    driverVehicle: r.driver_vehicle || '',
    driverAvatar: r.driver_name ? _initials(r.driver_name) : '',
    driverLat: r.driver_lat != null ? Number(r.driver_lat) : null,
    driverLng: r.driver_lng != null ? Number(r.driver_lng) : null,
    driverHeading: r.driver_heading != null ? Number(r.driver_heading) : null,
    driverLocationLabel: r.driver_location_label || '',
    driverUpdatedAt: r.driver_updated_at ? new Date(r.driver_updated_at).toISOString() : null,
    etaMinutes: r.eta_minutes != null ? Number(r.eta_minutes) : null,
    issueNote: r.issue_note || '',
    issueReportedAt: r.issue_reported_at ? new Date(r.issue_reported_at).toISOString() : null,
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : null
  };
}

async function createBooking(data) {
  const sql = await ensureCourierTables();
  let bookingCode = data.bookingCode ? String(data.bookingCode).trim().toUpperCase() : generateBookingCode();
  for (let attempt = 0; attempt < 4; attempt++) {
    const existing = await sql`SELECT booking_code FROM bzr_courier_bookings WHERE booking_code = ${bookingCode} LIMIT 1`;
    if (existing.length === 0) break;
    bookingCode = generateBookingCode();
  }

  const rows = await sql`
    INSERT INTO bzr_courier_bookings (
      booking_code, store_name, pickup_address, pickup_zip, items,
      customer_name, customer_email, customer_phone,
      delivery_address, delivery_zip, preferred_time, special_instructions,
      distance_miles, route_summary, delivery_fee, status, payment_status
    ) VALUES (
      ${bookingCode},
      ${String(data.storeName || '').slice(0, 120)},
      ${String(data.pickupAddress || '').slice(0, 240)},
      ${String(data.pickupZip || '').slice(0, 10)},
      ${String(data.items || '').slice(0, 800)},
      ${String(data.customerName || '').slice(0, 120)},
      ${String(data.customerEmail || '').trim().toLowerCase().slice(0, 160)},
      ${String(data.customerPhone || '').slice(0, 40)},
      ${String(data.deliveryAddress || '').slice(0, 240)},
      ${String(data.deliveryZip || '').slice(0, 10)},
      ${String(data.preferredTime || 'asap').slice(0, 20)},
      ${String(data.specialInstructions || '').slice(0, 500)},
      ${Number(data.distanceMiles || 0)},
      ${String(data.routeSummary || '').slice(0, 240)},
      ${Number(data.deliveryFee || 8.99)},
      'pending',
      'unpaid'
    )
    RETURNING *
  `;
  return sanitizeBooking(rows[0]);
}

async function getBookingByCode(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (!clean) return null;
  const sql = await ensureCourierTables();
  const rows = await sql`SELECT * FROM bzr_courier_bookings WHERE UPPER(booking_code) = ${clean} LIMIT 1`;
  return sanitizeBooking(rows[0]);
}

async function searchBookings({ bookingCode = '', email = '', phone = '', name = '', limit = 20 } = {}) {
  const sql = await ensureCourierTables();
  const safeLim = Math.max(1, Math.min(50, Number(limit) || 20));
  const codeClean = String(bookingCode || '').trim().toUpperCase();
  const emailClean = String(email || '').trim().toLowerCase();
  const phoneDigits = String(phone || '').replace(/\D/g, '');
  const nameClean = String(name || '').trim().toLowerCase();

  let rows = [];
  if (codeClean) {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE UPPER(booking_code) = ${codeClean}
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  } else if (emailClean) {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE LOWER(customer_email) = ${emailClean}
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  } else if (phoneDigits.length >= 7) {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE REGEXP_REPLACE(customer_phone, '[^0-9]', '', 'g') = ${phoneDigits}
         OR RIGHT(REGEXP_REPLACE(customer_phone, '[^0-9]', '', 'g'), 10) = ${phoneDigits.slice(-10)}
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  } else if (nameClean.length >= 3) {
    const pattern = `%${nameClean}%`;
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE LOWER(customer_name) LIKE ${pattern}
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  }
  return rows.map(sanitizeBooking);
}

async function listBookings({ status = '', limit = 100 } = {}) {
  const sql = await ensureCourierTables();
  const safeLim = Math.max(1, Math.min(200, Number(limit) || 100));
  const st = String(status || '').trim().toLowerCase();
  let rows;
  if (st === 'issues') {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE COALESCE(issue_note, '') <> ''
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  } else if (st === 'active') {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE status IN ('assigned', 'picked_up', 'in_transit')
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  } else if (st && VALID_BOOKING_STATUSES.includes(st)) {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE status = ${st}
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  } else {
    rows = await sql`
      SELECT * FROM bzr_courier_bookings
      ORDER BY created_at DESC
      LIMIT ${safeLim}
    `;
  }
  return rows.map(sanitizeBooking);
}

async function listAvailableBookings(limit = 50) {
  const sql = await ensureCourierTables();
  const safeLim = Math.max(1, Math.min(100, Number(limit) || 50));
  const rows = await sql`
    SELECT * FROM bzr_courier_bookings
    WHERE status = 'pending' AND (driver_id IS NULL OR driver_id = '')
    ORDER BY created_at DESC
    LIMIT ${safeLim}
  `;
  return rows.map(sanitizeBooking);
}

async function listDriverBookings(driverId, limit = 50) {
  const sql = await ensureCourierTables();
  const safeLim = Math.max(1, Math.min(100, Number(limit) || 50));
  const rows = await sql`
    SELECT * FROM bzr_courier_bookings
    WHERE driver_id = ${String(driverId)}
    ORDER BY created_at DESC
    LIMIT ${safeLim}
  `;
  return rows.map(sanitizeBooking);
}

async function acceptBookingAtomically(bookingCode, driver) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  if (!code || !driver || !driver.id) return null;
  const vehicleLabel = [driver.vehicleType, driver.vehicleDetails].filter(Boolean).join(' · ') || 'Courier Vehicle';
  const rows = await sql`
    UPDATE bzr_courier_bookings
    SET driver_id = ${String(driver.id)},
        driver_name = ${String(driver.fullName || driver.full_name || 'Bazaar Driver')},
        driver_phone = ${String(driver.phone || '')},
        driver_vehicle = ${vehicleLabel},
        status = 'assigned',
        updated_at = NOW()
    WHERE UPPER(booking_code) = ${code}
      AND status = 'pending'
      AND (driver_id IS NULL OR driver_id = '')
    RETURNING *
  `;
  return sanitizeBooking(rows[0]);
}

async function updateBookingByDriver(bookingCode, driverId, nextStatus) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const next = String(nextStatus || '').trim().toLowerCase();
  const existingRows = await sql`
    SELECT * FROM bzr_courier_bookings
    WHERE UPPER(booking_code) = ${code} AND driver_id = ${String(driverId)}
    LIMIT 1
  `;
  const existing = existingRows[0];
  if (!existing) {
    return { ok: false, status: 404, error: 'Booking not found for this driver.' };
  }

  const cur = existing.status;
  const allowedNext = {
    assigned: ['picked_up', 'pending'],
    picked_up: ['in_transit', 'delivered'],
    in_transit: ['delivered']
  };
  if (!allowedNext[cur] || !allowedNext[cur].includes(next)) {
    return { ok: false, status: 400, error: `Cannot change status from ${cur} to ${next}.` };
  }

  let updatedRows;
  if (next === 'pending') {
    updatedRows = await sql`
      UPDATE bzr_courier_bookings
      SET status = 'pending',
          driver_id = NULL,
          driver_name = '',
          driver_phone = '',
          driver_vehicle = '',
          updated_at = NOW()
      WHERE UPPER(booking_code) = ${code} AND driver_id = ${String(driverId)}
      RETURNING *
    `;
  } else {
    updatedRows = await sql`
      UPDATE bzr_courier_bookings
      SET status = ${next}, updated_at = NOW()
      WHERE UPPER(booking_code) = ${code} AND driver_id = ${String(driverId)}
      RETURNING *
    `;
    if (next === 'delivered' && cur !== 'delivered') {
      await sql`
        UPDATE bzr_courier_drivers
        SET completed_deliveries = completed_deliveries + 1, updated_at = NOW()
        WHERE id = ${String(driverId)}
      `;
    }
  }
  return { ok: true, booking: sanitizeBooking(updatedRows[0]) };
}

async function updateBookingByAdmin(bookingCode, { status, driverId, paymentStatus, clearIssue } = {}) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const existingRows = await sql`SELECT * FROM bzr_courier_bookings WHERE UPPER(booking_code) = ${code} LIMIT 1`;
  const existing = existingRows[0];
  if (!existing) return null;

  let nextStatus = existing.status;
  if (typeof status === 'string' && status.trim()) {
    const cleanSt = status.trim().toLowerCase();
    if (!VALID_BOOKING_STATUSES.includes(cleanSt)) {
      throw new Error(`Invalid booking status: ${cleanSt}`);
    }
    nextStatus = cleanSt;
  }

  let nextDriverId = existing.driver_id;
  let nextDriverName = existing.driver_name || '';
  let nextDriverPhone = existing.driver_phone || '';
  let nextDriverVehicle = existing.driver_vehicle || '';

  if (driverId !== undefined) {
    const cleanDrv = String(driverId || '').trim();
    if (!cleanDrv) {
      nextDriverId = null;
      nextDriverName = '';
      nextDriverPhone = '';
      nextDriverVehicle = '';
      if (nextStatus === 'assigned' && status === undefined) {
        nextStatus = 'pending';
      }
    } else {
      const drvRows = await sql`SELECT * FROM bzr_courier_drivers WHERE id = ${cleanDrv} LIMIT 1`;
      const drv = drvRows[0];
      if (!drv) throw new Error('Selected driver not found.');
      nextDriverId = drv.id;
      nextDriverName = drv.full_name || '';
      nextDriverPhone = drv.phone || '';
      nextDriverVehicle = [drv.vehicle_type, drv.vehicle_details].filter(Boolean).join(' · ');
      if (nextStatus === 'pending' && (status === undefined || status === 'pending')) {
        nextStatus = 'assigned';
      }
    }
  }

  let nextPay = existing.payment_status || 'unpaid';
  if (typeof paymentStatus === 'string' && VALID_PAYMENT_STATUSES.includes(paymentStatus.trim().toLowerCase())) {
    nextPay = paymentStatus.trim().toLowerCase();
  }

  const nextIssueNote = clearIssue ? '' : (existing.issue_note || '');
  const nextIssueAt = clearIssue ? null : existing.issue_reported_at;

  const updatedRows = await sql`
    UPDATE bzr_courier_bookings
    SET status = ${nextStatus},
        driver_id = ${nextDriverId},
        driver_name = ${nextDriverName},
        driver_phone = ${nextDriverPhone},
        driver_vehicle = ${nextDriverVehicle},
        payment_status = ${nextPay},
        issue_note = ${nextIssueNote},
        issue_reported_at = ${nextIssueAt},
        updated_at = NOW()
    WHERE UPPER(booking_code) = ${code}
    RETURNING *
  `;

  if (nextStatus === 'delivered' && existing.status !== 'delivered' && nextDriverId) {
    await sql`
      UPDATE bzr_courier_drivers
      SET completed_deliveries = completed_deliveries + 1, updated_at = NOW()
      WHERE id = ${String(nextDriverId)}
    `;
  }

  return sanitizeBooking(updatedRows[0]);
}

async function markBookingStripePaid(bookingCode, stripeSessionId) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const rows = await sql`
    UPDATE bzr_courier_bookings
    SET payment_status = 'paid_stripe',
        stripe_session_id = ${String(stripeSessionId || '')},
        updated_at = NOW()
    WHERE UPPER(booking_code) = ${code}
    RETURNING *
  `;
  return sanitizeBooking(rows[0]);
}

async function authorizeBookingPayout(bookingCode) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const existingRows = await sql`SELECT * FROM bzr_courier_bookings WHERE UPPER(booking_code) = ${code} LIMIT 1`;
  const existing = existingRows[0];
  if (!existing) return { ok: false, status: 404, error: 'Booking not found.' };
  if (existing.status !== 'delivered') {
    return { ok: false, status: 400, error: 'Payout can only be authorized once the booking is delivered.' };
  }
  const rows = await sql`
    UPDATE bzr_courier_bookings
    SET payout_authorized = TRUE,
        payment_status = CASE WHEN payment_status = 'paid_stripe' THEN 'paid_stripe' ELSE 'payout_authorized' END,
        updated_at = NOW()
    WHERE UPPER(booking_code) = ${code}
    RETURNING *
  `;
  return { ok: true, booking: sanitizeBooking(rows[0]) };
}

async function reportBookingIssue(bookingCode, note) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const rows = await sql`
    UPDATE bzr_courier_bookings
    SET issue_note = ${String(note || '').trim().slice(0, 500)},
        issue_reported_at = NOW(),
        updated_at = NOW()
    WHERE UPPER(booking_code) = ${code}
    RETURNING *
  `;
  return sanitizeBooking(rows[0]);
}

async function deleteBooking(bookingCode) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const rows = await sql`DELETE FROM bzr_courier_bookings WHERE UPPER(booking_code) = ${code} RETURNING booking_code`;
  return rows.length > 0;
}

async function createDriver(data) {
  const sql = await ensureCourierTables();
  const id = crypto.randomUUID();
  const email = String(data.email || '').trim();
  const emailLower = email.toLowerCase();
  const veh = VALID_VEHICLES.includes(String(data.vehicleType || '').toLowerCase())
    ? String(data.vehicleType).toLowerCase()
    : 'car';
  const st = VALID_DRIVER_STATUSES.includes(String(data.status || '').toLowerCase())
    ? String(data.status).toLowerCase()
    : 'pending_approval';
  const avail = st === 'approved' ? 'available' : 'offline';

  const rows = await sql`
    INSERT INTO bzr_courier_drivers (
      id, full_name, email, email_lower, phone, password_hash,
      service_zip, vehicle_type, vehicle_details, license_state, insurance_provider,
      consent_background, consent_mvr, consent_age, consent_terms,
      status, availability
    ) VALUES (
      ${id},
      ${String(data.fullName || '').trim().slice(0, 120)},
      ${email.slice(0, 160)},
      ${emailLower.slice(0, 160)},
      ${String(data.phone || '').trim().slice(0, 40)},
      ${String(data.passwordHash || '')},
      ${String(data.serviceZip || '').replace(/\D/g, '').slice(0, 5)},
      ${veh},
      ${String(data.vehicleDetails || '').trim().slice(0, 120)},
      ${String(data.licenseState || '').trim().toUpperCase().slice(0, 4)},
      ${String(data.insuranceProvider || '').trim().slice(0, 100)},
      ${Boolean(data.consentBackground)},
      ${Boolean(data.consentMvr)},
      ${Boolean(data.consentAge)},
      ${Boolean(data.consentTerms)},
      ${st},
      ${avail}
    )
    RETURNING *
  `;
  return sanitizeDriver(rows[0]);
}

async function findDriverByEmail(email) {
  const sql = await ensureCourierTables();
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const rows = await sql`SELECT * FROM bzr_courier_drivers WHERE email_lower = ${clean} LIMIT 1`;
  return rows[0] || null;
}

async function findDriverById(id) {
  const sql = await ensureCourierTables();
  if (!id) return null;
  const rows = await sql`SELECT * FROM bzr_courier_drivers WHERE id = ${String(id)} LIMIT 1`;
  return rows[0] || null;
}

async function listDrivers(limit = 100) {
  const sql = await ensureCourierTables();
  const safeLim = Math.max(1, Math.min(200, Number(limit) || 100));
  const rows = await sql`SELECT * FROM bzr_courier_drivers ORDER BY created_at DESC LIMIT ${safeLim}`;
  return rows.map(sanitizeDriver);
}

async function updateDriverStatus(id, status) {
  const sql = await ensureCourierTables();
  const cleanSt = String(status || '').trim().toLowerCase();
  if (!VALID_DRIVER_STATUSES.includes(cleanSt)) {
    throw new Error(`Invalid driver status: ${cleanSt}`);
  }
  const avail = cleanSt === 'approved' ? 'available' : 'offline';
  const rows = await sql`
    UPDATE bzr_courier_drivers
    SET status = ${cleanSt},
        availability = CASE WHEN ${cleanSt} = 'approved' THEN COALESCE(NULLIF(availability, 'offline'), 'available') ELSE 'offline' END,
        updated_at = NOW()
    WHERE id = ${String(id)}
    RETURNING *
  `;
  return sanitizeDriver(rows[0]);
}

async function updateDriverAvailability(id, availability) {
  const sql = await ensureCourierTables();
  const cleanAv = String(availability || '').trim().toLowerCase();
  if (!VALID_AVAILABILITIES.includes(cleanAv)) {
    throw new Error(`Invalid availability: ${cleanAv}`);
  }
  const rows = await sql`
    UPDATE bzr_courier_drivers
    SET availability = ${cleanAv}, updated_at = NOW()
    WHERE id = ${String(id)}
    RETURNING *
  `;
  return sanitizeDriver(rows[0]);
}

function haversineMiles(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 3958.8;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function _extractZip5(text) {
  const m = String(text || '').match(/\b(\d{5})\b/);
  return m ? m[1] : '';
}

function sanitizeMessage(r) {
  if (!r) return null;
  return {
    id: r.id,
    bookingCode: r.booking_code,
    senderRole: r.sender_role || 'system',
    senderName: r.sender_name || '',
    body: r.body || '',
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : null
  };
}

async function listBookingMessages(bookingCode, limit = 80) {
  const clean = String(bookingCode || '').trim().toUpperCase();
  if (!clean) return [];
  const sql = await ensureCourierTables();
  const safeLim = Math.max(1, Math.min(200, Number(limit) || 80));
  const rows = await sql`
    SELECT * FROM bzr_courier_messages
    WHERE UPPER(booking_code) = ${clean}
    ORDER BY created_at ASC
    LIMIT ${safeLim}
  `;
  return rows.map(sanitizeMessage);
}

async function addBookingMessage({ bookingCode, senderRole = 'customer', senderName = '', body = '' }) {
  const cleanCode = String(bookingCode || '').trim().toUpperCase();
  const cleanBody = String(body || '').trim().slice(0, 500);
  if (!cleanCode || !cleanBody) return null;
  const role = ['customer', 'driver', 'system'].includes(String(senderRole).toLowerCase())
    ? String(senderRole).toLowerCase()
    : 'customer';
  const sql = await ensureCourierTables();
  const id = crypto.randomUUID();
  const rows = await sql`
    INSERT INTO bzr_courier_messages (id, booking_code, sender_role, sender_name, body)
    VALUES (
      ${id},
      ${cleanCode},
      ${role},
      ${String(senderName || '').trim().slice(0, 80)},
      ${cleanBody}
    )
    RETURNING *
  `;
  return sanitizeMessage(rows[0]);
}

async function getBookingByOrderOrSession({ orderNumber = '', stripeSessionId = '' } = {}) {
  const sql = await ensureCourierTables();
  const sess = String(stripeSessionId || '').trim();
  const ord = String(orderNumber || '').trim().toUpperCase();
  if (sess) {
    const bySess = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE stripe_session_id = ${sess}
      ORDER BY created_at DESC
      LIMIT 1
    `;
    if (bySess[0]) return sanitizeBooking(bySess[0]);
  }
  if (ord) {
    const byOrd = await sql`
      SELECT * FROM bzr_courier_bookings
      WHERE UPPER(order_number) = ${ord}
      ORDER BY created_at DESC
      LIMIT 1
    `;
    if (byOrd[0]) return sanitizeBooking(byOrd[0]);
  }
  return null;
}

async function provisionFoodDeliveryFromOrder(data) {
  const sql = await ensureCourierTables();
  const orderNumber = String(data.orderNumber || '').trim().toUpperCase();
  const stripeSessionId = String(data.stripeSessionId || '').trim();

  const existing = await getBookingByOrderOrSession({ orderNumber, stripeSessionId });
  if (existing) {
    if (existing.paymentStatus !== 'paid_stripe' || (!existing.stripeSessionId && stripeSessionId)) {
      const updated = await sql`
        UPDATE bzr_courier_bookings
        SET payment_status = 'paid_stripe',
            stripe_session_id = COALESCE(NULLIF(${stripeSessionId}, ''), stripe_session_id),
            updated_at = NOW()
        WHERE booking_code = ${existing.bookingCode}
        RETURNING *
      `;
      return sanitizeBooking(updated[0]);
    }
    return existing;
  }

  let bookingCode = generateBookingCode();
  for (let attempt = 0; attempt < 4; attempt++) {
    const dup = await sql`SELECT booking_code FROM bzr_courier_bookings WHERE booking_code = ${bookingCode} LIMIT 1`;
    if (dup.length === 0) break;
    bookingCode = generateBookingCode();
  }

  const pickupAddress = String(data.pickupAddress || 'Bazaar Eat Partner Kitchen').trim().slice(0, 240);
  const deliveryAddress = String(data.deliveryAddress || 'Customer Address').trim().slice(0, 240);
  const pLat = data.pickupLat != null && Number.isFinite(Number(data.pickupLat)) ? Number(data.pickupLat) : null;
  const pLng = data.pickupLng != null && Number.isFinite(Number(data.pickupLng)) ? Number(data.pickupLng) : null;
  const dLat = data.dropoffLat != null && Number.isFinite(Number(data.dropoffLat)) ? Number(data.dropoffLat) : null;
  const dLng = data.dropoffLng != null && Number.isFinite(Number(data.dropoffLng)) ? Number(data.dropoffLng) : null;

  let distanceMiles = 2.8;
  if (pLat != null && pLng != null && dLat != null && dLng != null) {
    distanceMiles = Number(Math.max(0.5, haversineMiles(pLat, pLng, dLat, dLng)).toFixed(1));
  }
  const etaMinutes = Math.max(12, Math.round(14 + distanceMiles * 3.5));
  const pickupZip = _extractZip5(pickupAddress);
  const deliveryZip = _extractZip5(deliveryAddress);
  const storeName = String(data.storeName || 'Bazaar Eat Kitchen').trim().slice(0, 120);
  const routeSummary = `${storeName} → ${deliveryZip || deliveryAddress.slice(0, 42)} · ~${distanceMiles.toFixed(1)} mi`;

  const availDrivers = await sql`
    SELECT * FROM bzr_courier_drivers
    WHERE status = 'approved' AND availability = 'available'
    ORDER BY completed_deliveries ASC, created_at ASC
    LIMIT 1
  `;
  const drv = availDrivers[0] || null;
  const initStatus = drv ? 'assigned' : 'pending';
  const driverId = drv ? String(drv.id) : null;
  const driverName = drv ? String(drv.full_name || 'Bazaar Driver') : '';
  const driverPhone = drv ? String(drv.phone || '') : '';
  const driverVehicle = drv ? ([drv.vehicle_type, drv.vehicle_details].filter(Boolean).join(' · ') || 'Bazaar Courier') : '';

  const rows = await sql`
    INSERT INTO bzr_courier_bookings (
      booking_code, order_number, store_name, pickup_address, pickup_phone, pickup_zip,
      pickup_lat, pickup_lng, items, customer_name, customer_email, customer_phone,
      delivery_address, delivery_zip, dropoff_lat, dropoff_lng, preferred_time, special_instructions,
      distance_miles, route_summary, delivery_fee, status, payment_status, stripe_session_id,
      driver_id, driver_name, driver_phone, driver_vehicle, eta_minutes
    ) VALUES (
      ${bookingCode},
      ${orderNumber.slice(0, 40)},
      ${storeName},
      ${pickupAddress},
      ${String(data.pickupPhone || '').trim().slice(0, 40)},
      ${pickupZip},
      ${pLat},
      ${pLng},
      ${String(data.itemsText || 'Bazaar Eat Order').trim().slice(0, 800)},
      ${String(data.customerName || 'Bazaar Diner').trim().slice(0, 120)},
      ${String(data.customerEmail || '').trim().toLowerCase().slice(0, 160)},
      ${String(data.customerPhone || '').trim().slice(0, 40)},
      ${deliveryAddress},
      ${deliveryZip},
      ${dLat},
      ${dLng},
      'asap',
      ${String(data.specialInstructions || 'Leave at door or call on arrival').trim().slice(0, 500)},
      ${distanceMiles},
      ${routeSummary.slice(0, 240)},
      ${Math.max(0, Number(data.deliveryFee != null ? data.deliveryFee : 4.99))},
      ${initStatus},
      'paid_stripe',
      ${stripeSessionId},
      ${driverId},
      ${driverName},
      ${driverPhone},
      ${driverVehicle},
      ${etaMinutes}
    )
    RETURNING *
  `;
  const booking = sanitizeBooking(rows[0]);

  const introMsg = drv
    ? `Order #${orderNumber || bookingCode} paid! Bazaar Driver ${driverName} has been assigned and is heading to ${storeName} (~${etaMinutes} min total ETA).`
    : `Order #${orderNumber || bookingCode} paid! Your Bazaar Delivery is queued with priority dispatch for ${storeName} pickups (~${etaMinutes} min est.).`;
  await addBookingMessage({
    bookingCode: booking.bookingCode,
    senderRole: 'system',
    senderName: 'Bazaar Dispatch',
    body: introMsg
  });

  return booking;
}

async function updateDriverLocation(bookingCode, driverId, { lat, lng, heading = null, locationLabel = '' } = {}) {
  const sql = await ensureCourierTables();
  const code = String(bookingCode || '').trim().toUpperCase();
  const existingRows = driverId
    ? await sql`SELECT * FROM bzr_courier_bookings WHERE UPPER(booking_code) = ${code} AND driver_id = ${String(driverId)} LIMIT 1`
    : await sql`SELECT * FROM bzr_courier_bookings WHERE UPPER(booking_code) = ${code} LIMIT 1`;
  const existing = existingRows[0];
  if (!existing) return null;

  const numLat = Number(lat);
  const numLng = Number(lng);
  if (!Number.isFinite(numLat) || !Number.isFinite(numLng)) return sanitizeBooking(existing);

  const headingNum = heading != null && Number.isFinite(Number(heading)) ? Number(heading) : null;
  let targetLat = existing.dropoff_lat != null ? Number(existing.dropoff_lat) : null;
  let targetLng = existing.dropoff_lng != null ? Number(existing.dropoff_lng) : null;
  if (existing.status === 'assigned' && existing.pickup_lat != null && existing.pickup_lng != null) {
    targetLat = Number(existing.pickup_lat);
    targetLng = Number(existing.pickup_lng);
  }
  let etaMinutes = existing.eta_minutes != null ? Number(existing.eta_minutes) : 12;
  if (targetLat != null && targetLng != null) {
    const milesLeft = haversineMiles(numLat, numLng, targetLat, targetLng);
    etaMinutes = Math.max(2, Math.round(milesLeft * 3.2 + (existing.status === 'assigned' ? 6 : 2)));
  }

  const rows = await sql`
    UPDATE bzr_courier_bookings
    SET driver_lat = ${numLat},
        driver_lng = ${numLng},
        driver_heading = ${headingNum},
        driver_location_label = ${String(locationLabel || existing.driver_location_label || 'Live GPS Active').slice(0, 140)},
        eta_minutes = ${etaMinutes},
        driver_updated_at = NOW(),
        updated_at = NOW()
    WHERE UPPER(booking_code) = ${code}
    RETURNING *
  `;
  return sanitizeBooking(rows[0]);
}

async function getAdminOverviewStats() {
  const sql = await ensureCourierTables();
  const [drvStats] = await sql`
    SELECT
      COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_drivers,
      COUNT(*) FILTER (WHERE status = 'pending_approval')::int AS pending_drivers,
      COUNT(*) FILTER (WHERE status = 'approved' AND availability = 'available')::int AS available_drivers
    FROM bzr_courier_drivers
  `;
  const [bkStats] = await sql`
    SELECT
      COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_bookings,
      COUNT(*) FILTER (WHERE status IN ('assigned', 'picked_up', 'in_transit'))::int AS active_bookings,
      COUNT(*) FILTER (WHERE status = 'delivered')::int AS delivered_bookings,
      COALESCE(SUM(delivery_fee) FILTER (WHERE status <> 'cancelled'), 0)::numeric(12,2) AS total_revenue,
      COUNT(*) FILTER (WHERE COALESCE(issue_note, '') <> '')::int AS open_issues
    FROM bzr_courier_bookings
  `;
  return {
    approvedDrivers: Number(drvStats?.approved_drivers || 0),
    pendingDrivers: Number(drvStats?.pending_drivers || 0),
    availableDrivers: Number(drvStats?.available_drivers || 0),
    pendingBookings: Number(bkStats?.pending_bookings || 0),
    activeBookings: Number(bkStats?.active_bookings || 0),
    deliveredBookings: Number(bkStats?.delivered_bookings || 0),
    totalRevenue: Number(bkStats?.total_revenue || 0),
    openIssues: Number(bkStats?.open_issues || 0)
  };
}

module.exports = {
  VALID_BOOKING_STATUSES,
  VALID_DRIVER_STATUSES,
  VALID_AVAILABILITIES,
  VALID_VEHICLES,
  isCourierDbConfigured,
  ensureCourierTables,
  generateBookingCode,
  createBooking,
  getBookingByCode,
  searchBookings,
  listBookings,
  listAvailableBookings,
  listDriverBookings,
  acceptBookingAtomically,
  updateBookingByDriver,
  updateBookingByAdmin,
  markBookingStripePaid,
  authorizeBookingPayout,
  reportBookingIssue,
  deleteBooking,
  createDriver,
  findDriverByEmail,
  findDriverById,
  listDrivers,
  updateDriverStatus,
  updateDriverAvailability,
  getAdminOverviewStats,
  getBookingByOrderOrSession,
  provisionFoodDeliveryFromOrder,
  updateDriverLocation,
  listBookingMessages,
  addBookingMessage,
  sanitizeDriver,
  sanitizeBooking,
  sanitizeMessage
};
