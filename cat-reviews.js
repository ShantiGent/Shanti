// Cat Routine testimonials: review invites (members via Hub, others via token link) and reviews.
const crypto = require('crypto');

const REVIEW_MAX = 2000;
const NAME_MAX = 120;
const NOTE_MAX = 600;
const reviewInviteLimits = new Map();
const selfSubmitLimits = new Map();
const FEEDBACK_CATEGORIES = {
  'cat-routine': 'Feedback: Cat Routine',
  somatic: 'Feedback: Somatic Tribal ED',
  sundays: 'Feedback: Ecstatic Sundays',
};

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function cleanText(v, max) {
  if (typeof v !== 'string') return '';
  return v
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
    .trim();
}

function cleanName(v) {
  return cleanText(v, NAME_MAX).replace(/\s+/g, ' ');
}

const SUBJECTS = {
  'cat-routine': { key: 'cat-routine', label: 'The Cat Routine', phrase: 'the Cat Routine', about: 'the Cat Routine' },
  somatic: { key: 'somatic', label: 'Somatic Tribal Ecstatic Dance', phrase: 'Somatic Tribal Ecstatic Dance', about: 'Somatic Tribal Ecstatic Dance' },
  sundays: { key: 'sundays', label: 'Ecstatic Sundays', phrase: 'Ecstatic Sundays', about: 'Ecstatic Sundays' },
};
const SUBJECT_KEYS = Object.keys(SUBJECTS);

// Unknown or missing subject means the Cat Routine (the original, only subject).
function normalizeSubject(v, fallback = 'cat-routine') {
  if (v === undefined || v === null || v === '') return fallback;
  const s = String(v).trim().toLowerCase();
  if (s === 'cat' || s === 'cat-routine' || s === 'cat_routine') return 'cat-routine';
  if (s === 'somatic' || s === 'somatic-tribal-ecstatic-dance' || s === 'somatic_tribal_ecstatic_dance') return 'somatic';
  if (s === 'sundays' || s === 'ecstatic-sundays' || s === 'ecstatic_sundays') return 'sundays';
  return null;
}

function subjectOf(row) {
  return normalizeSubject(row && row.subject) || 'cat-routine';
}

