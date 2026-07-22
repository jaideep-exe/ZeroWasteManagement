import { MapPin, Package, Sparkles } from "lucide-react";
import FreshnessBar from "./FreshnessBar.jsx";

const STATUS_STYLES = {
  AVAILABLE: "bg-marigold-500/15 text-marigold-400 border-marigold-500/30",
  CLAIMED: "bg-moss-500/15 text-moss-400 border-moss-500/30",
  COMPLETED: "bg-char-600/40 text-paper/50 border-char-600/40",
  EXPIRED: "bg-clay-500/15 text-clay-400 border-clay-500/30"
};

export default function DonationCard({ donation, onClaim, claiming, canClaim }) {
  const { title, description, quantity, unit, address, status, donor, claimedByName, source, spoilageRisk } = donation;

  return (
    <article className="group bg-char-800/60 border border-char-700 rounded-2xl p-5 flex flex-col gap-4 hover:border-marigold-500/30 transition-colors animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-lg text-paper leading-snug">{title}</h3>
            {source === "whatsapp" && (
              <span className="text-[10px] uppercase tracking-wide bg-moss-500/15 text-moss-400 px-1.5 py-0.5 rounded">
                via WhatsApp
              </span>
            )}
          </div>
          <p className="text-sm text-paper/55 line-clamp-2">{description}</p>
        </div>
        <span className={`shrink-0 text-xs font-medium px-2.5 py-1 rounded-full border ${STATUS_STYLES[status] || STATUS_STYLES.AVAILABLE}`}>
          {status}
        </span>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-paper/70">
        <span className="flex items-center gap-1.5">
          <Package size={14} className="text-marigold-400" />
          {quantity} {unit}
        </span>
        <span className="flex items-center gap-1.5 truncate">
          <MapPin size={14} className="text-marigold-400 shrink-0" />
          {address}
        </span>
      </div>

      {spoilageRisk && (
        <div className="flex items-center gap-1.5 text-xs text-paper/50">
          <Sparkles size={12} className="text-moss-400" />
          AI freshness check: <span className="text-paper/70">{spoilageRisk} risk</span>
        </div>
      )}

      <FreshnessBar createdAt={donation.createdAt} expiresAt={donation.expiresAt} status={status} />

      <div className="flex items-center justify-between pt-2 border-t border-char-700/60">
        <span className="text-xs text-paper/40 truncate">
          From <span className="text-paper/60">{donor?.name || "Anonymous donor"}</span>
        </span>
        {status === "AVAILABLE" && canClaim && (
          <button
            onClick={() => onClaim(donation.id)}
            disabled={claiming}
            className="shrink-0 text-sm font-medium bg-marigold-500 hover:bg-marigold-600 disabled:opacity-50 disabled:cursor-not-allowed text-char-950 px-4 py-1.5 rounded-lg transition-colors"
          >
            {claiming ? "Claiming…" : "Claim"}
          </button>
        )}
        {status === "CLAIMED" && claimedByName && (
          <span className="text-xs text-moss-400 truncate">Claimed by {claimedByName}</span>
        )}
      </div>
    </article>
  );
}
