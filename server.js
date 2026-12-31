const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');
const eventSchedule = require('./public/assets/events-schedule.js');
const catReviews = require('./cat-reviews');
const catPrivatePage = require('./cat-private-page');
const { buildInviteEmail, buildShiftInviteEmail } = require('./invite-email');

// ---- Persistent image/flyer overrides (stored in MySQL site_asset_overrides) ----
const ASSET_OVERRIDE_ALLOWED_PREFIXES = [
  'carousel-assets/',
  'somatic-tribal-ecstatic-dance/',
  'ecstatic-sundays/',
  'assets/og-upcoming/',
  'assets/og-tv/',
  'assets/',
  'team/photos/'
];
const ASSET_OVERRIDE_ALLOWED_EXTS = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif'
};
const ASSET_OVERRIDE_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
const assetOverrideIndex = new Map(); // normalized path -> { mimeType, sizeBytes, sha256, updatedAt }
let assetOverrideIndexLoaded = false;
let assetOverrideIndexPromise = null;

function normalizeAssetOverridePath(rawPath) {
  if (typeof rawPath !== 'string') return null;
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.length > 255) return null;
  if (/[\0\\?#[\x00-\x1f\x7f]/.test(trimmed)) return null;
  const stripped = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
  if (!stripped || stripped.startsWith('/')) return null;
  const segments = stripped.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..' || !/^[a-zA-Z0-9._-]+$/.test(seg)) {
      return null;
    }
  }
  const normalized = path.posix.normalize(stripped);
  if (normalized !== stripped) return null;
  if (!ASSET_OVERRIDE_ALLOWED_PREFIXES.some((prefix) => normalized.startsWith(prefix))) {
    return null;
  }
  const ext = path.posix.extname(normalized).toLowerCase();
  const expectedMime = ASSET_OVERRIDE_ALLOWED_EXTS[ext];
  if (!expectedMime) return null;
  return { path: normalized, ext, expectedMime };
}

function detectImageMimeFromMagicBytes(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return 'image/png';
  // GIF: GIF87a or GIF89a
  const gifSig = buf.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') return 'image/gif';
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) return 'image/webp';
  return null;
}

function parseAssetOverrideUpload(body, expectedMime) {
  const raw = typeof body.dataBase64 === 'string'
    ? body.dataBase64
    : (typeof body.data_base64 === 'string'
      ? body.data_base64
      : (typeof body.dataUrl === 'string' ? body.dataUrl : ''));
  const trimmed = raw.trim();
  if (!trimmed) {
    throw Object.assign(new Error('Missing dataBase64 image payload.'), { status: 400 });
  }
  let b64 = trimmed;
  let declaredMime = typeof body.contentType === 'string' ? body.contentType.trim().toLowerCase() : '';
  if (declaredMime === 'image/jpg') declaredMime = 'image/jpeg';

  if (trimmed.startsWith('data:')) {
    const m = trimmed.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!m) {
      throw Object.assign(new Error('Invalid image data URL.'), { status: 400 });
    }
    const urlMime = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
    if (!declaredMime) declaredMime = urlMime;
    b64 = m[2];
  }
  const compactB64 = b64.replace(/\s+/g, '');
  if (!compactB64 || !/^[A-Za-z0-9+/=]+$/.test(compactB64)) {
    throw Object.assign(new Error('Invalid base64 image data.'), { status: 400 });
  }
  const buf = Buffer.from(compactB64, 'base64');
  if (!buf.length) {
    throw Object.assign(new Error('Uploaded image is empty.'), { status: 400 });
  }
  if (buf.length > ASSET_OVERRIDE_MAX_BYTES) {
    throw Object.assign(new Error('Image exceeds maximum size of 10 MB.'), { status: 413 });
  }
  const detectedMime = detectImageMimeFromMagicBytes(buf);
  if (!detectedMime) {
    throw Object.assign(new Error('Invalid image data: unsupported or corrupted image header.'), { status: 400 });
  }
  if (detectedMime !== expectedMime) {
    throw Object.assign(
      new Error(`Image content (${detectedMime}) does not match file extension (${expectedMime}).`),
      { status: 400 }
    );
  }
  if (declaredMime && declaredMime !== detectedMime) {
    throw Object.assign(
      new Error(`Declared contentType (${declaredMime}) does not match detected image (${detectedMime}).`),
      { status: 400 }
    );
  }
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  return { buf, mimeType: detectedMime, sizeBytes: buf.length, sha256 };
}

function matchesIfNoneMatch(headerVal, etag) {
  if (!headerVal || !etag) return false;
  const raw = String(headerVal).trim();
  if (raw === '*') return true;
  const parts = raw.split(',').map((s) => s.trim());
  for (const part of parts) {
    if (part === etag || part === 'W/' + etag) return true;
  }
  return false;
}

async function refreshAssetOverrideIndex(pool) {
  if (!pool) return;
  try {
    const [rows] = await pool.query(
      'SELECT path, mime_type, size_bytes, sha256, updated_at FROM site_asset_overrides'
    );
    assetOverrideIndex.clear();
    for (const r of rows) {
      assetOverrideIndex.set(r.path, {
        mimeType: r.mime_type,
        sizeBytes: Number(r.size_bytes) || 0,
        sha256: r.sha256,
        updatedAt: r.updated_at || null
      });
    }
    assetOverrideIndexLoaded = true;
    console.log(`[assets] Loaded ${assetOverrideIndex.size} persistent asset override(s).`);
  } catch (err) {
    console.error('[assets] Failed to load asset override index:', err && err.message ? err.message : err);
  }
}

function ensureAssetOverrideIndexLoaded() {
  if (assetOverrideIndexLoaded || !db.isDbReady()) return Promise.resolve();
  if (!assetOverrideIndexPromise) {
    assetOverrideIndexPromise = refreshAssetOverrideIndex(db.getPool()).finally(() => {
      assetOverrideIndexPromise = null;
    });
  }
  return assetOverrideIndexPromise;
}

function getCurrentUpcomingOgImage() {
  const fallback = { url: 'https://www.shanti.gent/assets/circle-bg.jpg', width: '1600', height: '720' };
  try {
    const parts = {};
    for (const p of new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(new Date())) parts[p.type] = p.value;
    const dateStr = parts.year + '-' + parts.month + '-' + parts.day;
    const hour = parseInt(parts.hour, 10) % 24;
    const d = new Date(dateStr + 'T12:00:00Z');
    if (d.getUTCDay() === 4 && hour >= 22) d.setUTCDate(d.getUTCDate() + 1);
    const cutoff = d.toISOString().slice(0, 10);
    const dir = path.join(__dirname, 'public', 'assets', 'og-upcoming');
    const fileSet = new Set();
    try {
      for (const f of fs.readdirSync(dir)) {
        if (/^\d{4}-\d{2}-\d{2}\.jpg$/.test(f)) fileSet.add(f);
      }
    } catch (_) {}
    for (const key of assetOverrideIndex.keys()) {
      const m = /^assets\/og-upcoming\/(\d{4}-\d{2}-\d{2}\.jpg)$/.exec(key);
      if (m) fileSet.add(m[1]);
    }
    const files = Array.from(fileSet).sort();
    if (!files.length) return fallback;
    const file = files.find((f) => f.slice(0, 10) >= cutoff) || files[files.length - 1];
    const overrideMeta = assetOverrideIndex.get('assets/og-upcoming/' + file);
    const vParam = overrideMeta && overrideMeta.sha256 ? '&v=' + overrideMeta.sha256.slice(0, 8) : '';
    return { url: 'https://www.shanti.gent/assets/og-upcoming/' + file + '?d=' + file.slice(0, 10) + vParam, width: '1200', height: '630' };
  } catch (e) { return fallback; }
}

const TV_MOVIE_OG = {
  filmdeck: {
    slug: 'filmdeck',
    title: 'FilmDeck & MovieIncubator — Shanti TV',
    description: 'Watch FilmDeck & MovieIncubator on Shanti TV — a SHANTI.gent production.',
    image: 'assets/og-tv/filmdeck.jpg'
  },
  gmg: {
    slug: 'gmg',
    title: 'Ghent Makers Guild — Shanti TV',
    description: 'Watch Ghent Makers Guild on Shanti TV — a SHANTI.gent production.',
    image: 'assets/og-tv/gmg.jpg'
  },
  cat: {
    slug: 'cat',
    title: 'The Cat Routine — Shanti TV',
    description: 'Watch The Cat Routine on Shanti TV — a SHANTI.gent production.',
    image: 'assets/og-tv/cat.jpg'
  },
  zender: {
    slug: 'zender',
    title: 'Zender TV — Shanti TV',
    description: 'Watch Zender TV on Shanti TV — a SHANTI.gent production.',
    image: 'assets/og-tv/zender.jpg'
  }
};

const TV_MOVIE_ALIASES = {
  'filmdeck-movie': 'filmdeck',
  'filmdeck-forest': 'filmdeck',
  'movieincubator': 'filmdeck',
  'ghent-makers-guild': 'gmg',
  'makers-guild': 'gmg',
  'gmg-guilds': 'gmg',
  'cat-routine': 'cat',
  'the-cat-routine': 'cat',
  'launch': 'zender',
  'zender-tv': 'zender'
};

function resolveTvMovieOg(rawSlug) {
  const key = String(rawSlug || '').trim().toLowerCase();
  if (!key) return null;
  const canonical = TV_MOVIE_ALIASES[key] || key;
  const movie = TV_MOVIE_OG[canonical];
  if (!movie) return null;
  const overrideMeta = assetOverrideIndex.get(movie.image);
  const vParam = overrideMeta && overrideMeta.sha256 ? '?v=' + overrideMeta.sha256.slice(0, 8) : '?v=20261223a';
  return {
    slug: movie.slug,
    title: movie.title,
    description: movie.description,
    url: 'https://www.shanti.gent/?tv=' + encodeURIComponent(movie.slug),
    imageUrl: 'https://www.shanti.gent/' + movie.image + vParam,
    width: '1200',
    height: '630',
    type: 'image/jpeg'
  };
}

function applyTvMovieOgToHtml(html, movie) {
  const esc = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const setMeta = (attr, key, val) => {
    const re = new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '" content="[^"]*"\\s*/?>');
    const tag = '<meta ' + attr + '="' + key + '" content="' + val + '">';
    html = re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => tag + '\n</head>');
  };
  const title = esc(movie.title);
  const desc = esc(movie.description);
  const img = esc(movie.imageUrl);
  const ogUrl = esc(movie.url);
  html = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + title + '</title>');
  setMeta('name', 'description', desc);
  setMeta('property', 'og:type', 'website');
  setMeta('property', 'og:site_name', 'SHANTI.gent');
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:url', ogUrl);
  setMeta('property', 'og:image', img);
  setMeta('property', 'og:image:width', movie.width);
  setMeta('property', 'og:image:height', movie.height);
  setMeta('property', 'og:image:type', movie.type);
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', desc);
  setMeta('name', 'twitter:image', img);
  return html;
}
let nodemailer = null;
try {
  nodemailer = require('nodemailer');
} catch {
  nodemailer = null;
}
let ImapFlow = null;
let simpleParser = null;
try {
  ({ ImapFlow } = require('imapflow'));
} catch {
  ImapFlow = null;
}
try {
  ({ simpleParser } = require('mailparser'));
} catch {
  simpleParser = null;
}

const port = process.env.PORT || 3000;
const root = path.resolve(__dirname, 'public');
const SESSION_COOKIE = 'shanti_session';
const OAUTH_STATE_COOKIE = 'shanti_oauth_state';
const SESSION_MAX_AGE_SEC = 15552000; // 180 days
const OAUTH_STATE_MAX_AGE_SEC = 600; // 10 minutes
// ---- Shanti community roles -------------------------------------------
// Tribe Member = everyone in the community (stored as 'member').
// Assistant    = can be asked to help out at a dance for a ticket reduction
//                (stored as legacy 'helper' so shift/role_applications keep working).
// Ambassador   = a Tribe Member who brought AMBASSADOR_REFERRAL_THRESHOLD people to a dance.
// Change this one number to adjust how many people make someone an Ambassador:
const AMBASSADOR_REFERRAL_THRESHOLD = 2;
const COMMUNITY_ROLE_LABELS = {
  admin: 'Admin', founder: 'Founder', host: 'Host', helper: 'Assistant',
  dj: 'DJ', teacher: 'Teacher', ambassador: 'Ambassador', member: 'Tribe Member'
};
const VALID_ROLES = new Set(['admin', 'host', 'dj', 'teacher', 'helper', 'ambassador', 'member']);
// Maps any role/section/hint spelling to a stored users.role value.
function normalizeCommunityRole(value) {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'admin' || v === 'founder') return 'admin';
  if (v === 'host') return 'host';
  if (v === 'assistant' || v === 'assistants' || v === 'helper') return 'helper';
  if (v === 'ambassador' || v === 'ambassadors') return 'ambassador';
  if (v === 'dj' || v === 'djs') return 'dj';
  if (v === 'teacher' || v === 'teachers') return 'teacher';
  return 'member'; // tribe, tribe member, member -> Tribe Member
}
const SELF_REGISTER_ROLES = new Set(['member', 'helper', 'dj', 'teacher', 'ambassador']);
// Host is available only when an admin created the stored invitation.
const INVITE_COMMUNITY_ROLES = new Set([...SELF_REGISTER_ROLES, 'host']);

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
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
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.pdf': 'application/pdf',
};

function getAdminEmails() {
  return db.getAdminEmails();
}

function parseAssistantsList(raw) {
  if (!raw) return [];
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) list = parsed;
      } catch {
        list = trimmed.split(',');
      }
    } else {
      list = trimmed.split(',');
    }
  }
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const name = String(item == null ? '' : item).trim().slice(0, 120);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
    if (out.length >= 2) break;
  }
  return out;
}

async function loadAdminRoster(pool) {
  const [profileRows] = await pool.query(
    `SELECT slug, user_id, email, display_name, section, role_label, sort_order
     FROM team_profiles
     ORDER BY sort_order ASC, display_name ASC`
  );
  const [userRows] = await pool.query(
    `SELECT id, email, name, display_name, role
     FROM users
     ORDER BY COALESCE(NULLIF(display_name, ''), name) ASC`
  );

  function addEntry(map, entry) {
    const name = String(entry.name || '').trim();
    if (!name) return;
    const email = String(entry.email || '').trim().toLowerCase();
    const key = email || name.toLowerCase();
    // Also check if already present by name
    let existing = map.get(key);
    if (!existing) {
      for (const v of map.values()) {
        if (v.name.toLowerCase() === name.toLowerCase()) {
          existing = v;
          break;
        }
      }
    }
    if (existing) {
      if (!existing.email && email) existing.email = email;
      if (!existing.slug && entry.slug) existing.slug = entry.slug;
      if (!existing.user_id && entry.user_id) existing.user_id = entry.user_id;
      return;
    }
    map.set(key, {
      id: entry.slug || (entry.user_id ? 'user-' + entry.user_id : name.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
      slug: entry.slug || '',
      user_id: entry.user_id || null,
      name,
      email,
      source: entry.source || 'team'
    });
  }

  const hostsMap = new Map();
  const assistantsMap = new Map();

  for (const p of profileRows) {
    const sec = String(p.section || '').toLowerCase();
    if (sec === 'host') {
      addEntry(hostsMap, { slug: p.slug, user_id: p.user_id, name: p.display_name, email: p.email, source: 'team_profiles' });
    } else if (sec === 'assistant' || sec === 'helper' || sec === 'tribe') {
      addEntry(assistantsMap, { slug: p.slug, user_id: p.user_id, name: p.display_name, email: p.email, source: 'team_profiles' });
    }
  }

  for (const u of userRows) {
    const role = String(u.role || '').toLowerCase();
    const name = u.display_name || u.name;
    if (role === 'host') {
      addEntry(hostsMap, { user_id: u.id, name, email: u.email, source: 'users' });
    } else if (role === 'helper' || role === 'assistant') {
      addEntry(assistantsMap, { user_id: u.id, name, email: u.email, source: 'users' });
    }
  }

  return {
    hosts: Array.from(hostsMap.values()),
    assistants: Array.from(assistantsMap.values())
  };
}

const PUBLIC_FOUNDER_SLUGS = new Set(['tim', 'chris', 'sander']);

function isPublicFounderSlug(slug) {
  return PUBLIC_FOUNDER_SLUGS.has(String(slug || '').trim().toLowerCase());
}

const VALID_FELINES = new Set(['kitty', 'cat', 'lynx', 'puma', 'jaguar', 'tiger', 'lion', 'not_a_cat_person']);
function normalizeFeline(val) {
  const v = String(val || '').trim().toLowerCase();
  return VALID_FELINES.has(v) ? v : null;
}

// Public profile visibility (logged out):
//   public       = Founders (founder / admin), Hosts, Assistants (assistant / helper), DJs, Teachers
//                  (section/role 'teacher' or opted-in is_teacher).
//   logged-in    = Tribe Members (member / tribe) and Ambassadors (Tribe Members who brought 2 people).
// A profile counts as a public role by its team_profiles.section, or by the linked users.role when the section is still a Tribe section.
const PUBLIC_PROFILE_ROLES = new Set(['founder', 'admin', 'host', 'assistant', 'helper', 'dj', 'teacher']);

function isPublicProfileRow(row) {
  if (!row) return false;
  if (isPublicFounderSlug(row.slug)) return true;
  if (effectiveIsTeacher(row)) return true;
  const sec = String(row.section || '').trim().toLowerCase();
  const role = String(row.user_role || '').trim().toLowerCase();
  if (PUBLIC_PROFILE_ROLES.has(sec)) return true;
  // Fall back to the account role only when the profile sits in a Tribe section
  // (e.g. a DJ whose profile row was never moved out of 'member').
  if ((sec === '' || sec === 'member' || sec === 'tribe') && PUBLIC_PROFILE_ROLES.has(role)) return true;
  return false;
}

// Members whose only monthly-update interest is The Cat Routine are full tribe members,
// but they joined only for Cat Routine updates and are not shown on Meet our Team (/team/).
// Role-based members (Founders, Admins, Hosts, Assistants, DJs, Teachers, Ambassadors) are never hidden.
const CAT_ROUTINE_INTEREST_KEYS = new Set(['the cat routine', 'cat routine']);
function interestKey(v) { return String(v || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
function isCatRoutineOnlyMember(row) {
  if (!row) return false;
  const list = safeParseJson(row.user_interests, []);
  if (!Array.isArray(list)) return false;
  const keys = list.map(interestKey).filter(Boolean);
  if (!keys.length || !keys.every((k) => CAT_ROUTINE_INTEREST_KEYS.has(k))) return false;
  if (isPublicProfileRow(row)) return false;
  const sec = String(row.section || '').trim().toLowerCase();
  const role = String(row.user_role || '').trim().toLowerCase();
  if (sec === 'ambassador' || role === 'ambassador') return false;
  if (!(sec === '' || sec === 'member' || sec === 'tribe')) return false;
  if (role && role !== 'member' && role !== 'tribe') return false;
  return true;
}

// A Cat Routine invitation opened by someone who already has an account:
// add The Cat Routine to their interests and mark the invitation accepted.
async function acceptCatRoutineInviteForUser(pool, userRow, token) {
  if (!pool || !userRow || !token) return false;
  const [rows] = await pool.query('SELECT id, role_hint FROM invitations WHERE token = ? LIMIT 1', [String(token).slice(0, 128)]);
  if (!rows.length || String(rows[0].role_hint || '').toLowerCase() !== 'cat-routine') return false;
  const current = safeParseJson(userRow.interests, []);
  const list = Array.isArray(current) ? current.slice() : [];
  const has = list.some((x) => ['the cat routine', 'cat routine'].includes(String(x || '').replace(/\s+/g, ' ').trim().toLowerCase()));
  if (!has) {
    list.push('The Cat Routine');
    const clean = sanitizeInterests(list);
    await pool.query('UPDATE users SET interests = ? WHERE id = ?', [JSON.stringify(clean), userRow.id]);
    userRow.interests = JSON.stringify(clean);
  }
  await pool.query("UPDATE invitations SET status = 'accepted', accepted_at = COALESCE(accepted_at, NOW()) WHERE id = ?", [rows[0].id]).catch(() => {});
  return true;
}

function sanitizeNextPath(raw) {
  const v = String(raw || '').trim();
  if (!v) return '';
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('://') || /[\r\n]/.test(v)) return '';
  return v.slice(0, 300);
}

const TEACHER_CATEGORIES = ['Yoga', 'Twerk', 'Pilates'];
function cleanLessonName(v) { return String(v || '').replace(/[<>"\r\n]/g, '').trim().slice(0, 120); }
function parseTeacherCategories(raw) {
  let arr = [];
  if (Array.isArray(raw)) arr = raw;
  else if (raw) {
    const str = String(raw);
    try { const j = JSON.parse(str); arr = Array.isArray(j) ? j : str.split(','); } catch { arr = str.split(','); }
  }
  const out = [];
  for (const v of arr) {
    let c = String(v || '').replace(/[<>"\r\n]/g, '').trim().slice(0, 120);
    if (!c) continue;
    const std = TEACHER_CATEGORIES.find((t) => t.toLowerCase() === c.toLowerCase());
    if (std) c = std;
    if (!out.some((o) => o.toLowerCase() === c.toLowerCase())) out.push(c);
    if (out.length >= 8) break;
  }
  return out;
}

// ---- Teacher opt-in & lesson slots (max 3 per teacher) ----
// team_profiles.is_teacher: NULL = not chosen (falls back to section/role 'teacher'), 1 = opted in, 0 = opted out.
// team_profiles.teacher_lessons: JSON array of up to 3 { name, description } in slot order (index 0 = slot 1).
// While teacher_lessons is NULL, slots fall back to the legacy teacher_categories (lesson_name) list.
const TEACHER_LESSON_SLOTS = 3;
const TEACHER_DESC_MAX = 4000;

function cleanLessonDescription(v) {
  return String(v == null ? '' : v)
    .replace(/\r\n?/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .trim()
    .slice(0, TEACHER_DESC_MAX);
}

function emptyLessonSlots() {
  return [1, 2, 3].map((slot) => ({ slot, name: '', description: '' }));
}

function parseStoredTeacherLessons(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === '') return null;
  let arr = raw;
  if (typeof raw === 'string') {
    try { arr = JSON.parse(raw); } catch { return null; }
  }
  if (!Array.isArray(arr)) return null;
  const slots = emptyLessonSlots();
  arr.slice(0, TEACHER_LESSON_SLOTS).forEach((item, i) => {
    if (item && typeof item === 'object') {
      const n = Number(item.slot);
      const idx = n >= 1 && n <= TEACHER_LESSON_SLOTS ? n - 1 : i;
      slots[idx].name = cleanLessonName(item.name);
      slots[idx].description = cleanLessonDescription(item.description);
    } else if (typeof item === 'string') {
      slots[i].name = cleanLessonName(item);
    }
  });
  return slots;
}

function resolveTeacherLessons(row) {
  const stored = parseStoredTeacherLessons(row && row.teacher_lessons);
  if (stored) return stored;
  const slots = emptyLessonSlots();
  parseTeacherCategories(row && row.teacher_categories).slice(0, TEACHER_LESSON_SLOTS).forEach((name, i) => {
    slots[i].name = name;
  });
  return slots;
}

function lessonPagePath(slug, slot) {
  return '/lesson/' + encodeURIComponent(String(slug || '').toLowerCase()) + '/' + slot + '/';
}

function publicTeacherLessons(row) {
  if (!row || !row.slug) return [];
  return resolveTeacherLessons(row)
    .filter((l) => l.name)
    .map((l) => ({ slot: l.slot, name: l.name, description: l.description, url: lessonPagePath(row.slug, l.slot) }));
}

function triState(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v === true) return 1;
  if (v === false) return 0;
  const s = String(v).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return 1;
  if (s === '0' || s === 'false' || s === 'no' || s === 'off') return 0;
  return Number(v) === 1 ? 1 : 0;
}

function effectiveIsTeacher(row) {
  if (!row) return false;
  const flag = triState(row.is_teacher);
  if (flag !== null) return flag === 1;
  const userFlag = triState(row.user_is_teacher);
  if (userFlag !== null) return userFlag === 1;
  return String(row.section || '').trim().toLowerCase() === 'teacher' || String(row.user_role || '').trim().toLowerCase() === 'teacher';
}

// Legacy lesson_name stays synced to Slot 1 (or the first filled slot if Slot 1 is empty).
function legacyLessonCategories(slots, existingRaw) {
  const first = slots[0].name || (slots.find((l) => l.name) || {}).name || '';
  if (!first) return [];
  const existing = parseTeacherCategories(existingRaw);
  if (existing.length > 1 && existing.join(', ').toLowerCase() === first.toLowerCase()) return existing;
  return [first];
}

// Reads teacher_lessons / is_teacher from a request body. Returns null fields when not provided.
function readTeacherInput(b, existing) {
  let slots = null;
  if (Array.isArray(b.teacher_lessons)) {
    slots = emptyLessonSlots();
    b.teacher_lessons.slice(0, TEACHER_LESSON_SLOTS).forEach((item, i) => {
      const obj = item && typeof item === 'object' ? item : { name: item };
      const n = Number(obj.slot);
      const idx = n >= 1 && n <= TEACHER_LESSON_SLOTS ? n - 1 : i;
      slots[idx].name = cleanLessonName(obj.name);
      slots[idx].description = cleanLessonDescription(obj.description);
    });
  } else if (b.lesson_name !== undefined && existing) {
    // Older clients editing the single lesson name: update Slot 1 only, keep Slots 2 & 3 and Slot 1's description.
    slots = resolveTeacherLessons(existing).map((l) => ({ ...l }));
    slots[0].name = cleanLessonName(b.lesson_name);
  }
  const isTeacher = b.is_teacher !== undefined ? triState(b.is_teacher) : null;
  return { slots, isTeacher };
}

async function syncUserTeacherFlag(pool, profileRow, flag) {
  if (flag === null || flag === undefined || !profileRow) return;
  try {
    if (profileRow.user_id) {
      await pool.query('UPDATE users SET is_teacher = ? WHERE id = ?', [flag, profileRow.user_id]);
    } else if (profileRow.email) {
      await pool.query('UPDATE users SET is_teacher = ? WHERE LOWER(email) = ?', [flag, String(profileRow.email).toLowerCase()]);
    }
  } catch (e) {
    console.error('[teacher] user flag sync warning:', e && e.message ? e.message : e);
  }
}

// Applies teacher fields on profile save. Returns { slots, cats, isTeacher } to persist.
function computeTeacherSave(b, existing) {
  const input = readTeacherInput(b, existing);
  let slots = input.slots;
  let cats;
  if (slots) {
    cats = legacyLessonCategories(slots, existing.teacher_categories);
  } else if (b.teacher_categories !== undefined) {
    cats = parseTeacherCategories(b.teacher_categories);
    slots = null;
  } else {
    cats = parseTeacherCategories(existing.teacher_categories);
  }
  let isTeacher = input.isTeacher;
  // Filling in a lesson name while not a teacher yet implicitly opts in (unless explicitly opted out in this save).
  if (isTeacher === null && slots && slots.some((l) => l.name) && !effectiveIsTeacher(existing)) isTeacher = 1;
  return { slots, cats, isTeacher };
}

async function persistTeacherSignup(pool, userRow, b) {
  if (!userRow) return;
  const input = readTeacherInput(b || {}, null);
  const roleTeacher = String(userRow.role || '').toLowerCase() === 'teacher';
  let flag = input.isTeacher;
  if (flag === null) {
    if (roleTeacher) flag = 1;
    else if (input.slots && input.slots.some((l) => l.name)) flag = 1;
    else return;
  }
  const slots = input.slots;
  try {
    await pool.query('UPDATE users SET is_teacher = ? WHERE id = ?', [flag, userRow.id]);
    const email = String(userRow.email || '').toLowerCase();
    if (slots && slots.some((l) => l.name || l.description)) {
      const cats = legacyLessonCategories(slots, null);
      await pool.query(
        'UPDATE team_profiles SET is_teacher = ?, teacher_lessons = ?, teacher_categories = ? WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = ?)',
        [flag, JSON.stringify(slots.map((l) => ({ name: l.name, description: l.description }))), JSON.stringify(cats), userRow.id, email]
      );
    } else {
      await pool.query(
        'UPDATE team_profiles SET is_teacher = ? WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = ?)',
        [flag, userRow.id, email]
      );
    }
  } catch (e) {
    console.error('[register] teacher signup save warning:', e && e.message ? e.message : e);
  }
}

function canEditProfile(row, currentUser) {
  if (!currentUser || !row) return false;
  if (currentUser.role === 'admin') return true;
  if (row.user_id && Number(row.user_id) === Number(currentUser.id)) return true;
  if (row.email && currentUser.email && String(row.email).toLowerCase() === String(currentUser.email).toLowerCase()) return true;
  return false;
}

function serializeProfile(row, currentUser) {
  const hasBlob = Boolean(row.has_photo_blob || (row.photo_blob && row.photo_blob.length));
  const ts = row.updated_at ? new Date(row.updated_at).getTime() : 1;
  const photoSrc = hasBlob
    ? `/api/profiles/${encodeURIComponent(row.slug)}/photo?v=${ts}`
    : (row.photo_url || '');
  return {
    slug: row.slug,
    display_name: row.display_name,
    section: row.section,
    role_label: row.role_label || '',
    short_bio: row.short_bio || '',
    full_bio: row.full_bio || '',
    photo_src: photoSrc,
    has_photo: Boolean(photoSrc),
    external_url: row.external_url || '',
    external_label: row.external_label || '',
    sort_order: Number(row.sort_order || 100),
    updated_at: row.updated_at || null,
    favorite_feline: normalizeFeline(row.favorite_feline),
    teacher_categories: parseTeacherCategories(row.teacher_categories),
    lesson_name: parseTeacherCategories(row.teacher_categories).join(', '),
    is_teacher: effectiveIsTeacher(row),
    teacher_lessons: publicTeacherLessons(row),
    is_public_founder: isPublicFounderSlug(row.slug),
    is_public: isPublicProfileRow(row) || effectiveIsTeacher(row),
    can_edit: canEditProfile(row, currentUser)
  };
}

function serializePublicCard(row) {
  const hasBlob = Boolean(row.has_photo_blob || (row.photo_blob && row.photo_blob.length));
  const ts = row.updated_at ? new Date(row.updated_at).getTime() : 1;
  const photoSrc = hasBlob
    ? `/api/profiles/${encodeURIComponent(row.slug)}/photo?v=${ts}`
    : (row.photo_url || '');
  return {
    slug: row.slug,
    display_name: row.display_name,
    section: row.section,
    role_label: '',
    short_bio: '',
    full_bio: '',
    photo_src: photoSrc,
    has_photo: Boolean(photoSrc),
    external_url: '',
    external_label: '',
    sort_order: Number(row.sort_order || 100),
    updated_at: row.updated_at || null,
    favorite_feline: normalizeFeline(row.favorite_feline),
    teacher_categories: effectiveIsTeacher(row) ? parseTeacherCategories(row.teacher_categories) : [],
    lesson_name: effectiveIsTeacher(row) ? parseTeacherCategories(row.teacher_categories).join(', ') : '',
    is_teacher: effectiveIsTeacher(row),
    teacher_lessons: effectiveIsTeacher(row) ? publicTeacherLessons(row) : [],
    is_public_founder: false,
    is_public: effectiveIsTeacher(row),
    tribe_only: !effectiveIsTeacher(row),
    can_edit: false
  };
}


function parseAtmosphereDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) return null;
  const m = dataUrl.trim().match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) {
    throw Object.assign(new Error('Photo must be a JPEG, PNG, or WebP image.'), { status: 400 });
  }
  const mime = m[1];
  const buf = Buffer.from(m[2].replace(/\s+/g, ''), 'base64');
  if (!buf.length) {
    throw Object.assign(new Error('Uploaded photo is empty.'), { status: 400 });
  }
  if (buf.length > 8 * 1024 * 1024) {
    throw Object.assign(new Error('Photo must be 8 MB or smaller.'), { status: 400 });
  }
  return { mime, buf };
}

function parsePhotoDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.trim()) return null;
  const m = dataUrl.trim().match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) {
    throw Object.assign(new Error('Photo must be a JPEG, PNG, or WebP image.'), { status: 400 });
  }
  const mime = m[1];
  const buf = Buffer.from(m[2].replace(/\s+/g, ''), 'base64');
  if (!buf.length) {
    throw Object.assign(new Error('Uploaded photo is empty.'), { status: 400 });
  }
  if (buf.length > 1572864) {
    throw Object.assign(new Error('Photo is too large (maximum 1.5 MB).'), { status: 400 });
  }
  return { mime, buf };
}