async function addColumnIfMissing(pool, table, column, definition) {
  let names = null;
  try {
    const [cols] = await pool.query('SHOW COLUMNS FROM ' + table);
    names = cols.map((c) => String(c.Field || c.field || '').toLowerCase());
  } catch (e) {
    const [cols] = await pool.query('PRAGMA table_info(' + table + ')');
    names = cols.map((c) => String(c.name || '').toLowerCase());
  }
  if (names.includes(column)) return;
  try {
    await pool.query('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' ' + definition);
  } catch (e) {
    // Another process may have added it at the same moment.
    if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e;
  }
}

let tablesReady = null;
function ensureTables(pool) {
  if (!tablesReady) {
    tablesReady = (async () => {
      await pool.query(
        `CREATE TABLE IF NOT EXISTS cat_routine_review_invites (
          id INT AUTO_INCREMENT PRIMARY KEY,
          token VARCHAR(96) NOT NULL UNIQUE,
          email VARCHAR(255) NOT NULL,
          user_id INT NULL,
          display_name VARCHAR(160) DEFAULT '',
          personal_note TEXT NULL,
          invited_by INT NULL,
          status VARCHAR(20) NOT NULL DEFAULT 'pending',
          review_id INT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_crri_user (user_id),
          INDEX idx_crri_email (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      );
      await pool.query(
        `CREATE TABLE IF NOT EXISTS cat_routine_reviews (
          id INT AUTO_INCREMENT PRIMARY KEY,
          invite_id INT NULL,
          author_user_id INT NULL,
          author_email VARCHAR(255) NULL,
          author_name VARCHAR(160) NOT NULL,
          body TEXT NOT NULL,
          hidden TINYINT(1) NOT NULL DEFAULT 0,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_crr_author (author_user_id),
          INDEX idx_crr_email (author_email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      );
      // Subjects: existing rows become Cat Routine reviews/invites.
      await addColumnIfMissing(pool, 'cat_routine_review_invites', 'subject', "VARCHAR(40) NOT NULL DEFAULT 'cat-routine'");
      await addColumnIfMissing(pool, 'cat_routine_reviews', 'subject', "VARCHAR(40) NOT NULL DEFAULT 'cat-routine'");
      await addColumnIfMissing(pool, 'cat_routine_reviews', 'self_submitted', 'TINYINT(1) NOT NULL DEFAULT 0');
      await addColumnIfMissing(pool, 'cat_routine_reviews', 'pending_approval', 'TINYINT(1) NOT NULL DEFAULT 0');
      await addColumnIfMissing(pool, 'cat_routine_reviews', 'submitted_email', 'VARCHAR(255) NULL');
      await pool.query(
        `CREATE TABLE IF NOT EXISTS cat_routine_testimonial_settings (
          subject VARCHAR(40) NOT NULL PRIMARY KEY,
          live TINYINT(1) NOT NULL DEFAULT 0,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
      );
      for (const key of SUBJECT_KEYS) {
        const [have] = await pool.query('SELECT subject FROM cat_routine_testimonial_settings WHERE subject = ? LIMIT 1', [key]);
        if (!have.length) {
          try {
            await pool.query('INSERT INTO cat_routine_testimonial_settings (subject, live) VALUES (?, 0)', [key]);
          } catch (e) {
            if (!/duplicate/i.test(String(e && e.message))) throw e;
          }
        }
      }
    })().catch((e) => { tablesReady = null; throw e; });
  }
  return tablesReady;
}

function isChris(user, isAdminUser) {
  return Boolean(user && isAdminUser(user) && String(user.email || '').trim().toLowerCase() === 'christophemeert@yahoo.com');
}

function noteBlock(note) {
  if (!note) return '';
  return '<div style="margin:16px 0 0;padding:12px 16px;background:#fffaf3;border-left:3px solid #d97724;border-radius:0 10px 10px 0;font-family:Georgia,serif;font-style:italic;color:#4f1c4a;">&ldquo;' + escHtml(note).replace(/\n/g, '<br>') + '&rdquo;</div>';
}

function emailShell(o) {
  const S = 'https://www.shanti.gent';
  const href = escHtml(o.buttonUrl);
  const circles = [
    ['somatic-logo-wreath.png', 'Somatic Tribal Ecstatic Dance'],
    ['circle-ecstatic-sundays.png', 'Ecstatic Sundays'],
    ['circle-waves-of-music.png', 'Waves of Music'],
    ['circle-opendex.png', 'Opendex'],
    ['circle-amara-village.png', 'Amara Village'],
  ];
  const cs = circles.map(([file, alt]) =>
    '<td style="padding:0 5px;"><a href="' + href + '"><img src="' + S + '/carousel-assets/' + file + '" alt="' + escHtml(alt) +
    '" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:1px solid #dfc8b0;"></a></td>'
  ).join('');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + escHtml(o.title) + '</title>' +
    '<style>@media only screen and (max-width:480px){.review-email-content{padding-left:20px!important;padding-right:20px!important;}}</style></head>' +
    '<body style="margin:0;padding:0;background:#f5ede2;font-family:Helvetica,Arial,sans-serif;">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f5ede2;padding:24px 12px;"><tr><td align="center">' +
    '<table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background:#fff;border-radius:20px;overflow:hidden;border:1px solid #e7d8c5;">' +
    '<tr><td style="background:#fbf5ec;padding:20px 24px 16px;text-align:center;border-bottom:1px solid #ecdcc8;">' +
    '<a href="' + href + '" style="text-decoration:none;font-family:Georgia,\'Times New Roman\',serif;line-height:1;"><span style="font-size:28px;color:#2b1e17;">Shanti</span><span style="font-size:20px;color:#9b4509;">.gent</span><span style="font-family:Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:.12em;color:#6f5a4b;margin-left:5px;">&nbsp;VZW</span></a>' +
    '<table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center" style="margin:12px auto 0;"><tr>' + cs + '</tr></table></td></tr>' +
    '<tr><td class="review-email-content" style="padding:28px 30px 22px;font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.62;color:#4a3b33;">' +
    '<p style="margin:0 0 18px;font-family:Georgia,\'Times New Roman\',serif;font-size:22px;line-height:1.3;color:#3d193a;">' + escHtml(o.title) + '</p>' +
    o.introHtml + (o.noteHtml || '') +
    '<div style="text-align:center;margin:26px 0 8px;"><a href="' + href + '" style="display:inline-block;padding:13px 30px;border-radius:999px;background-color:#c86419;color:#ffffff;font-family:Helvetica,Arial,sans-serif;font-size:15px;font-weight:700;text-decoration:none;">' + escHtml(o.buttonLabel) + '</a></div>' +
    (o.footHtml || '') +
    '<p style="margin:24px 0 0;font-size:15px;line-height:1.6;color:#4a3b33;">With warmth &amp; gratitude,<br>Chris<br><a href="' + href + '" style="color:#9b4509;text-decoration:none;">Shanti.gent</a></p></td></tr>' +
    '<tr><td style="background:#f7f1e8;padding:16px 20px 20px;text-align:center;border-top:1px solid #eadcc9;font-family:Helvetica,Arial,sans-serif;font-size:11.5px;line-height:1.7;color:#6b6b6b;">' +
    '<div>shanti.gent vzw &middot; Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent</div>' +
    '<div>KBO 1046.483.609 &middot; RPR Gent, afdeling Gent &middot; <a href="' + href + '" style="color:#6b6b6b;">Privacy Policy</a></div>' +
    '<div style="margin-top:6px;"><a href="' + href + '" style="color:#9b4509;text-decoration:none;">YOGA.gent</a> &middot; <a href="' + href + '" style="color:#9b4509;text-decoration:none;">Shanti.gent</a></div>' +
    '</td></tr></table></td></tr></table></body></html>';
}

function reviewTextFooter() {
  return '\n\nWith warmth & gratitude,\nChris\nShanti.gent\n\n' +
    'shanti.gent vzw · Sint-Jacobsnieuwstraat 21 bus 001, 9000 Gent\n' +
    'KBO 1046.483.609 · RPR Gent, afdeling Gent';
}

async function sendMail({ to, subject, html, text }) {
  const capture = process.env.SHANTI_MAIL_CAPTURE;
  const mail = { from: 'Shanti.gent <invites@shanti.gent>', to, subject, html, text };
  if (capture) {
    require('fs').appendFileSync(capture, JSON.stringify({ at: new Date().toISOString(), kind: 'review', mail }) + '\n');
    return;
  }
  let nodemailer = null;
  try { nodemailer = require('nodemailer'); } catch { nodemailer = null; }
  if (!nodemailer || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    const err = new Error('Email sending is not configured on this server yet.');
    err.status = 503;
    throw err;
  }
  const portNum = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: portNum,
    secure: portNum === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  await transporter.sendMail(mail);
}

function siteBase() {
  return (process.env.SITE_URL || 'https://www.shanti.gent').replace(/\/+$/, '');
}

async function findUserByEmail(pool, email) {
  const [rows] = await pool.query('SELECT id, email, name, display_name FROM users WHERE LOWER(email) = ? LIMIT 1', [email]);
  return rows[0] || null;
}

async function upsertInvite(pool, { email, user, note, invitedBy, subject = 'cat-routine' }) {
  const token = crypto.randomBytes(24).toString('hex');
  const displayName = user ? (user.display_name || user.name || '') : '';
  const [existing] = await pool.query(
    "SELECT id FROM cat_routine_review_invites WHERE LOWER(email) = ? AND COALESCE(subject, 'cat-routine') = ? AND status IN ('pending', 'submitted', 'dismissed') ORDER BY id DESC LIMIT 1",
    [email, subject]
  );
  if (existing.length) {
    await pool.query(
      "UPDATE cat_routine_review_invites SET token = ?, user_id = ?, display_name = ?, personal_note = ?, invited_by = ?, status = IF(review_id IS NULL, 'pending', status) WHERE id = ?",
      [token, user ? user.id : null, displayName, note || null, invitedBy, existing[0].id]
    );
    return { id: existing[0].id, token };
  }
  const [res] = await pool.query(
    'INSERT INTO cat_routine_review_invites (token, email, user_id, display_name, personal_note, invited_by, status, subject) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [token, email, user ? user.id : null, displayName, note || null, invitedBy, 'pending', subject]
  );
  return { id: res.insertId, token };
}

function mailSubject(subject) {
  return 'Would you write a review of ' + SUBJECTS[subject].about + '?';
}

async function sendMemberInvite({ email, user, token, note, subject = 'cat-routine' }) {
  const SUBJECT = mailSubject(subject);
  const about = SUBJECTS[subject].label;
  const url = token ? siteBase() + '/cat-routine/review/?token=' + encodeURIComponent(token) : siteBase() + '/profile/?me=1';
  const first = user && (user.display_name || user.name) ? String(user.display_name || user.name).trim().split(/\s+/)[0] : '';
  const hello = first ? 'Hi ' + first + ',' : 'Hi,';
  const html = emailShell({
    title: SUBJECT,
    introHtml: '<p style="margin:0;">' + escHtml(hello) + '</p><p style="margin:12px 0 0;">Chris would love to hear about your experience with <strong>' + escHtml(about) + '</strong>. You can write a short review with the link below. If you would prefer to share a private suggestion, you can do so under Suggestions in your personal Hub.</p>',
    noteHtml: noteBlock(note),
    buttonLabel: 'Write a review',
    buttonUrl: url,
  });
  const text = hello + '\n\nChris would love to hear about your experience with ' + about + '. You can write a short review here:\n' + url + '\nIf you would prefer to share a private suggestion, you can do so under Suggestions in your personal Hub.\n' + (note ? '\n' + note + '\n' : '') + reviewTextFooter();
  await sendMail({ to: email, subject: SUBJECT, html, text });
}

async function sendEmailInvite({ email, token, note, subject = 'cat-routine' }) {
  const SUBJECT = mailSubject(subject);
  const about = SUBJECTS[subject].label;
  const url = siteBase() + '/cat-routine/review/?token=' + encodeURIComponent(token);
  const html = emailShell({
    title: SUBJECT,
    introHtml: '<p style="margin:0;">Hi,</p><p style="margin:12px 0 0;">Chris would love to hear what you think of <strong>' + escHtml(about) + '</strong>. You can write a short review with the link below, without creating an account.</p>',
    noteHtml: noteBlock(note),
    buttonLabel: 'Write a review',
    buttonUrl: url,
    footHtml: '<p style="margin:18px 0 0;font-size:13px;color:#7a6652;text-align:center;">This personal link lets you write and later edit your review.</p>',
  });
  const text = 'Hi,\n\nChris would love to hear what you think of ' + about + '. You can write a short review here, without creating an account:\n' + url + '\n' + (note ? '\n' + note + '\n' : '') + reviewTextFooter();
  await sendMail({ to: email, subject: SUBJECT, html, text });
}

async function authorInfo(pool, userId) {
  if (!userId) return null;
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.display_name, u.name, u.avatar_url,
              (SELECT tp.slug FROM team_profiles tp WHERE tp.user_id = u.id OR (tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)) ORDER BY tp.slug LIMIT 1) AS slug,
              (SELECT (tp.photo_blob IS NOT NULL AND OCTET_LENGTH(tp.photo_blob) > 0) FROM team_profiles tp WHERE tp.user_id = u.id OR (tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)) ORDER BY tp.slug LIMIT 1) AS has_blob,
              (SELECT tp.photo_url FROM team_profiles tp WHERE tp.user_id = u.id OR (tp.email IS NOT NULL AND LOWER(tp.email) = LOWER(u.email)) ORDER BY tp.slug LIMIT 1) AS photo_url
       FROM users u WHERE u.id = ? LIMIT 1`,
      [userId]
    );
    return rows[0] || null;
  } catch (e) {
    const [rows] = await pool.query('SELECT id, display_name, name, avatar_url FROM users WHERE id = ? LIMIT 1', [userId]);
    return rows[0] || null;
  }
}

async function liveSettings(pool) {
  await ensureTables(pool);
  const out = { 'cat-routine': false, somatic: false, sundays: false };
  const [rows] = await pool.query('SELECT subject, live FROM cat_routine_testimonial_settings');
  for (const r of rows) {
    const key = normalizeSubject(r.subject, null);
    if (key) out[key] = Boolean(Number(r.live));
  }
  return out;
}

async function isLive(pool, subject) {
  const live = await liveSettings(pool);
  return Boolean(live[subject]);
}

// Number of publicly visible reviews of a subject; 0 while that subject is not live.
async function publishedCount(pool, subject = 'cat-routine') {
  await ensureTables(pool);
  if (!(await isLive(pool, subject))) return 0;
  const [rows] = await pool.query(
    "SELECT COUNT(*) AS c FROM cat_routine_reviews WHERE hidden = 0 AND pending_approval = 0 AND COALESCE(subject, 'cat-routine') = ?",
    [subject]
  );
  return Number(rows[0] && rows[0].c || 0);
}

async function inviterInfo(pool, invitedBy) {
  const fallback = { name: 'Chris', url: '/profile/?u=chris' };
  if (!invitedBy) return fallback;
  const info = await authorInfo(pool, invitedBy);
  if (!info) return fallback;
  const name = cleanName(info.display_name || info.name) || 'Chris';
  const slug = info.slug || '';
  return { name, url: slug ? '/profile/?u=' + encodeURIComponent(slug) : (name === 'Chris' ? fallback.url : '') };
}

async function ownReviews(pool, user) {
  const [rows] = await pool.query(
    'SELECT id, author_name, body, hidden, subject, self_submitted, pending_approval FROM cat_routine_reviews WHERE author_user_id = ? OR (author_user_id IS NULL AND author_email IS NOT NULL AND LOWER(author_email) = ?) ORDER BY created_at DESC, id DESC',
    [user.id, String(user.email || '').toLowerCase()]
  );
  return rows;
}

async function memberInvites(pool, user) {
  const email = String(user.email || '').trim().toLowerCase();
  const [rows] = await pool.query(
    "SELECT id, personal_note, status, review_id, subject, invited_by FROM cat_routine_review_invites WHERE (user_id = ? OR (? <> '' AND LOWER(email) = ?)) AND review_id IS NULL AND status IN ('pending', 'dismissed') ORDER BY id DESC",
    [user.id, email, email]
  );
  return rows;
}

const memberWrites = new Map();

async function saveOwnReview(pool, user, b) {
  const body = cleanText(b && b.body, REVIEW_MAX);
  if (body.length < 2) throw Object.assign(new Error('Please write a few words.'), { status: 400 });
  const email = String(user.email || '').toLowerCase();
  const own = await ownReviews(pool, user);
  let review = null;
  if (b && b.id !== undefined && b.id !== null) {
    review = own.find((r) => Number(r.id) === Number(b.id)) || null;
    if (!review) throw Object.assign(new Error('Only the author can edit this review.'), { status: 403 });
    const self = Boolean(Number(review.self_submitted));
    if (self) await pool.query('UPDATE cat_routine_reviews SET body = ?, author_user_id = ?, hidden = 1, pending_approval = 1 WHERE id = ?', [body, user.id, review.id]);
    else await pool.query('UPDATE cat_routine_reviews SET body = ?, author_user_id = ? WHERE id = ?', [body, user.id, review.id]);
    return { ok: true, updated: true, id: review.id, subject: subjectOf(review), hidden: self || Boolean(review.hidden) };
  }
  const subject = normalizeSubject(b && b.subject);
  if (!subject) throw Object.assign(new Error('Unknown review subject.'), { status: 400 });
  const existing = own.filter((r) => subjectOf(r) === subject && !Number(r.self_submitted));
  // A repeated first submission edits the existing review of that subject instead of duplicating it.
  if (existing.length) {
    review = existing[0];
    await pool.query('UPDATE cat_routine_reviews SET body = ?, author_user_id = ? WHERE id = ?', [body, user.id, review.id]);
    return { ok: true, updated: true, id: review.id, subject, hidden: Boolean(review.hidden) };
  }
  const invites = (await memberInvites(pool, user)).filter((i) => subjectOf(i) === subject);
  const invite = invites[0] || null;
  if (!invite) {
    throw Object.assign(new Error('Only members invited by Chris can write a review of ' + SUBJECTS[subject].phrase + '.'), { status: 403 });
  }
  const name = cleanName(user.display_name || user.name) || 'Tribe member';
  const [ins] = await pool.query(
    'INSERT INTO cat_routine_reviews (invite_id, author_user_id, author_email, author_name, body, subject) VALUES (?, ?, ?, ?, ?, ?)',
    [invite.id, user.id, email || null, name, body, subject]
  );
  if (invite) {
    await pool.query("UPDATE cat_routine_review_invites SET status = 'submitted', review_id = ?, user_id = ? WHERE id = ?", [ins.insertId, user.id, invite.id]);
  }
  return { ok: true, id: ins.insertId, hidden: false };
}

let feedbackReady = null;
function ensureFeedbackColumns(pool) {
  if (!feedbackReady) {
    feedbackReady = addColumnIfMissing(pool, 'contact_messages', 'sender_user_id', 'INT NULL')
      .then(async () => {
        // Link the private Cat Routine feedback restored for this member on 29 December 2026.
        const [rows] = await pool.query(
          "SELECT m.id, m.message FROM contact_messages m JOIN users u ON u.id = ? WHERE m.id = ? AND m.sender_user_id IS NULL AND m.category = 'Feedback: Cat Routine' AND LOWER(m.sender_email) = LOWER(u.email)",
          [5, 1]
        );
        for (const row of rows) {
          if (crypto.createHash('sha256').update(String(row.message), 'utf8').digest('hex') === 'fc7e4bb27f5944013bb42e4238acc0c3e26ac84e5ead05aa9f8f8690e5bc6783') {
            await pool.query('UPDATE contact_messages SET sender_user_id = ? WHERE id = ? AND sender_user_id IS NULL', [5, row.id]);
          }
        }
      })
      .catch((e) => { feedbackReady = null; throw e; });
  }
  return feedbackReady;
}

function feedbackBody(row, subject) {
  const prefix = '[' + SUBJECTS[subject].label + ']\n';
  const message = String(row.message || '');
  return message.startsWith(prefix) ? message.slice(prefix.length) : message;
}

const TESTIMONIAL_CATEGORIES = {
  'cat-routine': 'Testimonial: Cat Routine',
  somatic: 'Testimonial: Somatic Tribal ED',
  sundays: 'Testimonial: Ecstatic Sundays',
};

let testimonialInboxQueue = Promise.resolve();
function syncTestimonialInbox(pool) {
  const run = testimonialInboxQueue.catch(() => {}).then(async () => {
    await ensureTables(pool);
    await ensureFeedbackColumns(pool);
    await addColumnIfMissing(pool, 'contact_messages', 'testimonial_id', 'INT NULL');
    await addColumnIfMissing(pool, 'cat_routine_reviews', 'inbox_notified', 'TINYINT(1) NOT NULL DEFAULT 0');
    const [reviews] = await pool.query(
      'SELECT id, author_user_id, author_email, submitted_email, author_name, body, subject, UNIX_TIMESTAMP(created_at) AS created_epoch FROM cat_routine_reviews WHERE self_submitted = 1 AND inbox_notified = 0 ORDER BY id'
    );
    for (const r of reviews) {
      const subject = subjectOf(r);
      const email = String(r.submitted_email || r.author_email || '');
      const [existing] = await pool.query('SELECT id FROM contact_messages WHERE testimonial_id = ? LIMIT 1', [r.id]);
      if (!existing.length) {
        const category = TESTIMONIAL_CATEGORIES[subject];
        const message = '[' + SUBJECTS[subject].label + ']\n' + r.body;
        const epoch = Number(r.created_epoch);
        if (epoch) {
          await pool.query(
            'INSERT INTO contact_messages (category, sender_name, sender_email, message, sender_user_id, testimonial_id, created_at) VALUES (?, ?, ?, ?, ?, ?, FROM_UNIXTIME(?))',
            [category, r.author_name, email, message, r.author_user_id || null, r.id, epoch]
          );
        } else {
          await pool.query(
            'INSERT INTO contact_messages (category, sender_name, sender_email, message, sender_user_id, testimonial_id) VALUES (?, ?, ?, ?, ?, ?)',
            [category, r.author_name, email, message, r.author_user_id || null, r.id]
          );
        }
      }
      await pool.query('UPDATE cat_routine_reviews SET inbox_notified = 1 WHERE id = ?', [r.id]);
    }
  });
  testimonialInboxQueue = run;
  return run;
}

async function handle(ctx) {
  const { req, res, pathname, db, sendJson, readJsonBody, getSessionUser, isAdminUser } = ctx;
  if (!pathname.startsWith('/api/cat-routine/review') && pathname !== '/api/cat-routine/testimonial-settings') return false;
  const method = req.method || 'GET';
  const pool = db.getPool();
  if (!pool) { sendJson(res, 503, { ok: false, error: 'Database is not connected yet.' }); return true; }
  await ensureTables(pool);
  const sess = await getSessionUser(req);
  const user = sess ? sess.user : null;
  const chris = isChris(user, isAdminUser);

  if (pathname === '/api/cat-routine/reviews-count' && (method === 'GET' || method === 'HEAD')) {
    const subject = normalizeSubject(new URL(req.url, 'http://x').searchParams.get('subject'));
    if (!subject) { sendJson(res, 400, { ok: false, error: 'Unknown review subject.' }); return true; }
    const live = await isLive(pool, subject);
    const count = await publishedCount(pool, subject);
    sendJson(res, 200, { ok: true, subject, live, count }, {
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    return true;
  }

  if (pathname === '/api/cat-routine/review-mine' && method === 'GET') {
    const live = await liveSettings(pool);
    const count = await publishedCount(pool, 'cat-routine');
    if (!user) {
      sendJson(res, 200, { ok: true, signed_in: false, count, live }, { 'Cache-Control': 'no-store' });
      return true;
    }
    const reviews = await ownReviews(pool, user);
    const reviewed = new Set(reviews.map(subjectOf));
    const requests = [];
    for (const key of SUBJECT_KEYS) {
      if (reviewed.has(key)) continue;
      const inv = (await memberInvites(pool, user)).find((i) => subjectOf(i) === key);
      if (!inv) continue;
      requests.push({
        id: inv.id,
        subject: key,
        subject_label: SUBJECTS[key].label,
        subject_phrase: SUBJECTS[key].phrase,
        note: inv.personal_note || '',
        inviter: await inviterInfo(pool, inv.invited_by),
      });
    }
    sendJson(res, 200, {
      ok: true,
      signed_in: true,
      admin: chris,
      can_review: requests.length > 0,
      count,
      live,
      name: cleanName(user.display_name || user.name) || 'Tribe member',
      reviews: reviews.map((r) => ({ id: r.id, subject: subjectOf(r), author_name: r.author_name, body: r.body, hidden: Boolean(r.hidden), pending_approval: Boolean(Number(r.pending_approval)) })),
      requests,
      request: requests[0] ? { id: requests[0].id, note: requests[0].note } : null
    }, { 'Cache-Control': 'no-store' });
    return true;
  }

  if (pathname === '/api/cat-routine/review-mine' && method === 'POST') {
    if (!user) { sendJson(res, 401, { ok: false, error: 'Please sign in first.' }); return true; }
    const b = await readJsonBody(req, 16384).catch(() => ({}));
    const key = String(user.id);
    const previous = memberWrites.get(key) || Promise.resolve();
    const current = previous.catch(() => {}).then(() => saveOwnReview(pool, user, b));
    memberWrites.set(key, current);
    try {
      const result = await current;
      result.count = await publishedCount(pool);
      sendJson(res, 200, result);
    } catch (e) {
      if (!e.status) throw e;
      sendJson(res, e.status, { ok: false, error: e.message });
    } finally {
      if (memberWrites.get(key) === current) memberWrites.delete(key);
    }
    return true;
  }

  if (pathname === '/api/cat-routine/review-submit') {
    if (method !== 'POST') {
      res.writeHead(405, { Allow: 'POST' });
      res.end();
      return true;
    }
    const done = (status, payload) => { sendJson(res, status, payload, { 'Cache-Control': 'no-store' }); return true; };
    const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (type !== 'application/json') return done(415, { ok: false, error: 'Please send JSON.' });
    if (String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') {
      return done(403, { ok: false, error: 'Please use the Shanti website to send this.' });
    }
    let b;
    try {
      b = await readJsonBody(req, 16384);
    } catch (e) {
      return done(e && e.status === 413 ? 413 : 400, { ok: false, error: 'Invalid request.' });
    }
    if (!b || typeof b !== 'object' || Array.isArray(b)) return done(400, { ok: false, error: 'Invalid request.' });
    if (String(b.website || '').trim()) return done(200, { ok: true });

    const kind = b.kind;
    if (kind !== 'feedback' && kind !== 'testimonial') return done(400, { ok: false, error: 'Choose a suggestion or a review.' });
    const subject = typeof b.subject === 'string' ? normalizeSubject(b.subject, null) : null;
    if (!subject || !Object.prototype.hasOwnProperty.call(FEEDBACK_CATEGORIES, subject)) {
      return done(400, { ok: false, error: 'Unknown subject.' });
    }
    const max = kind === 'testimonial' ? REVIEW_MAX : 3000;
    if (typeof b.body === 'string' && b.body.trim().length > max) {
      return done(400, { ok: false, error: 'Please keep your message to ' + max + ' characters.' });
    }
    const body = cleanText(b.body, max);
    if (body.length < 2) return done(400, { ok: false, error: 'Please write a few words.' });
    const name = user ? (cleanName(b.name) || cleanName(user.display_name || user.name) || 'Tribe member') : cleanName(b.name);
    if (!name) return done(400, { ok: false, error: 'Please enter your name.' });
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : (user ? String(user.email || '').toLowerCase() : '');
    if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      return done(400, { ok: false, error: 'Please check your email address, or leave it empty.' });
    }

    const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    const ip = xf || (req.socket && req.socket.remoteAddress) || 'unknown';
    const now = Date.now();
    const hits = (selfSubmitLimits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
    if (hits.length >= 8) return done(429, { ok: false, error: 'Thank you for all your messages. Please try again a little later.' });
    hits.push(now);
    selfSubmitLimits.set(ip, hits);
    if (selfSubmitLimits.size > 5000) {
      for (const [k, v] of selfSubmitLimits) if (!v.some((t) => now - t < 10 * 60 * 1000)) selfSubmitLimits.delete(k);
    }

    if (kind === 'feedback') {
      await ensureFeedbackColumns(pool);
      await pool.query(
        'INSERT INTO contact_messages (category, sender_name, sender_email, message, sender_user_id) VALUES (?, ?, ?, ?, ?)',
        [FEEDBACK_CATEGORIES[subject], name, email, '[' + SUBJECTS[subject].label + ']\n' + body, user ? user.id : null]
      );
      return done(201, { ok: true, kind: 'feedback' });
    }
    await pool.query(
      'INSERT INTO cat_routine_reviews (invite_id, author_user_id, author_email, author_name, body, subject, hidden, self_submitted, pending_approval, submitted_email) VALUES (NULL, ?, ?, ?, ?, ?, 1, 1, 1, ?)',
      [user ? user.id : null, user ? (String(user.email || '').toLowerCase() || null) : null, name, body, subject, email || null]
    );
    try {
      await syncTestimonialInbox(pool);
    } catch (e) {
      // The testimonial is saved; the inbox retries this notification when it is next opened.
      console.error('[testimonial inbox]', e && e.message ? e.message : e);
    }
    return done(201, { ok: true, kind: 'testimonial', pending: true });
  }

  const ownFeedbackMatch = pathname.match(/^\/api\/cat-routine\/review-feedback(?:\/(\d+))?$/);
  if (ownFeedbackMatch) {
    const done = (status, payload) => { sendJson(res, status, payload, { 'Cache-Control': 'no-store' }); return true; };
    if (!user) return done(401, { ok: false, error: 'Please sign in first.' });
    await ensureFeedbackColumns(pool);
    const categories = Object.values(FEEDBACK_CATEGORIES);
    const categoryMarks = categories.map(() => '?').join(', ');
    const subjectFor = (category) => Object.keys(FEEDBACK_CATEGORIES).find((k) => FEEDBACK_CATEGORIES[k] === category);

    if (!ownFeedbackMatch[1] && method === 'GET') {
      const [rows] = await pool.query(
        'SELECT id, category, message, created_at, updated_at, UNIX_TIMESTAMP(created_at) AS created_epoch, UNIX_TIMESTAMP(updated_at) AS updated_epoch FROM contact_messages WHERE sender_user_id = ? AND category IN (' + categoryMarks + ') ORDER BY created_at DESC, id DESC',
        [user.id, ...categories]
      );
      return done(200, {
        ok: true,
        feedback: rows.map((r) => {
          const subject = subjectFor(r.category);
          return { id: r.id, subject, subject_label: SUBJECTS[subject].label, body: feedbackBody(r, subject), created_at: r.created_epoch != null ? new Date(Number(r.created_epoch) * 1000).toISOString() : r.created_at, updated_at: r.updated_epoch != null ? new Date(Number(r.updated_epoch) * 1000).toISOString() : r.updated_at };
        })
      });
    }

    if (ownFeedbackMatch[1] && method === 'PATCH') {
      const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (type !== 'application/json') return done(415, { ok: false, error: 'Please send JSON.' });
      if (String(req.headers['sec-fetch-site'] || '').toLowerCase() === 'cross-site') return done(403, { ok: false, error: 'Invalid request.' });
      let b;
      try { b = await readJsonBody(req, 16384); }
      catch (e) { return done(e && e.status === 413 ? 413 : 400, { ok: false, error: 'Invalid request.' }); }
      if (!b || typeof b !== 'object' || typeof b.body !== 'string') return done(400, { ok: false, error: 'Invalid request.' });
      if (b.body.trim().length < 2) return done(400, { ok: false, error: 'Please write a few words.' });
      if (b.body.trim().length > 3000) return done(400, { ok: false, error: 'Please keep your message to 3000 characters.' });
      const id = Number(ownFeedbackMatch[1]);
      const [rows] = await pool.query(
        'SELECT id, category, message FROM contact_messages WHERE id = ? AND sender_user_id = ? AND category IN (' + categoryMarks + ') LIMIT 1',
        [id, user.id, ...categories]
      );
      if (!rows.length) return done(404, { ok: false, error: 'Suggestion not found.' });
      const row = rows[0];
      const subject = subjectFor(row.category);
      const previous = feedbackBody(row, subject);
      if (b.expected_body !== previous) return done(409, { ok: false, error: 'This suggestion has changed. Please reload and try again.' });
      const body = b.body.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
      if (body.length < 2) return done(400, { ok: false, error: 'Please write a few words.' });
      if (body !== previous) {
        const [updated] = await pool.query(
          "UPDATE contact_messages SET message = ?, status = 'new' WHERE id = ? AND sender_user_id = ? AND message = ?",
          ['[' + SUBJECTS[subject].label + ']\n' + body, id, user.id, row.message]
        );
        if (!updated.affectedRows) return done(409, { ok: false, error: 'This suggestion has changed. Please reload and try again.' });
      }
      return done(200, { ok: true, body });
    }
    res.writeHead(405, { Allow: ownFeedbackMatch[1] ? 'PATCH' : 'GET' });
    res.end();
    return true;
  }

  if (pathname === '/api/cat-routine/reviews' && method === 'GET') {
    const params = new URL(req.url, 'http://x').searchParams;
    const wanted = String(params.get('subject') || 'cat-routine').trim().toLowerCase();
    const all = wanted === 'all';
    if (all && !chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
    const subject = all ? null : normalizeSubject(wanted, null);
    if (!all && !subject) { sendJson(res, 400, { ok: false, error: 'Unknown review subject.' }); return true; }
    const live = await liveSettings(pool);
    const cols = 'id, author_user_id, author_email, author_name, body, hidden, subject, created_at, updated_at, self_submitted, pending_approval' + (chris ? ', submitted_email' : '');
    let [rows] = await pool.query('SELECT ' + cols + ' FROM cat_routine_reviews ORDER BY created_at DESC, id DESC LIMIT 500');
    const isOwn = (r) => Boolean(user && ((r.author_user_id && Number(r.author_user_id) === Number(user.id)) || (!r.author_user_id && r.author_email && String(user.email || '') && String(r.author_email).toLowerCase() === String(user.email).toLowerCase())));
    // The Cat Routine Testimonials page is also where authors edit, so it includes their own reviews of every subject.
    if (!all) rows = rows.filter((r) => subjectOf(r) === subject || (subject === 'cat-routine' && isOwn(r)));
    // Public visitors only see visible reviews of a subject that Chris has switched live.
    // Authors always see their own reviews, even hidden or not live yet.
    if (!chris) rows = rows.filter((r) => (live[subjectOf(r)] && !Number(r.hidden) && !Number(r.pending_approval)) || isOwn(r));
    const mine = rows.filter(isOwn);
    const mineIds = new Set(mine.map((r) => Number(r.id)));
    const out = [];
    for (const r of rows) {
      const info = await authorInfo(pool, r.author_user_id);
      let avatar = '';
      let slug = '';
      if (info) {
        slug = info.slug || '';
        if (info.has_blob && slug) avatar = '/api/profiles/' + encodeURIComponent(slug) + '/photo';
        else if (info.photo_url) avatar = info.photo_url;
        else if (info.avatar_url) avatar = info.avatar_url;
      }
      out.push({
        id: r.id,
        author_name: r.author_name,
        body: r.body,
        created_at: r.created_at,
        updated_at: r.updated_at,
        avatar,
        profile_slug: slug,
        is_member: Boolean(r.author_user_id),
        hidden: Boolean(r.hidden) || Boolean(Number(r.pending_approval)),
        self_submitted: Boolean(Number(r.self_submitted)),
        pending_approval: Boolean(Number(r.pending_approval)),
        ...(chris && Number(r.self_submitted) ? { submitted_email: r.submitted_email || '' } : {}),
        subject: subjectOf(r),
        subject_label: SUBJECTS[subjectOf(r)].label,
        can_edit: mineIds.has(Number(r.id)),
      });
    }
    const pending = user ? (await memberInvites(pool, user)).filter((i) => !mine.some((r) => subjectOf(r) === subjectOf(i))) : [];
    const canReview = Boolean(pending.length);
    sendJson(res, 200, { ok: true, subject: all ? 'all' : subject, live, reviews: out, viewer: { signed_in: Boolean(user), admin: chris, can_review: canReview } }, user ? { 'Cache-Control': 'no-store' } : { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
    return true;
  }

  const reviewMatch = pathname.match(/^\/api\/cat-routine\/reviews\/(\d+)$/);
  if (reviewMatch && (method === 'PATCH' || method === 'DELETE')) {
    const id = Number(reviewMatch[1]);
    const [rows] = await pool.query('SELECT * FROM cat_routine_reviews WHERE id = ? LIMIT 1', [id]);
    if (!rows.length) { sendJson(res, 404, { ok: false, error: 'Review not found.' }); return true; }
    const review = rows[0];
    if (method === 'DELETE') {
      if (!chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
      await pool.query('DELETE FROM cat_routine_reviews WHERE id = ?', [id]);
      await pool.query("UPDATE cat_routine_review_invites SET review_id = NULL, status = 'pending' WHERE review_id = ?", [id]);
      sendJson(res, 200, { ok: true });
      return true;
    }
    const b = await readJsonBody(req, 16384).catch(() => ({}));
    if (b && typeof b.body === 'string') {
      const owns = user && ((review.author_user_id && Number(review.author_user_id) === Number(user.id)) || (!review.author_user_id && review.author_email && String(review.author_email).toLowerCase() === String(user.email || '').toLowerCase()));
      if (!owns) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Only the author can edit this review.' }); return true; }
      const body = cleanText(b.body, REVIEW_MAX);
      if (body.length < 2) { sendJson(res, 400, { ok: false, error: 'Please write a few words.' }); return true; }
      if (Number(review.self_submitted)) {
        await pool.query('UPDATE cat_routine_reviews SET body = ?, hidden = 1, pending_approval = 1 WHERE id = ?', [body, id]);
      } else {
        await pool.query('UPDATE cat_routine_reviews SET body = ? WHERE id = ?', [body, id]);
      }
    }
    if (b && b.hidden !== undefined) {
      if (!chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
      if (Number(review.pending_approval) && !b.hidden) {
        if (typeof b.body === 'string' || (b.expected_body !== undefined && b.expected_body !== review.body) ||
            (b.expected_name !== undefined && b.expected_name !== review.author_name)) {
          sendJson(res, 409, { ok: false, error: 'This review has changed. Please reload and check it again.' });
          return true;
        }
        const [approved] = await pool.query(
          'UPDATE cat_routine_reviews SET hidden = 0, pending_approval = 0 WHERE id = ? AND body = ? AND author_name = ?',
          [id, review.body, review.author_name]
        );
        if (!approved.affectedRows) {
          sendJson(res, 409, { ok: false, error: 'This review has changed. Please reload and check it again.' });
          return true;
        }
      } else {
        await pool.query('UPDATE cat_routine_reviews SET hidden = ? WHERE id = ?' + (b.hidden ? '' : ' AND pending_approval = 0'), [b.hidden ? 1 : 0, id]);
      }
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/cat-routine/testimonial-settings' && (method === 'GET' || method === 'HEAD')) {
    sendJson(res, 200, { ok: true, live: await liveSettings(pool), admin: chris }, {
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    return true;
  }

  if (pathname === '/api/cat-routine/testimonial-settings' && (method === 'POST' || method === 'PATCH')) {
    if (!chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
    const b = await readJsonBody(req, 4096).catch(() => ({}));
    const subject = normalizeSubject(b && b.subject, null);
    if (!subject || typeof (b && b.live) !== 'boolean') { sendJson(res, 400, { ok: false, error: 'Choose a subject and whether it is live.' }); return true; }
    const [have] = await pool.query('SELECT subject FROM cat_routine_testimonial_settings WHERE subject = ? LIMIT 1', [subject]);
    if (have.length) await pool.query('UPDATE cat_routine_testimonial_settings SET live = ? WHERE subject = ?', [b.live ? 1 : 0, subject]);
    else await pool.query('INSERT INTO cat_routine_testimonial_settings (subject, live) VALUES (?, ?)', [subject, b.live ? 1 : 0]);
    sendJson(res, 200, { ok: true, live: await liveSettings(pool) });
    return true;
  }

  if (pathname === '/api/cat-routine/review-members' && method === 'GET') {
    if (!chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
    const q = String(new URL(req.url, 'http://x').searchParams.get('q') || '').trim().slice(0, 80);
    const like = '%' + q.replace(/[%_]/g, '') + '%';
    const [rows] = await pool.query(
      "SELECT id, email, name, display_name FROM users WHERE (? = '' OR display_name LIKE ? OR name LIKE ? OR email LIKE ?) ORDER BY display_name ASC, name ASC LIMIT 12",
      [q, like, like, like]
    );
    sendJson(res, 200, { ok: true, members: rows.map((r) => ({ id: r.id, name: r.display_name || r.name || r.email, email: r.email })) }, { 'Cache-Control': 'no-store' });
    return true;
  }

  if (pathname === '/api/cat-routine/review-invites' && method === 'GET') {
    if (!chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
    const [rows] = await pool.query('SELECT id, email, user_id, display_name, status, review_id, subject, created_at FROM cat_routine_review_invites ORDER BY id DESC LIMIT 200');
    sendJson(res, 200, { ok: true, invites: rows.map((r) => Object.assign({}, r, { subject: subjectOf(r) })), live: await liveSettings(pool) }, { 'Cache-Control': 'no-store' });
    return true;
  }

  if (pathname === '/api/cat-routine/review-invites' && method === 'POST') {
    if (!chris) { sendJson(res, user ? 403 : 401, { ok: false, error: 'Admin access required.' }); return true; }
    const b = await readJsonBody(req, 32768).catch(() => ({}));
    const note = cleanText(b && b.note, NOTE_MAX);
    const subject = normalizeSubject(b && b.subject, 'cat-routine');
    if (!subject) { sendJson(res, 400, { ok: false, error: 'Choose the Cat Routine, Somatic Tribal Ecstatic Dance or Ecstatic Sundays.' }); return true; }
    const ids = Array.isArray(b && b.user_ids) ? b.user_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50) : [];
    const emails = Array.isArray(b && b.emails) ? b.emails : [];
    const targets = new Map();
    for (const id of ids) {
      const [rows] = await pool.query('SELECT id, email, name, display_name FROM users WHERE id = ? LIMIT 1', [id]);
      if (rows[0] && rows[0].email) targets.set(String(rows[0].email).toLowerCase(), rows[0]);
    }
    const invalid = [];
    for (const raw of emails.slice(0, 50)) {
      const email = String(raw || '').trim().toLowerCase();
      if (!email) continue;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) { invalid.push(String(raw).slice(0, 80)); continue; }
      if (!targets.has(email)) targets.set(email, await findUserByEmail(pool, email));
    }
    if (invalid.length) { sendJson(res, 400, { ok: false, error: 'Please check these email addresses: ' + invalid.join(', ') }); return true; }
    if (!targets.size) { sendJson(res, 400, { ok: false, error: 'Choose a member or enter an email address.' }); return true; }

    const now = Date.now();
    const key = String(user.id);
    const hits = (reviewInviteLimits.get(key) || []).filter((t) => now - t < 3600000);
    if (hits.length + targets.size > 60) { sendJson(res, 429, { ok: false, error: 'Too many review invitations in the last hour. Please try again later.' }); return true; }

    const results = [];
    for (const [email, member] of targets) {
      const inv = await upsertInvite(pool, { email, user: member, note, invitedBy: user.id, subject });
      try {
        if (member) await sendMemberInvite({ email, user: member, token: inv.token, note, subject });
        else await sendEmailInvite({ email, token: inv.token, note, subject });
        hits.push(Date.now());
        results.push({ email, member: Boolean(member), sent: true, subject });
      } catch (e) {
        results.push({ email, member: Boolean(member), sent: false, error: e && e.status === 503 ? e.message : 'Could not send.' });
      }
    }
    reviewInviteLimits.set(key, hits);
    sendJson(res, 200, { ok: results.some((r) => r.sent), results });
    return true;
  }

  if (pathname === '/api/cat-routine/review-request' && method === 'GET') {
    if (!user) { sendJson(res, 200, { ok: true, request: null }); return true; }
    const rows = await memberInvites(pool, user);
    sendJson(res, 200, { ok: true, request: rows[0] ? { id: rows[0].id, note: rows[0].personal_note || '', subject: subjectOf(rows[0]) } : null }, { 'Cache-Control': 'no-store' });
    return true;
  }

  if (pathname === '/api/cat-routine/review-request/dismiss' && method === 'POST') {
    if (!user) { sendJson(res, 401, { ok: false, error: 'Please sign in first.' }); return true; }
    await pool.query(
      "UPDATE cat_routine_review_invites SET status = 'dismissed' WHERE (user_id = ? OR LOWER(email) = ?) AND status = 'pending'",
      [user.id, String(user.email || '').toLowerCase()]
    );
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/cat-routine/review-request/submit' && method === 'POST') {
    if (!user) { sendJson(res, 401, { ok: false, error: 'Please sign in first.' }); return true; }
    const b = await readJsonBody(req, 16384).catch(() => ({}));
    const body = cleanText(b && b.body, REVIEW_MAX);
    if (body.length < 2) { sendJson(res, 400, { ok: false, error: 'Please write a few words.' }); return true; }
    const wanted = normalizeSubject(b && b.subject, null);
    if (b && b.subject && !wanted) { sendJson(res, 400, { ok: false, error: 'Unknown review subject.' }); return true; }
    const own = await ownReviews(pool, user);
    const rows = (await memberInvites(pool, user)).filter((i) => (!wanted || subjectOf(i) === wanted) && !own.some((r) => subjectOf(r) === subjectOf(i)));
    if (!rows.length) { sendJson(res, 404, { ok: false, error: 'There is no open review invitation.' }); return true; }
    const name = cleanName(user.display_name || user.name) || 'Tribe member';
    const [ins] = await pool.query(
      'INSERT INTO cat_routine_reviews (invite_id, author_user_id, author_email, author_name, body, subject) VALUES (?, ?, ?, ?, ?, ?)',
      [rows[0].id, user.id, String(user.email || '').toLowerCase() || null, name, body, subjectOf(rows[0])]
    );
    await pool.query("UPDATE cat_routine_review_invites SET status = 'submitted', review_id = ?, user_id = ? WHERE id = ?", [ins.insertId, user.id, rows[0].id]);
    sendJson(res, 200, { ok: true, id: ins.insertId });
    return true;
  }

  const tokMatch = pathname.match(/^\/api\/cat-routine\/review-link\/([a-f0-9]{20,96})$/i);
  if (tokMatch && (method === 'GET' || method === 'POST')) {
    const [rows] = await pool.query('SELECT * FROM cat_routine_review_invites WHERE token = ? LIMIT 1', [tokMatch[1]]);
    if (!rows.length) { sendJson(res, 404, { ok: false, error: 'This review link is not valid any more.' }); return true; }
    const inv = rows[0];
    let review = null;
    if (inv.review_id) {
      const [rr] = await pool.query('SELECT id, author_name, body FROM cat_routine_reviews WHERE id = ? LIMIT 1', [inv.review_id]);
      review = rr[0] || null;
    }
    if (method === 'GET') {
      const key = subjectOf(inv);
      sendJson(res, 200, { ok: true, subject: key, subject_label: SUBJECTS[key].label, subject_phrase: SUBJECTS[key].phrase, live: await isLive(pool, key), inviter: await inviterInfo(pool, inv.invited_by), note: inv.personal_note || '', name: review ? review.author_name : (inv.display_name || ''), review: review ? { body: review.body } : null }, { 'Cache-Control': 'no-store' });
      return true;
    }
    const b = await readJsonBody(req, 16384).catch(() => ({}));
    const body = cleanText(b && b.body, REVIEW_MAX);
    const name = cleanName(b && b.name);
    if (body.length < 2) { sendJson(res, 400, { ok: false, error: 'Please write a few words.' }); return true; }
    if (!name) { sendJson(res, 400, { ok: false, error: 'Please enter your name.' }); return true; }
    if (review) {
      await pool.query('UPDATE cat_routine_reviews SET body = ?, author_name = ? WHERE id = ?', [body, name, review.id]);
      sendJson(res, 200, { ok: true, updated: true });
      return true;
    }
    const member = await findUserByEmail(pool, String(inv.email || '').toLowerCase());
    const [ins] = await pool.query(
      'INSERT INTO cat_routine_reviews (invite_id, author_user_id, author_email, author_name, body, subject) VALUES (?, ?, ?, ?, ?, ?)',
      [inv.id, member ? member.id : null, String(inv.email || '').toLowerCase() || null, name, body, subjectOf(inv)]
    );
    await pool.query("UPDATE cat_routine_review_invites SET status = 'submitted', review_id = ? WHERE id = ?", [ins.insertId, inv.id]);
    sendJson(res, 200, { ok: true, id: ins.insertId });
    return true;
  }

  sendJson(res, 404, { ok: false, error: 'Not found.' });
  return true;
}

function renderPage(html, count, admin) {
  const published = count > 0;
  const label = published ? 'Reviews' : 'DEV Reviews';
  html = html.replace(/ data-cat-testimonials(?:-published)?="[^"]*"/g, '');
  html = html.replace('<body', '<body');
  html = html.replace(/<body(?=[\s>])/i, '<body data-cat-testimonials-published="' + (published ? '1' : '0') + '"');
  html = html.replace(/<li data-cat-testimonials-tab(?:\s[^>]*)?>([\s\S]*?)<\/li>/g, (all, inner) => {
    const visible = published || admin;
    inner = inner.replace(/(>|\s)(?:DEV )?Reviews(?=<\/a>)/, '$1' + label);
    return '<li data-cat-testimonials-tab' + (visible ? '' : ' hidden') + '>' + inner + '</li>';
  });
  html = html.replace(/<a ([^>]*?)data-cat-testimonials-pager(?:\s[^>]*)?>/g, (all, before) => {
    let attrs = before.replace(/\s+/g, ' ');
    const prev = /rel="prev"/.test(all);
    if (prev) {
      const href = published ? '../testimonials/' : '../science/';
      const name = published ? 'Reviews' : 'Science';
      all = all.replace(/href="[^"]*"/, 'href="' + href + '"').replace(/aria-label="[^"]*"/, 'aria-label="Previous page: ' + name + '"');
    } else {
      all = published ? all.replace(/\s+hidden(?:="")?(?=[\s>])/, '') : (/ hidden(?=[\s>])/.test(all) ? all : all.replace(/>$/, ' hidden>'));
    }
    return all;
  });
  html = html.replace(/(<a [^>]*data-cat-testimonials-pager[^>]*rel="prev"[^>]*>)([^<]*)(<\/a>)/g, '$1&larr; ' + label + '$3');
  // Attribute order is preserved by the template; handle either order.
  html = html.replace(/(<a [^>]*data-cat-testimonials-pager[^>]*>)([^<]*)(<\/a>)/g, (all, open, text, close) => {
    if (!/rel="prev"/.test(open)) return all;
    return open + '&larr; ' + (published ? 'Reviews' : 'Science') + close;
  });
  return html;
}

module.exports = { handle, ensureTables, publishedCount, isLive, liveSettings, isChris, renderPage, syncTestimonialInbox };
