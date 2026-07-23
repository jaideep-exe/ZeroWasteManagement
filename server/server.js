import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { db } from "./db/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const server = http.createServer(app);

const JWT_SECRET = process.env.JWT_SECRET || "dev_secret_change_in_production";
const PORT = process.env.PORT || 5000;
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "https://zerowaste-backend-a2i7.onrender.com";

// ─── Geocoding ──────────────────────────────────────────────────────────
// Donations only collect a free-text address, so we resolve real coordinates
// server-side. Nominatim (OpenStreetMap) is free and needs no API key, but
// its usage policy requires a real identifying User-Agent and caps at
// ~1 req/sec — fine for this app's traffic. If it's slow/unreachable, we
// fall back to matching a known city name in the address text, and only
// default to Varanasi's center as a last resort.
const CITY_FALLBACKS = [
  { keywords: ["lucknow"], lat: 26.8467, lng: 80.9462 },
  { keywords: ["balrampur", "gonda"], lat: 27.4297, lng: 82.1780 },
  { keywords: ["varanasi", "banaras", "kashi"], lat: 25.3176, lng: 82.9739 },
];

function cityFallback(address) {
  const lower = (address || "").toLowerCase();
  const match = CITY_FALLBACKS.find((c) => c.keywords.some((k) => lower.includes(k)));
  const base = match || CITY_FALLBACKS[2]; // default Varanasi
  // Small random jitter so multiple unresolved addresses in the same city
  // don't all stack on the exact same point.
  const jitter = () => (Math.random() - 0.5) * 0.02;
  return { lat: base.lat + jitter(), lng: base.lng + jitter() };
}

async function geocodeAddress(address) {
  if (!address) return cityFallback(address);
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      `${address}, Uttar Pradesh, India`
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "ZeroWasteNetwork/1.0 (student project; contact: admin@zerowaste.org)" },
    });
    clearTimeout(timeout);
    if (!res.ok) return cityFallback(address);
    const results = await res.json();
    if (results?.[0]?.lat && results?.[0]?.lon) {
      return { lat: Number(results[0].lat), lng: Number(results[0].lon) };
    }
    return cityFallback(address);
  } catch (err) {
    console.warn("[Geocode] Falling back to city match:", err.message);
    return cityFallback(address);
  }
}
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || "dev_internal_key";

// CORS: reflect any localhost/127.0.0.1 origin so Vite's dev port can shift (5173, 5174, ...)
// without silently breaking every request — bug in the original hardcoded list.
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    callback(null, true); // permissive for demo deployment; tighten in production
  },
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());

const io = new Server(server, { cors: corsOptions });

// ─── Auth helpers ───────────────────────────────────────────────────────

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: "7d" });
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, error: "Authentication required. Please log in." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ success: false, error: "Your session has expired. Please log in again." });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: "You don't have permission to do this." });
    }
    next();
  };
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    organizationName: row.organization_name || ""
  };
}

function publicDonation(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    quantity: row.quantity,
    unit: row.unit,
    latitude: row.latitude,
    longitude: row.longitude,
    address: row.address,
    status: row.status,
    donor: { id: row.donor_id, name: row.donor_name },
    claimedByName: row.claimed_by_name,
    source: row.source,
    spoilageRisk: row.spoilage_risk,
    spoilageConfidence: row.spoilage_confidence,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    claimedAt: row.claimed_at,
    completedAt: row.completed_at
  };
}

// ─── Health ──────────────────────────────────────────────────────────────

app.get("/health", (req, res) => {
  res.json({ success: true, data: { status: "ok", time: new Date().toISOString() } });
});

// ─── Auth Endpoints ──────────────────────────────────────────────────────

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, error: "Please enter your email and password." });
  }

  const user = db.prepare("SELECT * FROM users WHERE lower(email) = lower(?)").get(email);
  if (!user || !user.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ success: false, error: "Invalid email or password." });
  }

  res.json({ success: true, data: { user: publicUser(user), token: signToken(user) } });
});

