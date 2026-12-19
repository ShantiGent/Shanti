const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 3000;
const root = path.resolve(__dirname, 'public');

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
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

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8' });
  res.end(body);
}

function handleReferral(req, res) {
  const json = (s, o) => { res.writeHead(s, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(o)); };
  let size = 0; const chunks = []; let aborted = false;
  req.on('data', (c) => { size += c.length; if (size > 8192) { aborted = true; json(413, { ok: false, error: 'Too large' }); req.destroy(); } else chunks.push(c); });
  req.on('end', () => {
    if (aborted) return;
    let b;
    try { b = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return json(400, { ok: false, error: 'Invalid JSON' }); }
    const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
    if (s(b.website, 200)) return json(200, { ok: true });
    const rec = { timestamp: new Date().toISOString(), referrerName: s(b.referrerName, 120), contactName: s(b.contactName, 120), email: s(b.email, 200), phone: s(b.phone, 40), note: s(b.note, 1000) };
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rec.email);
    if (!rec.referrerName || !(emailOk || (rec.contactName && rec.phone))) return json(400, { ok: false, error: 'Please give your name and their email, or their name and phone.' });
    const dir = path.join(__dirname, 'data');
    fs.mkdir(dir, { recursive: true }, (e) => {
      if (e) return json(500, { ok: false });
      fs.appendFile(path.join(dir, 'opendex-referrals.jsonl'), JSON.stringify(rec) + '\n', (e2) => e2 ? json(500, { ok: false }) : json(200, { ok: true }));
    });
  });
}

http.createServer((req, res) => {
  if ((req.url || '').split('?')[0] === '/api/opendex-referral') {
    if (req.method === 'POST') return handleReferral(req, res);
    res.writeHead(405, { Allow: 'POST' }); return res.end();
  }
  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    send(res, 400, 'Bad request');
    return;
  }

  const resolved = path.resolve(root, '.' + urlPath);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    send(res, 403, 'Forbidden');
    return;
  }

  fs.stat(resolved, (err, stat) => {
    if (err) {
      send(res, 404, 'Not found');
      return;
    }

    let filePath = resolved;
    if (stat.isDirectory()) {
      if (!urlPath.endsWith('/')) {
        res.writeHead(301, { Location: urlPath + '/' });
        res.end();
        return;
      }
      filePath = path.join(resolved, 'index.html');
    }

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        send(res, 404, 'Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      send(res, 200, data, types[ext] || 'application/octet-stream');
    });
  });
}).listen(port, () => console.log(`Shanti site on port ${port}`));
