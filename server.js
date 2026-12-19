const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const port = process.env.PORT || 3000;
const root = path.resolve(__dirname, 'public');
const SESSION_COOKIE = 'shanti_session';
const SESSION_MAX_AGE_SEC = 2592000; // 30 days
const VALID_ROLES = new Set(['admin', 'host', 'helper', 'member']);
const SELF_REGISTER_ROLES = new Set(['member', 'helper', 'host']);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function getAdminEmails() {
  return new Set(
    String(process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}

function sendJson(res, status, payload, extraHeaders) {
  const headers = Object.assign(
    {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    },
    extraHeaders || {}
  );
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let aborted = false;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        aborted = true;
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
      } else {
        chunks.push(chunk);
      }
    });
    req.on('end', () => {
      if (aborted) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });
    req.on('error', (err) => {
      if (!aborted) reject(err);
    });
  });
}

function cleanStr(v, maxLen = 200) {
  return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function isSecureReq(req) {
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return proto === 'https' || Boolean(req.socket && req.socket.encrypted);
}

function buildSessionCookie(req, token, maxAgeSec) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSec}`
  ];
  if (isSecureReq(req)) parts.push('Secure');
  return parts.join('; ');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexHash] = parts;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexHash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function safeParseJson(str, fallback) {
  if (!str) return fallback;
  try { return JSON.parse(str); } catch { return fallback; }
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    display_name: row.display_name || row.name,
    role: row.role,
    phone: row.phone || '',
    avatar_url: row.avatar_url || '',
    bio: row.bio || '',
    interests: safeParseJson(row.interests, []),
    email_prefs: safeParseJson(row.email_prefs, { weekly: true, host_calls: true, helper_calls: true, retreats: false }),
    created_at: row.created_at
  };
}

async function createSession(pool, userId) {
  const token = crypto.randomBytes(48).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  await pool.query(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
    [token, userId, expiresAt]
  );
  return token;
}

async function getSessionUser(req) {
  const pool = db.getPool();
  if (!pool) return null;
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token || token.length < 20) return null;
  const [rows] = await pool.query(
    `SELECT u.* FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > NOW()
     LIMIT 1`,
    [token]
  );
  if (!rows.length) return null;
  return { user: rows[0], token };
}

function requireDb(res) {
  const pool = db.getPool();
  if (!pool) {
    sendJson(res, 503, { ok: false, error: 'Database is not connected yet.' });
    return null;
  }
  return pool;
}

async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  // GET /api/health
  if (pathname === '/api/health' && method === 'GET') {
    const pool = db.getPool();
    let eventsCount = 0;
    let dbOk = false;
    if (pool) {
      try {
        const [rows] = await pool.query('SELECT COUNT(*) AS c FROM events');
        eventsCount = Number(rows[0] && rows[0].c ? rows[0].c : 0);
        dbOk = true;
      } catch {
        dbOk = false;
      }
    }
    return sendJson(res, 200, { ok: true, db: dbOk, eventsCount });
  }

  // POST /api/opendex-referral (MySQL first, JSONL fallback)
  if (pathname === '/api/opendex-referral') {
    if (method !== 'POST') {
      res.writeHead(405, { Allow: 'POST' });
      return res.end();
    }
    const b = await readJsonBody(req, 8192);
    if (cleanStr(b.website, 200)) return sendJson(res, 200, { ok: true });
    const rec = {
      timestamp: new Date().toISOString(),
      referrerName: cleanStr(b.referrerName, 120),
      contactName: cleanStr(b.contactName, 120),
      email: cleanStr(b.email, 200),
      phone: cleanStr(b.phone, 60),
      note: cleanStr(b.note, 1000)
    };
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email);
    if (!rec.referrerName || !(emailOk || (rec.contactName && rec.phone))) {
      return sendJson(res, 400, { ok: false, error: 'Please give your name and their email, or their name and phone.' });
    }
    const pool = db.getPool();
    if (pool) {
      try {
        await pool.query(
          'INSERT INTO opendex_referrals (referrer_name, contact_name, email, phone, note) VALUES (?, ?, ?, ?, ?)',
          [rec.referrerName, rec.contactName, rec.email, rec.phone, rec.note]
        );
        return sendJson(res, 200, { ok: true, stored: 'mysql' });
      } catch (err) {
        console.error('[referral] MySQL insert failed, falling back to JSONL:', err.message);
      }
    }
    const dir = path.join(__dirname, 'data');
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, 'opendex-referrals.jsonl'), JSON.stringify(rec) + '\n');
    return sendJson(res, 200, { ok: true, stored: 'file' });
  }

  // GET /api/me
  if (pathname === '/api/me' && method === 'GET') {
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 200, { authenticated: false, user: null });
    return sendJson(res, 200, { authenticated: true, user: sanitizeUser(sess.user) });
  }

  // POST /api/auth/register
  if (pathname === '/api/auth/register' && method === 'POST') {
    const pool = requireDb(res);
    if (!pool) return;
    const b = await readJsonBody(req);
    const name = cleanStr(b.name, 120);
    const email = cleanStr(b.email, 255).toLowerCase();
    const password = typeof b.password === 'string' ? b.password : '';
    const requestedRole = cleanStr(b.role_interest || b.role, 20).toLowerCase();

    if (!name || name.length < 2) return sendJson(res, 400, { ok: false, error: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    if (password.length < 8) return sendJson(res, 400, { ok: false, error: 'Password must be at least 8 characters.' });

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) {
      return sendJson(res, 409, { ok: false, error: 'An account with this email already exists. Please sign in instead.' });
    }

    const adminEmails = getAdminEmails();
    let role = SELF_REGISTER_ROLES.has(requestedRole) ? requestedRole : 'member';
    if (adminEmails.has(email)) role = 'admin';

    const passwordHash = hashPassword(password);
    const defaultInterests = JSON.stringify(['Thursday Ecstatic Dance']);
    const defaultEmailPrefs = JSON.stringify({
      weekly: true,
      host_calls: role === 'host' || role === 'admin',
      helper_calls: role === 'helper' || role === 'admin',
      retreats: false
    });

    const [result] = await pool.query(
      `INSERT INTO users (email, name, display_name, role, password_hash, interests, email_prefs)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [email, name, name, role, passwordHash, defaultInterests, defaultEmailPrefs]
    );
    const userId = result.insertId;
    const token = await createSession(pool, userId);
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);

    return sendJson(
      res,
      201,
      { ok: true, user: sanitizeUser(rows[0]) },
      { 'Set-Cookie': buildSessionCookie(req, token, SESSION_MAX_AGE_SEC) }
    );
  }

  // POST /api/auth/login
  if (pathname === '/api/auth/login' && method === 'POST') {
    const pool = requireDb(res);
    if (!pool) return;
    const b = await readJsonBody(req);
    const email = cleanStr(b.email, 255).toLowerCase();
    const password = typeof b.password === 'string' ? b.password : '';
    if (!email || !password) return sendJson(res, 400, { ok: false, error: 'Please enter your email and password.' });

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
    if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
      return sendJson(res, 401, { ok: false, error: 'Email or password is incorrect.' });
    }

    let userRow = rows[0];
    if (getAdminEmails().has(email) && userRow.role !== 'admin') {
      await pool.query("UPDATE users SET role = 'admin' WHERE id = ?", [userRow.id]);
      userRow = Object.assign({}, userRow, { role: 'admin' });
    }

    const token = await createSession(pool, userRow.id);
    return sendJson(
      res,
      200,
      { ok: true, user: sanitizeUser(userRow) },
      { 'Set-Cookie': buildSessionCookie(req, token, SESSION_MAX_AGE_SEC) }
    );
  }

  // POST /api/auth/logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const pool = db.getPool();
    const cookies = parseCookies(req);
    const token = cookies[SESSION_COOKIE];
    if (pool && token) {
      await pool.query('DELETE FROM sessions WHERE token = ?', [token]).catch(() => {});
    }
    return sendJson(
      res,
      200,
      { ok: true },
      { 'Set-Cookie': buildSessionCookie(req, '', 0) }
    );
  }

  // PATCH /api/me
  if (pathname === '/api/me' && method === 'PATCH') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });

    const b = await readJsonBody(req);
    const displayName = cleanStr(b.display_name, 120) || sess.user.name;
    const phone = cleanStr(b.phone, 60);
    const avatarUrl = cleanStr(b.avatar_url, 500);
    if (avatarUrl && !/^https?:\/\//i.test(avatarUrl) && !avatarUrl.startsWith('/')) {
      return sendJson(res, 400, { ok: false, error: 'Profile photo URL must start with https:// or /.' });
    }
    const bio = cleanStr(b.bio, 1200);
    const interests = Array.isArray(b.interests)
      ? JSON.stringify(b.interests.map((x) => cleanStr(x, 80)).filter(Boolean).slice(0, 12))
      : sess.user.interests;
    const emailPrefs = b.email_prefs && typeof b.email_prefs === 'object'
      ? JSON.stringify({
          weekly: Boolean(b.email_prefs.weekly),
          host_calls: Boolean(b.email_prefs.host_calls),
          helper_calls: Boolean(b.email_prefs.helper_calls),
          retreats: Boolean(b.email_prefs.retreats)
        })
      : sess.user.email_prefs;

    await pool.query(
      'UPDATE users SET display_name = ?, phone = ?, avatar_url = ?, bio = ?, interests = ?, email_prefs = ? WHERE id = ?',
      [displayName, phone, avatarUrl, bio, interests, emailPrefs, sess.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [sess.user.id]);
    return sendJson(res, 200, { ok: true, user: sanitizeUser(rows[0]) });
  }

  // GET /api/events
  if (pathname === '/api/events' && method === 'GET') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    const userId = sess ? sess.user.id : null;

    const [eventRows] = await pool.query('SELECT * FROM events ORDER BY event_date ASC, id ASC');
    const [approvedHelpers] = await pool.query(
      `SELECT ra.event_id, COALESCE(NULLIF(u.display_name, ''), u.name) AS helper_name
       FROM role_applications ra
       INNER JOIN users u ON u.id = ra.user_id
       WHERE ra.role_type = 'helper' AND ra.status = 'approved'
       ORDER BY ra.created_at ASC`
    );

    const helperCountMap = new Map();
    const helperNamesMap = new Map();
    for (const row of approvedHelpers) {
      helperCountMap.set(row.event_id, (helperCountMap.get(row.event_id) || 0) + 1);
      if (userId) {
        const list = helperNamesMap.get(row.event_id) || [];
        list.push(row.helper_name);
        helperNamesMap.set(row.event_id, list);
      }
    }

    const myAppsMap = new Map();
    if (userId) {
      const [myApps] = await pool.query(
        `SELECT id, event_id, role_type, status, message, created_at
         FROM role_applications
         WHERE user_id = ? AND status IN ('pending', 'approved')
         ORDER BY created_at DESC`,
        [userId]
      );
      for (const app of myApps) {
        const key = `${app.event_id}:${app.role_type}`;
        if (!myAppsMap.has(key)) myAppsMap.set(key, app);
      }
    }

    const enriched = eventRows.map((ev) => ({
      id: ev.id,
      event_date: ev.event_date,
      series: ev.series,
      title: ev.title,
      venue: ev.venue,
      doors_time: ev.doors_time,
      workshop_time: ev.workshop_time,
      dance_time: ev.dance_time,
      closing_time: ev.closing_time,
      dj_name: ev.dj_name,
      dj_confirmed: Boolean(ev.dj_confirmed),
      is_opendex: Boolean(ev.is_opendex),
      opendex_url: ev.opendex_url || '',
      host_name: ev.host_name,
      host_user_id: ev.host_user_id,
      host_open: Boolean(ev.host_open),
      helpers_needed: Number(ev.helpers_needed || 2),
      helper_arrival_note: ev.helper_arrival_note || '',
      notes: ev.notes || '',
      flyer_url: ev.flyer_url || '',
      helpers_confirmed: helperCountMap.get(ev.id) || 0,
      helper_names: userId ? (helperNamesMap.get(ev.id) || []) : [],
      my_host_app: userId ? (myAppsMap.get(`${ev.id}:host`) || null) : null,
      my_helper_app: userId ? (myAppsMap.get(`${ev.id}:helper`) || null) : null
    }));

    return sendJson(res, 200, { ok: true, events: enriched });
  }

  // POST /api/events/:id/apply
  const applyMatch = pathname.match(/^\/api\/events\/(\d+)\/apply$/);
  if (applyMatch && method === 'POST') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });

    const eventId = Number(applyMatch[1]);
    const b = await readJsonBody(req);
    const roleType = cleanStr(b.role_type, 20).toLowerCase();
    const message = cleanStr(b.message, 600);

    if (roleType !== 'host' && roleType !== 'helper') {
      return sendJson(res, 400, { ok: false, error: 'Role type must be host or helper.' });
    }

    const [evRows] = await pool.query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
    if (!evRows.length) return sendJson(res, 404, { ok: false, error: 'Event not found.' });
    const ev = evRows[0];

    const [dup] = await pool.query(
      `SELECT id FROM role_applications
       WHERE event_id = ? AND user_id = ? AND role_type = ? AND status IN ('pending', 'approved')
       LIMIT 1`,
      [eventId, sess.user.id, roleType]
    );
    if (dup.length) {
      return sendJson(res, 409, { ok: false, error: `You already have an active ${roleType} application for this date.` });
    }

    if (roleType === 'helper') {
      const [cntRows] = await pool.query(
        "SELECT COUNT(*) AS c FROM role_applications WHERE event_id = ? AND role_type = 'helper' AND status = 'approved'",
        [eventId]
      );
      const confirmed = Number(cntRows[0] && cntRows[0].c ? cntRows[0].c : 0);
      if (confirmed >= Number(ev.helpers_needed || 2)) {
        return sendJson(res, 409, { ok: false, error: 'All helper spots for this date are already filled.' });
      }
    }

    const [ins] = await pool.query(
      `INSERT INTO role_applications (event_id, user_id, role_type, status, message)
       VALUES (?, ?, ?, 'pending', ?)`,
      [eventId, sess.user.id, roleType, message]
    );
    const [created] = await pool.query('SELECT * FROM role_applications WHERE id = ? LIMIT 1', [ins.insertId]);
    return sendJson(res, 201, { ok: true, application: created[0] });
  }

  // DELETE /api/applications/:id
  const delAppMatch = pathname.match(/^\/api\/applications\/(\d+)$/);
  if (delAppMatch && method === 'DELETE') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });

    const appId = Number(delAppMatch[1]);
    const [rows] = await pool.query('SELECT * FROM role_applications WHERE id = ? LIMIT 1', [appId]);
    if (!rows.length) return sendJson(res, 404, { ok: false, error: 'Application not found.' });
    const app = rows[0];

    if (app.user_id !== sess.user.id && sess.user.role !== 'admin') {
      return sendJson(res, 403, { ok: false, error: 'You can only cancel your own application.' });
    }

    await pool.query('DELETE FROM role_applications WHERE id = ?', [appId]);
    if (app.role_type === 'host' && app.status === 'approved') {
      await pool.query(
        "UPDATE events SET host_name = 'Igor (fallback — open to claim)', host_user_id = NULL, host_open = 1 WHERE id = ? AND host_user_id = ?",
        [app.event_id, app.user_id]
      );
    }
    return sendJson(res, 200, { ok: true });
  }

  // === ADMIN ROUTES ===
  if (pathname.startsWith('/api/admin/')) {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
    if (sess.user.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Admin access required.' });

    // POST /api/admin/events
    if (pathname === '/api/admin/events' && method === 'POST') {
      const b = await readJsonBody(req);
      const eventDate = cleanStr(b.event_date, 20);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
        return sendJson(res, 400, { ok: false, error: 'event_date must be YYYY-MM-DD.' });
      }
      const series = cleanStr(b.series, 120) || 'Thursday Ecstatic Dance';
      const title = cleanStr(b.title, 200) || 'Somatic Tribal Ecstatic Dance';
      const venue = cleanStr(b.venue, 200) || 'Etage Tropical · Gent';
      const hostOpen = b.host_open === false || b.host_open === 0 ? 0 : 1;
      const hostName = cleanStr(b.host_name, 200) || (hostOpen ? 'Igor (fallback — open to claim)' : '');

      const [ins] = await pool.query(
        `INSERT INTO events
          (event_date, series, title, venue, doors_time, workshop_time, dance_time, closing_time,
           dj_name, dj_confirmed, is_opendex, opendex_url, host_name, host_open,
           helpers_needed, helper_arrival_note, notes, flyer_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          eventDate,
          series,
          title,
          venue,
          cleanStr(b.doors_time, 20) || '18:30',
          cleanStr(b.workshop_time, 20) || '19:00',
          cleanStr(b.dance_time, 20) || '19:30',
          cleanStr(b.closing_time, 20) || '22:00',
          cleanStr(b.dj_name, 200) || 'Open call (OpenDex)',
          b.dj_confirmed ? 1 : 0,
          b.is_opendex ? 1 : 0,
          cleanStr(b.opendex_url, 500),
          hostName,
          hostOpen,
          Math.max(0, Math.min(20, Number(b.helpers_needed ?? 2) || 2)),
          cleanStr(b.helper_arrival_note, 255) || 'Arrive 2 hours before the dance starts (17:30) for build-up & strike-down · €10 reduction',
          cleanStr(b.notes, 1000),
          cleanStr(b.flyer_url, 500)
        ]
      );
      const [rows] = await pool.query('SELECT * FROM events WHERE id = ? LIMIT 1', [ins.insertId]);
      return sendJson(res, 201, { ok: true, event: rows[0] });
    }

    // PATCH /api/admin/events/:id
    const adminEvMatch = pathname.match(/^\/api\/admin\/events\/(\d+)$/);
    if (adminEvMatch && method === 'PATCH') {
      const eventId = Number(adminEvMatch[1]);
      const [existing] = await pool.query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
      if (!existing.length) return sendJson(res, 404, { ok: false, error: 'Event not found.' });
      const cur = existing[0];
      const b = await readJsonBody(req);

      const next = {
        event_date: b.event_date !== undefined ? cleanStr(b.event_date, 20) : cur.event_date,
        series: b.series !== undefined ? cleanStr(b.series, 120) : cur.series,
        title: b.title !== undefined ? cleanStr(b.title, 200) : cur.title,
        venue: b.venue !== undefined ? cleanStr(b.venue, 200) : cur.venue,
        doors_time: b.doors_time !== undefined ? cleanStr(b.doors_time, 20) : cur.doors_time,
        workshop_time: b.workshop_time !== undefined ? cleanStr(b.workshop_time, 20) : cur.workshop_time,
        dance_time: b.dance_time !== undefined ? cleanStr(b.dance_time, 20) : cur.dance_time,
        closing_time: b.closing_time !== undefined ? cleanStr(b.closing_time, 20) : cur.closing_time,
        dj_name: b.dj_name !== undefined ? cleanStr(b.dj_name, 200) : cur.dj_name,
        dj_confirmed: b.dj_confirmed !== undefined ? (b.dj_confirmed ? 1 : 0) : cur.dj_confirmed,
        is_opendex: b.is_opendex !== undefined ? (b.is_opendex ? 1 : 0) : cur.is_opendex,
        opendex_url: b.opendex_url !== undefined ? cleanStr(b.opendex_url, 500) : cur.opendex_url,
        host_name: b.host_name !== undefined ? cleanStr(b.host_name, 200) : cur.host_name,
        host_open: b.host_open !== undefined ? (b.host_open ? 1 : 0) : cur.host_open,
        helpers_needed: b.helpers_needed !== undefined ? Math.max(0, Math.min(20, Number(b.helpers_needed) || 0)) : cur.helpers_needed,
        helper_arrival_note: b.helper_arrival_note !== undefined ? cleanStr(b.helper_arrival_note, 255) : cur.helper_arrival_note,
        notes: b.notes !== undefined ? cleanStr(b.notes, 1000) : cur.notes,
        flyer_url: b.flyer_url !== undefined ? cleanStr(b.flyer_url, 500) : cur.flyer_url
      };

      await pool.query(
        `UPDATE events SET
          event_date=?, series=?, title=?, venue=?, doors_time=?, workshop_time=?, dance_time=?, closing_time=?,
          dj_name=?, dj_confirmed=?, is_opendex=?, opendex_url=?, host_name=?, host_open=?,
          helpers_needed=?, helper_arrival_note=?, notes=?, flyer_url=?
         WHERE id = ?`,
        [
          next.event_date, next.series, next.title, next.venue, next.doors_time, next.workshop_time,
          next.dance_time, next.closing_time, next.dj_name, next.dj_confirmed, next.is_opendex,
          next.opendex_url, next.host_name, next.host_open, next.helpers_needed,
          next.helper_arrival_note, next.notes, next.flyer_url, eventId
        ]
      );
      const [rows] = await pool.query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
      return sendJson(res, 200, { ok: true, event: rows[0] });
    }

    // DELETE /api/admin/events/:id
    if (adminEvMatch && method === 'DELETE') {
      const eventId = Number(adminEvMatch[1]);
      await pool.query('DELETE FROM role_applications WHERE event_id = ?', [eventId]);
      await pool.query('DELETE FROM events WHERE id = ?', [eventId]);
      return sendJson(res, 200, { ok: true });
    }

    // GET /api/admin/applications
    if (pathname === '/api/admin/applications' && method === 'GET') {
      const [rows] = await pool.query(
        `SELECT ra.id, ra.event_id, ra.user_id, ra.role_type, ra.status, ra.message, ra.created_at, ra.decided_at,
                u.name AS user_name, COALESCE(NULLIF(u.display_name, ''), u.name) AS user_display_name,
                u.email AS user_email, u.phone AS user_phone, u.role AS user_role,
                e.event_date, e.title AS event_title, e.dj_name, e.host_name, e.helpers_needed
         FROM role_applications ra
         INNER JOIN users u ON u.id = ra.user_id
         INNER JOIN events e ON e.id = ra.event_id
         ORDER BY (ra.status = 'pending') DESC, e.event_date ASC, ra.created_at DESC
         LIMIT 200`
      );
      return sendJson(res, 200, { ok: true, applications: rows });
    }

    // POST /api/admin/applications/:id/decide
    const decideMatch = pathname.match(/^\/api\/admin\/applications\/(\d+)\/decide$/);
    if (decideMatch && method === 'POST') {
      const appId = Number(decideMatch[1]);
      const b = await readJsonBody(req);
      const decision = cleanStr(b.decision, 20).toLowerCase();
      if (decision !== 'approved' && decision !== 'declined') {
        return sendJson(res, 400, { ok: false, error: 'decision must be approved or declined.' });
      }

      const [rows] = await pool.query(
        `SELECT ra.*, u.name AS user_name, COALESCE(NULLIF(u.display_name, ''), u.name) AS user_display_name,
                e.helpers_needed
         FROM role_applications ra
         INNER JOIN users u ON u.id = ra.user_id
         INNER JOIN events e ON e.id = ra.event_id
         WHERE ra.id = ? LIMIT 1`,
        [appId]
      );
      if (!rows.length) return sendJson(res, 404, { ok: false, error: 'Application not found.' });
      const app = rows[0];

      if (decision === 'approved' && app.role_type === 'helper') {
        const [cntRows] = await pool.query(
          "SELECT COUNT(*) AS c FROM role_applications WHERE event_id = ? AND role_type = 'helper' AND status = 'approved' AND id <> ?",
          [app.event_id, appId]
        );
        const confirmed = Number(cntRows[0] && cntRows[0].c ? cntRows[0].c : 0);
        if (confirmed >= Number(app.helpers_needed || 2)) {
          return sendJson(res, 409, { ok: false, error: 'Helper limit for this event is already reached.' });
        }
      }

      await pool.query(
        'UPDATE role_applications SET status = ?, decided_by = ?, decided_at = NOW() WHERE id = ?',
        [decision, sess.user.id, appId]
      );

      if (decision === 'approved' && app.role_type === 'host') {
        await pool.query(
          'UPDATE events SET host_name = ?, host_user_id = ?, host_open = 0 WHERE id = ?',
          [app.user_display_name || app.user_name, app.user_id, app.event_id]
        );
      }

      return sendJson(res, 200, { ok: true, status: decision });
    }

    // GET /api/admin/users
    if (pathname === '/api/admin/users' && method === 'GET') {
      const [rows] = await pool.query(
        'SELECT id, email, name, display_name, role, phone, avatar_url, created_at FROM users ORDER BY created_at DESC LIMIT 300'
      );
      return sendJson(res, 200, { ok: true, users: rows });
    }

    // PATCH /api/admin/users/:id
    const adminUserMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserMatch && method === 'PATCH') {
      const targetId = Number(adminUserMatch[1]);
      const b = await readJsonBody(req);
      const role = cleanStr(b.role, 20).toLowerCase();
      if (!VALID_ROLES.has(role)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid role.' });
      }
      await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, targetId]);
      const [rows] = await pool.query(
        'SELECT id, email, name, display_name, role, phone, avatar_url, created_at FROM users WHERE id = ? LIMIT 1',
        [targetId]
      );
      if (!rows.length) return sendJson(res, 404, { ok: false, error: 'User not found.' });
      return sendJson(res, 200, { ok: true, user: rows[0] });
    }

    // GET /api/admin/referrals
    if (pathname === '/api/admin/referrals' && method === 'GET') {
      const [rows] = await pool.query('SELECT * FROM opendex_referrals ORDER BY created_at DESC LIMIT 200');
      return sendJson(res, 200, { ok: true, referrals: rows });
    }

    // POST /api/admin/opendex-sync
    if (pathname === '/api/admin/opendex-sync' && method === 'POST') {
      const b = await readJsonBody(req, 262144);
      let incoming = Array.isArray(b.events) ? b.events : null;

      if (!incoming) {
        const syncUrl = cleanStr(b.url, 500) || process.env.OPENDEX_SYNC_URL || '';
        if (!syncUrl) {
          return sendJson(res, 400, {
            ok: false,
            error: 'Provide an events array in the request body or configure OPENDEX_SYNC_URL.'
          });
        }
        const resp = await fetch(syncUrl, { headers: { Accept: 'application/json' } });
        if (!resp.ok) {
          return sendJson(res, 502, { ok: false, error: `OpenDex endpoint returned HTTP ${resp.status}` });
        }
        const payload = await resp.json();
        incoming = Array.isArray(payload) ? payload : (Array.isArray(payload.events) ? payload.events : []);
      }

      let updated = 0;
      let skipped = 0;
      for (const item of incoming) {
        const eventDate = cleanStr(item.event_date || item.date, 20);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
          skipped++;
          continue;
        }
        const djName = cleanStr(item.dj_name || item.dj, 200);
        const opendexUrl = cleanStr(item.opendex_url || item.url, 500);
        const djConfirmed = item.dj_confirmed !== undefined ? (item.dj_confirmed ? 1 : 0) : (djName && !/open call/i.test(djName) ? 1 : 0);

        const [result] = await pool.query(
          `UPDATE events
           SET dj_name = COALESCE(NULLIF(?, ''), dj_name),
               opendex_url = COALESCE(NULLIF(?, ''), opendex_url),
               dj_confirmed = ?,
               is_opendex = 1
           WHERE event_date = ?`,
          [djName, opendexUrl, djConfirmed, eventDate]
        );
        if (result.affectedRows > 0) updated++;
        else skipped++;
      }

      return sendJson(res, 200, { ok: true, updated, skipped, total: incoming.length });
    }

    return sendJson(res, 404, { ok: false, error: 'Admin endpoint not found.' });
  }

  return sendJson(res, 404, { ok: false, error: 'API endpoint not found.' });
}

const server = http.createServer(async (req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    return send(res, 400, 'Bad request');
  }

  if (urlPath.startsWith('/api/')) {
    try {
      await handleApi(req, res, urlPath);
    } catch (err) {
      const status = err && err.status ? err.status : 500;
      const msg = status < 500 ? err.message : 'Internal server error';
      if (status >= 500) console.error('[api error]', urlPath, err);
      sendJson(res, status, { ok: false, error: msg });
    }
    return;
  }

  const resolved = path.resolve(root, '.' + urlPath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return send(res, 403, 'Forbidden');
  }

  fs.stat(resolved, (err, stat) => {
    if (err) return send(res, 404, 'Not found');

    let filePath = resolved;
    if (stat.isDirectory()) {
      if (!urlPath.endsWith('/')) {
        res.writeHead(301, { Location: urlPath + '/' });
        return res.end();
      }
      filePath = path.join(resolved, 'index.html');
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) return send(res, 404, 'Not found');
      const ext = path.extname(filePath).toLowerCase();
      send(res, 200, data, types[ext] || 'application/octet-stream');
    });
  });
});

server.listen(port, () => {
  console.log(`Shanti site on port ${port}`);
  db.initDb().catch((err) => console.error('[db] startup init error:', err && err.message ? err.message : err));
});