app.post("/api/auth/register", (req, res) => {
  const { name, email, password, role, organizationName } = req.body;
  if (!email || !password || !name || !role) {
    return res.status(400).json({ success: false, error: "Name, email, password, and role are all required." });
  }
  if (!["DONOR", "NGO"].includes(role)) {
    return res.status(400).json({ success: false, error: "Role must be DONOR or NGO." });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, error: "Password must be at least 6 characters." });
  }

  const existing = db.prepare("SELECT id FROM users WHERE lower(email) = lower(?)").get(email);
  if (existing) {
    return res.status(409).json({ success: false, error: "An account with this email already exists." });
  }

  const id = `u-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const hash = bcrypt.hashSync(password, 10);
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, organization_name)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, name, email, hash, role, organizationName || null);

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  res.status(201).json({ success: true, data: { user: publicUser(user), token: signToken(user) } });
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!user) return res.status(404).json({ success: false, error: "User not found." });
  res.json({ success: true, data: { user: publicUser(user) } });
});

// ─── Donations Endpoints ────────────────────────────────────────────────

app.get("/api/donations", (req, res) => {
  const { status } = req.query;
  let rows;
  if (status && status !== "ALL") {
    rows = db.prepare("SELECT * FROM donations WHERE status = ? ORDER BY created_at DESC").all(status);
  } else {
    rows = db.prepare("SELECT * FROM donations ORDER BY created_at DESC").all();
  }

  // Available items first, then by recency — matches original UX intent.
  rows.sort((a, b) => {
    if (a.status === "AVAILABLE" && b.status !== "AVAILABLE") return -1;
    if (a.status !== "AVAILABLE" && b.status === "AVAILABLE") return 1;
    return new Date(b.created_at) - new Date(a.created_at);
  });

  res.json({ success: true, data: rows.map(publicDonation) });
});

app.get("/api/donations/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM donations WHERE id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ success: false, error: "Listing not found." });
  res.json({ success: true, data: publicDonation(row) });
});

app.post("/api/donations", authMiddleware, requireRole("DONOR", "ADMIN"), async (req, res) => {
  const { title, description, quantity, unit, expiresAt, address, latitude, longitude } = req.body;

  if (!title || !quantity || !address) {
    return res.status(400).json({ success: false, error: "Title, quantity, and address are required." });
  }
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ success: false, error: "Quantity must be a positive number." });
  }

  const donor = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  const id = `don-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // Only trust client-supplied coordinates if both are actually present and finite
  // (the web form never sends these — only the address text — so this resolves
  // via real geocoding below for practically every request).
  const hasClientCoords = Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
  const { lat, lng } = hasClientCoords
    ? { lat: Number(latitude), lng: Number(longitude) }
    : await geocodeAddress(address);

  const expiry = expiresAt || new Date(Date.now() + 4 * 3600 * 1000).toISOString();

  db.prepare(`
    INSERT INTO donations (id, title, description, quantity, unit, latitude, longitude, address, status, donor_id, donor_name, source, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'AVAILABLE', ?, ?, 'WEB', ?)
  `).run(id, title, description || "", qty, unit || "items", lat, lng, address, donor.id, donor.organization_name || donor.name, expiry);

  const newDonation = publicDonation(db.prepare("SELECT * FROM donations WHERE id = ?").get(id));
  io.emit("NEW_DONATION", { donation: newDonation });
  res.status(201).json({ success: true, data: newDonation });
});

