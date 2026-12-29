const fs = require('fs');
const path = require('path');
let mysql = null;
let mysqlLoadError = null;
try {
  mysql = require('mysql2/promise');
} catch (err) {
  mysqlLoadError = err && err.message ? err.message : String(err);
  console.error('[db] Failed to load mysql2/promise:', mysqlLoadError);
}

let pool = null;
let dbReady = false;
let lastError = null;

const DEFAULT_ADMIN_EMAILS = [
  'christophemeert@yahoo.com',
  'personrecords@gmail.com',
  'tim.comhaire@gmail.com'
];

function getAdminEmails() {
  const fromEnv = String(process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...fromEnv]);
}

const SEED_PROFILES = [
  // Founders: Tim left (10), Chris center (20), Sander right (30)
  {
    slug: 'tim',
    email: 'tim.comhaire@gmail.com',
    display_name: 'Tim',
    section: 'founder',
    role_label: 'Co-founder',
    short_bio: 'Co-founder and board member of shanti.gent vzw and co-organizer of weekly Thursday Somatic Tribal Ecstatic Dance in Ghent.',
    full_bio: 'Co-founder and board member of shanti.gent vzw and co-organizer of weekly Thursday Somatic Tribal Ecstatic Dance in Ghent. Musician and kora player rooted in Ghent\'s ecstatic dance and Shanti community for years, Tim helps hold the space, care for the floor, and keep every gathering grounded, musical, and welcoming.',
    photo_url: '/team/photos/tim.jpg',
    external_url: '',
    external_label: '',
    sort_order: 10
  },
  {
    slug: 'chris',
    email: 'christophemeert@yahoo.com',
    display_name: 'Chris',
    section: 'founder',
    role_label: 'Co-founder',
    short_bio: 'Engineer-architect, composer, and community builder — from Ecstatic Dance in India and a Spanish burncamp to Amara Village and Shanti in Ghent.',
    full_bio: 'Engineer-architect, composer, and community builder whose path wound from Ecstatic Dance in India and a Spanish burncamp to creating Amara Village — a forest project in Spain dedicated to healing people. In Ghent he created and nurtured the Shanti community home and co-created the Somatic Tribal Ecstatic Dance tribe.',
    photo_url: '/team/photos/chris.jpg',
    external_url: 'https://www.shanti.gent/amara-village/',
    external_label: 'Explore Amara Village',
    sort_order: 20
  },
  {
    slug: 'sander',
    email: 'personrecords@gmail.com',
    display_name: 'Sander',
    section: 'founder',
    role_label: 'Co-founder',
    short_bio: 'Ghent DJ known as Person, founder of Opendex, and co-founder of Ita Vero BV — building open, fair spaces where artists and dancefloors meet.',
    full_bio: 'Ghent-based DJ performing as Person and founder of Opendex, an open platform connecting DJs, artists, and venues. He also co-founded Ita Vero BV in Ghent, an app development studio redefining how artists and fans engage with their creations and the studio behind MixLog.',
    photo_url: '/team/photos/sander.jpg',
    external_url: 'https://opendex.dj/',
    external_label: 'Visit Opendex.dj',
    sort_order: 30
  },
  // Hosts
  {
    slug: 'iris',
    email: null,
    display_name: 'Iris',
    section: 'host',
    role_label: 'Host · Space Holder',
    short_bio: 'Warm-hearted Shanti host opening the Thursday circle and guiding dancers into embodied presence.',
    full_bio: 'Iris is one of the warm hearts holding space at Somatic Tribal Ecstatic Dance in Ghent — guiding the opening landing, welcoming newcomers, and tending the collective energy from first breath to closing circle.',
    photo_url: '/team/photos/iris.jpg',
    external_url: '',
    external_label: '',
    sort_order: 10
  },
  {
    slug: 'igor',
    email: 'spacestudent11@gmail.com',
    display_name: 'Igor',
    section: 'host',
    role_label: 'Host · Space Holder',
    short_bio: 'Dedicated Shanti host holding grounded somatic openings and caring for the Thursday dance floor.',
    full_bio: 'Igor is a core host of Somatic Tribal Ecstatic Dance at Etage Tropical in Ghent — welcoming the tribe, guiding grounded somatic warm-ups, and keeping the dance floor safe, playful, and deeply connected.',
    photo_url: '/team/photos/igor.jpg',
    external_url: '',
    external_label: '',
    sort_order: 20
  },
  {
    slug: 'nancy',
    email: 'lichtbron1979nm@gmail.com',
    display_name: 'Nancy',
    section: 'host',
    role_label: 'Host · Space Holder',
    short_bio: 'Shanti host bringing warmth, care, and luminous presence to our Ghent dance circles.',
    full_bio: 'Nancy brings warmth, care, and luminous presence to Shanti\'s dance gatherings in Ghent — inviting dancers to drop out of the mind, arrive in the body, and connect honestly on the floor.',
    photo_url: '/team/photos/nancy.jpg',
    external_url: '',
    external_label: '',
    sort_order: 30
  },
  {
    slug: 'marieke',
    email: null,
    display_name: 'Marieke',
    section: 'host',
    role_label: 'Host · Space Holder',
    short_bio: 'Shanti host opening the floor with gentle somatic awareness and joyful community spirit.',
    full_bio: 'Marieke is part of the Shanti hosting circle in Ghent, guiding dancers into somatic presence and tending the shared rhythm of our Thursday nights.',
    photo_url: '',
    external_url: '',
    external_label: '',
    sort_order: 50
  },
  // Resident DJs
  {
    slug: 'person',
    email: 'personrecords@gmail.com',
    display_name: 'Person',
    section: 'dj',
    role_label: 'Resident DJ · Opendex Founder',
    short_bio: 'Resident selector crafting deep, eclectic ecstatic journeys at Etage Tropical.',
    full_bio: 'Person (Sander Boone) is a Ghent-based resident DJ and founder of Opendex. His ecstatic dance sets weave organic textures, tribal grooves, and unexpected emotional peaks tailored to the live pulse of the room.',
    photo_url: '/team/photos/sander.jpg',
    external_url: 'https://opendex.dj/',
    external_label: 'Listen on Opendex',
    sort_order: 10
  },
  {
    slug: 'ojito',
    email: null,
    display_name: 'Ojito',
    section: 'dj',
    role_label: 'Resident DJ',
    short_bio: 'Resident selector bringing rhythmic warmth and playful sonic storytelling to the Thursday floor.',
    full_bio: 'Ojito is a resident DJ of Somatic Tribal Ecstatic Dance in Ghent, guiding dancers through rich rhythmic waves, global grooves, and soulful downtempo landings.',
    photo_url: '/team/photos/ojito.jpg',
    external_url: '',
    external_label: '',
    sort_order: 20
  },
  {
    slug: 'floating-lola',
    email: null,
    display_name: 'Floating Lola',
    section: 'dj',
    role_label: 'Resident DJ',
    short_bio: 'Resident selector weaving hypnotic grooves, organic beats, and heart-opening waves.',
    full_bio: 'Floating Lola shapes deeply immersive Thursday ecstatic dance journeys in Ghent — blending organic percussion, basslines, and tender melodies that invite effortless movement.',
    photo_url: '/team/photos/floating-lola.jpg',
    external_url: '',
    external_label: '',
    sort_order: 30
  },
  {
    slug: 'ikari',
    email: null,
    display_name: 'Ikari',
    section: 'dj',
    role_label: 'Resident DJ',
    short_bio: 'Resident selector known for dynamic waves, tribal rhythms, and crisp sound design.',
    full_bio: 'Ikari is a resident DJ at Shanti\'s Somatic Tribal Ecstatic Dance in Ghent, crafting high-energy peaks and grounded meditative descents that carry the whole room together.',
    photo_url: '/team/photos/ikari.jpg',
    external_url: '',
    external_label: '',
    sort_order: 40
  },
  {
    slug: 'a-sar-u',
    email: null,
    display_name: 'A-Sar-U',
    section: 'dj',
    role_label: 'Resident DJ',
    short_bio: 'Resident selector blending world rhythms, deep bass, and ceremonial dance-floor energy.',
    full_bio: 'A-Sar-U is a resident selector at Shanti in Ghent, taking dancers on expansive sonic voyages rooted in tribal percussion, atmospheric electronics, and deep release.',
    photo_url: '/team/photos/a-sar-u.jpg',
    external_url: '',
    external_label: '',
    sort_order: 50
  },
  // Tribe
  {
    slug: 'michael',
    email: 'michaelborms1@gmail.com',
    display_name: 'Michael',
    section: 'assistant',
    role_label: 'Assistant',
    short_bio: 'Beloved member of the Shanti tribe in Ghent, helping keep the community warm and alive.',
    full_bio: 'Michael is part of the core Shanti tribe in Ghent — a familiar smiling face on the dance floor and a pillar of the community spirit that makes every gathering feel like home.',
    photo_url: '/team/photos/michael.jpg',
    external_url: '',
    external_label: '',
    sort_order: 10
  }
];

