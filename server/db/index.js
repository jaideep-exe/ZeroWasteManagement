import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "zerowaste.db");

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ─── Schema ──────────────────────────────────────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE,
  phone TEXT UNIQUE,
  password_hash TEXT,
  role TEXT NOT NULL CHECK (role IN ('DONOR','NGO','ADMIN')),
  organization_name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  quantity REAL NOT NULL,
  unit TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE','CLAIMED','COMPLETED','EXPIRED')),
  donor_id TEXT REFERENCES users(id),
  donor_name TEXT,
  claimed_by_id TEXT REFERENCES users(id),
  claimed_by_name TEXT,
  source TEXT NOT NULL DEFAULT 'WEB',
  spoilage_risk TEXT,
  spoilage_confidence REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  claimed_at TEXT,
  completed_at TEXT,
  version INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
CREATE INDEX IF NOT EXISTS idx_donations_created ON donations(created_at);
`);

// ─── Seed (only if empty) ───────────────────────────────────────────────
const userCount = db.prepare("SELECT COUNT(*) as c FROM users").get().c;

if (userCount === 0) {
  const hash = bcrypt.hashSync("password123", 10);

  const insertUser = db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, organization_name)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertUser.run("u-1", "Taj Ganges Varanasi", "donor@zerowaste.org", hash, "DONOR", "Taj Ganges Hotel");
  insertUser.run("u-2", "Varanasi Food Rescue", "ngo@zerowaste.org", hash, "NGO", "Varanasi Rescue Volunteers");
  insertUser.run("u-3", "System Administrator", "admin@zerowaste.org", hash, "ADMIN", null);
  insertUser.run("u-4", "Hazratganj Banquet Hall", "donor.lko@zerowaste.org", hash, "DONOR", "Hazratganj Banquet Hall");
  insertUser.run("u-5", "Lucknow Food Rescue", "ngo.lko@zerowaste.org", hash, "NGO", "Lucknow Rescue Volunteers");
  insertUser.run("u-6", "Balrampur Community Kitchen", "donor.brp@zerowaste.org", hash, "DONOR", "Balrampur Community Kitchen");
  insertUser.run("u-7", "Balrampur Seva Samiti", "ngo.brp@zerowaste.org", hash, "NGO", "Balrampur Seva Samiti");

  const insertDonation = db.prepare(`
    INSERT INTO donations (id, title, description, quantity, unit, latitude, longitude, address, status, donor_id, donor_name, claimed_by_name, source, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();

  insertDonation.run(
    "don-1", "15 Fresh Packed Paneer Meals",
    "Prepared for lunch buffet, untouched. Packaged in aluminum containers. Paneer butter masala & butter naan.",
    15, "meals", 25.3195, 82.9782, "Nadesar, Chaukaghat, Varanasi",
    "AVAILABLE", "u-1", "Taj Ganges Hotel", null, "WEB",
    iso(now - 30 * 60 * 1000), iso(now + 3 * 3600 * 1000)
  );

  insertDonation.run(
    "don-2", "8kg Mixed Vegetables and Fruits",
    "Fresh surplus carrots, potatoes, apples, and bananas from our morning grocery store sort. Completely edible.",
    8, "kg", 25.3120, 82.9820, "Sigra Cross Road, Varanasi",
    "AVAILABLE", "u-1", "FreshMart Grocery", null, "WEB",
    iso(now - 10 * 60 * 1000), iso(now + 5 * 3600 * 1000)
  );

  insertDonation.run(
    "don-3", "3 Boxes Fresh Bakery Assortment",
    "Assorted croissants, muffins, and sandwich breads baked this morning. Sealed in bakery paper bags.",
    3, "boxes", 25.3025, 82.9710, "Lanka, near BHU, Varanasi",
    "CLAIMED", "u-1", "Bakers Delight", "Hope NGO Varanasi", "WEB",
    iso(now - 2 * 3600 * 1000), iso(now + 1 * 3600 * 1000)
  );

  // Lucknow
  insertDonation.run(
    "don-4", "20 Plates Wedding Buffet Surplus",
    "Untouched banquet surplus — dal makhani, jeera rice, mixed veg, and rotis. Packed in sealed trays.",
    20, "plates", 26.8500, 80.9463, "Hazratganj, Lucknow",
    "AVAILABLE", "u-4", "Hazratganj Banquet Hall", null, "WEB",
    iso(now - 20 * 60 * 1000), iso(now + 4 * 3600 * 1000)
  );

  insertDonation.run(
    "don-5", "6kg Fresh Fruits and Vegetables",
    "Surplus produce from morning market close — mangoes, cucumbers, and leafy greens, still crisp.",
    6, "kg", 26.8381, 80.9346, "Aminabad Market, Lucknow",
    "AVAILABLE", "u-4", "Aminabad Traders Association", null, "WEB",
    iso(now - 45 * 60 * 1000), iso(now + 3 * 3600 * 1000)
  );

  // Balrampur
  insertDonation.run(
    "don-6", "12 Meal Boxes Community Kitchen Surplus",
    "Extra meal boxes from today's community kitchen run — rice, dal, and mixed sabzi. Freshly cooked.",
    12, "meals", 27.4297, 82.1768, "Near Balrampur Bus Station, Balrampur",
    "AVAILABLE", "u-6", "Balrampur Community Kitchen", null, "WEB",
    iso(now - 15 * 60 * 1000), iso(now + 4 * 3600 * 1000)
  );

  insertDonation.run(
    "don-7", "5 Boxes Bakery Surplus",
    "End-of-day bread and biscuit surplus from a local bakery, still fresh and sealed.",
    5, "boxes", 27.4325, 82.1820, "Tulsipur Road, Balrampur",
    "AVAILABLE", "u-6", "Balrampur Bakers", null, "WEB",
    iso(now - 5 * 60 * 1000), iso(now + 5 * 3600 * 1000)
  );

  console.log("[DB] Seeded fresh zerowaste.db with demo users + donations");
}

export default db;
