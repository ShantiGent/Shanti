// Private Cat Routine DEV page. Content lives in persistent MySQL, never in git.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const KEY = 'cat-routine-dev';
const MAX_BYTES = 5 * 1024 * 1024;
const LOCAL_FILE = path.join(__dirname, 'private', 'cat-routine', 'dev.html');
const UPLOAD_PATH = '/api/cat-routine/dev-upload';
const CREATE_TABLE =
  'CREATE TABLE IF NOT EXISTS private_pages (' +
  'page_key VARCHAR(100) NOT NULL PRIMARY KEY, ' +
  'content MEDIUMBLOB NOT NULL, ' +
  'sha256 CHAR(64) NOT NULL, ' +
  'updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP' +
  ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
const HEADERS = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Pragma': 'no-cache',
  'Vary': 'Cookie',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff'
};

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function validate(buf) {
  if (!buf || !buf.length) throw Object.assign(new Error('The HTML file is empty.'), { status: 400 });
  if (buf.length > MAX_BYTES) throw Object.assign(new Error('The HTML file is too large.'), { status: 413 });
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    throw Object.assign(new Error('The HTML file must be UTF-8.'), { status: 400 });
  }
  if (!/<html[\s>]/i.test(text) && !/<!doctype\s+html/i.test(text)) {
    throw Object.assign(new Error('Expected an HTML document.'), { status: 400 });
  }
}

async function save(connection, buf) {
  validate(buf);
  const hash = sha256(buf);
  await connection.query(CREATE_TABLE);
  await connection.query(
    'INSERT INTO private_pages (page_key, content, sha256) VALUES (?, ?, ?) ' +
    'ON DUPLICATE KEY UPDATE content = VALUES(content), sha256 = VALUES(sha256), updated_at = CURRENT_TIMESTAMP',
    [KEY, buf, hash]
  );
  const [rows] = await connection.query('SELECT content FROM private_pages WHERE page_key = ? LIMIT 1', [KEY]);
  if (!rows.length || sha256(Buffer.from(rows[0].content)) !== hash) {
    throw new Error('Stored page verification failed.');
  }
  return { size: buf.length, sha256: hash };
}

const requestCache = new WeakMap();

// Call only after verifying that the signed-in user is Chris.
function read(req) {
  if (!requestCache.has(req)) {
    requestCache.set(req, (async () => {
      const pool = db.getPool && db.getPool();
      if (pool) {
        try {
          const [rows] = await pool.query('SELECT content FROM private_pages WHERE page_key = ? LIMIT 1', [KEY]);
          if (rows.length && rows[0].content && rows[0].content.length) {
            return Buffer.isBuffer(rows[0].content) ? rows[0].content : Buffer.from(rows[0].content);
          }
        } catch (err) {
          if (!err || err.code !== 'ER_NO_SUCH_TABLE') {
            console.error('[cat private page]', (err && (err.code || err.message)) || 'read failed');
          }
        }
      }
      try {
        if (fs.statSync(LOCAL_FILE).isFile()) return fs.readFileSync(LOCAL_FILE);
      } catch (err) {
        if (!err || err.code !== 'ENOENT') console.error('[cat private page] local read failed:', err && err.code);
      }
      return null;
    })());
  }
  return requestCache.get(req);
}

function respond(res, status, body, type, extra) {
  res.writeHead(status, Object.assign({ 'Content-Type': type || 'text/plain; charset=utf-8' }, HEADERS, extra || {}));
  res.end(body);
}
function json(res, status, payload) {
  respond(res, status, JSON.stringify(payload), 'application/json; charset=utf-8');
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const o = new URL(origin);
    if (o.protocol === 'https:' && (o.host === 'www.shanti.gent' || o.host === 'shanti.gent')) return true;
    return (o.protocol === 'http:' || o.protocol === 'https:') && o.host === String(req.headers.host || '');
  } catch {
    return false;
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let tooLarge = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        reject(Object.assign(new Error('The HTML file is too large.'), { status: 413 }));
      } else {
        chunks.push(chunk);
      }
    });
    req.on('end', () => { if (!tooLarge) resolve(Buffer.concat(chunks)); });
    req.on('error', reject);
  });
}

