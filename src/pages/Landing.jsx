import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, MapPin, Users } from "lucide-react";
import { adminApi, donationsApi } from "../lib/api.js";
import DonationCard from "../components/DonationCard.jsx";
import DonationFlowAnimation from "../components/DonationFlowAnimation.jsx";

export default function Landing() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    donationsApi.list("AVAILABLE").then((data) => setRecent(data.slice(0, 3))).catch(() => {});
    adminApi.stats().catch(() => null).then((data) => setStats(data));
  }, []);

  return (
    <div>
      {/* Hero: the actual stake — a clock running out on real food, right now, near you */}
      <section className="relative overflow-hidden border-b border-char-700/60">
        <div className="absolute inset-0 bg-gradient-to-br from-marigold-500/10 via-transparent to-transparent" />
        <div className="max-w-6xl mx-auto px-5 py-20 md:py-28 relative grid lg:grid-cols-2 gap-12 items-center">
          <div className="max-w-2xl space-y-6">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-marigold-400 bg-marigold-500/10 border border-marigold-500/20 px-3 py-1.5 rounded-full">
              <Clock size={13} /> Right now in Varanasi, Lucknow & Balrampur, food is going to waste
            </span>
            <h1 className="font-display text-4xl md:text-6xl font-bold leading-[1.05] tracking-tight text-paper">
              Surplus food has a clock.
              <span className="block text-marigold-400">We race it, together.</span>
            </h1>
            <p className="text-lg text-paper/60 leading-relaxed">
              A hotel's lunch buffet. A grocer's morning sort. A bakery's unsold trays. ZeroWaste
              connects every minute of surplus to the NGOs who can get it to someone hungry before
              it expires — tracked live, claimed instantly, never wasted.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/browse" className="flex items-center gap-2 bg-marigold-500 hover:bg-marigold-600 text-char-950 font-medium px-6 py-3 rounded-xl transition-colors">
                Browse available food <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="flex items-center gap-2 bg-char-800 hover:bg-char-700 border border-char-700 text-paper font-medium px-6 py-3 rounded-xl transition-colors">
                Register as donor or NGO
              </Link>
            </div>
          </div>
          <DonationFlowAnimation />
        </div>
      </section>

      {/* Stats strip */}
      {stats && (
        <section className="border-b border-char-700/60 bg-char-800/30">
          <div className="max-w-6xl mx-auto px-5 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
            <Stat label="Active listings now" value={stats.activeListingsCount} icon={Clock} />
            <Stat label="Claimed by NGOs" value={stats.claimedDonationsCount} icon={Users} />
            <Stat label="Network members" value={stats.totalUsers} icon={Users} />
            <Stat label="Claim rate" value={`${stats.claimPercent}%`} icon={MapPin} />
          </div>
        </section>
      )}

      {/* Recent listings preview */}
      <section className="max-w-6xl mx-auto px-5 py-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-semibold text-paper">Available right now</h2>
          <Link to="/browse" className="text-sm text-marigold-400 hover:text-marigold-300 flex items-center gap-1">
            See all <ArrowRight size={14} />
          </Link>
        </div>
        {recent.length > 0 ? (
          <div className="grid md:grid-cols-3 gap-5">
            {recent.map((d) => (
              <DonationCard key={d.id} donation={d} canClaim={false} />
            ))}
          </div>
        ) : (
          <p className="text-paper/50 text-sm">No listings yet — check back shortly, or be the first to donate.</p>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-paper/40">
        <Icon size={14} />
        <span className="text-xs">{label}</span>
      </div>
      <p className="font-display text-3xl font-bold text-paper">{value}</p>
    </div>
  );
}
