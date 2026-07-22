import { useEffect, useState } from "react";
import { Users, Package, CheckCircle2, TrendingUp } from "lucide-react";
import { adminApi } from "../lib/api.js";
import { useSocket } from "../context/SocketContext.jsx";

export default function Admin() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const { events } = useSocket();

  const refresh = () => adminApi.stats().then(setStats).catch((e) => setError(e.message));

  useEffect(() => { refresh(); }, []);
  // Re-fetch stats whenever any donation event fires, keeping the dashboard live.
  useEffect(() => { if (events.length) refresh(); }, [events.length]);

  if (error) return <p className="text-clay-400 text-sm max-w-6xl mx-auto px-5 py-10">{error}</p>;
  if (!stats) return <div className="max-w-6xl mx-auto px-5 py-10 text-paper/50 text-sm">Loading…</div>;

  return (
    <div className="max-w-6xl mx-auto px-5 py-10">
      <h1 className="font-display text-3xl font-bold text-paper mb-2">Network overview</h1>
      <p className="text-paper/50 text-sm mb-8">Live across every donor, NGO, and listing in the system.</p>

      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-5">
        <StatCard icon={Users} label="Registered members" value={stats.totalUsers} color="marigold" />
        <StatCard icon={Package} label="Active listings" value={stats.activeListingsCount} color="moss" />
        <StatCard icon={CheckCircle2} label="Claimed" value={stats.claimedDonationsCount} color="moss" />
        <StatCard icon={TrendingUp} label="Claim rate" value={`${stats.claimPercent}%`} color="marigold" />
      </div>

      <div className="mt-10 bg-char-800/60 border border-char-700 rounded-2xl p-6">
        <h2 className="font-display font-semibold text-paper mb-3">Integration status</h2>
        <ul className="space-y-2 text-sm text-paper/60">
          <li>✅ Web app ↔ Backend API (Express + SQLite) — live</li>
          <li>✅ Real-time updates via Socket.io — live</li>
          <li>✅ AI service stub (spoilage check, donor notify) — running in stub mode</li>
          <li>⏳ WhatsApp bot — needs real WHATSAPP_ACCESS_TOKEN in ai-service/.env</li>
          <li>⏳ Mapbox routing — using free OpenStreetMap/Leaflet until a Mapbox token is added</li>
        </ul>
      </div>
    </div>
  );
}

const COLOR_MAP = {
  marigold: "text-marigold-400 bg-marigold-500/10",
  moss: "text-moss-400 bg-moss-500/10"
};

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-char-800/60 border border-char-700 rounded-2xl p-5">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${COLOR_MAP[color]}`}>
        <Icon size={17} />
      </div>
      <p className="font-display text-2xl font-bold text-paper">{value}</p>
      <p className="text-xs text-paper/50 mt-1">{label}</p>
    </div>
  );
}
