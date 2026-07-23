import { useState } from "react";
import { Map, List, AlertTriangle } from "lucide-react";
import { useDonations } from "../hooks/useDonations.js";
import { donationsApi } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import DonationCard from "../components/DonationCard.jsx";
import DonationMap from "../components/DonationMap.jsx";

const FILTERS = ["ALL", "AVAILABLE", "CLAIMED", "COMPLETED", "EXPIRED"];

export default function Browse() {
  const [filter, setFilter] = useState("AVAILABLE");
  const [view, setView] = useState("list");
  const [claimingId, setClaimingId] = useState(null);
  const { donations, loading, error, setDonations } = useDonations(filter);
  const { user } = useAuth();
  const toast = useToast();

  const canClaim = user?.role === "NGO" || user?.role === "ADMIN";

  const handleClaim = async (id) => {
    if (!user) {
      toast.info("Log in as an NGO to claim donations.");
      return;
    }
    setClaimingId(id);
    try {
      const { donation } = await donationsApi.claim(id);
      setDonations((prev) => prev.map((d) => (d.id === id ? donation : d)));
      toast.success(`Claimed "${donation.title}". Coordinate pickup soon — it's on the clock.`);
    } catch (err) {
      if (err.status === 409) {
        toast.error(err.message);
        // Reflect the conflict immediately rather than waiting for the next socket event.
        setDonations((prev) => prev.map((d) => (d.id === id ? { ...d, status: "CLAIMED" } : d)));
      } else {
        toast.error(err.message);
      }
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-paper">Available food</h1>
          <p className="text-paper/50 text-sm mt-1">Updates live as donors post and NGOs claim.</p>
        </div>
        <div className="flex items-center gap-1 bg-char-800 border border-char-700 rounded-lg p-1">
          <ViewBtn active={view === "list"} onClick={() => setView("list")} icon={List} label="List" />
          <ViewBtn active={view === "map"} onClick={() => setView("map")} icon={Map} label="Map" />
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-sm px-3.5 py-1.5 rounded-full border transition-colors ${
              filter === f ? "bg-marigold-500 border-marigold-500 text-char-950" : "bg-char-800 border-char-700 text-paper/60 hover:border-char-600"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {!canClaim && user?.role === "DONOR" && (
        <div className="flex items-center gap-2 text-sm text-paper/50 bg-char-800/60 border border-char-700 rounded-xl px-4 py-3 mb-6">
          <AlertTriangle size={15} className="text-marigold-400" />
          You're logged in as a donor — only NGO accounts can claim listings.
        </div>
      )}

      {error && <p className="text-clay-400 text-sm mb-4">{error}</p>}

      {loading ? (
        <div className="grid md:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : donations.length === 0 ? (
        <p className="text-paper/50 text-sm py-12 text-center">No listings match this filter right now.</p>
      ) : view === "map" ? (
        <DonationMap donations={donations} height="520px" />
      ) : (
        <div className="grid md:grid-cols-3 gap-5">
          {donations.map((d) => (
            <DonationCard key={d.id} donation={d} onClaim={handleClaim} claiming={claimingId === d.id} canClaim={canClaim} />
          ))}
        </div>
      )}
    </div>
  );
}

function ViewBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md transition-colors ${active ? "bg-char-700 text-paper" : "text-paper/50 hover:text-paper/80"}`}>
      <Icon size={14} /> {label}
    </button>
  );
}

function SkeletonCard() {
  return (
    <div className="bg-char-800/60 border border-char-700 rounded-2xl p-5 space-y-4 animate-pulse">
      <div className="h-5 bg-char-700 rounded w-3/4" />
      <div className="h-4 bg-char-700 rounded w-full" />
      <div className="h-4 bg-char-700 rounded w-1/2" />
      <div className="h-1.5 bg-char-700 rounded w-full" />
    </div>
  );
}