async function handleUpload(req, res, getSessionUser, isAdminUser) {
  let user = null;
  try {
    const sess = await getSessionUser(req);
    user = sess && sess.user;
  } catch {}
  const email = String((user && user.email) || '').trim().toLowerCase();
  const admin = Boolean(user && isAdminUser(user));
  const chris = admin && email === 'christophemeert@yahoo.com';
  // The existing site assistant can publish updates but cannot read the page.
  const assistant = admin && user.role === 'admin' && email === 'tinai@shanti.gent';

  if (!chris && !(assistant && req.method === 'POST')) {
    req.resume();
    return respond(res, 404, 'Not found');
  }

  if (req.method === 'GET' && chris) {
    const nonce = crypto.randomBytes(18).toString('base64');
    const page = [
      '<!doctype html><html lang="en"><head><meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      '<meta name="robots" content="noindex,nofollow"><title>Upload private Cat Routine page</title>',
      '<style>body{font-family:Helvetica,Arial,sans-serif;max-width:560px;margin:60px auto;padding:0 20px;line-height:1.5}button,input{font:inherit;margin:12px 0}</style>',
      '</head><body><h1>Upload private Cat Routine page</h1>',
      '<p>Choose the private DEV HTML file. Only your signed-in account can view the page.</p>',
      '<form id="f"><input id="file" type="file" accept=".html,text/html" required><br><button id="b" type="submit">Upload</button></form>',
      '<p id="status" role="status"></p>',
      '<script nonce="' + nonce + '">',
      "document.getElementById('f').addEventListener('submit', async function (e) {",
      "  e.preventDefault();",
      "  const file = document.getElementById('file').files[0];",
      "  const status = document.getElementById('status');",
      "  const button = document.getElementById('b');",
      "  if (!file) return;",
      "  button.disabled = true;",
      "  status.textContent = 'Uploading…';",
      "  try {",
      "    const r = await fetch('/api/cat-routine/dev-upload', {",
      "      method: 'POST', credentials: 'same-origin',",
      "      headers: { 'Content-Type': 'application/octet-stream', 'X-Shanti-Private-Upload': '1' },",
      "      body: file",
      "    });",
      "    const d = await r.json().catch(function () { return {}; });",
      "    if (!r.ok || !d.ok) throw new Error(d.error || 'Upload failed (' + r.status + ').');",
      "    status.textContent = 'Saved. ';",
      "    const a = document.createElement('a');",
      "    a.href = '/cat-routine/dev/';",
      "    a.textContent = 'Open the DEV page';",
      "    status.appendChild(a);",
      "  } catch (err) { status.textContent = err.message; }",
      "  finally { button.disabled = false; }",
      "});",
      '<\/script></body></html>'
    ].join('\n');
    return respond(res, 200, page, 'text/html; charset=utf-8', {
      'Content-Security-Policy': "default-src 'none'; script-src 'nonce-" + nonce + "'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      'Referrer-Policy': 'no-referrer'
    });
  }

  if (req.method !== 'POST') {
    req.resume();
    return respond(res, 405, 'Method not allowed', undefined, { Allow: 'GET, POST' });
  }
  if (req.headers['x-shanti-private-upload'] !== '1' || !sameOrigin(req) ||
      (req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site']))) {
    req.resume();
    return json(res, 403, { ok: false, error: 'Request not allowed.' });
  }
  const pool = db.getPool && db.getPool();
  if (!pool) {
    req.resume();
    return json(res, 503, { ok: false, error: 'Database is not connected yet.' });
  }
  try {
    const buf = await readBody(req);
    const saved = await save(pool, buf);
    return json(res, 200, Object.assign({ ok: true }, saved));
  } catch (err) {
    const status = err && err.status ? err.status : 500;
    if (status === 500) console.error('[cat private page] upload failed:', (err && err.code) || 'error');
    return json(res, status, { ok: false, error: status === 500 ? 'Could not save the page.' : err.message });
  }
}

// Append the current Previous/Next styling to the private page when serving it.
function withCurrentPagerStyle(buf) {
  if (!buf) return buf;
  const original = buf.toString('utf8');
  const updated = original
    .replace('<p class="cat-menu-welcome">Welcome to the Cat Routine</p>', '<p class="cat-menu-welcome">Welcome home, cat.</p>')
    .replace('<label class="cat-like" data-cat-like><span>I like the Cat Routine</span>', '<label class="cat-like" data-cat-like><span>Like the Cat Routine</span>');
  if (updated !== original) buf = Buffer.from(updated, 'utf8');
  const text = buf.toString('utf8');
  if (!text.includes('cat-pager') || text.includes('id="cat-pager-slim"')) return buf;
  const style = '<style id="cat-pager-slim">nav.cat-pager{margin:.5rem 0 0!important;padding:0!important;border:0!important;gap:4px 12px!important}nav.cat-pager a{padding:0!important;border:0!important;border-radius:0!important;background:transparent!important;box-shadow:none!important;transform:none!important}nav.cat-pager a:hover,nav.cat-pager a:focus-visible{text-decoration:underline;text-underline-offset:2px}main.cat-main > :has(+ nav.cat-pager){margin-bottom:0!important;padding-bottom:0!important}main.cat-main > :has(+ nav.cat-pager) > :last-child, main.cat-main > :has(+ nav.cat-pager) > :last-child > :last-child, main.cat-main > :has(+ nav.cat-pager) > :last-child > :last-child > :last-child, main.cat-main > :has(+ nav.cat-pager) > :last-child > :last-child > :last-child > :last-child{margin-bottom:0!important}main.cat-main:has(> nav.cat-pager){flex:0 0 auto!important;margin-bottom:0!important;padding-bottom:.5rem!important}main.cat-main:has(> nav.cat-pager) + footer.cat-foot{margin-top:0!important;padding-top:.5rem!important}</style>';
  if (/<\/head>/i.test(text)) return Buffer.from(text.replace(/<\/head>/i, () => style + '</head>'), 'utf8');
  return Buffer.from(text + style, 'utf8');
}

module.exports = { withCurrentPagerStyle, KEY, MAX_BYTES, LOCAL_FILE, UPLOAD_PATH, CREATE_TABLE, read, save, validate, sha256, handleUpload };