// CLAIM — uses an atomic conditional UPDATE (status flips only if still AVAILABLE)
// so concurrent claims can't both succeed. This is the SQLite equivalent of the
// README's "SELECT ... FOR UPDATE" pessimistic lock, fixing the original mock's
// real race condition (read-then-write with a gap an attacker/race could hit).
app.post("/api/donations/:id/claim", authMiddleware, requireRole("NGO", "ADMIN"), (req, res) => {
  const { id } = req.params;
  const item = db.prepare("SELECT * FROM donations WHERE id = ?").get(id);
  if (!item) return res.status(404).json({ success: false, error: "This listing does not exist." });

  const claimant = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  const claimantName = claimant.organization_name || claimant.name;

  // Dedicated demo item to deterministically show the 409 conflict path in the UI,
  // same intent as the original but now it actually resets instead of breaking forever.
  if (id === "don-race-test") {
    const result = db.prepare(`
      UPDATE donations SET status = 'CLAIMED', claimed_by_name = ?, claimed_at = datetime('now')
      WHERE id = ? AND status = 'AVAILABLE'
    `).run("Speedy Recovery NGO (Simulated)", id);

    if (result.changes > 0) {
      io.emit("DONATION_CLAIMED", { donationId: id, claimedByName: "Speedy Recovery NGO (Simulated)" });
    }
    // Auto-reset after 10s so the demo is repeatable instead of a one-shot dead end.
    setTimeout(() => {
      db.prepare(`UPDATE donations SET status='AVAILABLE', claimed_by_name=NULL, claimed_at=NULL WHERE id = ?`).run(id);
      io.emit("DONATION_RESET", { donationId: id });
    }, 10000);

    return res.status(409).json({
      success: false,
      error: "Conflict: this listing was already claimed by another NGO a moment ago. (Demo resets in 10s.)"
    });
  }

  const result = db.prepare(`
    UPDATE donations SET status = 'CLAIMED', claimed_by_id = ?, claimed_by_name = ?, claimed_at = datetime('now')
    WHERE id = ? AND status = 'AVAILABLE'
  `).run(claimant.id, claimantName, id);

  if (result.changes === 0) {
    return res.status(409).json({ success: false, error: "Sorry — this food was just claimed by someone else." });
  }

  const updated = publicDonation(db.prepare("SELECT * FROM donations WHERE id = ?").get(id));
  io.emit("DONATION_CLAIMED", { donationId: id, claimedByName: claimantName });

  // Fire-and-forget notify the AI service stub (donor WhatsApp confirmation), per README's flow.
  fetch(`${AI_SERVICE_URL}/internal/notify-donor`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-internal-key": INTERNAL_API_KEY },
    body: JSON.stringify({ donationId: id, title: item.title, claimedByName: claimantName })
  }).catch(() => { /* AI service optional in this environment; ignore if unreachable */ });

  res.json({ success: true, data: { donation: updated, claimedAt: updated.claimedAt } });
});

app.patch("/api/donations/:id/complete", authMiddleware, requireRole("NGO", "ADMIN"), (req, res) => {
  const item = db.prepare("SELECT * FROM donations WHERE id = ?").get(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: "Listing not found." });

  db.prepare(`UPDATE donations SET status='COMPLETED', completed_at=datetime('now') WHERE id = ?`).run(req.params.id);
  const updated = publicDonation(db.prepare("SELECT * FROM donations WHERE id = ?").get(req.params.id));
  io.emit("DONATION_STATUS_UPDATE", { donation: updated });
  res.json({ success: true, data: updated });
});

app.delete("/api/donations/:id", authMiddleware, requireRole("DONOR", "ADMIN"), (req, res) => {
  const item = db.prepare("SELECT * FROM donations WHERE id = ?").get(req.params.id);
  if (!item) return res.status(404).json({ success: false, error: "Listing not found." });

  db.prepare("DELETE FROM donations WHERE id = ?").run(req.params.id);
  io.emit("DONATION_EXPIRED", { donationId: item.id });
  res.json({ success: true, data: publicDonation(item) });
});