function slugifyName(name) {
  const base = String(name || 'member')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'member';
  return base;
}

function roleToSection(role) {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'host') return 'host';
  if (r === 'assistant' || r === 'helper') return 'assistant';
  if (r === 'dj') return 'dj';
  if (r === 'teacher') return 'teacher';
  if (r === 'ambassador') return 'ambassador';
  return 'member';
}

function roleToLabel(role) {
  const r = String(role || '').trim().toLowerCase();
  if (r === 'host') return 'Host · Space Holder';
  if (r === 'assistant' || r === 'helper') return 'Assistant';
  if (r === 'dj') return 'Resident DJ';
  if (r === 'teacher') return 'Shanti Teacher';
  if (r === 'ambassador') return 'Shanti Ambassador';
  return 'Shanti Tribe Member';
}

async function ensureInvitedProfile(poolRef, opts) {
  if (!poolRef || !opts) return null;
  const email = String(opts.email || '').trim().toLowerCase();
  const displayName = String(opts.displayName || '').trim();
  const roleHint = String(opts.roleHint || '').trim().toLowerCase();
  const profileSlug = opts.profileSlug ? String(opts.profileSlug).trim().toLowerCase() : null;
  if (!email || !displayName) return null;
  if (['invites@shanti.gent', 'events@shanti.gent', 'administration@shanti.gent', 'ultrameert@gmail.com'].includes(email)) {
    return null;
  }
  const section = roleToSection(roleHint);
  if (!['host', 'assistant', 'dj', 'teacher'].includes(section)) return null;

  if (profileSlug) {
    const [bySlug] = await poolRef.query('SELECT slug FROM team_profiles WHERE slug = ? LIMIT 1', [profileSlug]);
    if (bySlug.length) return bySlug[0].slug;
  }
  const [byEmail] = await poolRef.query(
    'SELECT slug, section FROM team_profiles WHERE LOWER(email) = ? LIMIT 1',
    [email]
  );
  if (byEmail.length) {
    const cur = String(byEmail[0].section || '').toLowerCase();
    if (cur === 'member' || cur === 'tribe') {
      await poolRef.query('UPDATE team_profiles SET section = ?, role_label = ? WHERE slug = ?', [section, roleToLabel(roleHint), byEmail[0].slug]);
    }
    return byEmail[0].slug;
  }
  const baseSlug = slugifyName(displayName || email.split('@')[0]);
  let candidate = baseSlug;
  let suffix = 2;
  while (true) {
    const [exists] = await poolRef.query('SELECT slug FROM team_profiles WHERE slug = ? LIMIT 1', [candidate]);
    if (!exists.length) break;
    candidate = `${baseSlug}-${suffix++}`;
  }
  await poolRef.query(
    `INSERT INTO team_profiles
      (slug, user_id, email, display_name, section, role_label, short_bio, full_bio, photo_url, sort_order)
     VALUES (?, NULL, ?, ?, ?, ?, '', '', '', 100)`,
    [candidate, email, displayName, section, roleToLabel(roleHint)]
  );
  return candidate;
}

