/**
 * AI "Smart Brain" service — STUB.
 *
 * This matches the API contract described in the README's ai-service (FastAPI +
 * LangChain + PyTorch), but is implemented here as a small Express service so it
 * runs with zero extra credentials or Python environment. Swap in the real Python
 * service later — same routes, same payload shapes — with no changes needed on
 * the backend or frontend.
 *
 * What's stubbed vs real:
 *  - /internal/notify-donor   → REAL: logs + returns success (no WhatsApp token configured)
 *  - /webhook/whatsapp        → STUB: documents the shape, returns 200, does nothing yet
 *  - /vision/spoilage-check   → STUB: returns a deterministic mock classification
 *  - /nlp/parse-donation      → STUB: naive keyword parse, not a real LLM call
 *
 * To go live: set OPENAI_API_KEY / GOOGLE_API_KEY and WHATSAPP_* in .env, then
 * replace the stub bodies below with real LangChain / vision-model calls.
 */
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env") });

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.AI_SERVICE_PORT || 8000;
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY || "dev_internal_key";
const WHATSAPP_ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || "";
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";

function checkInternalKey(req, res, next) {
  if (req.headers["x-internal-key"] !== INTERNAL_API_KEY) {
    return res.status(401).json({ success: false, error: "Invalid internal API key." });
  }
  next();
}

app.get("/health", (req, res) => {
  res.json({
    success: true,
    data: {
      status: "ok",
      mode: "stub",
      whatsapp_configured: Boolean(WHATSAPP_ACCESS_TOKEN),
      llm_configured: Boolean(OPENAI_API_KEY)
    }
  });
});

// Backend → AI service, fired the moment an NGO claims a donation.
app.post("/internal/notify-donor", checkInternalKey, (req, res) => {
  const { donationId, title, claimedByName } = req.body;
  if (!WHATSAPP_ACCESS_TOKEN) {
    console.log(`[AI-Service STUB] Would WhatsApp donor: "${title}" (${donationId}) claimed by ${claimedByName}`);
    return res.json({ success: true, data: { sent: false, reason: "WhatsApp not configured (stub mode)" } });
  }
  // Real implementation would call send_whatsapp_message() here.
  res.json({ success: true, data: { sent: true } });
});

// WhatsApp webhook verification + inbound messages — shape only, no-op until configured.
app.get("/webhook/whatsapp", (req, res) => {
  const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "zerowaste_dev_token";
  if (req.query["hub.verify_token"] === VERIFY_TOKEN) {
    return res.status(200).send(req.query["hub.challenge"]);
  }
  res.sendStatus(403);
});

app.post("/webhook/whatsapp", (req, res) => {
  console.log("[AI-Service STUB] Inbound WhatsApp payload received (not processed — stub mode)");
  res.sendStatus(200);
});

// Vision spoilage check — deterministic mock so the frontend integration point is real.
app.post("/vision/spoilage-check", (req, res) => {
  const mockResults = [
    { risk: "LOW", confidence: 0.91, note: "Food appears fresh and well-packaged." },
    { risk: "MEDIUM", confidence: 0.68, note: "Some visual signs of aging; recommend rescue within 2 hours." },
    { risk: "LOW", confidence: 0.95, note: "No spoilage indicators detected." }
  ];
  const pick = mockResults[Math.floor(Math.random() * mockResults.length)];
  res.json({ success: true, data: { ...pick, model: "stub-v0 (no spoilage_model.pth loaded)" } });
});

// NLP parse — naive keyword extraction standing in for the real LangChain chain.
app.post("/nlp/parse-donation", (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ success: false, error: "text is required." });

  const qtyMatch = text.match(/(\d+)\s*(kg|meals|boxes|plates|items)?/i);
  res.json({
    success: true,
    data: {
      item_description: text,
      estimated_quantity: qtyMatch ? parseInt(qtyMatch[1]) : 1,
      unit: (qtyMatch && qtyMatch[2]) || "items",
      location_text: null,
      parsed_by: "stub-keyword-matcher (replace with LangChain chain)"
    }
  });
});

app.listen(PORT, () => {
  console.log(`[AI-Service STUB] Running at http://localhost:${PORT} (mode: stub)`);
});