// ─── Internal: AI service → backend (matches README contract) ──────────
// WhatsApp donor flow lands here once ai-service parses the message.
app.post("/internal/donations", (req, res) => {
  const key = req.headers["x-internal-key"];
  if (key !== INTERNAL_API_KEY) {
    return res.status(401).json({ success: false, error: "Invalid internal API key." });
  }

  const { donor_phone, item_description, estimated_quantity, location_text, source } = req.body;
  if (!donor_phone || !item_description) {
    return res.status(400).json({ success: false, error: "donor_phone and item_description are required." });
  }

  // Lazily create a minimal DONOR record by phone, per README design decision.
  let donor = db.prepare("SELECT * FROM users WHERE phone = ?").get(donor_phone);
  if (!donor) {
    const id = `u-wa-${Date.now()}`;
    db.prepare(`INSERT INTO users (id, name, phone, role) VALUES (?, ?, ?, 'DONOR')`)
      .run(id, `WhatsApp Donor (${donor_phone})`, donor_phone);
    donor = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  }

  const id = `don-wa-${Date.now()}`;
  const expiry = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
  // No geocoding step yet (documented gap in README) — falls back to city-center coords
  // so it still appears in GET /api/donations, just not in radius queries.
  db.prepare(`
    INSERT INTO donations (id, title, description, quantity, unit, latitude, longitude, address, status, donor_id, donor_name, source, expires_at)
    VALUES (?, ?, ?, ?, 'items', 25.3176, 82.9739, ?, 'AVAILABLE', ?, ?, ?, ?)
  `).run(id, item_description.slice(0, 80), item_description, estimated_quantity || 1, location_text || "Varanasi (exact location pending)", donor.id, donor.name, source || "whatsapp", expiry);

  const donation = publicDonation(db.prepare("SELECT * FROM donations WHERE id = ?").get(id));
  io.emit("NEW_DONATION", { donation });
  res.status(201).json({ success: true, data: donation });
});

// ─── Routing Proxy Fallback ──────────────────────────────────────────────

app.get("/api/route", (req, res) => {
  const { originLng, originLat, destLng, destLat } = req.query;
  if (!originLng || !originLat || !destLng || !destLat) {
    return res.status(400).json({ success: false, error: "Missing coordinates." });
  }
  res.json({
    success: true,
    data: {
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [parseFloat(originLng), parseFloat(originLat)],
          [parseFloat(destLng), parseFloat(destLat)]
        ]
      },
      properties: { distance: 1250, duration: 320 }
    }
  });
});

// ─── Admin Statistics ─────────────────────────────────────────────────────

app.get("/api/admin/stats", authMiddleware, requireRole("ADMIN"), (req, res) => {
  const total = db.prepare("SELECT COUNT(*) c FROM donations").get().c;
  const active = db.prepare("SELECT COUNT(*) c FROM donations WHERE status='AVAILABLE'").get().c;
  const claimed = db.prepare("SELECT COUNT(*) c FROM donations WHERE status='CLAIMED'").get().c;
  const completed = db.prepare("SELECT COUNT(*) c FROM donations WHERE status='COMPLETED'").get().c;
  const totalUsers = db.prepare("SELECT COUNT(*) c FROM users").get().c;
  const claimPercent = total > 0 ? Math.round(((claimed + completed) / total) * 100) : 0;

  res.json({
    success: true,
    data: { totalUsers, activeListingsCount: active, claimedDonationsCount: claimed, completedCount: completed, claimPercent }
  });
});

// ─── WebSockets ────────────────────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`);
  socket.on("disconnect", () => console.log(`[Socket] Client disconnected: ${socket.id}`));
});

// ─── Background simulator: crowdsourced alert every 45s ────────────────────
// Original bug: ran unconditionally forever even with zero clients, growing the
// in-memory array without bound. Now gated on connected clients and capped.