async function ensureUserProfilesLinked(poolRef, userRow, inviteProfileSlug) {
  if (!poolRef || !userRow) return [];
  const email = String(userRow.email || '').trim().toLowerCase();
  const userId = userRow.id;

  if (email) {
    await poolRef.query(
      'UPDATE team_profiles SET user_id = ? WHERE LOWER(email) = ? AND (user_id IS NULL OR user_id = 0)',
      [userId, email]
    );
  }

  // Shared Shanti mailboxes (e.g. invites@shanti.gent) are senders, never Tribe/Team members.
  if (['invites@shanti.gent', 'events@shanti.gent', 'administration@shanti.gent'].includes(email)) {
    await poolRef.query('DELETE FROM team_profiles WHERE LOWER(email) = ?', [email]).catch(() => {});
    return [];
  }

  if (inviteProfileSlug) {
    const cleanSlug = String(inviteProfileSlug).trim().toLowerCase();
    if (cleanSlug) {
      await poolRef.query(
        `UPDATE team_profiles
         SET user_id = ?, email = CASE WHEN email IS NULL OR email = '' THEN ? ELSE email END
         WHERE slug = ? AND (user_id IS NULL OR user_id = 0 OR user_id = ?)`,
        [userId, email || null, cleanSlug, userId]
      );
    }
  }

  const [owned] = await poolRef.query(
    'SELECT slug, section, role_label FROM team_profiles WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = ?)',
    [userId, email]
  );

  const desiredSection = roleToSection(userRow.role);
  const desiredLabel = roleToLabel(userRow.role);

  if (owned.length === 0) {
    const baseSlug = slugifyName(userRow.display_name || userRow.name || email.split('@')[0]);
    let candidate = baseSlug;
    let suffix = 2;
    while (true) {
      const [exists] = await poolRef.query('SELECT slug FROM team_profiles WHERE slug = ? LIMIT 1', [candidate]);
      if (!exists.length) break;
      candidate = `${baseSlug}-${suffix++}`;
    }
    await poolRef.query(
      `INSERT INTO team_profiles
        (slug, user_id, email, display_name, section, role_label, short_bio, full_bio, photo_url, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 100)`,
      [
        candidate,
        userId,
        email || null,
        userRow.display_name || userRow.name || 'Tribe Member',
        desiredSection,
        desiredLabel,
        userRow.bio || '',
        userRow.bio || '',
        userRow.avatar_url || ''
      ]
    );
  } else if (['host', 'assistant', 'dj', 'teacher', 'ambassador'].includes(desiredSection)) {
    for (const row of owned) {
      const curSec = String(row.section || '').toLowerCase();
      if (curSec === 'member' || curSec === 'tribe' || curSec === 'helper') {
        const curLabel = String(row.role_label || '').trim();
        const nextLabel = (!curLabel || curLabel === 'Shanti Tribe' || curLabel === 'Shanti Tribe Member')
          ? desiredLabel
          : curLabel;
        await poolRef.query(
          'UPDATE team_profiles SET section = ?, role_label = ? WHERE slug = ?',
          [desiredSection, nextLabel, row.slug]
        );
      }
    }
  }

  const [finalOwned] = await poolRef.query(
    'SELECT slug FROM team_profiles WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = ?)',
    [userId, email]
  );
  return finalOwned.map((r) => r.slug);
}


const SEED_ATMOSPHERE_PHOTOS = [
  { sort_order: 10, caption: 'Candlelit DJ booth & piano', static_path: '/atmospheres/photos/08.jpg' },
  { sort_order: 20, caption: 'Live handpan session', static_path: '/atmospheres/photos/05.jpg' },
  { sort_order: 30, caption: 'Welcome chalkboard & fairy lights', static_path: '/atmospheres/photos/01.jpg' },
  { sort_order: 40, caption: 'Live keyboard in red glow', static_path: '/atmospheres/photos/02.jpg' },
  { sort_order: 50, caption: 'Warm chill mat after dance', static_path: '/atmospheres/photos/03.jpg' },
  { sort_order: 60, caption: 'Joyful dancer by fairy lights', static_path: '/atmospheres/photos/04.jpg' },
  { sort_order: 70, caption: 'Candlelit lounge & star lights', static_path: '/atmospheres/photos/06.jpg' },
  { sort_order: 80, caption: 'Opening & closing circle', static_path: '/atmospheres/photos/07.jpg' },
  { sort_order: 90, caption: 'Warm floor cushions', static_path: '/atmospheres/photos/09.jpg' },
  { sort_order: 100, caption: 'DJ booth in neon & candlelight', static_path: '/atmospheres/photos/10.jpg' },
  { sort_order: 110, caption: 'Tribe circle resting together under fairy lights', static_path: '/atmospheres/photos/11.jpg' },
  { sort_order: 120, caption: 'Ecstatic dancefloor energy (AI-generated dancers — honoring immediacy)', static_path: '/atmospheres/photos/12.jpg' },
  { sort_order: 130, caption: 'Dance circle under fairy lights (AI-generated dancers — honoring immediacy)', static_path: '/atmospheres/photos/13.jpg' },
  { sort_order: 140, caption: 'Intergalactic tribe, creatures & dinosaurs on the floor (AI-generated — honoring immediacy)', static_path: '/atmospheres/photos/14.jpg' },
  { sort_order: 150, caption: 'Soonish: Somatically expanding on Mars.', static_path: '/atmospheres/photos/15.jpg' }
];

