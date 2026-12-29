#!/usr/bin/env node
// One-time seeding of the private Cat Routine DEV page.
//   node scripts/seed-cat-routine-dev.js                 Direct MySQL using DB_* environment variables
//   node scripts/seed-cat-routine-dev.js --online        Upload to shanti.gent using --auth-file <json>
//   node scripts/seed-cat-routine-dev.js --sql <file>    Write an SQL file for a manual database import
// Optional: --file <html> (default: private/cat-routine/dev.html)
const fs = require('fs');
const os = require('os');
const path = require('path');
const page = require('../cat-private-page');

async function main() {
  const args = process.argv.slice(2);
  let mode = 'db';
  let file = page.LOCAL_FILE;
  let sqlFile = null;
  let authFile = null;
  function value(i) {
    if (!args[i] || args[i].startsWith('--')) throw new Error('Missing value for ' + args[i - 1]);
    return args[i];
  }
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--online') mode = 'online';
    else if (a === '--sql') { mode = 'sql'; sqlFile = path.resolve(value(++i)); }
    else if (a === '--file') file = path.resolve(value(++i));
    else if (a === '--auth-file') authFile = path.resolve(value(++i));
    else if (a === '--help') {
      console.log('Usage: node scripts/seed-cat-routine-dev.js [--file <html>] [--online [--auth-file <json>] | --sql <file>]');
      return;
    } else throw new Error('Unknown argument: ' + a);
  }

  const buf = fs.readFileSync(file);
  page.validate(buf);
  const hash = page.sha256(buf);

  if (mode === 'sql') {
    const root = fs.realpathSync(path.join(__dirname, '..'));
    const resolved = path.join(fs.realpathSync(path.dirname(sqlFile)), path.basename(sqlFile));
    const privateRoot = path.join(root, 'private') + path.sep;
    if ((resolved === root || resolved.startsWith(root + path.sep)) && !resolved.startsWith(privateRoot)) {
      throw new Error('Write the SQL file outside the repository or inside its ignored private/ folder.');
    }
    if (fs.existsSync(resolved) && fs.lstatSync(resolved).isSymbolicLink()) {
      throw new Error('Refusing to write the SQL file through a symbolic link.');
    }
    const sql = [
      page.CREATE_TABLE + ';',
      "INSERT INTO private_pages (page_key, content, sha256) VALUES ('" + page.KEY + "', X'" + buf.toString('hex') + "', '" + hash + "')",
      'ON DUPLICATE KEY UPDATE content = VALUES(content), sha256 = VALUES(sha256), updated_at = CURRENT_TIMESTAMP;',
      ''
    ].join('\n');
    fs.writeFileSync(resolved, sql, { mode: 0o600 });
    fs.chmodSync(resolved, 0o600);
    console.log('Wrote private SQL file: ' + resolved);
    return;
  }

  if (mode === 'online') {
    let base = 'https://www.shanti.gent';
    // Local testing only: never send credentials to another remote host.
    if (process.env.SHANTI_PRIVATE_UPLOAD_TEST_URL) {
      const u = new URL(process.env.SHANTI_PRIVATE_UPLOAD_TEST_URL);
      if (u.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(u.hostname)) {
        throw new Error('The test URL must be a local HTTP address.');
      }
      base = u.origin;
    }
    const auth = JSON.parse(fs.readFileSync(authFile || path.join(os.homedir(), '.shanti-bot-auth'), 'utf8'));
    const login = await fetch(base + '/api/auth/login', {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'ShantiBot' },
      body: JSON.stringify({ email: auth.email, password: auth.password })
    });
    if (!login.ok) throw new Error('Sign-in failed (' + login.status + ').');
    const cookies = typeof login.headers.getSetCookie === 'function'
      ? login.headers.getSetCookie()
      : [login.headers.get('set-cookie') || ''];
    const session = cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith('shanti_session=') && c.length > 'shanti_session='.length);
    if (!session) throw new Error('Sign-in did not return a session.');
    const res = await fetch(base + page.UPLOAD_PATH, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Shanti-Private-Upload': '1',
        'User-Agent': 'ShantiBot',
        Cookie: session
      },
      body: buf
    });
    if (!res.ok) throw new Error('Upload failed (' + res.status + ').');
    const result = await res.json();
    if (!result.ok || result.sha256 !== hash || result.size !== buf.length) {
      throw new Error('Upload verification failed.');
    }
    console.log('Stored private page in MySQL: ' + result.size + ' bytes, sha256 ' + hash);
    return;
  }

  for (const name of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
    if (!process.env[name]) throw new Error('Missing environment variable ' + name + '. Use --online or --sql if the database is not reachable directly.');
  }
  const mysql = require('mysql2/promise');
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    charset: 'utf8mb4',
    connectTimeout: 8000
  });
  try {
    const result = await page.save(connection, buf);
    console.log('Stored private page in MySQL: ' + result.size + ' bytes, sha256 ' + hash);
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error(err && err.code ? 'Failed: ' + err.code : 'Failed: ' + (err && err.message ? err.message : 'unknown error'));
  process.exitCode = 1;
});