const MOCK_TITLES = [
  "12 Plates Curry & Roti Combo",
  "Freshly Baked Bread (approx. 5 loaves)",
  "4kg Organic Tomatoes and Salad Greens",
  "20 cups Sweet Rice Pudding (Kheer)",
  "Tray of Fresh Assorted Sandwiches",
  "15 Plates Chaat & Snacks Surplus",
  "10kg Surplus Grains and Pulses",
  "8 Boxes Sweets from Local Shop"
];
const MOCK_DESC = [
  "Untouched wedding buffet surplus. Safely packed in warm catering boxes.",
  "Leftovers from shop close. Mixed whole wheat and milk breads.",
  "Excess supply from local garden auction. Fully fresh, crisp.",
  "Delicious post-festival dessert surplus. Kept under refrigeration.",
  "Pre-packaged corporate lunch trays. Standard vegetarian recipes.",
  "Evening market stall surplus, still warm and packed for pickup.",
  "Unopened sacks from a grocery store's excess stock.",
  "End-of-day sweets from a local shop, boxed and sealed."
];
const MOCK_ADDR = [
  "Dashashwamedh Ghat Road, Varanasi",
  "Godowlia Crossing, Varanasi",
  "IP Vijaya Mall Road, Bhelupur",
  "Sarnath Temple Complex Entrance, Sarnath",
  "Mahmoorganj Market Street, Varanasi",
  "Hazratganj Market, Lucknow",
  "Gomti Nagar Extension, Lucknow",
  "Station Road, Balrampur"
];
const MOCK_COORDS = [
  { lat: 25.3075, lng: 83.0101 },
  { lat: 25.3102, lng: 83.0068 },
  { lat: 25.3039, lng: 82.9930 },
  { lat: 25.3725, lng: 83.0232 },
  { lat: 25.3218, lng: 82.9890 },
  { lat: 26.8500, lng: 80.9463 },
  { lat: 26.8580, lng: 81.0170 },
  { lat: 27.4290, lng: 82.1790 }
];
const MAX_SIMULATED_ACTIVE = 12;

setInterval(() => {
  if (io.engine.clientsCount === 0) return; // don't churn the DB with nobody watching

  const activeSimCount = db.prepare("SELECT COUNT(*) c FROM donations WHERE id LIKE 'don-sim-%' AND status='AVAILABLE'").get().c;
  if (activeSimCount >= MAX_SIMULATED_ACTIVE) return;

  const idx = Math.floor(Math.random() * MOCK_TITLES.length);
  const coord = MOCK_COORDS[idx];
  const jitterLat = coord.lat + (Math.random() - 0.5) * 0.006;
  const jitterLng = coord.lng + (Math.random() - 0.5) * 0.006;
  const id = `don-sim-${Date.now()}`;
  const expiry = new Date(Date.now() + 4 * 3600 * 1000).toISOString();
  const qty = Math.floor(Math.random() * 15) + 3;
  const unit = Math.random() > 0.5 ? "meals" : "kg";

  db.prepare(`
    INSERT INTO donations (id, title, description, quantity, unit, latitude, longitude, address, status, donor_name, source, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'AVAILABLE', 'Simulated Community Donor', 'WEB', ?)
  `).run(id, MOCK_TITLES[idx], MOCK_DESC[idx], qty, unit, jitterLat, jitterLng, MOCK_ADDR[idx], expiry);

  const donation = publicDonation(db.prepare("SELECT * FROM donations WHERE id = ?").get(id));
  io.emit("NEW_DONATION", { donation });
  console.log(`[Simulator] Broadcast: "${donation.title}"`);
}, 45000);

// Auto-expiry: every 30s, any AVAILABLE listing whose expiresAt has passed
// moves to EXPIRED — no longer claimable, dropped out of the AVAILABLE view,
// kept around under its own EXPIRED filter instead of being deleted outright.
setInterval(() => {
  const overdue = db
    .prepare("SELECT id FROM donations WHERE status = 'AVAILABLE' AND expires_at < datetime('now')")
    .all();
  if (overdue.length === 0) return;

  const markExpired = db.prepare("UPDATE donations SET status = 'EXPIRED' WHERE id = ?");
  for (const { id } of overdue) {
    markExpired.run(id);
    const donation = publicDonation(db.prepare("SELECT * FROM donations WHERE id = ?").get(id));
    io.emit("DONATION_STATUS_UPDATE", { donation });
  }
  console.log(`[Expiry] Moved ${overdue.length} listing(s) to EXPIRED`);
}, 30000);

server.listen(PORT, () => {
  console.log(`[Server] ZeroWaste API running at http://localhost:${PORT}`);
});