async function ensureAtmospherePhotosSeeded(poolRef) {
  if (!poolRef) return;
  const [rows] = await poolRef.query('SELECT COUNT(*) AS c FROM atmosphere_photos');
  const count = Number(rows[0] && rows[0].c ? rows[0].c : 0);
  if (count === 0) {
    for (const p of SEED_ATMOSPHERE_PHOTOS) {
      await poolRef.query(
        'INSERT INTO atmosphere_photos (sort_order, caption, mime_type, static_path) VALUES (?, ?, ?, ?)',
        [p.sort_order, p.caption, 'image/jpeg', p.static_path]
      );
    }
  } else if (count === 11) {
    const extra = SEED_ATMOSPHERE_PHOTOS.slice(11);
    const [existing] = await poolRef.query(
      "SELECT static_path FROM atmosphere_photos WHERE static_path IN ('/atmospheres/photos/12.jpg','/atmospheres/photos/13.jpg','/atmospheres/photos/14.jpg','/atmospheres/photos/15.jpg')"
    );
    if (!existing || existing.length === 0) {
      for (const p of extra) {
        await poolRef.query(
          'INSERT INTO atmosphere_photos (sort_order, caption, mime_type, static_path) VALUES (?, ?, ?, ?)',
          [p.sort_order, p.caption, 'image/jpeg', p.static_path]
        );
      }
    }
  }
}

function isConfigured() {
  return Boolean(
    process.env.DB_HOST &&
    process.env.DB_NAME &&
    process.env.DB_USER &&
    process.env.DB_PASSWORD
  );
}

function getPool() {
  return dbReady ? pool : null;
}

function isDbReady() {
  return dbReady && Boolean(pool);
}

function getLastError() {
  return lastError;
}

const SPANISH_BURN_INTEREST = 'Spanish burn (WoM)';
const SPANISH_BURN_ALIASES = new Set(['waves of music', 'elsewhere burn', 'burn festivals', 'spanish burn', 'spanish burn (wom)']);

function canonicalInterest(value) {
  if (typeof value !== 'string') return value;
  const key = value.replace(/\s+/g, ' ').trim().toLowerCase();
  return SPANISH_BURN_ALIASES.has(key) ? SPANISH_BURN_INTEREST : value;
}

function interestsNeedMerge(list) {
  if (!Array.isArray(list)) return false;
  let count = 0;
  for (const item of list) {
    if (canonicalInterest(item) !== item) return true;
    if (item === SPANISH_BURN_INTEREST && ++count > 1) return true;
  }
  return false;
}

// Merge only the burn-related interests; preserve every other saved interest and its order.
function normalizeStoredInterests(list) {
  if (!interestsNeedMerge(list)) return list;
  const out = [];
  let merged = false;
  for (const item of list) {
    const value = canonicalInterest(item);
    if (value === SPANISH_BURN_INTEREST) {
      if (merged) continue;
      merged = true;
    }
    out.push(value);
  }
  return out;
}

async function migrateSpanishBurnInterests(pool) {
  const [rows] = await pool.query('SELECT id, interests FROM users WHERE interests IS NOT NULL');
  let changed = 0;
  for (const row of rows) {
    let list = row.interests;
    try {
      if (Buffer.isBuffer(list)) list = list.toString('utf8');
      if (typeof list === 'string') list = JSON.parse(list);
    } catch (_) { continue; }
    if (!interestsNeedMerge(list)) continue;
    const next = JSON.stringify(normalizeStoredInterests(list));
    const original = Buffer.isBuffer(row.interests) ? row.interests.toString('utf8') : row.interests;
    const [result] = await pool.query(
      'UPDATE users SET interests = ? WHERE id = ? AND interests = ?',
      [next, row.id, typeof original === 'string' ? original : JSON.stringify(original)]
    );
    if (result && result.affectedRows) changed++;
  }
  if (changed) console.log('[db] Merged Spanish burn (WoM) interests for ' + changed + ' users.');
  return changed;
}

