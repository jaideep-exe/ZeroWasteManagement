import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { donationsApi } from "../lib/api.js";
import { useToast } from "../context/ToastContext.jsx";
import DonateQRCode from "../components/DonateQRCode.jsx";

const AI_SERVICE_URL = import.meta.env.VITE_AI_SERVICE_URL || "http://localhost:8000";

export default function Donate() {
  const [form, setForm] = useState({
    title: "", description: "", quantity: "", unit: "meals", address: "", hoursUntilExpiry: "4"
  });
  const [submitting, setSubmitting] = useState(false);
  const [spoilage, setSpoilage] = useState(null);
  const [checkingSpoilage, setCheckingSpoilage] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // Demonstrates the AI-service integration point from the README's vision_service.py —
  // currently a deterministic stub, swap the endpoint body for a real model call later.
  const runSpoilageCheck = async () => {
    setCheckingSpoilage(true);
    try {
      const res = await fetch(`${AI_SERVICE_URL}/vision/spoilage-check`, { method: "POST" });
      const json = await res.json();
      setSpoilage(json.data);
    } catch {
      toast.info("AI service isn't running — start it with `npm run ai-service` to try this.");
    } finally {
      setCheckingSpoilage(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const expiresAt = new Date(Date.now() + Number(form.hoursUntilExpiry) * 3600 * 1000).toISOString();
      await donationsApi.create({ ...form, expiresAt });
      toast.success("Listing posted — nearby NGOs were notified instantly.");
      navigate("/browse");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-5 py-12">
      <h1 className="font-display text-3xl font-bold text-paper mb-2">Post surplus food</h1>
      <p className="text-paper/50 text-sm mb-8">Goes live instantly to every NGO watching the map.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="What is it?">
          <input required value={form.title} onChange={update("title")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none"
            placeholder="e.g. 15 Fresh Packed Paneer Meals" />
        </Field>
        <Field label="Description">
          <textarea required rows={3} value={form.description} onChange={update("description")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none resize-none"
            placeholder="Condition, packaging, allergens…" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Quantity">
            <input type="number" min="1" required value={form.quantity} onChange={update("quantity")}
              className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper focus:border-marigold-500 outline-none" />
          </Field>
          <Field label="Unit">
            <select value={form.unit} onChange={update("unit")}
              className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper focus:border-marigold-500 outline-none">
              <option value="meals">meals</option>
              <option value="kg">kg</option>
              <option value="boxes">boxes</option>
              <option value="plates">plates</option>
              <option value="items">items</option>
            </select>
          </Field>
        </div>

        <Field label="Pickup address">
          <input required value={form.address} onChange={update("address")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper placeholder:text-paper/30 focus:border-marigold-500 outline-none"
            placeholder="e.g. Nadesar, Chaukaghat, Varanasi" />
        </Field>

        <Field label="Hours until it expires">
          <input type="number" min="1" max="24" required value={form.hoursUntilExpiry} onChange={update("hoursUntilExpiry")}
            className="w-full bg-char-800 border border-char-700 rounded-lg px-4 py-2.5 text-paper focus:border-marigold-500 outline-none" />
        </Field>

        {/* AI integration point */}
        <div className="bg-char-800/60 border border-char-700 rounded-xl p-4">
          <button type="button" onClick={runSpoilageCheck} disabled={checkingSpoilage}
            className="flex items-center gap-2 text-sm text-moss-400 hover:text-moss-300 disabled:opacity-50">
            <Sparkles size={15} />
            {checkingSpoilage ? "Checking…" : "Run AI freshness check"}
          </button>
          {spoilage && (
            <p className="text-xs text-paper/60 mt-2">
              Risk: <span className="text-paper/80">{spoilage.risk}</span> ({Math.round(spoilage.confidence * 100)}% confidence) — {spoilage.note}
              <span className="block text-paper/30 mt-1">{spoilage.model}</span>
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting}
          className="w-full bg-marigold-500 hover:bg-marigold-600 disabled:opacity-50 text-char-950 font-medium py-2.5 rounded-lg transition-colors">
          {submitting ? "Posting…" : "Post listing"}
        </button>
      </form>

      <div className="mt-6">
        <DonateQRCode />
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-paper/70">{label}</span>
      {children}
    </label>
  );
}