function isSafeProfileUrl(u) {
  if (!u) return true;
  return /^https?:\/\//i.test(u) || u.startsWith('/');
}

const SEEDED_INVITE_CONTACTS = [
  { display_name: 'Chris', email: 'christophemeert@yahoo.com', profile_slug: 'chris', role_hint: 'founder' },
  { display_name: 'Sander', email: 'personrecords@gmail.com', profile_slug: 'sander', role_hint: 'founder' },
  { display_name: 'Tim', email: 'tim.comhaire@gmail.com', profile_slug: 'tim', role_hint: 'founder' },
  { display_name: 'Nancy', email: 'lichtbron1979nm@gmail.com', profile_slug: 'nancy', role_hint: 'host' },
  { display_name: 'Igor', email: 'spacestudent11@gmail.com', profile_slug: 'igor', role_hint: 'host' },
  { display_name: 'Michael', email: 'michaelborms1@gmail.com', profile_slug: 'michael', role_hint: 'assistant' }
];

function send(res, status, body, type, extraHeaders) {
  const headers = Object.assign(
    { 'Content-Type': type || 'text/plain; charset=utf-8' },
    extraHeaders || {}
  );
  res.writeHead(status, headers);
  res.end(body);
}

function getStaticCacheControl(urlPath, ext) {
  const clean = (urlPath || '').toLowerCase();
  if (
    clean.startsWith('/assets/tv-video/') ||
    /\/(top-menu\.js|top-menu\.css|personal-hub\.js)$/.test(clean) ||
    clean === '/cat-routine/sw.js'
  ) {
    return 'public, no-cache';
  }
  if (
    clean.startsWith('/fonts/') ||
    ext === '.woff2' ||
    ext === '.woff' ||
    ext === '.ttf'
  ) {
    return 'public, max-age=31536000, immutable';
  }
  if (
    clean.startsWith('/assets/') ||
    clean.startsWith('/carousel-assets/') ||
    clean.startsWith('/team/photos/') ||
    ext === '.css' ||
    ext === '.js' ||
    ext === '.jpg' ||
    ext === '.jpeg' ||
    ext === '.png' ||
    ext === '.gif' ||
    ext === '.webp' ||
    ext === '.svg' ||
    ext === '.ico'
  ) {
    return 'public, max-age=86400';
  }
  if (ext === '.html') {
    return 'no-cache';
  }
  return 'public, max-age=60';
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

const contactRateLimits = new Map(); // ip -> timestamps of accepted contact messages
const catRoutineInviteLimits = new Map(); // user id -> timestamps of Cat Routine invitations
const CAT_ROUTINE_DEFAULT_INVITE = 'Hi, I found this Cat Routine which takes about a minute a day and gently strengthens your back. I thought you might like it — have a look!';

function cleanStr(v, maxLen = 200) {
  return typeof v === 'string' ? v.trim().slice(0, maxLen) : '';
}

const INVITE_OG_ROLE_TEXT = {
  host: ['a Host', 'holding the space and welcoming dancers with warmth and presence.'],
  dj: ['a DJ', 'sharing your music and creating your own DJ profile for our dance floor.'],
  teacher: ['a Teacher', 'teaching your own class or workshop at Shanti and setting up your Teacher profile at Shanti.gent.'],
  assistant: ['an Assistant', 'helping set up the dance space whenever it suits you, and dancing for free that evening.'],
  helper: ['an Assistant', 'helping set up the dance space whenever it suits you, and dancing for free that evening.'],
  ambassador: ['an Ambassador', 'spreading the spirit of sober dance and welcoming new people into our community.'],
  member: ['a Tribe Member', 'part of our sober dance community in Ghent with your own member profile.'],
  admin: ['an Admin', 'helping steward the schedule, tribe, and community behind the scenes.']
};

function buildInviteOgDescription(inv) {
  const truncateClean = (text, maxLen = 260) => {
    if (text.length <= maxLen) return text;
    const sliced = text.slice(0, maxLen - 1);
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = lastSpace > Math.floor(maxLen * 0.6) ? sliced.slice(0, lastSpace) : sliced;
    return cut.replace(/[,;:\-—\s]+$/, '') + '…';
  };
  const custom = inv && inv.custom_message ? String(inv.custom_message).replace(/\s+/g, ' ').trim() : '';
  if (custom) return truncateClean(custom, 260);

  const displayName = inv && inv.display_name ? String(inv.display_name).trim().slice(0, 120) : '';
  const inviterName = inv && inv.inviter_name ? String(inv.inviter_name).trim().slice(0, 120) : '';
  const roleKey = inv && inv.role_hint ? String(inv.role_hint).trim().toLowerCase() : '';
  const roleInfo = INVITE_OG_ROLE_TEXT[roleKey];
  if (roleInfo) {
    const who = displayName ? 'Dear ' + displayName + ', ' : '';
    const inviter = inviterName || 'Chris';
    return truncateClean(
      who + inviter + ' invited you to become ' + roleInfo[0] + ' at SHANTI.gent — ' + roleInfo[1] + ' Welcome to our team.',
      260
    );
  }
  return (displayName ? displayName + ', please' : 'Please') +
    " accept your personal invitation to join our tribe. Claim your profile, connect with dancers and DJ's, or join the host & assistant crew.";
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

// Cookie Domain shared by shanti.gent and www.shanti.gent (and any other *.shanti.gent host),
// so a login on one host is seen on the other. Empty on localhost / 127.0.0.1 (host-only cookie).
function getCookieDomain(req) {
  const headers = (req && req.headers) || {};
  const raw = String(headers['x-forwarded-host'] || headers.host || '');
  const host = raw.split(',')[0].trim().split(':')[0].trim().toLowerCase();
  if (host === 'shanti.gent' || host.endsWith('.shanti.gent')) return '.shanti.gent';
  return '';
}

function cookieExpires(maxAgeSec) {
  if (!(maxAgeSec > 0)) return 'Thu, 01 Jan 1970 00:00:00 GMT';
  return new Date(Date.now() + maxAgeSec * 1000).toUTCString();
}

function buildSessionCookie(req, token, maxAgeSec, opts) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    `Expires=${cookieExpires(maxAgeSec)}`
  ];
  if (!(opts && opts.hostOnly)) {
    const cookieDomain = getCookieDomain(req);
    if (cookieDomain) parts.push(`Domain=${cookieDomain}`);
  }
  if (isSecureReq(req)) parts.push('Secure');
  return parts.join('; ');
}

// Clears the session cookie. On *.shanti.gent this returns two Set-Cookie values:
// one for Domain=.shanti.gent and one host-only, so legacy host-only cookies
// set before the shared-domain change are also removed on sign-out.
function buildClearSessionCookies(req) {
  const cookies = [buildSessionCookie(req, '', 0)];
  if (getCookieDomain(req)) cookies.push(buildSessionCookie(req, '', 0, { hostOnly: true }));
  return cookies;
}

function getSiteBaseUrl() {
  return String(process.env.SITE_URL || 'https://www.shanti.gent').trim().replace(/\/+$/, '');
}

function buildOAuthStateCookie(req, payloadObj, maxAgeSec) {
  const raw = payloadObj ? Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url') : '';
  const parts = [
    `${OAUTH_STATE_COOKIE}=${encodeURIComponent(raw)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${maxAgeSec}`,
    `Expires=${cookieExpires(maxAgeSec)}`
  ];
  // Shared across shanti.gent <-> www.shanti.gent so the callback host can read the state.
  const cookieDomain = getCookieDomain(req);
  if (cookieDomain) parts.push(`Domain=${cookieDomain}`);
  if (isSecureReq(req)) parts.push('Secure');
  return parts.join('; ');
}

function parseOAuthStateCookie(req) {
  const cookies = parseCookies(req);
  const raw = cookies[OAUTH_STATE_COOKIE];
  if (!raw) return null;
  try {
    const json = Buffer.from(raw, 'base64url').toString('utf8');
    const obj = JSON.parse(json);
    if (!obj || typeof obj !== 'object') return null;
    return obj;
  } catch {
    return null;
  }
}

function redirectWithCookies(res, location, cookies) {
  const headers = { Location: location, 'Cache-Control': 'no-store' };
  if (cookies && cookies.length) {
    headers['Set-Cookie'] = cookies.length === 1 ? cookies[0] : cookies;
  }
  res.writeHead(302, headers);
  res.end();
}

function formatNameFromEmail(email) {
  const local = String(email || '').split('@')[0] || 'Tribe Member';
  const cleaned = local.replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Tribe Member';
  return cleaned
    .split(' ')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ')
    .slice(0, 120);
}