async function initDb() {
  if (!mysql) {
    dbReady = false;
    lastError = 'mysql2 not installed: ' + (mysqlLoadError || 'unknown');
    return false;
  }
  if (!isConfigured()) {
    dbReady = false;
    lastError = 'DB environment variables not configured';
    console.log('[db] MySQL env vars not set; running in static/no-db mode.');
    return false;
  }

  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      database: process.env.DB_NAME,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      charset: 'utf8mb4',
      dateStrings: ['DATE'],
      connectTimeout: 8000
    });

    await pool.query('SELECT 1');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        name VARCHAR(120) NOT NULL,
        display_name VARCHAR(120),
        role VARCHAR(20) NOT NULL DEFAULT 'member',
        password_hash VARCHAR(255) NOT NULL,
        phone VARCHAR(60),
        avatar_url VARCHAR(512) NULL,
        oauth_provider VARCHAR(32) NULL,
        oauth_sub VARCHAR(191) NULL,
        shanti_email VARCHAR(255) NULL,
        favorite_feline VARCHAR(32) NULL,
        bio TEXT,
        interests TEXT,
        email_prefs TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Idempotent column migrations on users for OAuth & avatar support
    const [userCols] = await pool.query('SHOW COLUMNS FROM users');
    const existingUserCols = new Set(userCols.map((c) => String(c.Field || '').toLowerCase()));
    if (!existingUserCols.has('avatar_url')) {
      await pool.query('ALTER TABLE users ADD COLUMN avatar_url VARCHAR(512) NULL');
    }
    if (!existingUserCols.has('oauth_provider')) {
      await pool.query('ALTER TABLE users ADD COLUMN oauth_provider VARCHAR(32) NULL');
    }
    if (!existingUserCols.has('oauth_sub')) {
      await pool.query('ALTER TABLE users ADD COLUMN oauth_sub VARCHAR(191) NULL');
    }
    if (!existingUserCols.has('shanti_email')) {
      await pool.query('ALTER TABLE users ADD COLUMN shanti_email VARCHAR(255) NULL');
    }
    if (!existingUserCols.has('favorite_feline')) {
      await pool.query('ALTER TABLE users ADD COLUMN favorite_feline VARCHAR(32) NULL');
    }

    // One-time idempotent backfill: give every existing user without a feline a distinct one (by user id)
    try {
      const FELINE_ORDER = ['tiger', 'jaguar', 'lynx', 'puma', 'cat', 'kitty', 'lion'];
      // Fixed felines chosen by the founders
      await pool.query("UPDATE users SET favorite_feline = 'lion' WHERE LOWER(email) = 'christophemeert@yahoo.com' AND (favorite_feline IS NULL OR favorite_feline <> 'lion')");
      await pool.query("UPDATE users SET favorite_feline = 'kitty' WHERE LOWER(email) = 'tim.comhaire@gmail.com' AND (favorite_feline IS NULL OR favorite_feline <> 'kitty')");
      const [usedRows] = await pool.query("SELECT favorite_feline AS f, COUNT(*) AS n FROM users WHERE favorite_feline IS NOT NULL AND favorite_feline <> '' GROUP BY favorite_feline");
      const counts = {};
      FELINE_ORDER.forEach((f) => { counts[f] = 0; });
      (usedRows || []).forEach((r) => { if (counts[r.f] !== undefined) counts[r.f] = Number(r.n) || 0; });
      const [missing] = await pool.query("SELECT id FROM users WHERE favorite_feline IS NULL OR favorite_feline = '' ORDER BY id ASC");
      for (const row of (missing || [])) {
        let pick = FELINE_ORDER[0];
        for (const f of FELINE_ORDER) { if (counts[f] < counts[pick]) pick = f; }
        counts[pick] += 1;
        await pool.query("UPDATE users SET favorite_feline = ? WHERE id = ? AND (favorite_feline IS NULL OR favorite_feline = '')", [pick, row.id]);
      }
    } catch (felineErr) {
      console.error('[db] feline backfill skipped:', felineErr && felineErr.message ? felineErr.message : felineErr);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        token VARCHAR(128) PRIMARY KEY,
        user_id INT NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        event_date DATE NOT NULL,
        series VARCHAR(120) NOT NULL,
        title VARCHAR(200) NOT NULL,
        venue VARCHAR(200),
        doors_time VARCHAR(20),
        workshop_time VARCHAR(20),
        dance_time VARCHAR(20),
        closing_time VARCHAR(20),
        dj_name VARCHAR(200),
        dj_confirmed TINYINT(1) DEFAULT 0,
        is_opendex TINYINT(1) DEFAULT 0,
        opendex_url VARCHAR(500),
        host_name VARCHAR(200),
        host_user_id INT NULL,
        host_open TINYINT(1) DEFAULT 1,
        helpers_needed INT DEFAULT 2,
        helper_arrival_note VARCHAR(255),
        notes TEXT,
        flyer_url VARCHAR(500),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_date_series (event_date, series)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Idempotent column migration on events for confirmed assistants (JSON array of up to 2 names)
    const [eventCols] = await pool.query('SHOW COLUMNS FROM events');
    const existingEventCols = new Set(eventCols.map((c) => String(c.Field || '').toLowerCase()));
    if (!existingEventCols.has('assistants_confirmed')) {
      await pool.query('ALTER TABLE events ADD COLUMN assistants_confirmed TEXT NULL');
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS event_shift_invites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        event_id INT NOT NULL,
        role_type VARCHAR(20) NOT NULL,
        person_name VARCHAR(160) NOT NULL,
        person_email VARCHAR(255) DEFAULT '',
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        invited_by INT NULL,
        invited_at DATETIME NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_event_role_person (event_id, role_type, person_name),
        INDEX idx_esi_event (event_id),
        INDEX idx_esi_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS role_applications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        event_id INT NOT NULL,
        user_id INT NOT NULL,
        role_type VARCHAR(20) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        decided_by INT NULL,
        decided_at DATETIME NULL,
        INDEX idx_event_role (event_id, role_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS opendex_referrals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        referrer_name VARCHAR(120) NOT NULL,
        contact_name VARCHAR(120),
        email VARCHAR(200),
        phone VARCHAR(60),
        note TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS team_profiles (
        slug VARCHAR(80) PRIMARY KEY,
        user_id INT NULL,
        email VARCHAR(255) NULL,
        display_name VARCHAR(160) NOT NULL,
        section VARCHAR(40) NOT NULL DEFAULT 'member',
        role_label VARCHAR(160) DEFAULT '',
        short_bio TEXT,
        full_bio TEXT,
        photo_url VARCHAR(512) DEFAULT '',
        photo_blob MEDIUMBLOB NULL,
        photo_mime VARCHAR(64) DEFAULT '',
        external_url VARCHAR(512) DEFAULT '',
        external_label VARCHAR(120) DEFAULT '',
        sort_order INT DEFAULT 100,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_tp_user (user_id),
        INDEX idx_tp_email (email),
        INDEX idx_tp_section (section)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    try {
      const [tpCols] = await pool.query('SHOW COLUMNS FROM team_profiles');
      if (!tpCols.some((c) => String(c.Field || '').toLowerCase() === 'teacher_categories')) {
        await pool.query('ALTER TABLE team_profiles ADD COLUMN teacher_categories TEXT NULL');
      }
    } catch (e) { console.warn('teacher_categories migration skipped:', e.message); }

    // Teacher opt-in + up to 3 lesson slots (name + description) per profile
    try {
      const [tpCols2] = await pool.query('SHOW COLUMNS FROM team_profiles');
      const tpNames = new Set(tpCols2.map((c) => String(c.Field || '').toLowerCase()));
      if (!tpNames.has('is_teacher')) {
        await pool.query('ALTER TABLE team_profiles ADD COLUMN is_teacher TINYINT(1) NULL DEFAULT NULL');
      }
      if (!tpNames.has('teacher_lessons')) {
        await pool.query('ALTER TABLE team_profiles ADD COLUMN teacher_lessons MEDIUMTEXT NULL');
      }
      const [uCols2] = await pool.query('SHOW COLUMNS FROM users');
      if (!uCols2.some((c) => String(c.Field || '').toLowerCase() === 'is_teacher')) {
        await pool.query('ALTER TABLE users ADD COLUMN is_teacher TINYINT(1) NULL DEFAULT NULL');
      }
    } catch (e) { console.warn('teacher lessons migration skipped:', e.message); }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS invitations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        token VARCHAR(96) UNIQUE NOT NULL,
        email VARCHAR(255) NOT NULL,
        profile_slug VARCHAR(80) NULL,
        display_name VARCHAR(160) DEFAULT '',
        role_hint VARCHAR(80) DEFAULT 'member',
        inviter_name VARCHAR(160) DEFAULT '',
        custom_message TEXT NULL,
        invited_by_user_id INT NULL,
        status VARCHAR(32) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        accepted_at TIMESTAMP NULL,
        INDEX idx_inv_email (email),
        INDEX idx_inv_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    try {
      const [invCols] = await pool.query('SHOW COLUMNS FROM invitations');
      if (!invCols.some((c) => String(c.Field || '').toLowerCase() === 'custom_message')) {
        await pool.query('ALTER TABLE invitations ADD COLUMN custom_message TEXT NULL');
      }
    } catch (e) { console.warn('invitations.custom_message migration skipped:', e.message); }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS atmosphere_photos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sort_order INT NOT NULL DEFAULT 0,
        caption VARCHAR(255) DEFAULT '',
        mime_type VARCHAR(64) DEFAULT 'image/jpeg',
        image_blob MEDIUMBLOB NULL,
        static_path VARCHAR(255) DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_atm_sort (sort_order, id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);


    await pool.query(`
      CREATE TABLE IF NOT EXISTS custom_lists (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(160) NOT NULL,
        description VARCHAR(500) DEFAULT '',
        created_by_user_id INT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS custom_list_members (
        id INT AUTO_INCREMENT PRIMARY KEY,
        list_id INT NOT NULL,
        email VARCHAR(255) NOT NULL,
        display_name VARCHAR(160) DEFAULT '',
        added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_list_email (list_id, email),
        INDEX idx_list_id (list_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS catfish_scores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        player_name VARCHAR(120) NOT NULL,
        mode VARCHAR(32) NOT NULL,
        score DOUBLE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_catfish_mode_score (mode, score),
        INDEX idx_catfish_user_mode (user_id, mode)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS site_asset_overrides (
        path VARCHAR(255) NOT NULL PRIMARY KEY,
        mime_type VARCHAR(64) NOT NULL,
        data LONGBLOB NOT NULL,
        size_bytes INT UNSIGNED NOT NULL,
        sha256 CHAR(64) NOT NULL,
        updated_by VARCHAR(191) DEFAULT '',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Contact form messages (public /contact/ form -> co-founder Questions inbox at /questions/)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS contact_messages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category VARCHAR(32) NOT NULL,
        sender_name VARCHAR(160) NOT NULL,
        sender_email VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        status VARCHAR(24) NOT NULL DEFAULT 'new',
        handled_by_user_id INT NULL,
        internal_note VARCHAR(500) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_contact_cat_status_created (category, status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    // Idempotent rename: OpenDex -> Opendex in existing text columns (case-sensitive)
    const OPENDEX_RENAME_COLUMNS = {
      events: ['title', 'series', 'dj_name', 'notes', 'helper_arrival_note', 'venue'],
      team_profiles: ['display_name', 'role_label', 'short_bio', 'full_bio', 'external_label']
    };
    for (const [table, cols] of Object.entries(OPENDEX_RENAME_COLUMNS)) {
      for (const col of cols) {
        await pool.query(
          "UPDATE " + table + " SET " + col + " = REPLACE(" + col + ", 'OpenDex', 'Opendex') WHERE BINARY " + col + " LIKE '%OpenDex%'"
        ).catch((e) => console.error('[opendex rename ' + table + '.' + col + ']', e.message));
      }
    }

    // Remove shared-mailbox pseudo members (invites@shanti.gent is only the invite email sender)
    await pool.query(
      "DELETE FROM team_profiles WHERE slug = 'shanti-invites' OR LOWER(email) IN ('invites@shanti.gent','events@shanti.gent','administration@shanti.gent')"
    ).catch((e) => console.error('[cleanup shared mailbox profiles]', e.message));
    await pool.query("DELETE FROM users WHERE LOWER(email) = 'invites@shanti.gent'")
      .catch((e) => console.error('[cleanup invites user]', e.message));

    // Seed team_profiles (INSERT IGNORE + fill missing email/photo_url + founder order)
    for (const p of SEED_PROFILES) {
      await pool.query(
        `INSERT IGNORE INTO team_profiles
          (slug, email, display_name, section, role_label, short_bio, full_bio, photo_url, external_url, external_label, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          p.slug,
          p.email,
          p.display_name,
          p.section,
          p.role_label,
          p.short_bio,
          p.full_bio,
          p.photo_url,
          p.external_url,
          p.external_label,
          p.sort_order
        ]
      );
      if (p.email) {
        await pool.query(
          "UPDATE team_profiles SET email = ? WHERE slug = ? AND (email IS NULL OR email = '')",
          [p.email, p.slug]
        );
      }
      if (p.photo_url) {
        await pool.query(
          "UPDATE team_profiles SET photo_url = ? WHERE slug = ? AND (photo_url IS NULL OR photo_url = '')",
          [p.photo_url, p.slug]
        );
      }
      if (p.section === 'founder') {
        await pool.query(
          'UPDATE team_profiles SET sort_order = ? WHERE slug = ?',
          [p.sort_order, p.slug]
        );
        await pool.query(
          "UPDATE team_profiles SET display_name = ?, role_label = 'Co-founder' WHERE slug = ? AND display_name IN ('Chris (Christophe Meert)', 'Sander Boone', 'Tim Garcia Comhaire')",
          [p.display_name, p.slug]
        );
      }
    }

    // Michael Borms is an Assistant (publicly listed right after Hosts)
    await pool.query("UPDATE team_profiles SET section = 'assistant', role_label = 'Assistant' WHERE slug = 'michael' AND section IN ('tribe','member')")
      .catch((e) => console.error('[michael assistant]', e.message));

    // Remove test invite xcvx (ultrameert@gmail.com)
    await pool.query("DELETE FROM invitations WHERE LOWER(email) = 'ultrameert@gmail.com'")
      .catch((e) => console.error('[cleanup xcvx invite]', e.message));
    await pool.query("DELETE FROM team_profiles WHERE LOWER(email) = 'ultrameert@gmail.com'")
      .catch((e) => console.error('[cleanup xcvx profile]', e.message));

    // Sync all users with host/assistant/helper/dj/teacher roles into team_profiles
    try {
      const [roleUsers] = await pool.query(
        "SELECT id, email, name, display_name, role, avatar_url, bio FROM users WHERE role IN ('host','assistant','helper','dj','teacher')"
      );
      for (const u of roleUsers) {
        await ensureUserProfilesLinked(pool, u, null).catch((e) => console.error('[sync role user]', u.id, e.message));
      }
    } catch (e) {
      console.error('[sync role users]', e.message);
    }

    // Sync pending host/assistant invites into team_profiles so newly invited hosts appear on Meet Our Team
    try {
      const [pendingHostInvites] = await pool.query(
        "SELECT email, display_name, role_hint, profile_slug FROM invitations WHERE status = 'pending' AND LOWER(role_hint) IN ('host','assistant','helper','dj','teacher') AND display_name IS NOT NULL AND display_name <> ''"
      );
      for (const inv of pendingHostInvites) {
        await ensureInvitedProfile(pool, {
          email: inv.email,
          displayName: inv.display_name,
          roleHint: inv.role_hint,
          profileSlug: inv.profile_slug
        }).catch((e) => console.error('[sync invited host]', inv.email, e.message));
      }
    } catch (e) {
      console.error('[sync invited hosts]', e.message);
    }

    // Laura Parmentier teaches Twerking: make sure her teacher profile is public with a lesson name
    try {
      await pool.query("UPDATE team_profiles SET section = 'teacher' WHERE (LOWER(email) = 'laura.parmentier@icloud.com' OR slug = 'laura-parmentier') AND NOT (COALESCE(section, '') = 'host' AND EXISTS (SELECT 1 FROM users u WHERE (u.id = team_profiles.user_id OR LOWER(u.email) = LOWER(team_profiles.email)) AND u.role = 'host'))");
      await pool.query("UPDATE team_profiles SET photo_src = '/team/photos/laura-parmentier.jpg' WHERE (LOWER(email) = 'laura.parmentier@icloud.com' OR slug = 'laura-parmentier') AND (photo_src IS NULL OR photo_src = '')");
      await pool.query("UPDATE team_profiles SET teacher_categories = ? WHERE (LOWER(email) = 'laura.parmentier@icloud.com' OR slug = 'laura-parmentier') AND (teacher_categories IS NULL OR teacher_categories = '' OR teacher_categories = '[]')", [JSON.stringify(['Twerking'])]);
    } catch (e) {
      console.error('[seed laura teacher]', e.message);
    }

    // Remove Sophia as a host until she reconnects. Run once and keep a private
    // backup so her profile can be restored later. Never delete user accounts.
    const sophiaConn = await pool.getConnection();
    try {
      await sophiaConn.query(`
        CREATE TABLE IF NOT EXISTS removed_team_profile_backups (
          migration_key VARCHAR(100) PRIMARY KEY,
          profile_json LONGTEXT NULL,
          photo_blob MEDIUMBLOB NULL,
          removed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      await sophiaConn.beginTransaction();
      const [done] = await sophiaConn.query(
        "SELECT migration_key FROM removed_team_profile_backups WHERE migration_key = 'remove-sophia-20261228' FOR UPDATE"
      );
      if (!done.length) {
        const [rows] = await sophiaConn.query("SELECT * FROM team_profiles WHERE slug = 'sophia' FOR UPDATE");
        let profileJson = null;
        let photoBlob = null;
        if (rows.length) {
          const { photo_blob, ...profile } = rows[0];
          profileJson = JSON.stringify(profile);
          photoBlob = photo_blob || null;
        }
        await sophiaConn.query(
          "INSERT INTO removed_team_profile_backups (migration_key, profile_json, photo_blob) VALUES ('remove-sophia-20261228', ?, ?)",
          [profileJson, photoBlob]
        );
        await sophiaConn.query("DELETE FROM team_profiles WHERE slug = 'sophia'");
      }
      await sophiaConn.commit();
    } catch (e) {
      await sophiaConn.rollback().catch(() => {});
      throw e;
    } finally {
      sophiaConn.release();
    }

    // One-time removal of the three orphaned test profiles.
    // Photos and teacher lessons are stored in the team_profiles row itself.
    const testProfilesConn = await pool.getConnection();
    try {
      await testProfilesConn.query(`
        CREATE TABLE IF NOT EXISTS team_profile_cleanup_migrations (
          migration_key VARCHAR(100) PRIMARY KEY,
          completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
      await testProfilesConn.beginTransaction();
      const [done] = await testProfilesConn.query(
        "SELECT migration_key FROM team_profile_cleanup_migrations WHERE migration_key = 'remove-test-profiles-20261228' FOR UPDATE"
      );
      if (!done.length) {
        await testProfilesConn.query(
          "INSERT INTO team_profile_cleanup_migrations (migration_key) VALUES ('remove-test-profiles-20261228')"
        );
        await testProfilesConn.query(
          "DELETE FROM team_profiles WHERE slug IN (?, ?, ?) AND section <> 'founder'",
          ['teachertest', 'tim-assistantubus', 'tim-host']
        );
      }
      await testProfilesConn.commit();
    } catch (e) {
      await testProfilesConn.rollback().catch(() => {});
      throw e;
    } finally {
      testProfilesConn.release();
    }

    // Auto-seed events from data-seed/events-2027.json if events table is empty
    const [countRows] = await pool.query('SELECT COUNT(*) AS c FROM events');
    const count = Number(countRows[0] && countRows[0].c ? countRows[0].c : 0);
    if (count === 0) {
      const seedPath = path.join(__dirname, 'data-seed', 'events-2027.json');
      if (fs.existsSync(seedPath)) {
        const seedEvents = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
        if (Array.isArray(seedEvents) && seedEvents.length > 0) {
          for (const ev of seedEvents) {
            await pool.query(
              `INSERT IGNORE INTO events
                (event_date, series, title, venue, doors_time, workshop_time, dance_time, closing_time,
                 dj_name, dj_confirmed, is_opendex, opendex_url, host_name, host_open,
                 helpers_needed, helper_arrival_note, notes, flyer_url)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                ev.event_date,
                ev.series || 'Thursday Ecstatic Dance',
                ev.title || 'Somatic Tribal Ecstatic Dance',
                ev.venue || 'Etage Tropical · Gent',
                ev.doors_time || '18:30',
                ev.workshop_time || '19:00',
                ev.dance_time || '19:30',
                ev.closing_time || '22:00',
                ev.dj_name || '',
                ev.dj_confirmed ? 1 : 0,
                ev.is_opendex ? 1 : 0,
                ev.opendex_url || '',
                ev.host_name || 'Igor (fallback — open to claim)',
                ev.host_open ? 1 : 0,
                Number.isFinite(Number(ev.helpers_needed)) ? Number(ev.helpers_needed) : 2,
                ev.helper_arrival_note || 'Arrive 2 hours before the dance starts (17:30) for build-up & strike-down · €10 reduction',
                ev.notes || '',
                ev.flyer_url || ''
              ]
            );
          }
          console.log(`[db] Seeded ${seedEvents.length} events from data-seed/events-2027.json.`);
        }
      }
    }

    try {
      await migrateSpanishBurnInterests(pool);
    } catch (e) {
      console.error('[db] Spanish burn interest migration failed:', e && e.message ? e.message : e);
    }

    dbReady = true;
    lastError = null;
    console.log('[db] MySQL connected and tables ready.');
    return true;
  } catch (err) {
    dbReady = false;
    lastError = err && err.message ? err.message : String(err);
    console.error('[db] MySQL initialization failed:', lastError);
    return false;
  }
}

module.exports = {
  SEED_ATMOSPHERE_PHOTOS,
  ensureAtmospherePhotosSeeded,
  initDb,
  getPool,
  isDbReady,
  isConfigured,
  getLastError,
  getAdminEmails,
  DEFAULT_ADMIN_EMAILS,
  SEED_PROFILES,
  ensureUserProfilesLinked,
  ensureInvitedProfile,
  roleToSection,
  roleToLabel,
  canonicalInterest,
  interestsNeedMerge,
  normalizeStoredInterests,
  migrateSpanishBurnInterests
};
