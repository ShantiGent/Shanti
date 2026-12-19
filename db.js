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
        avatar_url VARCHAR(500),
        bio TEXT,
        interests TEXT,
        email_prefs TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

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
  initDb,
  getPool,
  isDbReady,
  isConfigured,
  getLastError
};