async function fetchImageBuffer(url, maxBytes = 2 * 1024 * 1024, timeoutMs = 6000) {
  if (!url || !/^https:\/\//i.test(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { Accept: 'image/jpeg,image/png,image/webp,image/*' }
    });
    if (!resp.ok) return null;
    const ct = String(resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!/^image\/(jpeg|jpg|png|webp|gif)$/.test(ct)) return null;
    const mime = ct === 'image/jpg' ? 'image/jpeg' : ct;
    const contentLen = Number(resp.headers.get('content-length') || 0);
    if (contentLen && contentLen > maxBytes) return null;
    const ab = await resp.arrayBuffer();
    const buf = Buffer.from(ab);
    if (!buf.length || buf.length > maxBytes) return null;
    return { mime, buf };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function completeOAuthLogin({ provider, oauthSub, email, pictureUrl, inviteToken, nextPath, favoriteFeline, res, req }) {
  const clearStateCookie = buildOAuthStateCookie(req, null, 0);
  const pool = db.getPool();
  if (!pool) {
    return redirectWithCookies(res, '/login/?oauth_error=db_unavailable', [clearStateCookie]);
  }

  const cleanEmail = cleanStr(email, 255).toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return redirectWithCookies(res, '/login/?oauth_error=no_email', [clearStateCookie]);
  }
  const safePicture = pictureUrl && /^https:\/\//i.test(pictureUrl) ? cleanStr(pictureUrl, 512) : '';
  const cleanProvider = cleanStr(provider, 32).toLowerCase();
  const cleanSub = cleanStr(oauthSub, 191);

  let inviteRow = null;
  if (inviteToken) {
    const [invRows] = await pool.query('SELECT * FROM invitations WHERE token = ? LIMIT 1', [inviteToken]);
    if (invRows.length) inviteRow = invRows[0];
  }

  const adminEmails = getAdminEmails();
  const [existingRows] = await pool.query('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1', [cleanEmail]);
  let userRow = null;

  if (existingRows.length) {
    userRow = existingRows[0];
    const shouldPromoteAdmin = adminEmails.has(cleanEmail) && userRow.role !== 'admin';
    await pool.query(
      `UPDATE users
       SET avatar_url = COALESCE(NULLIF(?, ''), avatar_url),
           display_name = COALESCE(NULLIF(display_name, ''), NULLIF(?, '')),
           name = COALESCE(NULLIF(name, ''), NULLIF(?, '')),
           oauth_provider = COALESCE(NULLIF(oauth_provider, ''), ?),
           oauth_sub = COALESCE(NULLIF(oauth_sub, ''), ?),
           favorite_feline = COALESCE(NULLIF(favorite_feline, ''), ?),
           role = ?
       WHERE id = ?`,
      [
        safePicture,
        cleanStr(inviteRow && inviteRow.display_name, 120),
        cleanStr(inviteRow && inviteRow.display_name, 120),
        cleanProvider || null,
        cleanSub || null,
        normalizeFeline(favoriteFeline) || null,
        shouldPromoteAdmin ? 'admin' : userRow.role,
        userRow.id
      ]
    );
    const [refetched] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userRow.id]);
    userRow = refetched[0] || userRow;
  } else {
    const displayName = cleanStr(inviteRow && inviteRow.display_name, 120) || formatNameFromEmail(cleanEmail);
    const hintRole = cleanStr(inviteRow && inviteRow.role_hint, 20).toLowerCase();
    const normHint = normalizeCommunityRole(hintRole);
    let role = inviteRow && INVITE_COMMUNITY_ROLES.has(normHint) ? normHint : 'member';
    if (adminEmails.has(cleanEmail)) role = 'admin';

    const oauthPasswordMarker = 'oauth:' + crypto.randomBytes(32).toString('hex');
    const defaultInterests = JSON.stringify(['Thursday Ecstatic Dance']);
    const defaultEmailPrefs = JSON.stringify({
      weekly: true,
      host_calls: role === 'host' || role === 'admin',
      helper_calls: role === 'helper' || role === 'admin',
      retreats: false
    });

    const [insertRes] = await pool.query(
      `INSERT INTO users (email, name, display_name, role, password_hash, avatar_url, oauth_provider, oauth_sub, favorite_feline, interests, email_prefs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanEmail,
        displayName,
        displayName,
        role,
        oauthPasswordMarker,
        safePicture || null,
        cleanProvider || null,
        cleanSub || null,
        normalizeFeline(favoriteFeline) || null,
        defaultInterests,
        defaultEmailPrefs
      ]
    );
    const [created] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [insertRes.insertId]);
    userRow = created[0];
  }

  let inviteProfileSlug = null;
  if (inviteRow) {
    inviteProfileSlug = inviteRow.profile_slug || null;
    await pool.query(
      "UPDATE invitations SET status = 'accepted', accepted_at = NOW() WHERE id = ?",
      [inviteRow.id]
    ).catch(() => {});
  }

  await db.ensureUserProfilesLinked(pool, userRow, inviteProfileSlug).catch((e) => {
    console.error('[oauth] ensureUserProfilesLinked error:', e.message);
  });
  if (inviteRow && String(inviteRow.role_hint || '').toLowerCase() === 'cat-routine') {
    await acceptCatRoutineInviteForUser(pool, userRow, inviteToken).catch((e) => console.error('[cat invite accept oauth]', e && e.message));
  }

  // If linked team_profiles row has no photo_blob and no curated photo_url, cache the OAuth picture
  if (safePicture) {
    try {
      const [profiles] = await pool.query(
        `SELECT slug, photo_url, (photo_blob IS NOT NULL AND OCTET_LENGTH(photo_blob) > 0) AS has_blob
         FROM team_profiles
         WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = ?)`,
        [userRow.id, cleanEmail]
      );
      const targets = profiles.filter(
        (p) => !p.has_blob && (!p.photo_url || p.photo_url === safePicture)
      );
      if (targets.length) {
        const downloaded = await fetchImageBuffer(safePicture);
        for (const tp of targets) {
          if (downloaded) {
            await pool.query(
              'UPDATE team_profiles SET photo_blob = ?, photo_mime = ? WHERE slug = ?',
              [downloaded.buf, downloaded.mime, tp.slug]
            );
          } else if (!tp.photo_url) {
            await pool.query(
              'UPDATE team_profiles SET photo_url = ? WHERE slug = ?',
              [safePicture, tp.slug]
            );
          }
        }
      }
    } catch (e) {
      console.error('[oauth] profile picture sync warning:', e && e.message ? e.message : e);
    }
  }

  const sessionToken = await createSession(pool, userRow.id);
  const targetRedirect = sanitizeNextPath(nextPath) || '/profile/?me=1';
  return redirectWithCookies(res, targetRedirect, [
    buildSessionCookie(req, sessionToken, SESSION_MAX_AGE_SEC),
    clearStateCookie
  ]);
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

function isAdminUser(row) {
  if (!row) return false;
  if (row.role === 'admin') return true;
  const em = String(row.email || '').trim().toLowerCase();
  return Boolean(em && getAdminEmails().has(em));
}

function requestsHostRole(value) {
  if (Array.isArray(value)) return value.some(requestsHostRole);
  if (typeof value !== 'string') return false;
  const v = value.trim().toLowerCase();
  return v === 'host' || v === 'hosts';
}

// Non-admins cannot promote themselves through their profile.
function forbiddenSelfHostEdit(user, b, existing) {
  if (!b || isAdminUser(user)) return false;
  const alreadyHost = String(user && user.role || '').toLowerCase() === 'host' ||
    String(existing && existing.section || '').toLowerCase() === 'host';
  if (alreadyHost) return false;
  for (const key of ['role', 'role_interest', 'section', 'user_role']) {
    if (requestsHostRole(b[key])) return true;
  }
  if (typeof b.role_label === 'string') {
    const label = cleanStr(b.role_label, 160);
    const previous = String(existing && existing.role_label || '').trim();
    if (label !== previous && /\bhosts?\b/i.test(label) && !/\bhosts?\b/i.test(previous)) return true;
  }
  return false;
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    display_name: row.display_name || row.name,
    role: row.role,
    is_admin: isAdminUser(row),
    shanti_email: row.shanti_email || '',
    favorite_feline: normalizeFeline(row.favorite_feline),
    teacher_categories: parseTeacherCategories(row.teacher_categories),
    lesson_name: parseTeacherCategories(row.teacher_categories).join(', '),
    phone: row.phone || '',
    avatar_url: row.avatar_url || '',
    bio: row.bio || '',
    interests: db.normalizeStoredInterests(safeParseJson(row.interests, [])),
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
    `SELECT u.*, s.expires_at AS session_expires_at FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > NOW()
     LIMIT 1`,
    [token]
  );
  if (!rows.length) return null;
  const user = rows[0];
  const expiresAt = user.session_expires_at;
  delete user.session_expires_at;
  return { user, token, expires_at: expiresAt };
}

// ---- Monthly update interests ----
// Core options shown on member joining (/login/) and My Profile (/profile/), with the active
// Teacher lesson names inserted right after "Yoga".
const INTEREST_OPTIONS_BEFORE = ['Ecstatic Dances', 'Somatic Workshops', 'Conscious Clubbing', 'Helping Out on Events', 'Kundalini', 'Yoga'];
const INTEREST_OPTIONS_AFTER = ['The Cat Routine', 'Co-creative Projects by the Tribe', 'Retreats', 'Spanish burn (WoM)'];
const INTERESTS_MAX_ITEMS = 40;
const INTEREST_MAX_LEN = 80;

function cleanInterestName(v) {
  if (typeof v !== 'string') return '';
  return v
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, INTEREST_MAX_LEN)
    .trim();
}

// Array of up to 40 cleaned, non-empty, case-insensitively deduplicated interest names.
function sanitizeInterests(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    const name = db.canonicalInterest(cleanInterestName(item));
    if (!name) continue;
    if (out.some((o) => o.toLowerCase() === name.toLowerCase())) continue;
    out.push(name);
    if (out.length >= INTERESTS_MAX_ITEMS) break;
  }
  return out;
}

function buildInterestOptions(teacherLessons) {
  const base = INTEREST_OPTIONS_BEFORE.concat(INTEREST_OPTIONS_AFTER);
  const seen = new Set(base.map((b) => b.toLowerCase()));
  const lessons = [];
  for (const raw of teacherLessons || []) {
    const name = cleanInterestName(raw);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    lessons.push(name);
  }
  lessons.sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  return {
    base,
    teacher_lessons: lessons,
    options: INTEREST_OPTIONS_BEFORE.concat(lessons, INTEREST_OPTIONS_AFTER)
  };
}

// Lesson names of every active Teacher profile: is_teacher = 1, or is_teacher NULL with section 'teacher'.
async function collectActiveTeacherLessons(pool) {
  const [rows] = await pool.query(
    "SELECT teacher_lessons, teacher_categories FROM team_profiles WHERE is_teacher = 1 OR (is_teacher IS NULL AND LOWER(section) = 'teacher')"
  );
  const names = [];
  for (const row of rows) {
    resolveTeacherLessons(row).forEach((l) => { if (l && l.name) names.push(l.name); });
    parseTeacherCategories(row.teacher_categories).forEach((c) => names.push(c));
  }
  return names;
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
  if (pathname.startsWith('/api/cat-routine/review') || pathname === '/api/cat-routine/testimonial-settings') {
    const handled = await catReviews.handle({ req, res, pathname, db, sendJson, readJsonBody, getSessionUser, isAdminUser });
    if (handled) return;
  }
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

  // GET /api/interest-options (public): monthly-update interest choices, including active Teacher lessons
  if (pathname === '/api/interest-options' && method === 'GET') {
    let lessons = ['Twerking'];
    const pool = db.getPool();
    if (pool) {
      try {
        lessons = await collectActiveTeacherLessons(pool);
      } catch (err) {
        console.error('[interest-options] teacher lessons lookup failed:', err && err.message ? err.message : err);
      }
    }
    return sendJson(res, 200, Object.assign({ ok: true }, buildInterestOptions(lessons)), { 'Cache-Control': 'no-store' });
  }

  // GET /api/me & GET /api/auth/me
  if ((pathname === '/api/me' || pathname === '/api/auth/me') && method === 'GET') {
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 200, { authenticated: false, user: null });
    // Sliding renewal: once a session has less than 179 days left (i.e. it is older than a day),
    // extend it to 180 days and refresh the cookie. This also upgrades legacy 30-day and
    // host-only cookies to the 180-day Domain=.shanti.gent cookie on the next page load.
    const expiresMs = sess.expires_at ? new Date(sess.expires_at).getTime() : NaN;
    if (Number.isFinite(expiresMs) && expiresMs - Date.now() < (SESSION_MAX_AGE_SEC - 86400) * 1000) {
      const pool = db.getPool();
      try {
        await pool.query(
          'UPDATE sessions SET expires_at = DATE_ADD(NOW(), INTERVAL ? SECOND) WHERE token = ?',
          [SESSION_MAX_AGE_SEC, sess.token]
        );
      } catch (err) {
        console.error('[session] renewal failed:', err && err.message ? err.message : err);
      }
      return sendJson(
        res,
        200,
        { authenticated: true, user: sanitizeUser(sess.user) },
        { 'Set-Cookie': buildSessionCookie(req, sess.token, SESSION_MAX_AGE_SEC) }
      );
    }
    return sendJson(res, 200, { authenticated: true, user: sanitizeUser(sess.user) });
  }

  // GET /api/catfish/scores (public leaderboard: top 5 per mode)
  if (pathname === '/api/catfish/scores' && method === 'GET') {
    const VALID_MODES = ['survival', 'gather_easy', 'gather_medium', 'gather_hard', 'l2_survival', 'l2_gather_easy', 'l2_gather_medium', 'l2_gather_hard'];
    const emptyBoard = { survival: [], gather_easy: [], gather_medium: [], gather_hard: [], l2_survival: [], l2_gather_easy: [], l2_gather_medium: [], l2_gather_hard: [] };
    const pool = db.getPool();
    if (!pool || !db.isDbReady()) {
      return sendJson(res, 200, { ok: true, scores: emptyBoard });
    }
    try {
      const [rows] = await pool.query(
        `SELECT mode, user_id,
                SUBSTRING_INDEX(GROUP_CONCAT(player_name ORDER BY score DESC, id DESC SEPARATOR '||'), '||', 1) AS player_name,
                MAX(score) AS score
         FROM catfish_scores
         WHERE mode IN ('survival', 'gather_easy', 'gather_medium', 'gather_hard', 'l2_survival', 'l2_gather_easy', 'l2_gather_medium', 'l2_gather_hard')
         GROUP BY mode, user_id
         ORDER BY mode ASC, score DESC`
      );
      for (const r of rows || []) {
        if (!VALID_MODES.includes(r.mode)) continue;
        if (emptyBoard[r.mode].length < 5) {
          emptyBoard[r.mode].push({
            player_name: String(r.player_name || 'Tribe Member').slice(0, 60),
            score: Number(r.score) || 0
          });
        }
      }
      return sendJson(res, 200, { ok: true, scores: emptyBoard });
    } catch (err) {
      console.error('[GET /api/catfish/scores]', err.message);
      return sendJson(res, 200, { ok: true, scores: emptyBoard });
    }
  }

  // POST /api/catfish/scores (logged-in users only)
  if (pathname === '/api/catfish/scores' && method === 'POST') {
    const VALID_MODES = ['survival', 'gather_easy', 'gather_medium', 'gather_hard', 'l2_survival', 'l2_gather_easy', 'l2_gather_medium', 'l2_gather_hard'];
    const sess = await getSessionUser(req);
    if (!sess || !sess.user) {
      return sendJson(res, 401, { ok: false, error: 'Please sign in to save your CatFish high score.' });
    }
    const pool = requireDb(res);
    if (!pool) return;
    let body = {};
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: 'Invalid JSON body.' });
    }
    const mode = String(body.mode || '').trim();
    const rawScore = Number(body.score);
    if (!VALID_MODES.includes(mode)) {
      return sendJson(res, 400, { ok: false, error: 'Invalid CatFish mode.' });
    }
    if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 999999) {
      return sendJson(res, 400, { ok: false, error: 'Invalid score value.' });
    }
    const score = (mode === 'survival' || mode === 'l2_survival') ? Math.round(rawScore * 10) / 10 : Math.floor(rawScore);
    const playerName = String(sess.user.display_name || sess.user.name || 'Tribe Member').trim().slice(0, 100) || 'Tribe Member';
    try {
      const [existing] = await pool.query(
        'SELECT id, score FROM catfish_scores WHERE user_id = ? AND mode = ? ORDER BY score DESC LIMIT 1',
        [sess.user.id, mode]
      );
      let isNewBest = false;
      if (existing && existing.length) {
        if (score > Number(existing[0].score)) {
          await pool.query(
            'UPDATE catfish_scores SET score = ?, player_name = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?',
            [score, playerName, existing[0].id]
          );
          isNewBest = true;
        } else {
          await pool.query('UPDATE catfish_scores SET player_name = ? WHERE id = ?', [playerName, existing[0].id]);
        }
      } else {
        await pool.query(
          'INSERT INTO catfish_scores (user_id, player_name, mode, score) VALUES (?, ?, ?, ?)',
          [sess.user.id, playerName, mode, score]
        );
        isNewBest = true;
      }
      const [rows] = await pool.query(
        `SELECT mode, user_id,
                SUBSTRING_INDEX(GROUP_CONCAT(player_name ORDER BY score DESC, id DESC SEPARATOR '||'), '||', 1) AS player_name,
                MAX(score) AS score
         FROM catfish_scores
         WHERE mode IN ('survival', 'gather_easy', 'gather_medium', 'gather_hard', 'l2_survival', 'l2_gather_easy', 'l2_gather_medium', 'l2_gather_hard')
         GROUP BY mode, user_id
         ORDER BY mode ASC, score DESC`
      );
      const board = { survival: [], gather_easy: [], gather_medium: [], gather_hard: [], l2_survival: [], l2_gather_easy: [], l2_gather_medium: [], l2_gather_hard: [] };
      for (const r of rows || []) {
        if (board[r.mode] && board[r.mode].length < 5) {
          board[r.mode].push({
            player_name: String(r.player_name || 'Tribe Member').slice(0, 60),
            score: Number(r.score) || 0
          });
        }
      }
      return sendJson(res, 200, { ok: true, isNewBest, player_name: playerName, mode, score, scores: board });
    } catch (err) {
      console.error('[POST /api/catfish/scores]', err.message);
      return sendJson(res, 500, { ok: false, error: 'Could not save score.' });
    }
  }

  // GET /api/auth/providers
  if (pathname === '/api/auth/providers' && method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      facebook: Boolean(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET)
    });
  }

  // GET /api/auth/google
  if (pathname === '/api/auth/google' && method === 'GET') {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return redirectWithCookies(res, '/login/?oauth_error=google_not_configured', []);
    }
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const inviteToken = cleanStr(urlObj.searchParams.get('invite'), 128);
    const nextPath = sanitizeNextPath(urlObj.searchParams.get('next') || '');
    const favoriteFeline = normalizeFeline(urlObj.searchParams.get('feline') || '');
    const state = crypto.randomBytes(24).toString('hex');
    const stateCookie = buildOAuthStateCookie(req, { state, provider: 'google', invite: inviteToken, next: nextPath, feline: favoriteFeline || '' }, OAUTH_STATE_MAX_AGE_SEC);
    const redirectUri = `${getSiteBaseUrl()}/api/auth/google/callback`;
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('prompt', 'select_account');
    return redirectWithCookies(res, authUrl.toString(), [stateCookie]);
  }

  // GET /api/auth/google/callback
  if (pathname === '/api/auth/google/callback' && method === 'GET') {
    const clearStateCookie = buildOAuthStateCookie(req, null, 0);
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return redirectWithCookies(res, '/login/?oauth_error=google_not_configured', [clearStateCookie]);
    }
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const errParam = urlObj.searchParams.get('error');
    if (errParam) {
      return redirectWithCookies(res, '/login/?oauth_error=cancelled', [clearStateCookie]);
    }
    const code = urlObj.searchParams.get('code') || '';
    const state = urlObj.searchParams.get('state') || '';
    const saved = parseOAuthStateCookie(req);
    if (!code || !state || !saved || saved.provider !== 'google' || saved.state !== state) {
      return redirectWithCookies(res, '/login/?oauth_error=invalid_state', [clearStateCookie]);
    }
    try {
      const redirectUri = `${getSiteBaseUrl()}/api/auth/google/callback`;
      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code'
        }).toString()
      });
      const tokenData = await tokenResp.json().catch(() => null);
      if (!tokenResp.ok || !tokenData || !tokenData.access_token) {
        console.error('[oauth/google] token exchange failed:', tokenResp.status);
        return redirectWithCookies(res, '/login/?oauth_error=google_failed', [clearStateCookie]);
      }
      const userResp = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });
      const userInfo = await userResp.json().catch(() => null);
      if (!userResp.ok || !userInfo || !userInfo.email || userInfo.email_verified === false) {
        return redirectWithCookies(res, '/login/?oauth_error=no_email', [clearStateCookie]);
      }
      return await completeOAuthLogin({
        provider: 'google',
        oauthSub: String(userInfo.sub || ''),
        email: String(userInfo.email || ''),
        pictureUrl: String(userInfo.picture || ''),
        inviteToken: cleanStr(saved.invite, 128),
        nextPath: sanitizeNextPath(saved.next),
        favoriteFeline: normalizeFeline(saved.feline),
        res,
        req
      });
    } catch (err) {
      console.error('[oauth/google] callback error:', err && err.message ? err.message : err);
      return redirectWithCookies(res, '/login/?oauth_error=google_failed', [clearStateCookie]);
    }
  }

  // GET /api/auth/facebook
  if (pathname === '/api/auth/facebook' && method === 'GET') {
    if (!process.env.FACEBOOK_APP_ID || !process.env.FACEBOOK_APP_SECRET) {
      return redirectWithCookies(res, '/login/?oauth_error=facebook_not_configured', []);
    }
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const inviteToken = cleanStr(urlObj.searchParams.get('invite'), 128);
    const nextPath = sanitizeNextPath(urlObj.searchParams.get('next') || '');
    const favoriteFeline = normalizeFeline(urlObj.searchParams.get('feline') || '');
    const state = crypto.randomBytes(24).toString('hex');
    const stateCookie = buildOAuthStateCookie(req, { state, provider: 'facebook', invite: inviteToken, next: nextPath, feline: favoriteFeline || '' }, OAUTH_STATE_MAX_AGE_SEC);
    const redirectUri = `${getSiteBaseUrl()}/api/auth/facebook/callback`;
    const authUrl = new URL('https://www.facebook.com/v21.0/dialog/oauth');
    authUrl.searchParams.set('client_id', process.env.FACEBOOK_APP_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'email,public_profile');
    authUrl.searchParams.set('state', state);
    return redirectWithCookies(res, authUrl.toString(), [stateCookie]);
  }

  // GET /api/auth/facebook/callback
  if (pathname === '/api/auth/facebook/callback' && method === 'GET') {
    const clearStateCookie = buildOAuthStateCookie(req, null, 0);
    if (!process.env.FACEBOOK_APP_ID || !process.env.FACEBOOK_APP_SECRET) {
      return redirectWithCookies(res, '/login/?oauth_error=facebook_not_configured', [clearStateCookie]);
    }
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const errParam = urlObj.searchParams.get('error');
    if (errParam) {
      return redirectWithCookies(res, '/login/?oauth_error=cancelled', [clearStateCookie]);
    }
    const code = urlObj.searchParams.get('code') || '';
    const state = urlObj.searchParams.get('state') || '';
    const saved = parseOAuthStateCookie(req);
    if (!code || !state || !saved || saved.provider !== 'facebook' || saved.state !== state) {
      return redirectWithCookies(res, '/login/?oauth_error=invalid_state', [clearStateCookie]);
    }
    try {
      const redirectUri = `${getSiteBaseUrl()}/api/auth/facebook/callback`;
      const tokenUrl = new URL('https://graph.facebook.com/v21.0/oauth/access_token');
      tokenUrl.searchParams.set('client_id', process.env.FACEBOOK_APP_ID);
      tokenUrl.searchParams.set('redirect_uri', redirectUri);
      tokenUrl.searchParams.set('client_secret', process.env.FACEBOOK_APP_SECRET);
      tokenUrl.searchParams.set('code', code);
      const tokenResp = await fetch(tokenUrl.toString(), { method: 'GET' });
      const tokenData = await tokenResp.json().catch(() => null);
      if (!tokenResp.ok || !tokenData || !tokenData.access_token) {
        console.error('[oauth/facebook] token exchange failed:', tokenResp.status);
        return redirectWithCookies(res, '/login/?oauth_error=facebook_failed', [clearStateCookie]);
      }
      const meUrl = new URL('https://graph.facebook.com/v21.0/me');
      meUrl.searchParams.set('fields', 'id,email,picture.type(large){url}');
      meUrl.searchParams.set('access_token', tokenData.access_token);
      const userResp = await fetch(meUrl.toString(), { method: 'GET' });
      const userInfo = await userResp.json().catch(() => null);
      if (!userResp.ok || !userInfo || !userInfo.email) {
        return redirectWithCookies(res, '/login/?oauth_error=no_email', [clearStateCookie]);
      }
      const pictureUrl = userInfo.picture && userInfo.picture.data && userInfo.picture.data.url
        ? String(userInfo.picture.data.url)
        : '';
      return await completeOAuthLogin({
        provider: 'facebook',
        oauthSub: String(userInfo.id || ''),
        email: String(userInfo.email || ''),
        pictureUrl,
        inviteToken: cleanStr(saved.invite, 128),
        nextPath: sanitizeNextPath(saved.next),
        favoriteFeline: normalizeFeline(saved.feline),
        res,
        req
      });
    } catch (err) {
      console.error('[oauth/facebook] callback error:', err && err.message ? err.message : err);
      return redirectWithCookies(res, '/login/?oauth_error=facebook_failed', [clearStateCookie]);
    }
  }

  // POST /api/auth/register
  if (pathname === '/api/auth/register' && method === 'POST') {
    const pool = requireDb(res);
    if (!pool) return;
    const b = await readJsonBody(req);
    let name = cleanStr(b.name, 120);
    const email = cleanStr(b.email, 255).toLowerCase();
    const password = typeof b.password === 'string' ? b.password : '';
    const requestedRole = cleanStr(b.role_interest || b.role, 20).toLowerCase();
    const inviteToken = cleanStr(b.invite_token, 128);
    if ((!name || name.length < 2) && inviteToken) {
      const [nmRows] = await pool.query('SELECT display_name FROM invitations WHERE token = ? LIMIT 1', [inviteToken]).catch(() => [[]]);
      if (nmRows && nmRows.length) name = cleanStr(nmRows[0].display_name, 120);
    }

    if (!name || name.length < 2) return sendJson(res, 400, { ok: false, error: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    if (password.length < 8) return sendJson(res, 400, { ok: false, error: 'Password must be at least 8 characters.' });

    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) {
      return sendJson(res, 409, { ok: false, error: 'An account with this email already exists. Please sign in instead.' });
    }

    let inviteRow = null;
    if (inviteToken) {
      const [invRows] = await pool.query('SELECT * FROM invitations WHERE token = ? LIMIT 1', [inviteToken]);
      if (invRows.length) inviteRow = invRows[0];
    }

    const adminEmails = getAdminEmails();
    if (!inviteRow && !adminEmails.has(email) && (requestsHostRole(b.role_interest) || requestsHostRole(b.role))) {
      return sendJson(res, 403, { ok: false, error: 'Please choose Member, Assistant or Teacher. Only an admin can assign the Host role.' });
    }
    let role = SELF_REGISTER_ROLES.has(requestedRole) ? requestedRole : 'member';
    if (inviteRow) {
      const rh = cleanStr(inviteRow.role_hint, 20).toLowerCase();
      if (rh === 'admin' || rh === 'founder') role = 'admin';
      else if (rh === 'host') role = 'host';
      else if (rh === 'assistant' || rh === 'helper') role = 'helper';
      else if (rh === 'ambassador') role = 'ambassador';
      else if (rh === 'dj') role = 'dj';
      else if (rh === 'teacher') role = 'teacher';
      else role = 'member';
    }
    if (adminEmails.has(email)) role = 'admin';

    const passwordHash = hashPassword(password);
    const defaultInterests = JSON.stringify(['Thursday Ecstatic Dance']);
    const defaultEmailPrefs = JSON.stringify({
      weekly: true,
      host_calls: role === 'host' || role === 'admin',
      helper_calls: role === 'helper' || role === 'admin',
      retreats: false
    });

    const favoriteFeline = normalizeFeline(b.favorite_feline);
    // Monthly-update interests chosen on the Join form (falls back to the legacy default when not sent).
    let chosenInterests = Array.isArray(b.interests) ? JSON.stringify(sanitizeInterests(b.interests)) : defaultInterests;
    if (inviteRow && String(inviteRow.role_hint || '').toLowerCase() === 'cat-routine' && (!Array.isArray(b.interests) || !sanitizeInterests(b.interests).length)) {
      chosenInterests = JSON.stringify(['The Cat Routine']);
    }
    const [result] = await pool.query(
      `INSERT INTO users (email, name, display_name, role, password_hash, favorite_feline, interests, email_prefs)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [email, name, name, role, passwordHash, favoriteFeline, chosenInterests, defaultEmailPrefs]
    );
    const userId = result.insertId;
    const token = await createSession(pool, userId);
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [userId]);

    let inviteProfileSlug = null;
    if (inviteRow) {
      inviteProfileSlug = inviteRow.profile_slug || null;
      await pool.query(
        "UPDATE invitations SET status = 'accepted', accepted_at = NOW() WHERE id = ?",
        [inviteRow.id]
      ).catch(() => {});
    }
    await db.ensureUserProfilesLinked(pool, rows[0], inviteProfileSlug).catch((e) => {
      console.error('[register] ensureUserProfilesLinked error:', e.message);
    });
    await persistTeacherSignup(pool, rows[0], b);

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

    await db.ensureUserProfilesLinked(pool, userRow, null).catch((e) => {
      console.error('[login] ensureUserProfilesLinked error:', e.message);
    });

    const loginInvite = cleanStr(b.invite_token, 128);
    if (loginInvite) {
      await acceptCatRoutineInviteForUser(pool, userRow, loginInvite).catch((e) => console.error('[cat invite accept]', e && e.message));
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
      { 'Set-Cookie': buildClearSessionCookies(req) }
    );
  }

  // PATCH /api/me
  if (pathname === '/api/me' && method === 'PATCH') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });

    const b = await readJsonBody(req);
    if (forbiddenSelfHostEdit(sess.user, b, null)) {
      return sendJson(res, 403, { ok: false, error: 'Only an admin can assign the Host role.' });
    }
    // Fields that are not sent keep their stored value (e.g. saving only monthly-update interests).
    const displayName = b.display_name !== undefined ? (cleanStr(b.display_name, 120) || sess.user.name) : (sess.user.display_name || sess.user.name);
    const phone = b.phone !== undefined ? cleanStr(b.phone, 60) : (sess.user.phone || '');
    const avatarUrl = b.avatar_url !== undefined ? cleanStr(b.avatar_url, 500) : (sess.user.avatar_url || '');
    if (avatarUrl && !/^https?:\/\//i.test(avatarUrl) && !avatarUrl.startsWith('/')) {
      return sendJson(res, 400, { ok: false, error: 'Profile photo URL must start with https:// or /.' });
    }
    const bio = b.bio !== undefined ? cleanStr(b.bio, 1200) : (sess.user.bio || '');
    let interests;
    if (Array.isArray(b.interests)) {
      interests = JSON.stringify(sanitizeInterests(b.interests));
    } else {
      const stored = safeParseJson(sess.user.interests, null);
      interests = Array.isArray(stored) && db.interestsNeedMerge(stored)
        ? JSON.stringify(db.normalizeStoredInterests(stored))
        : sess.user.interests;
    }
    const emailPrefs = b.email_prefs && typeof b.email_prefs === 'object'
      ? JSON.stringify({
          weekly: Boolean(b.email_prefs.weekly),
          host_calls: Boolean(b.email_prefs.host_calls),
          helper_calls: Boolean(b.email_prefs.helper_calls),
          retreats: Boolean(b.email_prefs.retreats)
        })
      : sess.user.email_prefs;

    const newFeline = !sess.user.favorite_feline ? normalizeFeline(b.favorite_feline) : null;
    await pool.query(
      "UPDATE users SET display_name = ?, phone = ?, avatar_url = ?, bio = ?, interests = ?, email_prefs = ?, favorite_feline = COALESCE(NULLIF(favorite_feline, ''), ?) WHERE id = ?",
      [displayName, phone, avatarUrl, bio, interests, emailPrefs, newFeline, sess.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [sess.user.id]);
    return sendJson(res, 200, { ok: true, user: sanitizeUser(rows[0]) });
  }


  // GET /api/profiles
  if (pathname === '/api/profiles' && method === 'GET') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    const currentUser = sess ? sess.user : null;
    const [rows] = await pool.query(
      `SELECT tp.slug, tp.user_id, tp.email, tp.display_name, tp.section, tp.role_label, tp.short_bio, tp.full_bio,
              tp.photo_url, (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) AS has_photo_blob,
              tp.external_url, tp.external_label, tp.sort_order, tp.updated_at, tp.teacher_categories, tp.is_teacher, tp.teacher_lessons, u.role AS user_role, u.is_teacher AS user_is_teacher,
              u.favorite_feline AS favorite_feline, u.interests AS user_interests
       FROM team_profiles tp
       LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)))
       ORDER BY FIELD(tp.section, 'founder', 'host', 'assistant', 'helper', 'dj', 'teacher', 'ambassador', 'tribe', 'member'), tp.sort_order ASC, tp.display_name ASC`
    );
    return sendJson(res, 200, {
      ok: true,
      authenticated: Boolean(currentUser),
      // Logged out: only public roles are listed; Tribe Members and Ambassadors are omitted entirely.
      profiles: rows
        .filter((r) => !isCatRoutineOnlyMember(r))
        .filter((r) => currentUser || isPublicProfileRow(r))
        .map((r) => serializeProfile(r, currentUser))
    });
  }

  // Helper to fetch upcoming events for a profile row
  async function fetchUpcomingEventsForProfile(poolRef, p) {
    const nameToken = String(p.display_name || '').split('(')[0].trim();
    const firstWord = nameToken.split(/\s+/)[0] || nameToken;
    const searchTerms = Array.from(new Set([nameToken, firstWord, String(p.slug || '').replace(/-/g, ' ')].filter((t) => t && t.length >= 3)));
    let upcomingEvents = [];
    try {
      const whereParts = [];
      const params = [];
      if (p.user_id) {
        whereParts.push('host_user_id = ?');
        params.push(p.user_id);
      }
      for (const term of searchTerms) {
        whereParts.push('LOWER(dj_name) LIKE ?');
        params.push('%' + term.toLowerCase() + '%');
        whereParts.push('LOWER(host_name) LIKE ?');
        params.push('%' + term.toLowerCase() + '%');
      }
      if (whereParts.length) {
        const [evRows] = await poolRef.query(
          `SELECT id, event_date, series, title, venue, doors_time, dance_time, closing_time, dj_name, host_name
           FROM events
           WHERE event_date >= CURDATE() AND (${whereParts.join(' OR ')})
           ORDER BY event_date ASC
           LIMIT 12`,
          params
        );
        upcomingEvents = evRows;
      }
    } catch {
      upcomingEvents = [];
    }
    return upcomingEvents;
  }

  // GET /api/profile/me & PUT/PATCH /api/profile/me
  if (pathname === '/api/profile/me' && (method === 'GET' || method === 'PUT' || method === 'PATCH')) {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) {
      return sendJson(res, 401, {
        ok: false,
        tribe_only: true,
        error: 'Please enter Tribe mode to view and edit your profile.'
      });
    }
    await db.ensureUserProfilesLinked(pool, sess.user, null).catch(() => {});
    const [ownedRows] = await pool.query(
      `SELECT tp.slug, tp.user_id, tp.email, tp.display_name, tp.section, tp.role_label, tp.short_bio, tp.full_bio,
              tp.photo_url, (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) AS has_photo_blob,
              tp.external_url, tp.external_label, tp.sort_order, tp.updated_at, tp.teacher_categories, tp.is_teacher, tp.teacher_lessons, u.role AS user_role, u.is_teacher AS user_is_teacher,
              u.favorite_feline AS favorite_feline
       FROM team_profiles tp
       LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)))
       WHERE tp.user_id = ? OR (tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(?))
       ORDER BY FIELD(tp.section, 'founder', 'host', 'assistant', 'helper', 'dj', 'teacher', 'ambassador', 'tribe', 'member'), tp.sort_order ASC
       LIMIT 1`,
      [sess.user.id, sess.user.email || '']
    );
    if (!ownedRows.length) {
      return sendJson(res, 404, { ok: false, error: 'Profile could not be provisioned.' });
    }
    const existing = ownedRows[0];

    if (method === 'GET') {
      const upcomingEvents = await fetchUpcomingEventsForProfile(pool, existing);
      return sendJson(res, 200, {
        ok: true,
        profile: serializeProfile(existing, sess.user),
        upcoming_events: upcomingEvents
      });
    }

    const b = await readJsonBody(req, 2600000);
    if (forbiddenSelfHostEdit(sess.user, b, existing)) {
      return sendJson(res, 403, { ok: false, error: 'Only an admin can assign the Host role.' });
    }
    const displayName = cleanStr(b.display_name, 160) || existing.display_name;
    const roleLabel = b.role_label !== undefined ? cleanStr(b.role_label, 160) : (existing.role_label || '');
    const shortBio = b.short_bio !== undefined ? cleanStr(b.short_bio, 600) : (existing.short_bio || '');
    const fullBio = b.full_bio !== undefined ? cleanStr(b.full_bio, 4000) : (existing.full_bio || '');
    const externalUrl = b.external_url !== undefined ? cleanStr(b.external_url, 512) : (existing.external_url || '');
    const externalLabel = b.external_label !== undefined ? cleanStr(b.external_label, 120) : (existing.external_label || '');

    if (!isSafeProfileUrl(externalUrl)) {
      return sendJson(res, 400, { ok: false, error: 'External link must start with https://, http://, or /.' });
    }

    let photoUpdateSql = '';
    const teacherSave = computeTeacherSave(b, existing);
    const teacherCats = teacherSave.cats;
    const params = [displayName, roleLabel, shortBio, fullBio, externalUrl, externalLabel, JSON.stringify(teacherCats)];
    let teacherSql = '';
    if (teacherSave.slots) {
      teacherSql += ', teacher_lessons = ?';
      params.push(JSON.stringify(teacherSave.slots.map((l) => ({ name: l.name, description: l.description }))));
    }
    if (teacherSave.isTeacher !== null) {
      teacherSql += ', is_teacher = ?';
      params.push(teacherSave.isTeacher);
    }

    if (b.photo_data_url) {
      const parsed = parsePhotoDataUrl(b.photo_data_url);
      if (parsed) {
        photoUpdateSql = ', photo_blob = ?, photo_mime = ?';
        params.push(parsed.buf, parsed.mime);
      }
    } else if (b.clear_photo) {
      photoUpdateSql = ", photo_blob = NULL, photo_mime = ''";
    } else if (b.photo_url !== undefined && isSafeProfileUrl(cleanStr(b.photo_url, 512))) {
      photoUpdateSql = ', photo_url = ?';
      params.push(cleanStr(b.photo_url, 512));
    }

    params.push(existing.slug);
    await pool.query(
      `UPDATE team_profiles
       SET display_name = ?, role_label = ?, short_bio = ?, full_bio = ?, external_url = ?, external_label = ?, teacher_categories = ?${teacherSql}${photoUpdateSql}
       WHERE slug = ?`,
      params
    );
    await syncUserTeacherFlag(pool, existing, teacherSave.isTeacher);

    const newFeline = !sess.user.favorite_feline ? normalizeFeline(b.favorite_feline) : null;
    if (newFeline) {
      await pool.query(
        "UPDATE users SET favorite_feline = ? WHERE id = ? AND (favorite_feline IS NULL OR favorite_feline = '')",
        [newFeline, sess.user.id]
      );
    }

    const [updatedRows] = await pool.query(
      `SELECT tp.slug, tp.user_id, tp.email, tp.display_name, tp.section, tp.role_label, tp.short_bio, tp.full_bio,
              tp.photo_url, (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) AS has_photo_blob,
              tp.external_url, tp.external_label, tp.sort_order, tp.updated_at, tp.teacher_categories, tp.is_teacher, tp.teacher_lessons, u.role AS user_role, u.is_teacher AS user_is_teacher,
              u.favorite_feline AS favorite_feline
       FROM team_profiles tp
       LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)))
       WHERE tp.slug = ? LIMIT 1`,
      [existing.slug]
    );
    const upcomingEvents = await fetchUpcomingEventsForProfile(pool, updatedRows[0]);
    return sendJson(res, 200, {
      ok: true,
      profile: serializeProfile(updatedRows[0], sess.user),
      upcoming_events: upcomingEvents
    });
  }

  // GET /api/me/profiles
  if (pathname === '/api/me/profiles' && method === 'GET') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
    await db.ensureUserProfilesLinked(pool, sess.user, null).catch(() => {});
    const [rows] = await pool.query(
      `SELECT slug, user_id, email, display_name, section, role_label, short_bio, full_bio,
              photo_url, (photo_blob IS NOT NULL AND OCTET_LENGTH(photo_blob) > 0) AS has_photo_blob,
              external_url, external_label, sort_order, updated_at, teacher_categories, is_teacher, teacher_lessons
       FROM team_profiles
       WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = LOWER(?))
       ORDER BY FIELD(section, 'founder', 'host', 'assistant', 'helper', 'dj', 'teacher', 'ambassador', 'tribe', 'member'), sort_order ASC`,
      [sess.user.id, sess.user.email]
    );
    return sendJson(res, 200, {
      ok: true,
      profiles: rows.map((r) => serializeProfile(r, sess.user))
    });
  }

  // GET /api/profiles/:slug/photo
  const profilePhotoMatch = pathname.match(/^\/api\/profiles\/([a-z0-9_-]+)\/photo$/i);
  if (profilePhotoMatch && method === 'GET') {
    const pool = requireDb(res);
    if (!pool) return;
    const slug = profilePhotoMatch[1].toLowerCase();
    const [rows] = await pool.query(
      `SELECT tp.slug, tp.section, tp.photo_blob, tp.photo_mime, tp.photo_url, tp.is_teacher, tp.teacher_categories,
              u.role AS user_role, u.is_teacher AS user_is_teacher
       FROM team_profiles tp
       LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)))
       WHERE tp.slug = ? LIMIT 1`,
      [slug]
    );
    if (!rows.length) return send(res, 404, 'Not found');
    const row = rows[0];
    // Photos follow the same visibility rule as the profile itself.
    let photoIsPublic = isPublicProfileRow(row);
    if (!photoIsPublic) {
      const sess = await getSessionUser(req);
      if (!sess) return send(res, 401, 'Tribe mode required');
    }
    if (row.photo_blob && row.photo_blob.length) {
      res.writeHead(200, {
        'Content-Type': row.photo_mime || 'image/jpeg',
        'Cache-Control': photoIsPublic ? 'public, max-age=3600' : 'private, max-age=3600'
      });
      return res.end(row.photo_blob);
    }
    if (row.photo_url) {
      const target = row.photo_url.startsWith('/') || /^https?:\/\//i.test(row.photo_url)
        ? row.photo_url
        : '/' + row.photo_url;
      res.writeHead(302, { Location: target });
      return res.end();
    }
    return send(res, 404, 'No photo');
  }

  // GET /api/profiles/:slug & PUT /api/profiles/:slug
  const profileSlugMatch = pathname.match(/^\/api\/profiles\/([a-z0-9_-]+)$/i);
  if (profileSlugMatch) {
    const pool = requireDb(res);
    if (!pool) return;
    const slug = profileSlugMatch[1].toLowerCase();

    if (method === 'GET') {
      const sess = await getSessionUser(req);
      const currentUser = sess ? sess.user : null;

      const [rows] = await pool.query(
        `SELECT tp.slug, tp.user_id, tp.email, tp.display_name, tp.section, tp.role_label, tp.short_bio, tp.full_bio,
                tp.photo_url, (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) AS has_photo_blob,
                tp.external_url, tp.external_label, tp.sort_order, tp.updated_at, tp.teacher_categories, tp.is_teacher, tp.teacher_lessons, u.role AS user_role, u.is_teacher AS user_is_teacher,
                u.favorite_feline AS favorite_feline
         FROM team_profiles tp
         LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)))
         WHERE tp.slug = ? LIMIT 1`,
        [slug]
      );
      if (!rows.length) return sendJson(res, 404, { ok: false, error: 'Profile not found.' });
      const p = rows[0];

      // Founders, Hosts, Assistants, DJs and Teachers are public; Tribe Members and Ambassadors require Tribe mode (logged in)
      if (!isPublicProfileRow(p) && !currentUser) {
        return sendJson(res, 401, {
          ok: false,
          tribe_only: true,
          slug,
          display_name: String(p.display_name || ''),
          message: 'Tribe mode required'
        });
      }
      const upcomingEvents = await fetchUpcomingEventsForProfile(pool, p);

      return sendJson(res, 200, {
        ok: true,
        profile: serializeProfile(p, currentUser),
        upcoming_events: upcomingEvents
      });
    }

    if (method === 'PUT' || method === 'PATCH') {
      const sess = await getSessionUser(req);
      if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
      const [rows] = await pool.query('SELECT * FROM team_profiles WHERE slug = ? LIMIT 1', [slug]);
      if (!rows.length) return sendJson(res, 404, { ok: false, error: 'Profile not found.' });
      const existing = rows[0];
      if (!canEditProfile(existing, sess.user)) {
        return sendJson(res, 403, { ok: false, error: 'You do not have permission to edit this profile.' });
      }

      const b = await readJsonBody(req, 2600000);
      if (forbiddenSelfHostEdit(sess.user, b, existing)) {
        return sendJson(res, 403, { ok: false, error: 'Only an admin can assign the Host role.' });
      }
      const displayName = cleanStr(b.display_name, 160) || existing.display_name;
      const roleLabel = b.role_label !== undefined ? cleanStr(b.role_label, 160) : (existing.role_label || '');
      const shortBio = b.short_bio !== undefined ? cleanStr(b.short_bio, 600) : (existing.short_bio || '');
      const fullBio = b.full_bio !== undefined ? cleanStr(b.full_bio, 4000) : (existing.full_bio || '');
      const externalUrl = b.external_url !== undefined ? cleanStr(b.external_url, 512) : (existing.external_url || '');
      const externalLabel = b.external_label !== undefined ? cleanStr(b.external_label, 120) : (existing.external_label || '');

      if (!isSafeProfileUrl(externalUrl)) {
        return sendJson(res, 400, { ok: false, error: 'External link must start with https://, http://, or /.' });
      }

      let photoUpdateSql = '';
      const teacherSave = computeTeacherSave(b, existing);
    const teacherCats = teacherSave.cats;
    const params = [displayName, roleLabel, shortBio, fullBio, externalUrl, externalLabel, JSON.stringify(teacherCats)];
    let teacherSql = '';
    if (teacherSave.slots) {
      teacherSql += ', teacher_lessons = ?';
      params.push(JSON.stringify(teacherSave.slots.map((l) => ({ name: l.name, description: l.description }))));
    }
    if (teacherSave.isTeacher !== null) {
      teacherSql += ', is_teacher = ?';
      params.push(teacherSave.isTeacher);
    }

      if (b.photo_data_url) {
        const parsed = parsePhotoDataUrl(b.photo_data_url);
        if (parsed) {
          photoUpdateSql = ', photo_blob = ?, photo_mime = ?';
          params.push(parsed.buf, parsed.mime);
        }
      } else if (b.clear_photo) {
        photoUpdateSql = ", photo_blob = NULL, photo_mime = ''";
      }

      params.push(slug);
      await pool.query(
        `UPDATE team_profiles
         SET display_name = ?, role_label = ?, short_bio = ?, full_bio = ?, external_url = ?, external_label = ?, teacher_categories = ?${teacherSql}${photoUpdateSql}
         WHERE slug = ?`,
        params
      );
      await syncUserTeacherFlag(pool, existing, teacherSave.isTeacher);

      const isOwn = (existing.user_id && Number(existing.user_id) === Number(sess.user.id)) ||
        (existing.email && sess.user.email && String(existing.email).toLowerCase() === String(sess.user.email).toLowerCase());
      if (isOwn && !sess.user.favorite_feline) {
        const newFeline = normalizeFeline(b.favorite_feline);
        if (newFeline) {
          await pool.query(
            "UPDATE users SET favorite_feline = ? WHERE id = ? AND (favorite_feline IS NULL OR favorite_feline = '')",
            [newFeline, sess.user.id]
          );
        }
      }

      const [updatedRows] = await pool.query(
        `SELECT tp.slug, tp.user_id, tp.email, tp.display_name, tp.section, tp.role_label, tp.short_bio, tp.full_bio,
                tp.photo_url, (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) AS has_photo_blob,
                tp.external_url, tp.external_label, tp.sort_order, tp.updated_at, tp.teacher_categories, tp.is_teacher, tp.teacher_lessons, u.role AS user_role, u.is_teacher AS user_is_teacher,
                u.favorite_feline AS favorite_feline
         FROM team_profiles tp
         LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)))
         WHERE tp.slug = ? LIMIT 1`,
        [slug]
      );
      return sendJson(res, 200, {
        ok: true,
        profile: serializeProfile(updatedRows[0], sess.user)
      });
    }
  }

  // POST /api/cat-routine/invite (signed-in members): invite a friend to the Cat Routine.
  // Uses the existing invitations table (role_hint 'cat-routine') and the invite mailer from invites@shanti.gent.
  if (pathname === '/api/cat-routine/invite' && method === 'POST') {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
    let b = {};
    try { b = await readJsonBody(req, 16384); } catch (err) {
      return sendJson(res, err && err.status === 413 ? 413 : 400, { ok: false, error: 'Invalid request.' });
    }
    if (!b || typeof b !== 'object') b = {};
    const email = cleanStr(b.email, 255).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
    }
    if (sess.user.email && String(sess.user.email).toLowerCase() === email) {
      return sendJson(res, 400, { ok: false, error: 'That is your own email address.' });
    }
    const message = cleanStr(typeof b.message === 'string' ? b.message : '', 1200) || CAT_ROUTINE_DEFAULT_INVITE;

    // Rate limit: at most 10 Cat Routine invitations per member per hour.
    const now = Date.now();
    const WINDOW_MS = 60 * 60 * 1000;
    const uid = String(sess.user.id);
    const hits = (catRoutineInviteLimits.get(uid) || []).filter((t) => now - t < WINDOW_MS);
    if (hits.length >= 10) {
      catRoutineInviteLimits.set(uid, hits);
      return sendJson(res, 429, { ok: false, error: 'You have sent several invitations in the last hour. Please try again a little later.' });
    }

    const inviterName = cleanStr(sess.user.display_name || sess.user.name, 160) || 'A Shanti tribe member';
    const token = crypto.randomBytes(24).toString('hex');
    const [existingInv] = await pool.query(
      "SELECT id FROM invitations WHERE LOWER(email) = ? AND status IN ('draft', 'pending') ORDER BY created_at DESC LIMIT 1",
      [email]
    );
    if (existingInv.length) {
      await pool.query(
        'UPDATE invitations SET token = ?, display_name = ?, profile_slug = NULL, role_hint = ?, inviter_name = ?, custom_message = ?, invited_by_user_id = ?, status = ? WHERE id = ?',
        [token, '', 'cat-routine', inviterName, message, sess.user.id, 'pending', existingInv[0].id]
      );
    } else {
      await pool.query(
        "INSERT INTO invitations (token, email, profile_slug, display_name, role_hint, inviter_name, custom_message, invited_by_user_id, status) VALUES (?, ?, NULL, '', 'cat-routine', ?, ?, ?, 'pending')",
        [token, email, inviterName, message, sess.user.id]
      );
    }

    const siteBase = (process.env.SITE_URL || 'https://www.shanti.gent').replace(/\/+$/, '');
    const inviteUrl = siteBase + '/login/?invite=' + encodeURIComponent(token) + '&interest=cat-routine&next=' + encodeURIComponent('/cat-routine/');
    const rendered = buildInviteEmail({
      displayName: '',
      email,
      inviterName,
      roleHint: 'cat-routine',
      inviteUrl,
      photoUrl: '',
      personalNote: message,
      siteBase
    });

    const capture = process.env.SHANTI_MAIL_CAPTURE;
    if (!capture) {
      if (!nodemailer) {
        return sendJson(res, 503, { ok: false, error: 'Email is not available on this server yet.' });
      }
      if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return sendJson(res, 503, { ok: false, error: 'Email sending is not configured on this server yet.' });
      }
    }
    hits.push(now);
    catRoutineInviteLimits.set(uid, hits);
    try {
      const fromAddr = 'Shanti.gent <invites@shanti.gent>';
      const mail = { from: fromAddr, to: email, replyTo: sess.user.email || undefined, subject: rendered.subject, text: rendered.text, html: rendered.html };
      if (capture) {
        fs.appendFileSync(capture, JSON.stringify({ at: new Date().toISOString(), inviteUrl, token, mail }) + '\n');
      } else {
        const portNum = Number(process.env.SMTP_PORT || 465);
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: portNum,
          secure: portNum === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        });
        await transporter.sendMail(mail);
      }
    } catch (err) {
      console.error('[cat-routine invite] send failed:', err && err.message ? err.message : err);
      return sendJson(res, 502, { ok: false, error: 'The invitation could not be sent. Please try again later.' });
    }
    return sendJson(res, 200, { ok: true, email });
  }

  // GET /api/invites/:token
  const inviteTokenMatch = pathname.match(/^\/api\/invites\/([a-f0-9_-]+)$/i);
  if (inviteTokenMatch && method === 'GET') {
    const pool = requireDb(res);
    if (!pool) return;
    const token = inviteTokenMatch[1];
    const [rows] = await pool.query(
      'SELECT email, display_name, profile_slug, role_hint, inviter_name, custom_message, status, created_at FROM invitations WHERE token = ? LIMIT 1',
      [token]
    );
    if (!rows.length) {
      return sendJson(res, 404, { ok: false, error: 'Invitation not found or expired.' });
    }
    return sendJson(res, 200, { ok: true, invite: rows[0] });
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

    if (roleType === 'host') {
      const role = String(sess.user.role || '').trim().toLowerCase();
      const canHost = role === 'host' || role === 'admin' || role === 'founder' || isAdminUser(sess.user);
      if (!canHost) {
        return sendJson(res, 403, { ok: false, error: 'Only Hosts and Admins can apply to host an event.' });
      }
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
    if (!isAdminUser(sess.user)) return sendJson(res, 403, { ok: false, error: 'Admin access required.' });

    // GET /api/admin/roster
    if (pathname === '/api/admin/roster' && method === 'GET') {
      const roster = await loadAdminRoster(pool);
      return sendJson(res, 200, { ok: true, ...roster });
    }

    // GET /api/admin/events
    if (pathname === '/api/admin/events' && method === 'GET') {
      const [rows] = await pool.query(
        `SELECT id, event_date, series, title, venue,
                doors_time, workshop_time, dance_time, closing_time,
                dj_name, dj_confirmed, is_opendex, opendex_url,
                host_name, host_user_id, host_open,
                helpers_needed, helper_arrival_note, assistants_confirmed,
                notes, flyer_url, updated_at
         FROM events
         ORDER BY event_date ASC, id ASC`
      );
      let shiftInviteRows = [];
      try {
        const [siRows] = await pool.query(
          `SELECT event_id, role_type, person_name, person_email, status, invited_at
           FROM event_shift_invites
           WHERE status = 'sent'
           ORDER BY invited_at DESC, id DESC`
        );
        shiftInviteRows = siRows;
      } catch {
        shiftInviteRows = [];
      }
      const sentHostMap = new Map();
      const sentAsstMap = new Map();
      for (const inv of shiftInviteRows) {
        const targetMap = inv.role_type === 'assistant' ? sentAsstMap : sentHostMap;
        const list = targetMap.get(inv.event_id) || [];
        list.push({
          person_name: inv.person_name,
          person_email: inv.person_email || '',
          invited_at: inv.invited_at || null
        });
        targetMap.set(inv.event_id, list);
      }
      const roster = await loadAdminRoster(pool);
      const events = rows.map((ev) => ({
        id: ev.id,
        event_date: ev.event_date,
        series: ev.series || '',
        title: ev.title || '',
        venue: ev.venue || '',
        doors_time: ev.doors_time || '',
        workshop_time: ev.workshop_time || '',
        dance_time: ev.dance_time || '',
        closing_time: ev.closing_time || '',
        dj_name: ev.dj_name || '',
        dj_confirmed: Boolean(ev.dj_confirmed),
        is_opendex: Boolean(ev.is_opendex),
        opendex_url: ev.opendex_url || '',
        host_name: ev.host_name || '',
        host_user_id: ev.host_user_id || null,
        host_open: Boolean(ev.host_open),
        helpers_needed: Number(ev.helpers_needed ?? 2),
        helper_arrival_note: ev.helper_arrival_note || '',
        assistants_confirmed: parseAssistantsList(ev.assistants_confirmed),
        sent_host_invites: sentHostMap.get(ev.id) || [],
        sent_assistant_invites: sentAsstMap.get(ev.id) || [],
        notes: ev.notes || '',
        flyer_url: ev.flyer_url || '',
        updated_at: ev.updated_at || null
      }));
      return sendJson(res, 200, { ok: true, events, roster });
    }

    // POST /api/admin/events/send-invites
    if (pathname === '/api/admin/events/send-invites' && method === 'POST') {
      const b = await readJsonBody(req);
      const rawInvites = Array.isArray(b.invites) ? b.invites : [];
      if (!rawInvites.length) {
        return sendJson(res, 400, { ok: false, error: 'No host or assistant invites were selected.' });
      }

      const cleaned = [];
      const dedupKeys = new Set();
      for (const item of rawInvites) {
        const eventId = Number(item && item.event_id);
        const roleType = String(item && item.role_type || '').toLowerCase() === 'assistant' ? 'assistant' : 'host';
        const personName = cleanStr(item && item.person_name, 160);
        const personEmail = cleanStr(item && item.person_email, 255).toLowerCase();
        if (!eventId || !personName) continue;
        const k = eventId + ':' + roleType + ':' + personName.toLowerCase();
        if (dedupKeys.has(k)) continue;
        dedupKeys.add(k);
        cleaned.push({ event_id: eventId, role_type: roleType, person_name: personName, person_email: personEmail });
      }
      if (!cleaned.length) {
        return sendJson(res, 400, { ok: false, error: 'No valid invite entries provided.' });
      }

      const eventIds = Array.from(new Set(cleaned.map((x) => x.event_id)));
      const [evRows] = await pool.query(
        `SELECT id, event_date, title, venue, doors_time, workshop_time, dance_time, closing_time, dj_name, notes
         FROM events WHERE id IN (?)`,
        [eventIds]
      );
      const evMap = new Map(evRows.map((e) => [e.id, e]));

      // Build email lookup from roster + all team_profiles + users
      const roster = await loadAdminRoster(pool);
      const emailByName = new Map();
      for (const p of [...roster.hosts, ...roster.assistants]) {
        if (p.email) emailByName.set(p.name.toLowerCase(), p.email.toLowerCase());
      }
      const [allUsers] = await pool.query('SELECT email, name, display_name FROM users');
      for (const u of allUsers) {
        if (!u.email) continue;
        if (u.display_name) emailByName.set(String(u.display_name).trim().toLowerCase(), u.email.toLowerCase());
        if (u.name) emailByName.set(String(u.name).trim().toLowerCase(), u.email.toLowerCase());
      }

      // Group valid invites with emails by recipient email
      const byEmail = new Map();
      const skippedNoEmail = [];

      for (const inv of cleaned) {
        const ev = evMap.get(inv.event_id);
        if (!ev) continue;
        const resolvedEmail = inv.person_email || emailByName.get(inv.person_name.toLowerCase()) || '';
        if (!resolvedEmail || !resolvedEmail.includes('@')) {
          skippedNoEmail.push({
            event_id: inv.event_id,
            event_date: ev.event_date,
            role_type: inv.role_type,
            person_name: inv.person_name
          });
          continue;
        }
        let group = byEmail.get(resolvedEmail);
        if (!group) {
          group = { email: resolvedEmail, name: inv.person_name, shifts: [] };
          byEmail.set(resolvedEmail, group);
        }
        group.shifts.push({
          event_id: inv.event_id,
          event_date: ev.event_date,
          role_type: inv.role_type,
          person_name: inv.person_name,
          dj_name: ev.dj_name || '',
          notes: ev.notes || '',
          title: ev.title || 'Somatic Tribal Ecstatic Dance',
          venue: ev.venue || 'Etage Tropical · Gent',
          doors_time: ev.doors_time || '18:30',
          workshop_time: ev.workshop_time || '19:00',
          dance_time: ev.dance_time || '19:30',
          closing_time: ev.closing_time || '22:00'
        });
      }

      if (!byEmail.size) {
        return sendJson(res, 200, {
          ok: true,
          emailsSent: 0,
          shiftsInvited: 0,
          recipients: [],
          skippedNoEmail,
          failed: []
        });
      }

      if (!nodemailer) {
        return sendJson(res, 503, { ok: false, error: 'Email module (nodemailer) is not installed on this server yet.' });
      }
      if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return sendJson(res, 503, { ok: false, error: 'SMTP environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured on this server yet.' });
      }

      const portNum = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: portNum,
        secure: portNum === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      if (mode !== 'preview' && displayName && db.ensureInvitedProfile) {
        await db.ensureInvitedProfile(pool, { email, displayName, roleHint, profileSlug })
          .catch((e) => console.error('[invite ensure profile]', e.message));
      }

      const siteBase = (process.env.SITE_URL || 'https://www.shanti.gent').replace(/\/+$/, '');
      const fromAddr = process.env.INVITE_FROM || 'Shanti.gent <invites@shanti.gent>';
      const inviterName = sess.user.display_name || sess.user.name || 'The Shanti Co-founders';

      let emailsSent = 0;
      let shiftsInvited = 0;
      const recipients = [];
      const failed = [];

      for (const group of byEmail.values()) {
        group.shifts.sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)));
        const rendered = buildShiftInviteEmail({
          recipientName: group.name,
          recipientEmail: group.email,
          inviterName,
          shifts: group.shifts,
          siteBase
        });

        try {
          await transporter.sendMail({
            from: fromAddr,
            to: group.email,
            subject: rendered.subject,
            text: rendered.text,
            html: rendered.html
          });
          emailsSent++;
          recipients.push({ name: group.name, email: group.email, count: group.shifts.length });

          for (const sh of group.shifts) {
            shiftsInvited++;
            await pool.query(
              `INSERT INTO event_shift_invites (event_id, role_type, person_name, person_email, status, invited_by, invited_at)
               VALUES (?, ?, ?, ?, 'sent', ?, NOW())
               ON DUPLICATE KEY UPDATE
                 person_email = VALUES(person_email),
                 status = 'sent',
                 invited_by = VALUES(invited_by),
                 invited_at = NOW()`,
              [sh.event_id, sh.role_type, sh.person_name, group.email, sess.user.id]
            );
          }
        } catch (err) {
          failed.push({
            name: group.name,
            email: group.email,
            error: err && err.message ? err.message : 'SMTP error'
          });
        }
      }

      return sendJson(res, 200, {
        ok: true,
        emailsSent,
        shiftsInvited,
        recipients,
        skippedNoEmail,
        failed
      });
    }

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
          cleanStr(b.dj_name, 200) || 'Open call (Opendex)',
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

    // PATCH or PUT /api/admin/events/:id
    const adminEvMatch = pathname.match(/^\/api\/admin\/events\/(\d+)$/);
    if (adminEvMatch && (method === 'PATCH' || method === 'PUT')) {
      const eventId = Number(adminEvMatch[1]);
      const [existing] = await pool.query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
      if (!existing.length) return sendJson(res, 404, { ok: false, error: 'Event not found.' });
      const cur = existing[0];
      const b = await readJsonBody(req);

      if (b.event_date !== undefined) {
        const nextDate = cleanStr(b.event_date, 20);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
          return sendJson(res, 400, { ok: false, error: 'event_date must be YYYY-MM-DD.' });
        }
      }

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
        assistants_confirmed: b.assistants_confirmed !== undefined
          ? JSON.stringify(parseAssistantsList(b.assistants_confirmed))
          : (cur.assistants_confirmed || null),
        notes: b.notes !== undefined ? cleanStr(b.notes, 1000) : cur.notes,
        flyer_url: b.flyer_url !== undefined ? cleanStr(b.flyer_url, 500) : cur.flyer_url
      };

      await pool.query(
        `UPDATE events SET
          event_date=?, series=?, title=?, venue=?, doors_time=?, workshop_time=?, dance_time=?, closing_time=?,
          dj_name=?, dj_confirmed=?, is_opendex=?, opendex_url=?, host_name=?, host_open=?,
          helpers_needed=?, helper_arrival_note=?, assistants_confirmed=?, notes=?, flyer_url=?
         WHERE id = ?`,
        [
          next.event_date, next.series, next.title, next.venue, next.doors_time, next.workshop_time,
          next.dance_time, next.closing_time, next.dj_name, next.dj_confirmed, next.is_opendex,
          next.opendex_url, next.host_name, next.host_open, next.helpers_needed,
          next.helper_arrival_note, next.assistants_confirmed, next.notes, next.flyer_url, eventId
        ]
      );
      const [rows] = await pool.query('SELECT * FROM events WHERE id = ? LIMIT 1', [eventId]);
      const ev = rows[0];
      return sendJson(res, 200, {
        ok: true,
        event: ev ? {
          id: ev.id,
          event_date: ev.event_date,
          series: ev.series || '',
          title: ev.title || '',
          venue: ev.venue || '',
          doors_time: ev.doors_time || '',
          workshop_time: ev.workshop_time || '',
          dance_time: ev.dance_time || '',
          closing_time: ev.closing_time || '',
          dj_name: ev.dj_name || '',
          dj_confirmed: Boolean(ev.dj_confirmed),
          is_opendex: Boolean(ev.is_opendex),
          opendex_url: ev.opendex_url || '',
          host_name: ev.host_name || '',
          host_user_id: ev.host_user_id || null,
          host_open: Boolean(ev.host_open),
          helpers_needed: Number(ev.helpers_needed ?? 2),
          helper_arrival_note: ev.helper_arrival_note || '',
          assistants_confirmed: parseAssistantsList(ev.assistants_confirmed),
          notes: ev.notes || '',
          flyer_url: ev.flyer_url || '',
          updated_at: ev.updated_at || null
        } : null
      });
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

    // GET /api/admin/community-roles  (labels + Ambassador threshold for the admin UI)
    if (pathname === '/api/admin/community-roles' && method === 'GET') {
      return sendJson(res, 200, { ok: true, labels: COMMUNITY_ROLE_LABELS, ambassador_threshold: AMBASSADOR_REFERRAL_THRESHOLD });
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
      if (b.role !== undefined) {
        const role = normalizeCommunityRole(cleanStr(b.role, 20));
        if (!VALID_ROLES.has(role)) {
          return sendJson(res, 400, { ok: false, error: 'Invalid role.' });
        }
        // Teacher is an independent flag, so an admin can make a Teacher a Host while keeping both roles.
        if (role === 'host') {
          const [previousUsers] = await pool.query('SELECT id, email, role, is_teacher FROM users WHERE id = ? LIMIT 1', [targetId]);
          if (previousUsers.length) {
            const previous = previousUsers[0];
            const [previousProfiles] = await pool.query(
              'SELECT slug, section, role_label, is_teacher FROM team_profiles WHERE user_id = ? OR LOWER(email) = LOWER(?)',
              [targetId, previous.email || '']
            );
            let teaches = false;
            for (const profile of previousProfiles) {
              if (effectiveIsTeacher(Object.assign({}, profile, { user_role: previous.role, user_is_teacher: previous.is_teacher }))) {
                teaches = true;
                const label = String(profile.role_label || '').trim();
                let nextLabel = label;
                if (!label || ['Shanti Teacher', 'Teacher', 'Shanti Tribe', 'Shanti Tribe Member'].includes(label)) {
                  nextLabel = 'Host · Space Holder & Teacher';
                } else {
                  if (!/\bhost/i.test(nextLabel)) nextLabel = 'Host · ' + nextLabel;
                  if (!/\bteacher\b/i.test(nextLabel)) nextLabel += ' & Teacher';
                }
                await pool.query('UPDATE team_profiles SET is_teacher = 1, role_label = ? WHERE slug = ? AND section <> \'founder\'', [nextLabel.slice(0, 160), profile.slug]);
              }
            }
            if (!previousProfiles.length && effectiveIsTeacher({ user_role: previous.role, user_is_teacher: previous.is_teacher })) teaches = true;
            if (teaches) await pool.query('UPDATE users SET is_teacher = 1 WHERE id = ?', [targetId]);
          }
        }
        await pool.query('UPDATE users SET role = ? WHERE id = ?', [role, targetId]);
      }
      if (b.email !== undefined) {
        const newEmail = cleanStr(b.email, 255).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
        const [dup] = await pool.query('SELECT id FROM users WHERE LOWER(email) = ? AND id <> ? LIMIT 1', [newEmail, targetId]);
        if (dup.length) return sendJson(res, 409, { ok: false, error: 'Another account already uses this email.' });
        await pool.query('UPDATE users SET email = ? WHERE id = ?', [newEmail, targetId]);
      }
      if (b.display_name !== undefined) {
        const dn = cleanStr(b.display_name, 120);
        if (dn) await pool.query('UPDATE users SET display_name = ?, name = ? WHERE id = ?', [dn, dn, targetId]);
      }
      const [rows] = await pool.query(
        'SELECT id, email, name, display_name, role, phone, avatar_url, bio, created_at FROM users WHERE id = ? LIMIT 1',
        [targetId]
      );
      if (!rows.length) return sendJson(res, 404, { ok: false, error: 'User not found.' });
      if (b.role !== undefined && db.roleToSection) {
        const nextSec = db.roleToSection(rows[0].role);
        const nextLbl = db.roleToLabel(rows[0].role);
        await pool.query(
          "UPDATE team_profiles SET section = ?, role_label = CASE WHEN role_label IS NULL OR role_label = '' OR role_label IN ('Shanti Tribe','Shanti Tribe Member') THEN ? ELSE role_label END WHERE (user_id = ? OR LOWER(email) = LOWER(?)) AND section <> 'founder'",
          [nextSec, nextLbl, targetId, rows[0].email || '']
        ).catch((e) => console.error('[admin patch user sync profile]', e.message));
        await db.ensureUserProfilesLinked(pool, rows[0], null).catch(() => {});
      }
      return sendJson(res, 200, { ok: true, user: rows[0] });
    }

    // DELETE /api/admin/users/:id
    const adminUserDelMatch = pathname.match(/^\/api\/admin\/users\/(\d+)$/);
    if (adminUserDelMatch && method === 'DELETE') {
      const targetId = Number(adminUserDelMatch[1]);
      if (targetId === Number(sess.user.id)) return sendJson(res, 400, { ok: false, error: 'Cannot delete your own account' });
      const [urows] = await pool.query('SELECT id, email FROM users WHERE id = ? LIMIT 1', [targetId]);
      if (!urows.length) return sendJson(res, 404, { ok: false, error: 'User not found.' });
      const safe = (sql) => pool.query(sql, [targetId]).catch((e) => console.error('[admin delete user]', e.message));
      // Remove the user's Meet our Team profile(s) first. If this fails, keep the
      // user account so the admin can retry instead of leaving an orphaned profile.
      const deletedEmail = String(urows[0].email || '').trim().toLowerCase();
      if (deletedEmail) {
        const ownedFounderSlugs = db.SEED_PROFILES
          .filter((p) => p.section === 'founder' && p.email && p.email.toLowerCase() === deletedEmail)
          .map((p) => p.slug);
        const founderGuard = ownedFounderSlugs.length
          ? `OR slug IN (${ownedFounderSlugs.map(() => '?').join(', ')})`
          : '';
        await pool.query(
          `DELETE FROM team_profiles
           WHERE user_id = ?
              OR ((user_id IS NULL OR user_id = 0)
                  AND email IS NOT NULL AND TRIM(email) <> ''
                  AND LOWER(TRIM(email)) = ?
                  AND ((section <> 'founder' AND slug NOT IN ('tim', 'chris', 'sander')) ${founderGuard}))`,
          [targetId, deletedEmail, ...ownedFounderSlugs]
        );
      } else {
        await pool.query('DELETE FROM team_profiles WHERE user_id = ?', [targetId]);
      }
      await safe('DELETE FROM sessions WHERE user_id = ?');
      await safe('DELETE FROM role_applications WHERE user_id = ?');
      await safe('UPDATE invitations SET invited_by_user_id = NULL WHERE invited_by_user_id = ?');
      await safe('UPDATE events SET host_user_id = NULL WHERE host_user_id = ?');
      await pool.query('DELETE FROM users WHERE id = ?', [targetId]);
      return sendJson(res, 200, { ok: true, deleted_id: targetId, email: urows[0].email });
    }

    // PATCH /api/admin/invites/:id
    const adminInviteMatch = pathname.match(/^\/api\/admin\/invites\/(\d+)$/);
    if (adminInviteMatch && method === 'PATCH') {
      const invId = Number(adminInviteMatch[1]);
      const b = await readJsonBody(req);
      const [cur] = await pool.query('SELECT id, role_hint FROM invitations WHERE id = ? LIMIT 1', [invId]);
      if (!cur.length) return sendJson(res, 404, { ok: false, error: 'Invite not found.' });
      if (b.email !== undefined) {
        const newEmail = cleanStr(b.email, 255).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
        const [u] = await pool.query('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1', [newEmail]);
        if (u.length) return sendJson(res, 409, { ok: false, error: 'This email is already registered.' });
        const [d] = await pool.query("SELECT id FROM invitations WHERE LOWER(email) = ? AND id <> ? AND status IN ('draft','pending') LIMIT 1", [newEmail, invId]);
        if (d.length) return sendJson(res, 409, { ok: false, error: 'Another pending invite already uses this email.' });
        await pool.query('UPDATE invitations SET email = ? WHERE id = ?', [newEmail, invId]);
      }
      if (b.display_name !== undefined) {
        await pool.query('UPDATE invitations SET display_name = ? WHERE id = ?', [cleanStr(b.display_name, 160), invId]);
      }
      if (b.role_hint !== undefined) {
        const rawRole = cleanStr(b.role_hint, 80).toLowerCase();
        const allowedInviteRoles = new Set(['host', 'dj', 'teacher', 'assistant', 'helper', 'ambassador', 'member', 'admin']);
        if (!allowedInviteRoles.has(rawRole)) {
          return sendJson(res, 400, { ok: false, error: 'Role must be host, dj, teacher, assistant, ambassador, member, or admin.' });
        }
        const nextRole = rawRole === 'helper' ? 'assistant' : rawRole;
        const prevRoleRaw = String(cur[0].role_hint || '').trim().toLowerCase();
        const prevRole = prevRoleRaw === 'helper' ? 'assistant' : prevRoleRaw;
        if (prevRole !== nextRole) {
          const noteProvided = b.custom_message !== undefined || b.personal_note !== undefined;
          const note = noteProvided ? (cleanStr(b.personal_note || b.custom_message, 1200) || null) : null;
          const newToken = crypto.randomBytes(24).toString('hex');
          await pool.query(
            'UPDATE invitations SET role_hint = ?, custom_message = ?, token = ? WHERE id = ?',
            [nextRole, note, newToken, invId]
          );
        }
      }
      const [rows] = await pool.query('SELECT id, token, email, profile_slug, display_name, role_hint, inviter_name, custom_message, status FROM invitations WHERE id = ? LIMIT 1', [invId]);
      return sendJson(res, 200, { ok: true, invite: rows[0] });
    }

    // DELETE /api/admin/invites/:id
    if (adminInviteMatch && method === 'DELETE') {
      const invId = Number(adminInviteMatch[1]);
      const [cur] = await pool.query('SELECT id, email, display_name FROM invitations WHERE id = ? LIMIT 1', [invId]);
      if (!cur.length) return sendJson(res, 404, { ok: false, error: 'Invite not found.' });
      await pool.query('DELETE FROM invitations WHERE id = ?', [invId]);
      return sendJson(res, 200, { ok: true, deleted_id: invId, email: cur[0].email });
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
          return sendJson(res, 502, { ok: false, error: `Opendex endpoint returned HTTP ${resp.status}` });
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


    // GET /api/admin/invites
    if (pathname === '/api/admin/invites' && method === 'GET') {
      const [rows] = await pool.query(
        'SELECT id, token, email, profile_slug, display_name, role_hint, inviter_name, status, created_at, accepted_at FROM invitations ORDER BY created_at DESC LIMIT 100'
      );
      const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
      return sendJson(res, 200, {
        ok: true,
        invites: rows,
        seededContacts: SEEDED_INVITE_CONTACTS,
        smtpConfigured
      });
    }

    // POST /api/admin/invites
    if (pathname === '/api/admin/invites' && method === 'POST') {
      const b = await readJsonBody(req);
      const email = cleanStr(b.email, 255).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
      }
      const displayName = cleanStr(b.display_name, 160);
      const profileSlug = cleanStr(b.profile_slug, 80).toLowerCase() || null;
      const roleHint = cleanStr(b.role_hint, 80) || 'member';
      const inviterName = cleanStr(b.inviter_name, 160) || sess.user.display_name || sess.user.name || 'Chris Meert';
      const personalNote = cleanStr(b.personal_note || b.custom_message || b.customMessage || b.message, 1200);
      const modeRaw = cleanStr(b.mode, 20).toLowerCase();
      const mode = modeRaw === 'send' ? 'send' : (modeRaw === 'link' ? 'link' : 'preview');
      const invStatus = mode === 'preview' ? 'draft' : 'pending';

      // Reuse existing pending/draft token for this email+slug, or create a new one
      let token;
      const [existingInv] = await pool.query(
        "SELECT id, token, display_name, role_hint, custom_message FROM invitations WHERE LOWER(email) = ? AND status IN ('draft', 'pending') ORDER BY created_at DESC LIMIT 1",
        [email]
      );
      if (existingInv.length) {
        const prev = existingInv[0];
        const roleChanged = String(prev.role_hint || '').trim().toLowerCase() !== String(roleHint || '').trim().toLowerCase();
        const nameChanged = String(prev.display_name || '').trim() !== String(displayName || '').trim();
        const msgChanged = String(prev.custom_message || '').trim() !== String(personalNote || '').trim();
        // New link/send, or a changed role/name/message, gets a fresh token so WhatsApp/Messenger
        // cannot keep showing a cached preview (for example an older Tribe Member invite).
        const rotateToken = mode === 'link' || mode === 'send' || roleChanged || nameChanged || msgChanged;
        token = rotateToken ? crypto.randomBytes(24).toString('hex') : prev.token;
        await pool.query(
          'UPDATE invitations SET token = ?, display_name = ?, profile_slug = ?, role_hint = ?, inviter_name = ?, custom_message = ?, status = ? WHERE id = ?',
          [token, displayName, profileSlug, roleHint, inviterName, personalNote || null, invStatus, prev.id]
        );
      } else {
        token = crypto.randomBytes(24).toString('hex');
        await pool.query(
          `INSERT INTO invitations (token, email, profile_slug, display_name, role_hint, inviter_name, custom_message, invited_by_user_id, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [token, email, profileSlug, displayName, roleHint, inviterName, personalNote || null, sess.user.id, invStatus]
        );
      }

      if (mode !== 'preview' && displayName && db.ensureInvitedProfile) {
        await db.ensureInvitedProfile(pool, { email, displayName, roleHint, profileSlug })
          .catch((e) => console.error('[admin invite ensure profile]', e.message));
      }

      const siteBase = (process.env.SITE_URL || 'https://www.shanti.gent').replace(/\/+$/, '');
      const inviteUrl = `${siteBase}/login/?invite=${encodeURIComponent(token)}`;

      let photoUrl = '';
      if (profileSlug) {
        const [pRows] = await pool.query(
          'SELECT slug, photo_url, (photo_blob IS NOT NULL AND OCTET_LENGTH(photo_blob) > 0) AS has_blob FROM team_profiles WHERE slug = ? LIMIT 1',
          [profileSlug]
        );
        if (pRows.length) {
          if (pRows[0].has_blob) {
            photoUrl = `${siteBase}/api/profiles/${encodeURIComponent(pRows[0].slug)}/photo`;
          } else if (pRows[0].photo_url) {
            photoUrl = pRows[0].photo_url.startsWith('http')
              ? pRows[0].photo_url
              : `${siteBase}${pRows[0].photo_url.startsWith('/') ? '' : '/'}${pRows[0].photo_url}`;
          }
        }
      }

      const rendered = buildInviteEmail({
        displayName,
        email,
        inviterName,
        roleHint,
        inviteUrl,
        photoUrl,
        personalNote,
        siteBase
      });

      if (mode === 'link') {
        return sendJson(res, 200, {
          ok: true,
          mode: 'link',
          token,
          inviteUrl,
          inviterName,
          personalNote
        });
      }

      if (mode === 'preview') {
        return sendJson(res, 200, {
          ok: true,
          mode: 'preview',
          token,
          inviteUrl,
          subject: rendered.subject,
          html: rendered.html
        });
      }

      // mode === 'send'
      if (!nodemailer) {
        return sendJson(res, 503, {
          ok: false,
          error: 'Email module (nodemailer) is not installed on this server yet.',
          inviteUrl,
          token
        });
      }
      if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return sendJson(res, 503, {
          ok: false,
          error: 'SMTP environment variables (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured on Combell yet. You can still copy the invite link below.',
          inviteUrl,
          token
        });
      }

      const portNum = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: portNum,
        secure: portNum === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      const fromAddr = process.env.INVITE_FROM || 'Shanti.gent <invites@shanti.gent>';
      const info = await transporter.sendMail({
        from: fromAddr,
        to: email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html
      });

      return sendJson(res, 200, {
        ok: true,
        mode: 'send',
        token,
        inviteUrl,
        messageId: info && info.messageId ? info.messageId : null
      });
    }

    if (pathname === '/api/admin/atmospheres' && method === 'POST') {
      const pool = requireDb(res);
      if (!pool) return;
      const sess = await getSessionUser(req);
      if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
      if (sess.user.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Administrator access required.' });

      const b = await readJsonBody(req, 12000000);
      const parsed = parseAtmosphereDataUrl(b.imageDataUrl);
      if (!parsed) return sendJson(res, 400, { ok: false, error: 'Please choose a photo to upload.' });
      const caption = cleanStr(b.caption, 255);
      const [maxRows] = await pool.query('SELECT COALESCE(MAX(sort_order), 0) AS m FROM atmosphere_photos');
      const nextSort = Number(maxRows[0] && maxRows[0].m ? maxRows[0].m : 0) + 10;
      const [result] = await pool.query(
        'INSERT INTO atmosphere_photos (sort_order, caption, mime_type, image_blob, static_path) VALUES (?, ?, ?, ?, NULL)',
        [nextSort, caption, parsed.mime, parsed.buf]
      );
      return sendJson(res, 201, { ok: true, id: result.insertId, sort_order: nextSort });
    }

    if (pathname === '/api/admin/atmospheres/reorder' && method === 'POST') {
      const pool = requireDb(res);
      if (!pool) return;
      const sess = await getSessionUser(req);
      if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
      if (sess.user.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Administrator access required.' });

      const b = await readJsonBody(req, 65536);
      const ids = Array.isArray(b.ids) ? b.ids.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0) : [];
      if (!ids.length) return sendJson(res, 400, { ok: false, error: 'No photo IDs provided.' });
      for (let i = 0; i < ids.length; i++) {
        await pool.query('UPDATE atmosphere_photos SET sort_order = ? WHERE id = ?', [(i + 1) * 10, ids[i]]);
      }
      return sendJson(res, 200, { ok: true });
    }

    const atmAdminMatch = pathname.match(/^\/api\/admin\/atmospheres\/(\d+)$/);
    if (atmAdminMatch && (method === 'PUT' || method === 'PATCH' || method === 'DELETE')) {
      const pool = requireDb(res);
      if (!pool) return;
      const sess = await getSessionUser(req);
      if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
      if (sess.user.role !== 'admin') return sendJson(res, 403, { ok: false, error: 'Administrator access required.' });

      const id = Number(atmAdminMatch[1]);
      if (method === 'DELETE') {
        const [delRes] = await pool.query('DELETE FROM atmosphere_photos WHERE id = ?', [id]);
        if (!delRes.affectedRows) return sendJson(res, 404, { ok: false, error: 'Photo not found.' });
        return sendJson(res, 200, { ok: true });
      }

      const [existRows] = await pool.query('SELECT id, caption FROM atmosphere_photos WHERE id = ? LIMIT 1', [id]);
      if (!existRows.length) return sendJson(res, 404, { ok: false, error: 'Photo not found.' });

      const b = await readJsonBody(req, 12000000);
      const updates = [];
      const params = [];
      if (b.imageDataUrl) {
        const parsed = parseAtmosphereDataUrl(b.imageDataUrl);
        if (parsed) {
          updates.push('image_blob = ?', 'mime_type = ?', 'static_path = NULL');
          params.push(parsed.buf, parsed.mime);
        }
      }
      if (b.caption !== undefined) {
        updates.push('caption = ?');
        params.push(cleanStr(b.caption, 255));
      }
      if (!updates.length) return sendJson(res, 400, { ok: false, error: 'Nothing to update.' });
      params.push(id);
      await pool.query(`UPDATE atmosphere_photos SET ${updates.join(', ')} WHERE id = ?`, params);
      return sendJson(res, 200, { ok: true, id });
    }



    // GET /api/admin/lists
    if (pathname === '/api/admin/lists' && method === 'GET') {
      const [lists] = await pool.query(
        'SELECT id, name, description, created_by_user_id, created_at, updated_at FROM custom_lists ORDER BY created_at DESC, id DESC'
      );
      const [members] = await pool.query(
        'SELECT id, list_id, email, display_name, added_at FROM custom_list_members ORDER BY added_at DESC, id DESC'
      );
      const byList = new Map();
      for (const m of members) {
        if (!byList.has(m.list_id)) byList.set(m.list_id, []);
        byList.get(m.list_id).push({ id: m.id, email: m.email, display_name: m.display_name || '', added_at: m.added_at });
      }
      const out = lists.map((l) => {
        const mems = byList.get(l.id) || [];
        return { ...l, member_count: mems.length, members: mems };
      });
      return sendJson(res, 200, { ok: true, lists: out });
    }

    // POST /api/admin/lists
    if (pathname === '/api/admin/lists' && method === 'POST') {
      const b = await readJsonBody(req);
      const name = cleanStr(b.name, 160);
      if (!name) return sendJson(res, 400, { ok: false, error: 'Please enter a list name.' });
      const description = cleanStr(b.description, 500);
      const [ins] = await pool.query(
        'INSERT INTO custom_lists (name, description, created_by_user_id) VALUES (?, ?, ?)',
        [name, description, sess.user.id]
      );
      const listId = ins.insertId;
      let added = 0;
      if (Array.isArray(b.members)) {
        for (const m of b.members) {
          const em = cleanStr(m && m.email, 255).toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) continue;
          const dn = cleanStr(m && m.display_name, 160);
          await pool.query(
            "INSERT INTO custom_list_members (list_id, email, display_name) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE display_name = IF(VALUES(display_name) <> '', VALUES(display_name), display_name)",
            [listId, em, dn]
          );
          added++;
        }
      }
      return sendJson(res, 200, { ok: true, id: listId, name, description, added });
    }

    // PATCH /api/admin/lists/:id
    const listIdMatch = pathname.match(/^\/api\/admin\/lists\/(\d+)$/);
    if (listIdMatch && method === 'PATCH') {
      const listId = Number(listIdMatch[1]);
      const b = await readJsonBody(req);
      const [cur] = await pool.query('SELECT id, name, description FROM custom_lists WHERE id = ? LIMIT 1', [listId]);
      if (!cur.length) return sendJson(res, 404, { ok: false, error: 'List not found.' });
      const name = b.name !== undefined ? cleanStr(b.name, 160) : cur[0].name;
      if (!name) return sendJson(res, 400, { ok: false, error: 'List name cannot be empty.' });
      const description = b.description !== undefined ? cleanStr(b.description, 500) : cur[0].description;
      await pool.query('UPDATE custom_lists SET name = ?, description = ? WHERE id = ?', [name, description, listId]);
      return sendJson(res, 200, { ok: true, id: listId, name, description });
    }

    // DELETE /api/admin/lists/:id
    if (listIdMatch && method === 'DELETE') {
      const listId = Number(listIdMatch[1]);
      const [cur] = await pool.query('SELECT id FROM custom_lists WHERE id = ? LIMIT 1', [listId]);
      if (!cur.length) return sendJson(res, 404, { ok: false, error: 'List not found.' });
      await pool.query('DELETE FROM custom_list_members WHERE list_id = ?', [listId]);
      await pool.query('DELETE FROM custom_lists WHERE id = ?', [listId]);
      return sendJson(res, 200, { ok: true, deleted_id: listId });
    }

    // POST /api/admin/lists/:id/members
    const listMembersMatch = pathname.match(/^\/api\/admin\/lists\/(\d+)\/members$/);
    if (listMembersMatch && method === 'POST') {
      const listId = Number(listMembersMatch[1]);
      const [cur] = await pool.query('SELECT id FROM custom_lists WHERE id = ? LIMIT 1', [listId]);
      if (!cur.length) return sendJson(res, 404, { ok: false, error: 'List not found.' });
      const b = await readJsonBody(req);
      const raw = Array.isArray(b.members) ? b.members : (b.email ? [{ email: b.email, display_name: b.display_name }] : []);
      let added = 0;
      for (const m of raw) {
        const em = cleanStr(m && m.email, 255).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) continue;
        const dn = cleanStr(m && m.display_name, 160);
        await pool.query(
          "INSERT INTO custom_list_members (list_id, email, display_name) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE display_name = IF(VALUES(display_name) <> '', VALUES(display_name), display_name)",
          [listId, em, dn]
        );
        added++;
      }
      if (!added) return sendJson(res, 400, { ok: false, error: 'Please provide at least one valid email address.' });
      return sendJson(res, 200, { ok: true, added });
    }

    // DELETE /api/admin/lists/:id/members
    if (listMembersMatch && method === 'DELETE') {
      const listId = Number(listMembersMatch[1]);
      let em = cleanStr(urlObj.searchParams.get('email'), 255).toLowerCase();
      if (!em) {
        const b = await readJsonBody(req).catch(() => ({}));
        em = cleanStr(b && b.email, 255).toLowerCase();
      }
      if (!em) return sendJson(res, 400, { ok: false, error: 'Email is required.' });
      await pool.query('DELETE FROM custom_list_members WHERE list_id = ? AND LOWER(email) = ?', [listId, em]);
      return sendJson(res, 200, { ok: true, removed: em });
    }

    // POST /api/admin/campaigns/send
    if (pathname === '/api/admin/campaigns/send' && method === 'POST') {
      const b = await readJsonBody(req);
      const listId = Number(b.list_id);
      const subject = cleanStr(b.subject, 200);
      const bodyRaw = typeof b.body === 'string' ? b.body.trim() : '';
      const allowedFrom = new Set(['events@shanti.gent', 'invites@shanti.gent', 'administration@shanti.gent']);
      const fromEmail = allowedFrom.has(cleanStr(b.from_address, 120).toLowerCase())
        ? cleanStr(b.from_address, 120).toLowerCase()
        : 'events@shanti.gent';
      if (!listId) return sendJson(res, 400, { ok: false, error: 'Please pick a list.' });
      if (!subject) return sendJson(res, 400, { ok: false, error: 'Please enter a subject.' });
      if (!bodyRaw) return sendJson(res, 400, { ok: false, error: 'Please write a message.' });

      const [lrows] = await pool.query('SELECT id, name FROM custom_lists WHERE id = ? LIMIT 1', [listId]);
      if (!lrows.length) return sendJson(res, 404, { ok: false, error: 'List not found.' });

      const [mrows] = await pool.query('SELECT email, display_name FROM custom_list_members WHERE list_id = ? ORDER BY id ASC', [listId]);
      const seen = new Set();
      const recipients = [];
      for (const m of mrows) {
        const em = cleanStr(m.email, 255).toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || seen.has(em)) continue;
        seen.add(em);
        recipients.push({ email: em, name: cleanStr(m.display_name, 160) });
      }
      if (!recipients.length) return sendJson(res, 400, { ok: false, error: 'This list has no valid email recipients.' });

      if (!nodemailer) return sendJson(res, 503, { ok: false, error: 'Email module (nodemailer) is not installed on this server.' });
      if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
        return sendJson(res, 503, { ok: false, error: 'SMTP is not configured on this server.' });
      }

      const portNum = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: portNum,
        secure: portNum === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });

      const escHtml = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      let sent = 0;
      let failed = 0;
      const errors = [];
      for (const r of recipients) {
        const firstName = r.name ? r.name.split(/\s+/)[0] : 'Friend';
        const personalText = bodyRaw.replace(/\{\{\s*name\s*\}\}/gi, firstName);
        const personalSubject = subject.replace(/\{\{\s*name\s*\}\}/gi, firstName);
        const bodyHtml = escHtml(personalText).replace(/\r?\n\r?\n/g, '</p><p style="margin:0 0 14px;line-height:1.65;color:#3f342a">').replace(/\r?\n/g, '<br>');
        const html = '<!doctype html><html><body style="margin:0;padding:24px 12px;background:#f7f1e8;font-family:Helvetica,Arial,sans-serif">' +
          '<div style="max-width:560px;margin:0 auto;background:#fffcf7;border:1px solid #e7d8c5;border-radius:16px;padding:26px 24px">' +
          '<div style="text-align:center;font-family:Georgia,serif;font-size:20px;letter-spacing:.1em;color:#4a3f35;margin-bottom:18px">SHANTI<span style="font-size:.75em;color:#7a6558">.gent</span></div>' +
          '<p style="margin:0 0 14px;line-height:1.65;color:#3f342a;font-size:15px">' + bodyHtml + '</p>' +
          '<hr style="border:0;border-top:1px solid #eadbc6;margin:22px 0 12px">' +
          '<div style="text-align:center;font-size:11px;color:#8a7665">shanti.gent vzw · Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent</div>' +
          '</div></body></html>';
        try {
          await transporter.sendMail({
            from: 'Shanti.gent <' + fromEmail + '>',
            to: r.email,
            subject: personalSubject,
            text: personalText + '\n\n--\nshanti.gent vzw · Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent',
            html
          });
          sent++;
        } catch (err) {
          failed++;
          errors.push({ email: r.email, error: err && err.message ? err.message : 'Send failed' });
        }
      }
      return sendJson(res, 200, { ok: true, list_name: lrows[0].name, total: recipients.length, sent, failed, errors });
    }

    // GET /api/admin/asset-overrides
    if (pathname === '/api/admin/asset-overrides' && method === 'GET') {
      const [rows] = await pool.query(
        `SELECT path, mime_type, size_bytes, sha256, updated_by, updated_at
         FROM site_asset_overrides
         ORDER BY updated_at DESC, path ASC`
      );
      assetOverrideIndex.clear();
      for (const r of rows) {
        assetOverrideIndex.set(r.path, {
          mimeType: r.mime_type,
          sizeBytes: Number(r.size_bytes) || 0,
          sha256: r.sha256,
          updatedAt: r.updated_at || null
        });
      }
      assetOverrideIndexLoaded = true;
      return sendJson(res, 200, { ok: true, overrides: rows });
    }

    // POST /api/admin/asset-override
    if (pathname === '/api/admin/asset-override' && method === 'POST') {
      const b = await readJsonBody(req, 15 * 1024 * 1024);
      const norm = normalizeAssetOverridePath(b.path);
      if (!norm) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Invalid asset path. Allowed prefixes: ' + ASSET_OVERRIDE_ALLOWED_PREFIXES.join(', ') + '; extensions: .jpg, .jpeg, .png, .webp, .gif.'
        });
      }
      const parsed = parseAssetOverrideUpload(b, norm.expectedMime);
      const updatedBy = cleanStr((sess.user && (sess.user.email || sess.user.name)) || '', 191);
      await pool.query(
        `INSERT INTO site_asset_overrides (path, mime_type, data, size_bytes, sha256, updated_by)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           mime_type = VALUES(mime_type),
           data = VALUES(data),
           size_bytes = VALUES(size_bytes),
           sha256 = VALUES(sha256),
           updated_by = VALUES(updated_by),
           updated_at = CURRENT_TIMESTAMP`,
        [norm.path, parsed.mimeType, parsed.buf, parsed.sizeBytes, parsed.sha256, updatedBy]
      );
      assetOverrideIndex.set(norm.path, {
        mimeType: parsed.mimeType,
        sizeBytes: parsed.sizeBytes,
        sha256: parsed.sha256,
        updatedAt: new Date().toISOString()
      });
      assetOverrideIndexLoaded = true;
      return sendJson(res, 200, {
        ok: true,
        path: norm.path,
        mime_type: parsed.mimeType,
        size: parsed.sizeBytes,
        sha256: parsed.sha256,
        url: '/' + norm.path
      });
    }

    // DELETE /api/admin/asset-override
    if (pathname === '/api/admin/asset-override' && method === 'DELETE') {
      const urlObj = new URL(req.url || '/', 'http://localhost');
      let rawPath = urlObj.searchParams.get('path') || '';
      if (!rawPath) {
        const b = await readJsonBody(req, 16384);
        if (b && typeof b.path === 'string') rawPath = b.path;
      }
      const norm = normalizeAssetOverridePath(rawPath);
      if (!norm) {
        return sendJson(res, 400, { ok: false, error: 'Invalid or missing asset path.' });
      }
      const [delRes] = await pool.query('DELETE FROM site_asset_overrides WHERE path = ?', [norm.path]);
      assetOverrideIndex.delete(norm.path);
      if (!delRes.affectedRows) {
        return sendJson(res, 404, { ok: false, error: 'Asset override not found.' });
      }
      return sendJson(res, 200, { ok: true, path: norm.path, deleted: true });
    }

    return sendJson(res, 404, { ok: false, error: 'Admin endpoint not found.' });
  }


  // === SHANTI MAIL ROUTES (Administrator-only) ===
  if (pathname === '/api/mail' || pathname.startsWith('/api/mail/')) {
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
    if (!isAdminUser(sess.user)) return sendJson(res, 403, { ok: false, error: 'Administrator access required.' });

    const SHARED_SHANTI_EMAILS = new Set([
      'administration@shanti.gent',
      'events@shanti.gent',
      'invites@shanti.gent'
    ]);

    function getMailConfig() {
      const imapHost = process.env.IMAP_HOST || 'imap.mailprotect.be';
      const imapPort = Number(process.env.IMAP_PORT || 993);
      const smtpHost = process.env.SMTP_HOST || 'smtp-auth.mailprotect.be';
      const smtpPort = Number(process.env.SMTP_PORT || 465);
      const hasAdminPass = Boolean(process.env.MAIL_ADMIN_PASS);
      const user = hasAdminPass
        ? (process.env.MAIL_ADMIN_USER || 'administration@shanti.gent')
        : (process.env.MAIL_ADMIN_USER || process.env.SMTP_USER || 'administration@shanti.gent');
      const pass = process.env.MAIL_ADMIN_PASS || process.env.SMTP_PASS || '';
      return {
        imapHost,
        imapPort,
        smtpHost,
        smtpPort,
        user,
        pass,
        hasAdminPass,
        configured: Boolean(user && pass)
      };
    }

    function buildAdminPresets(userRow) {
      const presets = [];
      const rawName = String(userRow.display_name || userRow.name || '').trim();
      const firstWord = rawName.split(/\s+/)[0] || '';
      const slug = firstWord
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9._-]/g, '')
        .replace(/^[._-]+|[._-]+$/g, '');
      if (slug && /^[a-z0-9][a-z0-9._-]{0,62}$/.test(slug)) {
        presets.push(slug + '@shanti.gent');
      }
      for (const shared of ['administration@shanti.gent', 'events@shanti.gent', 'invites@shanti.gent']) {
        if (!presets.includes(shared)) presets.push(shared);
      }
      return presets;
    }

    function formatAddressList(list) {
      if (!Array.isArray(list) || !list.length) return '';
      return list
        .map((a) => {
          const addr = a && a.address ? String(a.address).trim() : '';
          const name = a && a.name ? String(a.name).trim() : '';
          if (name && addr) return name + ' <' + addr + '>';
          return addr || name;
        })
        .filter(Boolean)
        .join(', ');
    }

    function extractEmailsFromEnvelopeList(list) {
      if (!Array.isArray(list)) return [];
      return list
        .map((a) => (a && a.address ? String(a.address).trim().toLowerCase() : ''))
        .filter(Boolean);
    }

    function extractSnippetFromSource(buf) {
      if (!buf) return '';
      try {
        const raw = Buffer.isBuffer(buf) ? buf.toString('utf8') : String(buf);
        const sepIdx = raw.indexOf('\r\n\r\n');
        const sepIdxLf = raw.indexOf('\n\n');
        const idx = sepIdx >= 0 ? sepIdx + 4 : (sepIdxLf >= 0 ? sepIdxLf + 2 : -1);
        if (idx < 0) return '';
        let body = raw.slice(idx);
        // Skip MIME boundary headers if multipart
        if (/^--[A-Za-z0-9._=-]+/.test(body.trim())) {
          const parts = body.split(/\r?\n\r?\n/);
          body = parts.find((p) => p && !/^--|^Content-|^MIME-/i.test(p.trim())) || '';
        }
        body = body
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/=\r?\n/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (!body || /^Content-Type:/i.test(body) || /^[A-Za-z0-9+/=]{60,}$/.test(body)) return '';
        return body.slice(0, 160);
      } catch {
        return '';
      }
    }

    function sanitizeEmailHtml(html) {
      if (!html || typeof html !== 'string') return '';
      return html
        .replace(/<script\b[\s\S]*?<\/script>/gi, '')
        .replace(/<iframe\b[\s\S]*?<\/iframe>/gi, '')
        .replace(/<object\b[\s\S]*?<\/object>/gi, '')
        .replace(/<embed\b[^>]*>/gi, '')
        .replace(/<form\b[\s\S]*?<\/form>/gi, '')
        .replace(/<meta\b[^>]*>/gi, '')
        .replace(/<base\b[^>]*>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html):[^"']*\2/gi, '$1="#"');
    }

    function formatImapError(err, fallback) {
      if (!err) return fallback || 'Unable to connect to Combell IMAP.';
      if (err.responseText) return String(err.responseText);
      const parts = [];
      if (err.code) parts.push(String(err.code));
      if (err.message) parts.push(String(err.message));
      if (Array.isArray(err.errors) && err.errors.length) {
        const sub = err.errors
          .map((e) => [e && e.code, e && e.message].filter(Boolean).join(': '))
          .filter(Boolean);
        if (sub.length) parts.push(sub.join(' | '));
      }
      if (err.command) parts.push('cmd=' + err.command);
      if (parts.length) return parts.join(' — ');
      return fallback || 'Unable to connect to Combell IMAP.';
    }

    function createImapClient(cfg, overrides) {
      const ov = overrides || {};
      const port = ov.port || cfg.imapPort;
      const secure = typeof ov.secure === 'boolean' ? ov.secure : port === 993;
      return new ImapFlow({
        host: ov.host || cfg.imapHost,
        port,
        secure,
        auth: {
          user: cfg.user,
          pass: cfg.pass
        },
        tls: Object.assign({ family: 4, servername: ov.host || cfg.imapHost }, ov.tls || {}),
        logger: false,
        connectionTimeout: 12000,
        greetingTimeout: 12000,
        socketTimeout: 20000
      });
    }

    async function connectImapWithFallback(cfg) {
      const client = createImapClient(cfg, {
        port: cfg.imapPort,
        secure: cfg.imapPort === 993,
        tls: { family: 4 }
      });
      try {
        await client.connect();
        return client;
      } catch (err) {
        try { client.close(); } catch {}
        throw err;
      }
    }

    async function resolveMailboxPath(client, requested) {
      const want = String(requested || 'INBOX').trim().toLowerCase();
      if (want !== 'sent') return 'INBOX';
      try {
        const boxes = await client.list();
        const bySpecial = boxes.find((b) => b.specialUse === '\\Sent');
        if (bySpecial && bySpecial.path) return bySpecial.path;
        const byName = boxes.find((b) => /^(?:INBOX[./])?Sent(?:\s+Items|\s+Messages)?$/i.test(String(b.path || '')));
        if (byName && byName.path) return byName.path;
      } catch {
        // fall through to default
      }
      return 'Sent';
    }

    function parseQueryParams(rawUrl) {
      try {
        return new URL(rawUrl || '/', 'http://localhost').searchParams;
      } catch {
        return new URLSearchParams();
      }
    }

    // GET /api/mail/config
    if (pathname === '/api/mail/config' && method === 'GET') {
      const cfg = getMailConfig();
      const defaultMailbox = process.env.MAIL_ADMIN_USER || 'administration@shanti.gent';
      return sendJson(res, 200, {
        ok: true,
        shanti_email: sess.user.shanti_email || '',
        effective_email: sess.user.shanti_email || defaultMailbox,
        default_mailbox: defaultMailbox,
        mailbox_login: cfg.user,
        presets: buildAdminPresets(sess.user),
        configured: cfg.configured,
        mail_admin_configured: cfg.hasAdminPass,
        imap_available: Boolean(ImapFlow && simpleParser),
        smtp_available: Boolean(nodemailer),
        imap_host: cfg.imapHost,
        user_display_name: sess.user.display_name || sess.user.name || 'Administrator'
      });
    }

    // PUT /api/mail/address
    if (pathname === '/api/mail/address' && method === 'PUT') {
      const body = await readJsonBody(req);
      let raw = cleanStr(body.local_part || body.shanti_email || body.address || '', 255).toLowerCase();
      if (!raw) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a @shanti.gent email handle.' });
      }
      if (raw.includes('@')) {
        if (!raw.endsWith('@shanti.gent')) {
          return sendJson(res, 400, { ok: false, error: 'Only @shanti.gent email addresses are allowed.' });
        }
        raw = raw.slice(0, -'@shanti.gent'.length);
      }
      if (!/^[a-z0-9][a-z0-9._-]{0,62}$/.test(raw) || raw.includes('..')) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Use 1–63 lowercase letters, numbers, dots, hyphens, or underscores (starting with a letter or number).'
        });
      }
      const fullEmail = raw + '@shanti.gent';
      if (!SHARED_SHANTI_EMAILS.has(fullEmail)) {
        const [dups] = await pool.query(
          'SELECT id, display_name, name FROM users WHERE LOWER(shanti_email) = ? AND id <> ? LIMIT 1',
          [fullEmail, sess.user.id]
        );
        if (dups.length) {
          const ownerName = dups[0].display_name || dups[0].name || 'another administrator';
          return sendJson(res, 409, {
            ok: false,
            error: fullEmail + ' is already connected to ' + ownerName + '. Pick another handle or a shared address.'
          });
        }
      }
      await pool.query('UPDATE users SET shanti_email = ? WHERE id = ?', [fullEmail, sess.user.id]);
      return sendJson(res, 200, { ok: true, shanti_email: fullEmail });
    }

    // GET /api/mail/messages
    if (pathname === '/api/mail/messages' && method === 'GET') {
      if (!ImapFlow) {
        return sendJson(res, 503, { ok: false, error: 'IMAP module (imapflow) is not installed on this server yet.' });
      }
      const cfg = getMailConfig();
      if (!cfg.configured) {
        return sendJson(res, 503, {
          ok: false,
          code: 'MAIL_NOT_CONFIGURED',
          error: 'Shanti Mail credentials (MAIL_ADMIN_PASS) are not configured on the server yet.'
        });
      }
      const qp = parseQueryParams(req.url);
      const reqFolder = String(qp.get('folder') || 'INBOX').toLowerCase() === 'sent' ? 'Sent' : 'INBOX';
      const limit = Math.max(1, Math.min(100, Number(qp.get('limit') || 40) || 40));
      const scope = String(qp.get('scope') || 'all').toLowerCase() === 'mine' ? 'mine' : 'all';
      const myEmail = String(sess.user.shanti_email || '').trim().toLowerCase();

      let client = null;
      try {
        client = await connectImapWithFallback(cfg);
        const mailboxPath = await resolveMailboxPath(client, reqFolder);
        const lock = await client.getMailboxLock(mailboxPath);
        try {
          const total = client.mailbox && typeof client.mailbox.exists === 'number' ? client.mailbox.exists : 0;
          const messages = [];
          if (total > 0) {
            const fetchCount = scope === 'mine' && myEmail ? Math.min(total, Math.max(limit * 3, 120)) : Math.min(total, limit);
            const startSeq = Math.max(1, total - fetchCount + 1);
            const range = startSeq + ':' + total;
            for await (const msg of client.fetch(range, {
              uid: true,
              envelope: true,
              flags: true,
              internalDate: true,
              source: { start: 0, maxLength: 1600 }
            })) {
              const env = msg.envelope || {};
              const fromList = extractEmailsFromEnvelopeList(env.from);
              const toList = extractEmailsFromEnvelopeList(env.to);
              const ccList = extractEmailsFromEnvelopeList(env.cc);
              const allAddrs = new Set([...fromList, ...toList, ...ccList]);
              if (scope === 'mine' && myEmail && !allAddrs.has(myEmail)) {
                continue;
              }
              const seen = Boolean(msg.flags && typeof msg.flags.has === 'function' && msg.flags.has('\\Seen'));
              const dateObj = env.date || msg.internalDate || null;
              messages.push({
                uid: msg.uid,
                subject: env.subject || '(No subject)',
                from: formatAddressList(env.from) || '(Unknown sender)',
                to: formatAddressList(env.to) || '',
                from_emails: fromList,
                to_emails: toList,
                date: dateObj ? new Date(dateObj).toISOString() : null,
                seen,
                snippet: extractSnippetFromSource(msg.source)
              });
            }
          }
          messages.sort((a, b) => (b.uid || 0) - (a.uid || 0));
          return sendJson(res, 200, {
            ok: true,
            folder: reqFolder,
            mailbox: mailboxPath,
            total,
            scope,
            shanti_email: myEmail,
            messages: messages.slice(0, limit)
          });
        } finally {
          lock.release();
        }
      } catch (err) {
        const msg = formatImapError(err, 'Unable to connect to Combell IMAP.');
        return sendJson(res, 502, {
          ok: false,
          code: 'IMAP_ERROR',
          error: 'Could not load mailbox from Combell IMAP: ' + msg
        });
      } finally {
        if (client) { try { await client.logout(); } catch { try { client.close(); } catch {} } }
      }
    }

    // GET /api/mail/messages/:uid
    const mailUidMatch = pathname.match(/^\/api\/mail\/messages\/(\d+)$/);
    if (mailUidMatch && method === 'GET') {
      if (!ImapFlow || !simpleParser) {
        return sendJson(res, 503, { ok: false, error: 'IMAP/mailparser modules are not installed on this server yet.' });
      }
      const cfg = getMailConfig();
      if (!cfg.configured) {
        return sendJson(res, 503, {
          ok: false,
          code: 'MAIL_NOT_CONFIGURED',
          error: 'Shanti Mail credentials (MAIL_ADMIN_PASS) are not configured on the server yet.'
        });
      }
      const uid = Number(mailUidMatch[1]);
      if (!uid || uid < 1) return sendJson(res, 400, { ok: false, error: 'Invalid message UID.' });
      const qp = parseQueryParams(req.url);
      const reqFolder = String(qp.get('folder') || 'INBOX').toLowerCase() === 'sent' ? 'Sent' : 'INBOX';

      let client = null;
      try {
        client = await connectImapWithFallback(cfg);
        const mailboxPath = await resolveMailboxPath(client, reqFolder);
        const lock = await client.getMailboxLock(mailboxPath);
        try {
          const msg = await client.fetchOne(String(uid), {
            uid: true,
            source: true,
            flags: true,
            internalDate: true
          }, { uid: true });
          if (!msg || !msg.source) {
            return sendJson(res, 404, { ok: false, error: 'Message not found in ' + reqFolder + '.' });
          }
          const wasSeen = Boolean(msg.flags && typeof msg.flags.has === 'function' && msg.flags.has('\\Seen'));
          if (!wasSeen) {
            try {
              await client.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true });
            } catch {
              // ignore flag update error
            }
          }
          const parsed = await simpleParser(msg.source);
          const attachments = Array.isArray(parsed.attachments)
            ? parsed.attachments.map((att) => ({
                filename: att.filename || 'attachment',
                contentType: att.contentType || 'application/octet-stream',
                size: typeof att.size === 'number' ? att.size : 0
              }))
            : [];
          const fromText = parsed.from && parsed.from.text ? parsed.from.text : '';
          const toText = parsed.to && parsed.to.text ? parsed.to.text : '';
          const ccText = parsed.cc && parsed.cc.text ? parsed.cc.text : '';
          const replyToText = parsed.replyTo && parsed.replyTo.text ? parsed.replyTo.text : '';
          const fromAddr = parsed.from && parsed.from.value && parsed.from.value[0] ? parsed.from.value[0].address : '';
          const replyToAddr = parsed.replyTo && parsed.replyTo.value && parsed.replyTo.value[0] ? parsed.replyTo.value[0].address : '';
          return sendJson(res, 200, {
            ok: true,
            message: {
              uid: msg.uid,
              folder: reqFolder,
              subject: parsed.subject || '(No subject)',
              from: fromText || fromAddr || '(Unknown sender)',
              from_address: replyToAddr || fromAddr || '',
              to: toText,
              cc: ccText,
              reply_to: replyToText,
              date: parsed.date ? new Date(parsed.date).toISOString() : (msg.internalDate ? new Date(msg.internalDate).toISOString() : null),
              messageId: parsed.messageId || '',
              seen: true,
              text: parsed.text || '',
              html: typeof parsed.html === 'string' ? sanitizeEmailHtml(parsed.html) : '',
              attachments
            }
          });
        } finally {
          lock.release();
        }
      } catch (err) {
        const msg = formatImapError(err, 'Unable to read message.');
        return sendJson(res, 502, {
          ok: false,
          code: 'IMAP_ERROR',
          error: 'Could not open message from Combell IMAP: ' + msg
        });
      } finally {
        if (client) { try { await client.logout(); } catch { try { client.close(); } catch {} } }
      }
    }

    // POST /api/mail/send
    if (pathname === '/api/mail/send' && method === 'POST') {
      if (!nodemailer) {
        return sendJson(res, 503, { ok: false, error: 'Email module (nodemailer) is not installed on this server yet.' });
      }
      const cfg = getMailConfig();
      if (!cfg.configured) {
        return sendJson(res, 503, {
          ok: false,
          code: 'MAIL_NOT_CONFIGURED',
          error: 'Shanti Mail credentials (MAIL_ADMIN_PASS / SMTP_PASS) are not configured on the server yet.'
        });
      }
      const body = await readJsonBody(req, 262144);
      const toRaw = cleanStr(body.to || '', 1000);
      const ccRaw = cleanStr(body.cc || '', 1000);
      const subject = cleanStr(body.subject || '', 300);
      const text = typeof body.text === 'string' ? body.text.trim().slice(0, 100000) : '';
      const inReplyTo = cleanStr(body.inReplyTo || '', 300);
      const references = cleanStr(body.references || '', 1000);

      if (!toRaw || !/^[^\s@]+@[^\s@]+\.[^\s@]+/.test(toRaw.split(',')[0].replace(/^.*<([^>]+)>.*$/, '$1').trim())) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid recipient email address.' });
      }
      if (!subject) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a subject.' });
      }
      if (!text) {
        return sendJson(res, 400, { ok: false, error: 'Please write a message before sending.' });
      }

      const fromEmail = sess.user.shanti_email || cfg.user;
      const displayName = String(sess.user.display_name || sess.user.name || 'Shanti Admin').replace(/["\r\n]/g, '').trim();
      const fromHeader = '"' + displayName + ' · Shanti.gent" <' + fromEmail + '>';

      const transporter = nodemailer.createTransport({
        host: cfg.smtpHost,
        port: cfg.smtpPort,
        secure: cfg.smtpPort === 465,
        auth: {
          user: cfg.user,
          pass: cfg.pass
        }
      });

      const mailOptions = {
        from: fromHeader,
        replyTo: fromEmail,
        to: toRaw,
        subject,
        text
      };
      if (ccRaw) mailOptions.cc = ccRaw;
      if (inReplyTo) mailOptions.inReplyTo = inReplyTo;
      if (references) mailOptions.references = references;

      let info;
      try {
        info = await transporter.sendMail(mailOptions);
      } catch (err) {
        const msg = err && err.message ? err.message : 'SMTP send failed.';
        return sendJson(res, 502, { ok: false, error: 'Could not send email via Combell SMTP: ' + msg });
      }

      // Best-effort append to IMAP Sent folder so Sent stays in sync
      let appendedToSent = false;
      if (ImapFlow) {
        let client = null;
        try {
          client = await connectImapWithFallback(cfg);
          const sentFolder = await resolveMailboxPath(client, 'Sent');
          const msgId = (info && info.messageId) || ('<' + crypto.randomUUID() + '@shanti.gent>');
          const headers = [
            'From: ' + fromHeader,
            'Reply-To: ' + fromEmail,
            'To: ' + toRaw,
            ccRaw ? ('Cc: ' + ccRaw) : null,
            'Subject: ' + subject.replace(/[\r\n]+/g, ' '),
            'Date: ' + new Date().toUTCString(),
            'Message-ID: ' + msgId,
            inReplyTo ? ('In-Reply-To: ' + inReplyTo) : null,
            references ? ('References: ' + references) : null,
            'MIME-Version: 1.0',
            'Content-Type: text/plain; charset=utf-8',
            'Content-Transfer-Encoding: 8bit'
          ].filter(Boolean).join('\r\n');
          const rawMime = headers + '\r\n\r\n' + text.replace(/\r?\n/g, '\r\n');
          await client.append(sentFolder, Buffer.from(rawMime, 'utf8'), ['\\Seen']);
          appendedToSent = true;
        } catch {
          appendedToSent = false;
        } finally {
          if (client) { try { await client.logout(); } catch { try { client.close(); } catch {} } }
        }
      }

      return sendJson(res, 200, {
        ok: true,
        messageId: info && info.messageId ? info.messageId : null,
        from: fromEmail,
        appendedToSent
      });
    }

    return sendJson(res, 404, { ok: false, error: 'Mail endpoint not found.' });
  }


  // ── Teacher or Host choice ─────────────────────────────────────────────
  if (pathname === '/api/role-choice') {
    if (method !== 'GET' && method !== 'POST') {
      res.writeHead(405, { Allow: 'GET, POST' });
      return res.end();
    }
    try {
      const pool = requireDb(res);
      if (!pool) return;
      const sess = await getSessionUser(req);
      if (!sess || !sess.user) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
      const user = sess.user;
      const eligibleRole = (u) => Boolean(u && String(u.role || '').toLowerCase() === 'host' && !isAdminUser(u));

      if (method === 'GET') {
        const [requests] = await pool.query(
          "SELECT id, status FROM contact_messages WHERE category = 'Host request' AND LOWER(sender_email) = LOWER(?) ORDER BY id DESC LIMIT 1",
          [user.email || '']
        );
        return sendJson(res, 200, {
          ok: true,
          eligible: eligibleRole(user),
          role: user.role,
          is_admin: isAdminUser(user),
          is_teacher: Number(user.is_teacher) === 1,
          host_request: requests.length ? requests[0].status : null,
          name: String(user.display_name || user.name || '').split(/\s+/)[0]
        });
      }

      if (!eligibleRole(user)) {
        return sendJson(res, 403, { ok: false, error: 'This choice is only available for Host accounts.' });
      }
      const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (contentType !== 'application/json') {
        return sendJson(res, 415, { ok: false, error: 'Please send JSON.' });
      }
      if (String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') {
        return sendJson(res, 403, { ok: false, error: 'Please use the Shanti website to make this choice.' });
      }
      let body;
      try {
        body = await readJsonBody(req, 32768);
      } catch (err) {
        return sendJson(res, err && err.status === 413 ? 413 : 400, { ok: false, error: 'Invalid request.' });
      }
      const choice = body && body.choice;
      if (choice !== 'teacher' && choice !== 'host') {
        return sendJson(res, 400, { ok: false, error: 'Please choose Teacher or Host.' });
      }
      const message = body && typeof body.message === 'string' ? body.message.trim() : '';
      if (choice === 'host' && (!message || message.length > 5000)) {
        return sendJson(res, 400, {
          ok: false,
          error: message ? 'Your message is too long (max 5000 characters).' : 'Please write a few words about yourself and why you would like to host.'
        });
      }

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [rows] = await conn.query('SELECT * FROM users WHERE id = ? FOR UPDATE', [user.id]);
        const current = rows[0];
        if (!eligibleRole(current)) {
          await conn.rollback();
          return sendJson(res, 409, { ok: false, error: 'Your account has already changed. Please reload this page.' });
        }
        await conn.query("UPDATE users SET role = 'member', is_teacher = 1 WHERE id = ?", [current.id]);

        // Keep the public team profile consistent, without changing any lesson data.
        const [profiles] = await conn.query(
          "SELECT slug, section, role_label FROM team_profiles WHERE user_id = ? OR ((user_id IS NULL OR user_id = 0) AND email IS NOT NULL AND LOWER(email) = LOWER(?)) FOR UPDATE",
          [current.id, current.email || '']
        );
        for (const p of profiles) {
          if (String(p.section || '').toLowerCase() === 'founder') continue;
          let label = String(p.role_label || '').trim();
          if (/\bhosts?\b/i.test(label)) {
            if (['Host · Space Holder', 'Host · Space Holder & Teacher', 'Host', 'Host & Teacher', 'Host · Teacher', 'Host · Shanti Teacher'].includes(label)) {
              label = 'Shanti Teacher';
            } else {
              label = label.replace(/^Hosts?\s*[·&+-]\s*/i, '').replace(/\s*[·&+-]\s*Hosts?$/i, '').trim();
              if (!label || /\bhosts?\b/i.test(label)) label = 'Shanti Teacher';
            }
          } else if (!label || ['Shanti Tribe', 'Shanti Tribe Member'].includes(label)) {
            label = 'Shanti Teacher';
          }
          const section = String(p.section || '').toLowerCase();
          const nextSection = ['host', 'member', 'tribe', ''].includes(section) ? 'teacher' : p.section;
          await conn.query('UPDATE team_profiles SET section = ?, role_label = ?, is_teacher = 1 WHERE slug = ?', [nextSection, label, p.slug]);
        }

        if (choice === 'host') {
          await conn.query(
            'INSERT INTO contact_messages (category, sender_name, sender_email, message) VALUES (?, ?, ?, ?)',
            ['Host request', String(current.display_name || current.name || current.email || 'Teacher').slice(0, 160), String(current.email || ''), message]
          );
        }
        await conn.commit();
      } catch (err) {
        await conn.rollback().catch(() => {});
        throw err;
      } finally {
        conn.release();
      }
      return sendJson(res, 200, { ok: true, choice, role: 'member', is_teacher: true });
    } catch (err) {
      console.error('[role-choice]', err && err.message ? err.message : err);
      return sendJson(res, 500, { ok: false, error: 'Could not save your choice right now. Please try again later.' });
    }
  }

  // ── Contact form + Co-founder Questions inbox ──────────────────────────
  // Public: POST /api/contact (from /contact/). Co-founders: /api/contact/messages (inbox at /questions/).
  if (pathname === '/api/contact' || pathname.startsWith('/api/contact/')) {
    const CONTACT_CATEGORIES = ['event', 'administration', 'Host request', 'Feedback: Cat Routine', 'Feedback: Somatic Tribal ED', 'Feedback: Ecstatic Sundays', 'Testimonial: Cat Routine', 'Testimonial: Somatic Tribal ED', 'Testimonial: Ecstatic Sundays', 'chris', 'sander', 'tim'];
    const CONTACT_STATUSES = ['new', 'read', 'answered', 'archived'];
    // Who handles which questions. Extend this map when more people start answering questions.
    // Chris has full oversight (sees every category, including the ones addressed to Tim and Sander).
    const CONTACT_HANDLERS = {
      chris: { emails: ['christophemeert@yahoo.com'], slugs: ['chris'], seeAll: true },
      sander: { emails: ['personrecords@gmail.com'], slugs: ['sander'], categories: ['sander'] },
      tim: { emails: ['tim.comhaire@gmail.com'], slugs: ['tim'], categories: ['tim'] }
    };
    const SHARED_CATEGORIES = ['event', 'administration', 'Host request', 'Feedback: Cat Routine', 'Feedback: Somatic Tribal ED', 'Feedback: Ecstatic Sundays'];

    async function contactAccessFor(pool, user) {
      if (!user || !isAdminUser(user)) return null;
      const emails = new Set();
      const addEmail = (e) => { const v = String(e || '').trim().toLowerCase(); if (v) emails.add(v); };
      addEmail(user.email);
      const slugs = new Set();
      try {
        const [rows] = await pool.query(
          'SELECT slug FROM team_profiles WHERE user_id = ? OR (email IS NOT NULL AND LOWER(email) = ?)',
          [user.id, String(user.email || '').trim().toLowerCase()]
        );
        for (const r of rows || []) if (r.slug) slugs.add(String(r.slug).trim().toLowerCase());
      } catch (e) { /* profile lookup is best-effort */ }
      const matched = [];
      for (const [key, h] of Object.entries(CONTACT_HANDLERS)) {
        if (h.emails.some((e) => emails.has(e)) || h.slugs.some((s) => slugs.has(s))) matched.push(key);
      }
      if (matched.some((k) => CONTACT_HANDLERS[k].seeAll)) {
        return { allowed: CONTACT_CATEGORIES.slice(), canSeeAll: true, handler: matched[0] };
      }
      const allowed = new Set(SHARED_CATEGORIES);
      for (const k of matched) for (const c of CONTACT_HANDLERS[k].categories || []) allowed.add(c);
      // Future handlers: a co-founder whose profile slug equals a category sees that category.
      for (const s of slugs) if (CONTACT_CATEGORIES.includes(s)) allowed.add(s);
      return { allowed: CONTACT_CATEGORIES.filter((c) => allowed.has(c)), canSeeAll: false, handler: matched[0] || 'admin' };
    }

    function contactClientIp(req) {
      const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
      return xf || (req.socket && req.socket.remoteAddress) || 'unknown';
    }

    // POST /api/contact (public)
    if (pathname === '/api/contact') {
      if (method !== 'POST') {
        res.writeHead(405, { Allow: 'POST' });
        return res.end();
      }
      let body = {};
      try {
        body = await readJsonBody(req, 32768);
      } catch (err) {
        return sendJson(res, err && err.status === 413 ? 413 : 400, { ok: false, error: 'Invalid request.' });
      }
      if (!body || typeof body !== 'object') body = {};
      // Silent honeypot: bots that fill the hidden "website" field get a fake success.
      if (String(body.website || '').trim()) return sendJson(res, 200, { ok: true });

      const ip = contactClientIp(req);
      const now = Date.now();
      const WINDOW_MS = 10 * 60 * 1000;
      const hits = (contactRateLimits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
      if (hits.length >= 6) {
        contactRateLimits.set(ip, hits);
        return sendJson(res, 429, { ok: false, error: 'Too many messages from this connection. Please try again a little later.' });
      }
      if (contactRateLimits.size > 5000) {
        for (const [k, v] of contactRateLimits) if (!v.some((t) => now - t < WINDOW_MS)) contactRateLimits.delete(k);
      }

      const category = String(body.category || '').trim().toLowerCase();
      const senderName = typeof body.sender_name === 'string' ? body.sender_name.trim() : '';
      const senderEmail = typeof body.sender_email === 'string' ? body.sender_email.trim() : '';
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!['event', 'administration', 'chris', 'sander', 'tim'].includes(category)) {
        return sendJson(res, 400, { ok: false, error: 'Please choose who or what your question is about.' });
      }
      if (!senderName || senderName.length > 160) {
        return sendJson(res, 400, { ok: false, error: 'Please enter your name (max 160 characters).' });
      }
      if (!senderEmail || senderEmail.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
        return sendJson(res, 400, { ok: false, error: 'Please enter a valid email address.' });
      }
      if (!message || message.length > 5000) {
        return sendJson(res, 400, { ok: false, error: message ? 'Your message is too long (max 5000 characters).' : 'Please write your question or message.' });
      }
      const pool = requireDb(res);
      if (!pool) return;
      try {
        const [result] = await pool.query(
          'INSERT INTO contact_messages (category, sender_name, sender_email, message) VALUES (?, ?, ?, ?)',
          [category, senderName, senderEmail, message]
        );
        hits.push(now);
        contactRateLimits.set(ip, hits);
        return sendJson(res, 200, { ok: true, id: result.insertId });
      } catch (err) {
        console.error('[POST /api/contact]', err.message);
        return sendJson(res, 500, { ok: false, error: 'Could not send your message right now. Please try again later.' });
      }
    }

    // Co-founder routes
    const pool = requireDb(res);
    if (!pool) return;
    const sess = await getSessionUser(req);
    if (!sess || !sess.user) return sendJson(res, 401, { ok: false, error: 'Please sign in first.' });
    const access = await contactAccessFor(pool, sess.user);
    if (!access) return sendJson(res, 403, { ok: false, error: 'Co-founder access required.' });

    // MySQL TIMESTAMP epoch values are independent of the database and Node process time zones.
    const inboxTime = (r, field, epoch) => {
      if (r[epoch] !== undefined && r[epoch] !== null) return new Date(Number(r[epoch]) * 1000).toISOString();
      return r[field] instanceof Date ? r[field].toISOString() : r[field];
    };
    const serializeMsg = (r) => ({
      id: r.id,
      category: r.category,
      sender_name: r.sender_name,
      sender_email: r.sender_email,
      message: r.message,
      status: r.status,
      handled_by_user_id: r.handled_by_user_id,
      handled_by_name: r.handled_by_name || '',
      internal_note: r.internal_note || '',
      created_at: inboxTime(r, 'created_at', 'created_epoch'),
      updated_at: inboxTime(r, 'updated_at', 'updated_epoch')
    });

    // Approve a signed-in Teacher's request to become a Host.
    if (pathname === '/api/contact/host-approval' && method === 'POST') {
      if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json') ||
          String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') {
        return sendJson(res, 403, { ok: false, error: 'Invalid request.' });
      }
      let body;
      try {
        body = await readJsonBody(req, 8192);
      } catch (_) {
        return sendJson(res, 400, { ok: false, error: 'Invalid JSON body.' });
      }
      const id = Number(body && body.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { ok: false, error: 'Invalid request.' });
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [msgs] = await conn.query('SELECT * FROM contact_messages WHERE id = ? FOR UPDATE', [id]);
        const msg = msgs[0];
        if (!msg || msg.category !== 'Host request' || !access.allowed.includes(msg.category)) {
          await conn.rollback();
          return sendJson(res, 404, { ok: false, error: 'Host request not found.' });
        }
        const [users] = await conn.query('SELECT * FROM users WHERE LOWER(email) = LOWER(?) FOR UPDATE', [msg.sender_email]);
        const target = users[0];
        if (!target || isAdminUser(target) || !['member', 'host'].includes(target.role)) {
          await conn.rollback();
          return sendJson(res, 409, { ok: false, error: 'This account cannot be approved here. Please check it in Admin.' });
        }
        await conn.query("UPDATE users SET role = 'host', is_teacher = 1 WHERE id = ?", [target.id]);
        await conn.query(
          "UPDATE team_profiles SET section = 'host', is_teacher = 1, role_label = CASE WHEN role_label IS NULL OR role_label IN ('', 'Shanti Teacher', 'Teacher', 'Shanti Tribe', 'Shanti Tribe Member') THEN 'Host · Space Holder & Teacher' ELSE role_label END WHERE (user_id = ? OR ((user_id IS NULL OR user_id = 0) AND email IS NOT NULL AND LOWER(email) = LOWER(?))) AND section <> 'founder'",
          [target.id, target.email]
        );
        await conn.query("UPDATE contact_messages SET status = 'answered', handled_by_user_id = ?, internal_note = COALESCE(NULLIF(internal_note, ''), 'Approved as Host') WHERE id = ?", [sess.user.id, id]);
        const [updated] = await conn.query('SELECT m.*, UNIX_TIMESTAMP(m.created_at) AS created_epoch, UNIX_TIMESTAMP(m.updated_at) AS updated_epoch, COALESCE(NULLIF(u.display_name, \'\'), u.name) AS handled_by_name FROM contact_messages m LEFT JOIN users u ON u.id = m.handled_by_user_id WHERE m.id = ? LIMIT 1', [id]);
        await conn.commit();
        return sendJson(res, 200, { ok: true, message: serializeMsg(updated[0]) });
      } catch (err) {
        await conn.rollback().catch(() => {});
        console.error('[host approval]', err && err.message ? err.message : err);
        return sendJson(res, 500, { ok: false, error: 'Could not approve this Host request.' });
      } finally {
        conn.release();
      }
    }

    // GET /api/contact/messages
    if (pathname === '/api/contact/messages' && method === 'GET') {
      try {
        if (access.canSeeAll) {
          try {
            await catReviews.syncTestimonialInbox(pool);
          } catch (err) {
            console.error('[testimonial inbox]', err.message);
          }
        }
        const ph = access.allowed.map(() => '?').join(',');
        const [rows] = await pool.query(
          'SELECT m.*, UNIX_TIMESTAMP(m.created_at) AS created_epoch, UNIX_TIMESTAMP(m.updated_at) AS updated_epoch, COALESCE(NULLIF(u.display_name, \'\'), u.name) AS handled_by_name FROM contact_messages m ' +
          'LEFT JOIN users u ON u.id = m.handled_by_user_id ' +
          'WHERE m.category IN (' + ph + ') ORDER BY m.created_at DESC, m.id DESC LIMIT 2000',
          access.allowed
        );
        const counts = { total: 0, by_category: {}, by_status: {}, new_by_category: {}, open_by_category: {} };
        for (const c of access.allowed) { counts.by_category[c] = 0; counts.new_by_category[c] = 0; counts.open_by_category[c] = 0; }
        for (const s of CONTACT_STATUSES) counts.by_status[s] = 0;
        for (const r of rows || []) {
          counts.total += 1;
          counts.by_category[r.category] = (counts.by_category[r.category] || 0) + 1;
          counts.by_status[r.status] = (counts.by_status[r.status] || 0) + 1;
          if (r.status === 'new') counts.new_by_category[r.category] = (counts.new_by_category[r.category] || 0) + 1;
          if (r.status === 'new' || r.status === 'read') counts.open_by_category[r.category] = (counts.open_by_category[r.category] || 0) + 1;
        }
        return sendJson(res, 200, {
          ok: true,
          messages: (rows || []).map(serializeMsg),
          allowed_categories: access.allowed,
          can_see_all: access.canSeeAll,
          handler: access.handler,
          counts
        });
      } catch (err) {
        console.error('[GET /api/contact/messages]', err.message);
        return sendJson(res, 500, { ok: false, error: 'Could not load questions.' });
      }
    }

    const idMatch = /^\/api\/contact\/messages\/(\d+)$/.exec(pathname);
    if (idMatch && (method === 'PATCH' || method === 'DELETE')) {
      const id = Number(idMatch[1]);
      const [found] = await pool.query('SELECT id, category FROM contact_messages WHERE id = ? LIMIT 1', [id]);
      if (!found.length) return sendJson(res, 404, { ok: false, error: 'Question not found.' });
      if (!access.allowed.includes(found[0].category)) {
        return sendJson(res, 403, { ok: false, error: 'You do not have access to this question.' });
      }
      if (method === 'DELETE') {
        await pool.query('DELETE FROM contact_messages WHERE id = ?', [id]);
        return sendJson(res, 200, { ok: true, id });
      }
      let body = {};
      try {
        body = await readJsonBody(req, 8192);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: 'Invalid JSON body.' });
      }
      if (!body || typeof body !== 'object') body = {};
      const sets = [];
      const vals = [];
      if (body.status !== undefined) {
        const st = String(body.status || '').trim().toLowerCase();
        if (!CONTACT_STATUSES.includes(st)) return sendJson(res, 400, { ok: false, error: 'Invalid status.' });
        sets.push('status = ?');
        vals.push(st);
      }
      if (body.internal_note !== undefined) {
        const note = body.internal_note == null ? '' : String(body.internal_note).trim();
        if (note.length > 500) return sendJson(res, 400, { ok: false, error: 'Note is too long (max 500 characters).' });
        sets.push('internal_note = ?');
        vals.push(note || null);
      }
      if (!sets.length) return sendJson(res, 400, { ok: false, error: 'Nothing to update.' });
      sets.push('handled_by_user_id = ?');
      vals.push(sess.user.id);
      vals.push(id);
      await pool.query('UPDATE contact_messages SET ' + sets.join(', ') + ' WHERE id = ?', vals);
      const [rows] = await pool.query(
        'SELECT m.*, UNIX_TIMESTAMP(m.created_at) AS created_epoch, UNIX_TIMESTAMP(m.updated_at) AS updated_epoch, COALESCE(NULLIF(u.display_name, \'\'), u.name) AS handled_by_name FROM contact_messages m LEFT JOIN users u ON u.id = m.handled_by_user_id WHERE m.id = ? LIMIT 1',
        [id]
      );
      return sendJson(res, 200, { ok: true, message: serializeMsg(rows[0]) });
    }

    return sendJson(res, 404, { ok: false, error: 'Contact endpoint not found.' });
  }

  // ── Dance Atmospheres gallery API ──────────────────────────────────────
  if (pathname === '/api/atmospheres' && method === 'GET') {
    const pool = db.getPool();
    if (!pool) {
      const photos = (db.SEED_ATMOSPHERE_PHOTOS || []).map((p, idx) => ({
        id: idx + 1,
        sort_order: p.sort_order,
        caption: p.caption,
        url: p.static_path,
        thumbUrl: p.static_path.replace('/photos/', '/photos/thumbs/'),
        isCustom: false,
        updated_at: null
      }));
      return sendJson(res, 200, { ok: true, photos, db: false });
    }
    await db.ensureAtmospherePhotosSeeded(pool);
    const [rows] = await pool.query(
      `SELECT id, sort_order, caption, mime_type,
              (image_blob IS NOT NULL AND OCTET_LENGTH(image_blob) > 0) AS has_blob,
              static_path, updated_at
       FROM atmosphere_photos
       ORDER BY sort_order ASC, id ASC`
    );
    const photos = rows.map((r) => {
      const v = r.updated_at ? new Date(r.updated_at).getTime() : 1;
      const isCustom = Boolean(r.has_blob);
      const staticPath = r.static_path || '';
      const url = isCustom ? `/api/atmospheres/${r.id}/image?v=${v}` : staticPath;
      const thumbUrl = isCustom
        ? url
        : (staticPath.includes('/photos/') ? staticPath.replace('/photos/', '/photos/thumbs/') : staticPath);
      return {
        id: Number(r.id),
        sort_order: Number(r.sort_order || 0),
        caption: r.caption || '',
        url,
        thumbUrl,
        isCustom,
        updated_at: r.updated_at || null
      };
    });
    return sendJson(res, 200, { ok: true, photos, db: true });
  }

  const atmImgMatch = pathname.match(/^\/api\/atmospheres\/(\d+)\/image$/);
  if (atmImgMatch && method === 'GET') {
    const pool = requireDb(res);
    if (!pool) return;
    const id = Number(atmImgMatch[1]);
    const [rows] = await pool.query(
      'SELECT mime_type, image_blob, static_path FROM atmosphere_photos WHERE id = ? LIMIT 1',
      [id]
    );
    if (!rows.length) return send(res, 404, 'Not found');
    const row = rows[0];
    if (row.image_blob && row.image_blob.length > 0) {
      return send(res, 200, row.image_blob, row.mime_type || 'image/jpeg', {
        'Cache-Control': 'public, max-age=31536000, immutable'
      });
    }
    if (row.static_path) {
      res.writeHead(302, { Location: row.static_path, 'Cache-Control': 'no-cache' });
      return res.end();
    }
    return send(res, 404, 'Not found');
  }

  return sendJson(res, 404, { ok: false, error: 'API endpoint not found.' });
}

function escHtml(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function lessonSnippet(text, max = 200) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, '') + '\u2026';
}

function descriptionParagraphsHtml(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((para) => para.trim())
    .filter(Boolean)
    .map((para) => '<p>' + escHtml(para).replace(/\n/g, '<br>') + '</p>')
    .join('\n');
}

const LESSON_PAGE_HEADER = "<header class=\"site-nav\">\n    <div class=\"inner\">\n    <div class=\"top-bar\">\n      <div class=\"top-bar-left\">\n        <button type=\"button\" class=\"nav-btn nav-btn-menu\" data-menu-toggle aria-expanded=\"false\" aria-controls=\"site-menu-drawer\">\n          <svg viewBox=\"0 0 18 14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M1.5 2h15M1.5 7h15M1.5 12h15\"/></svg>\n          <span class=\"nav-btn-label\">Menu</span>\n        </button>\n      </div>\n      <a class=\"brand\" href=\"/about/\" title=\"Shanti.gent vzw\"><h1><span class=\"t-name\">Shanti</span><span class=\"t-dom\">.gent</span><span class=\"t-vzw\">vzw</span></h1></a>\n      <div class=\"top-bar-right\">\n        <a class=\"nav-btn nav-btn-login\" href=\"/login/\"><span class=\"tribe-leds\" aria-hidden=\"true\"><span class=\"led-green\"></span><span class=\"led-red\"></span></span><span class=\"tribe-label\">Tribe</span></a>\n      </div>\n    </div>\n    <nav class=\"circles\" aria-label=\"Shanti.gent\">\n      <a href=\"/somatic-tribal-ecstatic-dance/\"><img src=\"/carousel-assets/somatic-logo-wreath.png\" alt=\"Somatic Tribal Ecstatic Dance\"></a>\n      <a href=\"/ecstatic-sundays/\"><img src=\"/carousel-assets/circle-ecstatic-sundays.png\" alt=\"Ecstatic Sundays\"></a>\n      <a href=\"/waves-of-music/\"><img src=\"/carousel-assets/circle-waves-of-music.png\" alt=\"Waves of Music\"></a>\n      <a href=\"/opendex/\"><img src=\"/carousel-assets/circle-opendex.png\" alt=\"Opendex\"></a>\n      <a href=\"/amara-village/\"><img src=\"/carousel-assets/circle-amara-village.png\" alt=\"Amara Village\"></a>\n    </nav>\n    </div>\n    <div id=\"site-menu-drawer\" class=\"nav-drawer\" hidden>\n      <div class=\"nav-drawer-inner\">\n        <div class=\"nav-drawer-col\">\n          <div class=\"nav-drawer-group\">\n            <h2>Spaces</h2>\n            <ul class=\"nav-drawer-list\">\n              <li><a href=\"/somatic-tribal-ecstatic-dance/\"><span>Somatic Tribal ED</span><span class=\"drawer-sub\">Thursdays</span></a></li>\n              <li><a href=\"/ecstatic-sundays/\"><span>Ecstatic Sundays</span><span class=\"drawer-sub\">Afternoons</span></a></li>\n              <li><a href=\"/waves-of-music/\"><span>Waves of Music</span><span class=\"drawer-sub\">Sound</span></a></li>\n              <li><a href=\"/opendex/\"><span>Opendex</span><span class=\"drawer-sub\">DJs &amp; Artists</span></a></li>\n              <li><a href=\"/amara-village/\"><span>Amara Village</span><span class=\"drawer-sub\">Retreats</span></a></li>\n              <li><a href=\"/cat-routine/\"><span>The Cat Routine</span><span class=\"drawer-sub\">Bio-hack</span></a></li>\n            </ul>\n          </div>\n          <div class=\"nav-drawer-group\">\n            <h2>Community &amp; Account</h2>\n            <ul class=\"nav-drawer-list\" data-account-drawer-list>\n              <li data-auth-guest><a href=\"/login/\"><span>My Shanti Hub</span><span class=\"drawer-sub\">Tribe</span></a></li>\n            </ul>\n          </div>\n        </div>\n        <div class=\"nav-drawer-col\">\n          <div class=\"nav-drawer-group\">\n          <h2>Shanti</h2>\n          <ul class=\"nav-drawer-list\">\n            <li><a href=\"/news/\"><span>Latest News</span><span class=\"drawer-sub\">Updates</span></a></li>\n            <li><a href=\"/about/\"><span>About</span><span class=\"drawer-sub\">vzw</span></a></li>\n            <li><a href=\"/team/\"><span>Meet our team</span><span class=\"drawer-sub\">Shanti</span></a></li>\n            <li><a href=\"/contact/\"><span>Contact</span><span class=\"drawer-sub\">Questions</span></a></li>\n            <li><a href=\"/mission/\"><span>Our Mission</span><span class=\"drawer-sub\">Shanti</span></a></li>\n            <li><a href=\"/member-benefits/\"><span>Member benefits</span><span class=\"drawer-sub\">Members</span></a></li>\n            <li><button type=\"button\" class=\"drawer-action\" data-guidelines-open><span>Dance Guidelines</span><span class=\"drawer-sub\">Principles</span></button></li>\n          </ul>\n        </div>\n        </div>\n      </div>\n    </div>\n  </header>";
const LESSON_PAGE_FOOTER = "<footer class=\"vzw-legal\" style=\"position:relative;z-index:2;grid-column:1/-1;clear:both;box-sizing:border-box;width:100%;max-width:100%;margin:48px 0 0;padding:18px 12px 26px;border-top:1px solid rgba(0,0,0,.08);text-align:center;font-family:Helvetica,Arial,sans-serif;font-size:clamp(9px,2.6vw,12px);line-height:1.6;letter-spacing:0;color:#6b6b6b;background:#f7f1e8\"><span style=\"display:block;white-space:nowrap\">shanti.gent vzw \u00b7 Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent</span><span style=\"display:block;white-space:nowrap\">KBO 1046.483.609 \u00b7 RPR Gent, afdeling Gent \u00b7 <a href=\"/privacy/\" style=\"color:#6b6b6b;white-space:nowrap\">Privacy Policy</a></span><div class=\"site-footer-links\" style=\"display:block;margin:10px 0 0;padding:0;text-align:center;font-family:Quicksand,Helvetica,Arial,sans-serif;font-size:.92rem;font-weight:400;line-height:1.8;letter-spacing:0;color:#6b5a48;text-transform:none\"><a href=\"https://www.yoga.gent/\" target=\"_blank\" rel=\"noopener noreferrer\" style=\"color:#5a4636;text-decoration:underline\">YOGA.gent</a> \u00b7 <a href=\"https://shanti.gent/\" style=\"color:#5a4636;text-decoration:underline\">Shanti.gent</a></div></footer>";

function renderLessonPage({ profile, lessons, lesson }) {
  const slug = String(profile.slug || '').toLowerCase();
  const teacherName = String(profile.display_name || 'Shanti Teacher');
  const profileHref = '/profile/?u=' + encodeURIComponent(slug);
  const serialized = serializeProfile(profile, null);
  const photo = serialized.photo_src || '';
  const pageUrl = 'https://www.shanti.gent' + lessonPagePath(slug, lesson.slot);
  const title = lesson.name + ' \u00b7 ' + teacherName + ' \u00b7 shanti.gent vzw';
  const desc = lesson.description
    ? lessonSnippet(lesson.description, 200)
    : lesson.name + ' with ' + teacherName + ' \u2014 a class or workshop shared in the Shanti spaces in Ghent.';
  let ogImage = photo;
  if (ogImage && ogImage.startsWith('/')) ogImage = 'https://www.shanti.gent' + ogImage;
  if (!ogImage || !/^https?:\/\//i.test(ogImage)) ogImage = 'https://www.shanti.gent/assets/og-upcoming/2026-12-24.jpg';
  const initials = teacherName.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'S';
  const avatar = photo
    ? '<img src="' + escHtml(photo) + '" alt="' + escHtml(teacherName) + '">'
    : '<span class="monogram">' + escHtml(initials) + '</span>';
  const body = lesson.description
    ? '<div class="lesson-desc">' + descriptionParagraphsHtml(lesson.description) + '</div>'
    : '<p class="lesson-soon">Full class description coming soon \u2014 reach out via <a href="/team/">Shanti.gent</a>.</p>';
  const others = lessons.filter((l) => l.slot !== lesson.slot);
  const othersHtml = others.length
    ? '<section class="lesson-others"><h2>More from ' + escHtml(teacherName) + '</h2><div class="lesson-pills">' +
      others.map((l) => '<a class="tribe-role-badge lesson-name" href="' + escHtml(lessonPagePath(slug, l.slot)) + '">' + escHtml(l.name) + '</a>').join('') +
      '</div></section>'
    : '';
  return '<!doctype html>\n<html lang="en">\n<head>\n' +
    '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    '<meta name="color-scheme" content="only light">\n' +
    '<title>' + escHtml(title) + '</title>\n' +
    '<meta name="description" content="' + escHtml(desc) + '">\n' +
    '<meta property="og:type" content="website">\n<meta property="og:site_name" content="shanti.gent">\n' +
    '<meta property="og:title" content="' + escHtml(title) + '">\n' +
    '<meta property="og:description" content="' + escHtml(desc) + '">\n' +
    '<meta property="og:url" content="' + escHtml(pageUrl) + '">\n' +
    '<meta property="og:image" content="' + escHtml(ogImage) + '">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<meta name="twitter:title" content="' + escHtml(title) + '">\n' +
    '<meta name="twitter:description" content="' + escHtml(desc) + '">\n' +
    '<meta name="twitter:image" content="' + escHtml(ogImage) + '">\n' +
    '<link rel="canonical" href="' + escHtml(pageUrl) + '">\n' +
    '<link rel="stylesheet" href="/fonts/fonts.css?v=20261220j">\n' +
    '<script src="/assets/consent-analytics.js?v=20261231metapixel"></script>\n' +
    '<link rel="stylesheet" href="/assets/top-menu.css?v=20261231catwelcome">\n' +
    '<style>\n' +
    '  :root { color-scheme: only light; }\n' +
    '  *{box-sizing:border-box;margin:0;padding:0}\n' +
    '  html,body{min-height:100%;background:radial-gradient(ellipse at center,#fbf6ee 0%,#f1e7d8 70%,#e9dcc8 100%);color:#4a3f35;font-family:"Quicksand",Helvetica,Arial,sans-serif}\n' +
    '  body{position:relative;display:flex;flex-direction:column;min-height:100vh}\n' +
    '  body::before{content:"";position:fixed;left:0;right:0;top:var(--nav-h,0px);bottom:0;-webkit-mask-image:linear-gradient(#000 70%,transparent);mask-image:linear-gradient(#000 70%,transparent);background:url("/carousel-assets/circle-bg.jpg") no-repeat;background-size:auto 900px;background-position:calc(50vw - 969px) center;opacity:.09;pointer-events:none;z-index:0}\n' +
    '  body > *{position:relative;z-index:1}\n' +
    '  .site-nav{text-align:center;padding:.7rem 1.6rem .8rem;color:#4a3f35;font-family:Georgia,"Times New Roman",serif}\n' +
    '  .site-nav .inner{max-width:36rem;width:100%;margin:0 auto}\n' +
    '  .site-nav a.brand{color:inherit;text-decoration:none;display:inline-block}\n' +
    '  .site-nav h1{font-family:Georgia,"Times New Roman",serif;font-weight:normal;font-size:clamp(1.2rem,4.2vw,1.9rem);white-space:nowrap;display:flex;align-items:baseline;justify-content:center;gap:0;color:#4a3f35}\n' +
    '  .site-nav .t-name{letter-spacing:.12em;margin-right:-.12em}\n' +
    '  .site-nav .t-dom{font-size:.75em;letter-spacing:.06em;color:#6b5a48}\n' +
    '  .site-nav .t-vzw{font-family:Helvetica,Arial,sans-serif;font-size:clamp(.64rem,2.24vw,1.02rem);letter-spacing:.25em;text-transform:uppercase;color:#a08d76;margin-left:.9em}\n' +
    '  .site-nav .circles{display:grid;grid-template-columns:repeat(5,1fr);gap:1.1rem;width:100%;margin:.7rem auto 0}\n' +
    '  .site-nav .circles a{position:relative;display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:1/1;border-radius:50%;text-decoration:none}\n' +
    '  .site-nav .circles a img{width:100%;height:100%;object-fit:contain;border-radius:50%;display:block}\n' +
    '  @media (max-width:600px){.site-nav{padding:.7rem 1.6rem .8rem}.site-nav .circles{gap:1.1rem;margin:.7rem auto 0}}\n' +
    '  main.page{flex:1 0 auto;width:100%;max-width:1120px;margin:0 auto;padding:26px 18px 48px}\n' +
    '  .lesson-card{max-width:740px;margin:0 auto;background:rgba(255,252,247,.9);border:1px solid rgba(138,114,88,.24);border-radius:22px;padding:34px 32px 32px;box-shadow:0 12px 34px rgba(74,63,53,.08);text-align:center}\n' +
    '  .lesson-eyebrow{font-family:Helvetica,Arial,sans-serif;font-size:.68rem;letter-spacing:.22em;text-transform:uppercase;color:#9b8871;margin-bottom:.6rem}\n' +
    '  .lesson-title{font-family:"Cinzel",Georgia,serif;font-weight:400;font-size:clamp(1.6rem,5vw,2.3rem);letter-spacing:.1em;color:#3a2d24;line-height:1.25;overflow-wrap:anywhere}\n' +
    '  .goldline{width:3.8rem;height:1.5px;margin:1rem auto 1.3rem;background:linear-gradient(90deg,transparent,#d97724,#b9976a,transparent)}\n' +
    '  .lesson-teacher{display:inline-flex;flex-direction:column;align-items:center;gap:8px;text-decoration:none;color:#4a3f35;margin-bottom:1.2rem}\n' +
    '  .lesson-avatar{width:112px;height:112px;border-radius:50%;overflow:hidden;border:3px solid rgba(188,148,88,.65);box-shadow:0 8px 22px rgba(74,63,53,.16);background:radial-gradient(circle at 35% 30%,#faf1e1 0%,#eadbc3 65%,#dcc6a6 100%);display:flex;align-items:center;justify-content:center}\n' +
    '  .lesson-avatar img{width:100%;height:100%;object-fit:cover;display:block}\n' +
    '  .lesson-avatar .monogram{font-family:"Cinzel",Georgia,serif;font-size:2rem;color:#6e4b2b}\n' +
    '  .lesson-teacher-name{font-family:Georgia,serif;font-size:1.05rem;color:#3a2d24}\n' +
    '  .lesson-teacher:hover .lesson-teacher-name{text-decoration:underline;text-underline-offset:3px}\n' +
    '  .lesson-desc{text-align:left;max-width:36rem;margin:0 auto;font-size:1rem;line-height:1.75;color:#4f4237}\n' +
    '  .lesson-desc p{margin:0 0 1rem}\n' +
    '  .lesson-soon{font-style:italic;color:#7a6652;line-height:1.7}\n' +
    '  .lesson-soon a{color:#a85614}\n' +
    '  .lesson-back{margin-top:1.6rem}\n' +
    '  .lesson-back a{display:inline-block;padding:8px 18px;border-radius:999px;border:1px solid rgba(185,151,106,.6);color:#8c4714;text-decoration:none;font-size:.88rem;background:#fffdf9}\n' +
    '  .lesson-others{max-width:740px;margin:22px auto 0;text-align:center}\n' +
    '  .lesson-others h2{font-family:"Cinzel",Georgia,serif;font-weight:400;font-size:1.05rem;letter-spacing:.1em;color:#3a2d24;margin-bottom:10px}\n' +
    '  .lesson-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}\n' +
    '  .tribe-role-badge{display:inline-block;margin:2px 0;padding:3px 11px;border-radius:999px;font-family:Helvetica,Arial,sans-serif;font-size:.64rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;background:#f6eadb;color:#7c4f2b;text-decoration:none}\n' +
    '  a.tribe-role-badge:hover{background:#f1dcc2}\n' +
    '  @media (max-width:600px){.lesson-card{padding:26px 18px 26px}}\n' +
    '</style>\n</head>\n<body>\n' +
    LESSON_PAGE_HEADER + '\n' +
    '<main class="page">\n<article class="lesson-card">\n' +
    '<p class="lesson-eyebrow">Class &amp; workshop</p>\n' +
    '<h1 class="lesson-title">' + escHtml(lesson.name) + '</h1>\n' +
    '<div class="goldline"></div>\n' +
    '<a class="lesson-teacher" href="' + escHtml(profileHref) + '"><span class="lesson-avatar">' + avatar + '</span><span class="lesson-teacher-name">' + escHtml(teacherName) + '</span></a>\n' +
    body + '\n' +
    '<p class="lesson-back"><a href="' + escHtml(profileHref) + '">View ' + escHtml(teacherName) + '\u2019s profile &rarr;</a></p>\n' +
    '</article>\n' + othersHtml + '\n</main>\n' +
    LESSON_PAGE_FOOTER + '\n' +
    '<script>\n(function(){var nav=document.querySelector("header.site-nav");if(nav){function setNavH(){document.documentElement.style.setProperty("--nav-h",Math.round(nav.getBoundingClientRect().height)+"px");}setNavH();window.addEventListener("resize",setNavH);if(window.ResizeObserver)new ResizeObserver(setNavH).observe(nav);}})();\n</script>\n' +
    '<script src="/assets/top-menu.js?v=20261231install2" defer></script>\n</body>\n</html>\n';
}

async function handleLessonPage(req, res, slug, slot) {
  const pool = db.getPool && db.getPool();
  if (!pool) return send(res, 503, 'Database is not connected yet.');
  const [rows] = await pool.query(
    'SELECT tp.slug, tp.user_id, tp.email, tp.display_name, tp.section, tp.role_label, tp.short_bio, tp.full_bio, ' +
    'tp.photo_url, (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) AS has_photo_blob, ' +
    'tp.external_url, tp.external_label, tp.sort_order, tp.updated_at, tp.teacher_categories, tp.is_teacher, tp.teacher_lessons, ' +
    'u.role AS user_role, u.is_teacher AS user_is_teacher, u.favorite_feline AS favorite_feline ' +
    'FROM team_profiles tp ' +
    'LEFT JOIN users u ON (tp.user_id = u.id OR (tp.user_id IS NULL AND tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email))) ' +
    'WHERE tp.slug = ? LIMIT 1',
    [slug]
  );
  if (!rows.length) return send(res, 404, 'Not found');
  const profile = rows[0];
  if (!effectiveIsTeacher(profile)) return send(res, 404, 'Not found');
  const lessons = publicTeacherLessons(profile);
  const lesson = lessons.find((l) => l.slot === slot);
  if (!lesson) return send(res, 404, 'Not found');
  const html = renderLessonPage({ profile, lessons, lesson });
  const buf = Buffer.from(html, 'utf8');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Length': buf.length });
  return res.end(req.method === 'HEAD' ? undefined : buf);
}

const server = http.createServer(async (req, res) => {
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    return send(res, 400, 'Bad request');
  }

  {
    const hostOf = (v) => String(v || '').split(',')[0].trim().toLowerCase().split(':')[0];
    const tvHosts = ['tv.shanti.gent', 'www.tv.shanti.gent'];
    const isTvHost = tvHosts.includes(hostOf(req.headers['x-forwarded-host'])) || tvHosts.includes(hostOf(req.headers.host));
    const trimmed = urlPath.replace(/^\/+|\/+$/g, '');
    let tvSlug = null;
    if (isTvHost) {
      tvSlug = trimmed;
    } else if (trimmed.toLowerCase() === 'tv' || trimmed.toLowerCase().startsWith('tv/')) {
      tvSlug = trimmed.slice(2).replace(/^\/+/, '');
    }
    if (tvSlug !== null) {
      const rawSlug = tvSlug.split('/')[0];
      if (['superman', 'superman-cat', 'superman-cat-routine', 'mars', 'mars-landing', '2030'].includes(rawSlug.trim().toLowerCase())) {
        return send(res, 404, 'Not found');
      }
      const resolvedMovie = rawSlug ? resolveTvMovieOg(rawSlug) : null;
      const slug = resolvedMovie ? resolvedMovie.slug : rawSlug;
      const target = 'https://www.shanti.gent/?tv=' + (slug ? encodeURIComponent(slug) : '1');
      res.writeHead(302, { Location: target, 'Cache-Control': 'no-cache' });
      return res.end();
    }
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && /^\/cat-routine\/nine-lives(?:\/|\/index\.html)?$/i.test(urlPath)) {
    res.writeHead(301, { Location: '/cat-routine/poses/#nine-lives', 'Cache-Control': 'no-cache' });
    return res.end();
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && /^\/cat-routine\/watch(?:\/|\/index\.html)?$/i.test(urlPath)) {
    res.writeHead(301, { Location: '/cat-routine/live/', 'Cache-Control': 'no-cache' });
    return res.end();
  }

  // catroutine.com (and www.) and /catroutine -> The Cat Routine page on shanti.gent
  if (req.method === 'GET' || req.method === 'HEAD') {
    const hostOfCat = (v) => String(v || '').split(',')[0].trim().toLowerCase().split(':')[0];
    const catHosts = ['catroutine.com', 'www.catroutine.com'];
    const isCatHost = catHosts.includes(hostOfCat(req.headers['x-forwarded-host'])) || catHosts.includes(hostOfCat(req.headers.host));
    const lowerPath = urlPath.toLowerCase().replace(/\/+$/, '') || '/';
    if (isCatHost) {
      const hashish = lowerPath === '/catfish' ? '#tv=catfish' : '';
      res.writeHead(301, { Location: 'https://www.shanti.gent/cat-routine/' + hashish, 'Cache-Control': 'no-cache' });
      return res.end();
    }
    if (lowerPath === '/catroutine' || lowerPath === '/catroutine/index.html') {
      const qs = (req.url || '').includes('?') ? '?' + (req.url || '').split('?').slice(1).join('?') : '';
      res.writeHead(301, { Location: '/cat-routine/' + qs, 'Cache-Control': 'no-cache' });
      return res.end();
    }
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && (urlPath === '/login' || urlPath === '/login/' || urlPath === '/login/index.html')) {
    let inviteTok = '';
    try { inviteTok = String(new URLSearchParams((req.url || '').split('?')[1] || '').get('invite') || '').trim().slice(0, 200); } catch { inviteTok = ''; }
    if (inviteTok) {
      // Signed-in member opening a Cat Routine invitation: flag the interest and open the Cat Routine.
      if (req.method === 'GET') {
        try {
          const pool = db.getPool && db.getPool();
          const sess = pool ? await getSessionUser(req) : null;
          if (sess && sess.user && await acceptCatRoutineInviteForUser(pool, sess.user, inviteTok)) {
            res.writeHead(302, { Location: '/cat-routine/', 'Cache-Control': 'no-store' });
            return res.end();
          }
        } catch (e) { console.error('[cat invite signed-in]', e && e.message); }
      }
      try {
        const esc = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        let inviteRow = null;
        try {
          const pool = db.getPool && db.getPool();
          if (pool) {
            const [rows] = await pool.query(
              'SELECT display_name, inviter_name, role_hint, custom_message FROM invitations WHERE token = ? LIMIT 1',
              [inviteTok]
            );
            if (rows && rows[0]) inviteRow = rows[0];
          }
        } catch (e) { inviteRow = null; }
        const title = esc('Invitation to SHANTI.gent vzw');
        const desc = esc(buildInviteOgDescription(inviteRow));
        const ogImg = getCurrentUpcomingOgImage();
        const img = esc(ogImg.url);
        const ogUrl = esc('https://www.shanti.gent/login/?invite=' + encodeURIComponent(inviteTok));
        let html = fs.readFileSync(path.join(__dirname, 'public', 'login', 'index.html'), 'utf8');
        const setMeta = (attr, key, val) => {
          const re = new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '" content="[^"]*">');
          const tag = '<meta ' + attr + '="' + key + '" content="' + val + '">';
          html = re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => tag + '\n</head>');
        };
        html = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + title + '</title>');
        setMeta('name', 'description', desc);
        setMeta('property', 'og:title', title);
        setMeta('property', 'og:description', desc);
        setMeta('property', 'og:url', ogUrl);
        setMeta('property', 'og:image', img);
        setMeta('property', 'og:image:width', ogImg.width);
        setMeta('property', 'og:image:height', ogImg.height);
        setMeta('name', 'twitter:title', title);
        setMeta('name', 'twitter:description', desc);
        setMeta('name', 'twitter:image', img);
        const buf = Buffer.from(html, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Length': buf.length });
        return res.end(req.method === 'HEAD' ? undefined : buf);
      } catch (e) {
        console.error('[invite og]', e && e.message);
      }
    }
  }

  // Lesson description pages: /lesson/<profile-slug>/<1|2|3>/
  const lessonMatch = /^\/lesson\/([a-z0-9_-]+)(?:\/([1-3]))?\/?$/i.exec(urlPath);
  if (lessonMatch && (req.method === 'GET' || req.method === 'HEAD')) {
    const lslug = lessonMatch[1].toLowerCase();
    if (!lessonMatch[2]) {
      res.writeHead(302, { Location: '/profile/?u=' + encodeURIComponent(lslug), 'Cache-Control': 'no-cache' });
      return res.end();
    }
    if (!urlPath.endsWith('/')) {
      res.writeHead(301, { Location: urlPath + '/', 'Cache-Control': 'no-cache' });
      return res.end();
    }
    try {
      return await handleLessonPage(req, res, lslug, Number(lessonMatch[2]));
    } catch (e) {
      console.error('[lesson page]', e && e.message ? e.message : e);
      return send(res, 500, 'Internal server error');
    }
  }

  // Cat Routine testimonials are public only while Chris has switched them live.
  if ((req.method === 'GET' || req.method === 'HEAD') && !urlPath.startsWith('/api/')) {
    const catPage = /^\/cat-routine\/(?:([a-z0-9-]+)\/(?:index\.html)?|index\.html)?$/.exec(urlPath);
    if (catPage) {
      const slug = catPage[1] || '';
      const isDev = slug === 'dev';
      const file = isDev
        ? path.join(__dirname, 'private', 'cat-routine', 'dev.html')
        : path.join(root, 'cat-routine', slug, 'index.html');
      let allowedDev = false;
      let user = null;
      const pool = db.getPool && db.getPool();
      try {
        const sess = pool ? await getSessionUser(req) : null;
        user = sess && sess.user;
        allowedDev = catReviews.isChris(user, isAdminUser);
      } catch (err) {}
      const validDevPath = urlPath === '/cat-routine/dev/' || urlPath === '/cat-routine/dev/index.html';
      let html = null;
      if (isDev) {
        if (allowedDev && validDevPath) {
          const privateContent = await catPrivatePage.read(req);
          if (privateContent) html = privateContent.toString('utf8');
          if (html) {
            html = html.replace(/(>|\s)(?:DEV )?Testimonials(?=<)/g, function (match) {
              return match.replace('Testimonials', 'Reviews');
            });
            html = html.replace('Not online yet. Testimonials will appear publicly when the first review is published.',
              'Not online yet. Reviews will appear publicly when the first review is published.');
            html = html.replace(/(aria-label="(?:Next|Previous) page: )Testimonials"/g, '$1Reviews"');
            html = html.replace(/cat-testimonials\.js\?v=[A-Za-z0-9._-]+/g, 'cat-testimonials.js?v=20261230reviews');
            html = html.replace(/>(VIDEO PROTOTYPE|Video [Pp]rototype)</g, '>Video<');
            html = html.replace(/>Introduction</g, '>About<');
            html = html.replace(/[ \t]*<li><a\b[^>]*href=["'][^"']*nine-lives\/?["'][^>]*>\s*9 Lives\s*<\/a><\/li>[ \t]*\r?\n?/gi, '');
            html = html.replace(/nine-lives\/(?:#([a-z0-9-]+))?/g, function (match, fragment) {
              return 'poses/#' + (fragment || 'nine-lives');
            });
            html = html.replace(/(<ul class="primary"[^>]*>)([\s\S]*?)(<\/ul>)/, function (all, open, body, close) {
              var order = ['About', 'Video', 'Poses', 'Pandiculation', 'Science'];
              var entries = body.match(/<li\b[\s\S]*?<\/li>/g);
              if (!entries) return all;
              function rank(entry) {
                var label = entry.replace(/[\s\S]*?<a\b[^>]*>/, '').replace(/<\/a>[\s\S]*/, '').trim();
                if (order.indexOf(label) >= 0) return order.indexOf(label);
                if (/data-cat-dev(?:-active)?[\s>=]/.test(entry)) return 100;
                return 50;
              }
              entries.sort(function (a, b) { return rank(a) - rank(b); });
              var index = 0;
              return open + body.replace(/<li\b[\s\S]*?<\/li>/g, function () { return entries[index++]; }) + close;
            });
            html = html.replace(/cat-like\.js\?v=[A-Za-z0-9._-]+/g, 'cat-like.js?v=20261230menu');
            html = catPrivatePage.withCurrentPagerStyle(Buffer.from(html, 'utf8')).toString('utf8');
          }
        }
      } else if (fs.existsSync(file) && fs.statSync(file).isFile()) {
        html = fs.readFileSync(file, 'utf8');
      }
      if (html && html.includes('data-cat-testimonials-tab')) {
        let count = 0;
        try {
          if (pool) count = await catReviews.publishedCount(pool);
        } catch (err) {
          console.error('[cat testimonials]', err && err.message ? err.message : err);
        }
        const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'Vary': 'Cookie' };
        if (isDev) {
          headers['Pragma'] = 'no-cache';
          headers['X-Robots-Tag'] = 'noindex, nofollow';
        }
        if ((slug === 'testimonials' || slug === 'review') && count === 0) {
          headers['X-Robots-Tag'] = 'noindex';
          if (!/<meta\s+name=["']robots["']/i.test(html)) {
            html = html.replace(/<head[^>]*>/i, function (head) { return head + '<meta name="robots" content="noindex">'; });
          }
          html = html.replace('<h2 class="cat-title">Reviews</h2>', '<h2 class="cat-title">' + (allowedDev ? 'DEV Reviews' : 'Reviews') + '</h2>');
        }
        html = catReviews.renderPage(html, count, allowedDev);
        const buf = Buffer.from(html, 'utf8');
        res.writeHead(200, Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': String(buf.length) }, headers));
        return res.end(req.method === 'HEAD' ? undefined : buf);
      }
    }
  }

  // Somatic Tribal Ecstatic Dance testimonials: public only while Chris has switched them live.
  const sundayTestimonials = /^\/ecstatic-sundays\/testimonials(?:\/(?:index\.html)?)?$/.test(urlPath);
  if ((req.method === 'GET' || req.method === 'HEAD') && (sundayTestimonials || /^\/somatic-tribal-ecstatic-dance\/testimonials(?:\/(?:index\.html)?)?$/.test(urlPath))) {
    const file = path.join(root, sundayTestimonials ? 'ecstatic-sundays' : 'somatic-tribal-ecstatic-dance', 'testimonials', 'index.html');
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      let live = false;
      try {
        const pool = db.getPool && db.getPool();
        if (pool) live = await catReviews.isLive(pool, sundayTestimonials ? 'sundays' : 'somatic');
      } catch (err) {}
      let html = fs.readFileSync(file, 'utf8');
      const headers = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store, max-age=0', 'Vary': 'Cookie' };
      if (!live) {
        headers['X-Robots-Tag'] = 'noindex';
        if (!/<meta\s+name=["']robots["']/i.test(html)) html = html.replace(/<head[^>]*>/i, (head) => head + '<meta name="robots" content="noindex">');
      }
      const buf = Buffer.from(html, 'utf8');
      headers['Content-Length'] = String(buf.length);
      res.writeHead(200, headers);
      return res.end(req.method === 'HEAD' ? undefined : buf);
    }
  }

  if (urlPath === catPrivatePage.UPLOAD_PATH) {
    return await catPrivatePage.handleUpload(req, res, getSessionUser, isAdminUser);
  }

  // Private concept shortcuts in My Shanti Hub: only signed-in admins and founders.
  if (urlPath === '/api/hub/concepts') {
    const privateHeaders = {
      'Cache-Control': 'private, no-store, max-age=0',
      'Pragma': 'no-cache',
      'Vary': 'Cookie',
      'X-Robots-Tag': 'noindex, nofollow'
    };
    if (req.method !== 'GET') {
      res.writeHead(405, Object.assign({ Allow: 'GET' }, privateHeaders));
      return res.end();
    }
    let allowed = false;
    let user = null;
    try {
      const sess = await getSessionUser(req);
      user = sess && sess.user;
      allowed = Boolean(user && (isAdminUser(user) || user.role === 'founder'));
    } catch (err) {
      allowed = false;
    }
    if (!allowed) return sendJson(res, 200, { allowed: false }, privateHeaders);
    return sendJson(res, 200, {
      allowed: true,
      user_id: user.id,
      links: [
        { key: 'concept-makersguild', label: 'MakersGuild', path: 'GMG/' },
        { key: 'concept-filmdeck', label: 'FilmDeck', path: 'filmdeck/' }
      ]
    }, privateHeaders);
  }

  // Private Cat Routine DEV content: only Chris's signed-in account.
  if (urlPath === '/api/cat-routine/dev-access' || /^\/cat-routine\/dev(?:\/|$)/i.test(urlPath)) {
    const privateHeaders = {
      'Cache-Control': 'private, no-store, max-age=0',
      'Pragma': 'no-cache',
      'Vary': 'Cookie',
      'X-Robots-Tag': 'noindex, nofollow'
    };
    const accessCheck = urlPath === '/api/cat-routine/dev-access';
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, Object.assign({ Allow: 'GET, HEAD' }, privateHeaders));
      return res.end();
    }
    let allowed = false;
    try {
      const sess = await getSessionUser(req);
      const user = sess && sess.user;
      allowed = Boolean(
        user &&
        isAdminUser(user) &&
        String(user.email || '').trim().toLowerCase() === 'christophemeert@yahoo.com'
      );
    } catch (err) {
      allowed = false;
    }
    if (accessCheck) {
      if (req.method === 'HEAD') {
        res.writeHead(200, Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, privateHeaders));
        return res.end();
      }
      return sendJson(res, 200, { allowed }, privateHeaders);
    }
    if (!allowed) return send(res, 404, 'Not found', 'text/plain; charset=utf-8', privateHeaders);
    if (urlPath === '/cat-routine/dev') {
      res.writeHead(302, Object.assign({ Location: '/cat-routine/dev/' }, privateHeaders));
      return res.end();
    }
    if (urlPath !== '/cat-routine/dev/' && urlPath !== '/cat-routine/dev/index.html') {
      return send(res, 404, 'Not found', 'text/plain; charset=utf-8', privateHeaders);
    }
    try {
      const html = catPrivatePage.withCurrentPagerStyle(await catPrivatePage.read(req));
      if (!html) return send(res, 404, 'Not found', 'text/plain; charset=utf-8', privateHeaders);
      res.writeHead(200, Object.assign({
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': String(html.length)
      }, privateHeaders));
      return res.end(req.method === 'HEAD' ? undefined : html);
    } catch (err) {
      return send(res, 404, 'Not found', 'text/plain; charset=utf-8', privateHeaders);
    }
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

  if (urlPath === '/' || urlPath === '/index.html') {
    const qs = (req.url || '').indexOf('?') >= 0 ? (req.url || '').slice((req.url || '').indexOf('?')) : '';
    res.writeHead(302, { Location: '/about/' + qs, 'Cache-Control': 'no-cache' });
    return res.end();
  }

  if (urlPath.toLowerCase() === '/gmg' || (urlPath.toLowerCase() === '/gmg/' && urlPath !== '/GMG/')) {
    const qs = (req.url || '').indexOf('?') >= 0 ? (req.url || '').slice((req.url || '').indexOf('?')) : '';
    res.writeHead(301, { Location: '/GMG/' + qs });
    return res.end();
  }

  const OG_UPCOMING_PAGES = ['about', 'somatic-tribal-ecstatic-dance', 'ecstatic-sundays', 'opendex', 'amara-village', 'waves-of-music', 'mission', 'news', 'team', 'member-benefits', 'events'];
  if (req.method === 'GET' || req.method === 'HEAD') {
    let tvParam = '';
    try { tvParam = String(new URLSearchParams((req.url || '').split('?')[1] || '').get('tv') || '').trim(); } catch { tvParam = ''; }
    const tvMovieOg = tvParam ? resolveTvMovieOg(tvParam) : null;

    const ogm = /^\/([a-z0-9-]+)\/(?:index\.html)?$/.exec(urlPath);
    if (ogm && OG_UPCOMING_PAGES.includes(ogm[1])) {
      const pageFile = path.join(__dirname, 'public', ogm[1], 'index.html');
      try {
        let html = fs.readFileSync(pageFile, 'utf8');
        if (tvMovieOg) {
          html = applyTvMovieOgToHtml(html, tvMovieOg);
        } else {
          const esc = (v) => String(v || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
          const ogImg = getCurrentUpcomingOgImage();
          const img = esc(ogImg.url);
          const has = (attr, key) => new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '"').test(html);
          const setMeta = (attr, key, val) => {
            const re = new RegExp('<meta ' + attr + '="' + key.replace(/[.:]/g, '\\$&') + '" content="[^"]*"\\s*/?>');
            const tag = '<meta ' + attr + '="' + key + '" content="' + val + '">';
            html = re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => tag + '\n</head>');
          };
          const tm = /<title>([^<]*)<\/title>/.exec(html);
          const dm = /<meta name="description" content="([^"]*)"/.exec(html);
          if (!has('property', 'og:title') && tm) setMeta('property', 'og:title', tm[1]);
          if (!has('property', 'og:description') && dm) setMeta('property', 'og:description', dm[1]);
          if (!has('property', 'og:url')) setMeta('property', 'og:url', esc('https://www.shanti.gent/' + ogm[1] + '/'));
          if (!has('property', 'og:type')) setMeta('property', 'og:type', 'website');
          setMeta('property', 'og:image', img);
          setMeta('property', 'og:image:width', ogImg.width);
          setMeta('property', 'og:image:height', ogImg.height);
          if (!has('name', 'twitter:card')) setMeta('name', 'twitter:card', 'summary_large_image');
          setMeta('name', 'twitter:image', img);
        }
        if (ogm[1] === 'somatic-tribal-ecstatic-dance') html = eventSchedule.renderSomatic(html);
        else if (ogm[1] === 'about') html = eventSchedule.renderAbout(html);
        const buf = Buffer.from(html, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Length': buf.length });
        return res.end(req.method === 'HEAD' ? undefined : buf);
      } catch (e) {
        if (!(e && e.code === 'ENOENT')) console.error('[page og]', e && e.message);
      }
    }
  }

  // Serve persistent image/flyer override from MySQL if present (zero DB hit when not overridden)
  if (req.method === 'GET' || req.method === 'HEAD') {
    const overrideNorm = normalizeAssetOverridePath(urlPath);
    if (overrideNorm) {
      if (!assetOverrideIndexLoaded && db.isDbReady()) {
        await ensureAssetOverrideIndexLoaded();
      }
      const meta = assetOverrideIndex.get(overrideNorm.path);
      if (meta) {
        const etag = '"' + meta.sha256 + '"';
        if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
          res.writeHead(304, {
            'ETag': etag,
            'Cache-Control': 'public, max-age=300',
            'X-Asset-Override': '1'
          });
          return res.end();
        }
        try {
          const pool = db.getPool && db.getPool();
          if (pool) {
            const [rows] = await pool.query(
              'SELECT mime_type, data, size_bytes, sha256 FROM site_asset_overrides WHERE path = ? LIMIT 1',
              [overrideNorm.path]
            );
            if (rows && rows[0] && rows[0].data) {
              const row = rows[0];
              const rowEtag = '"' + row.sha256 + '"';
              const buf = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data);
              res.writeHead(200, {
                'Content-Type': row.mime_type || overrideNorm.expectedMime,
                'Content-Length': String(buf.length),
                'ETag': rowEtag,
                'Cache-Control': 'public, max-age=300',
                'X-Asset-Override': '1'
              });
              return res.end(req.method === 'HEAD' ? undefined : buf);
            }
            // Row removed externally; drop from index and fall back to Git file
            assetOverrideIndex.delete(overrideNorm.path);
          }
        } catch (err) {
          console.error('[assets] Override serve error for', overrideNorm.path, err && err.message ? err.message : err);
        }
      }
    }
  }

  const resolved = path.resolve(root, '.' + urlPath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    return send(res, 403, 'Forbidden');
  }

  function serveStaticFile(filePath, fileStat) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = types[ext] || 'application/octet-stream';
    const cacheControl = getStaticCacheControl(urlPath, ext);
    const total = fileStat.size;
    const baseHeaders = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': cacheControl
    };

    const rangeHeader = req.headers.range;
    if (rangeHeader && total > 0) {
      const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
      if (!m) {
        res.writeHead(416, Object.assign({}, baseHeaders, { 'Content-Range': 'bytes */' + total }));
        return res.end();
      }
      let start, end;
      if (m[1] === '' && m[2] !== '') {
        const suffix = Number(m[2]);
        if (!Number.isFinite(suffix) || suffix <= 0) {
          res.writeHead(416, Object.assign({}, baseHeaders, { 'Content-Range': 'bytes */' + total }));
          return res.end();
        }
        start = Math.max(0, total - suffix);
        end = total - 1;
      } else {
        start = m[1] === '' ? 0 : Number(m[1]);
        end = m[2] === '' ? total - 1 : Math.min(Number(m[2]), total - 1);
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || end < start) {
        res.writeHead(416, Object.assign({}, baseHeaders, { 'Content-Range': 'bytes */' + total }));
        return res.end();
      }
      const chunkLen = end - start + 1;
      res.writeHead(206, Object.assign({}, baseHeaders, {
        'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
        'Content-Length': String(chunkLen)
      }));
      if (req.method === 'HEAD') return res.end();
      const stream = fs.createReadStream(filePath, { start, end });
      stream.on('error', () => { if (!res.headersSent) send(res, 500, 'Read error'); else res.end(); });
      return stream.pipe(res);
    }

    res.writeHead(200, Object.assign({}, baseHeaders, { 'Content-Length': String(total) }));
    if (req.method === 'HEAD') return res.end();
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => { if (!res.headersSent) send(res, 500, 'Read error'); else res.end(); });
    stream.pipe(res);
  }

  fs.stat(resolved, (err, stat) => {
    if (err) return send(res, 404, 'Not found');

    if (stat.isDirectory()) {
      if (!urlPath.endsWith('/')) {
        res.writeHead(301, { Location: urlPath + '/' });
        return res.end();
      }
      const indexPath = path.join(resolved, 'index.html');
      return fs.stat(indexPath, (idxErr, idxStat) => {
        if (idxErr || !idxStat.isFile()) return send(res, 404, 'Not found');
        serveStaticFile(indexPath, idxStat);
      });
    }

    if (!stat.isFile()) return send(res, 404, 'Not found');
    serveStaticFile(resolved, stat);
  });
});

server.listen(port, () => {
  console.log(`Shanti site on port ${port}`);
  db.initDb()
    .then((ok) => {
      if (!ok) return;
      // Testimonial tables, subject columns and Go live settings (idempotent).
      return catReviews.ensureTables(db.getPool())
        .catch((err) => console.error('[cat testimonials] migration:', err && err.message ? err.message : err))
        .then(() => refreshAssetOverrideIndex(db.getPool()));
    })
    .catch((err) => console.error('[db] startup init error:', err && err.message ? err.message : err));
});
