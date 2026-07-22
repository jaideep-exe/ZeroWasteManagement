import { useState, useEffect } from "react";

/**
 * Signature element: a "decay" bar that visually drains as a donation approaches
 * its expiry window — the actual stake of this product (food going bad) made
 * literal in the UI, rather than a generic progress bar or countdown number.
 */
export default function FreshnessBar({ createdAt, expiresAt, status }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(tick);
  }, []);

  const created = new Date(createdAt).getTime();
  const expires = new Date(expiresAt).getTime();
  const total = Math.max(expires - created, 1);
  const elapsed = Math.min(Math.max(now - created, 0), total);
  const remainingPct = Math.max(0, 100 - (elapsed / total) * 100);
  const minutesLeft = Math.max(0, Math.round((expires - now) / 60000));

  const isLocked = status !== "AVAILABLE";

  let colorClass = "bg-moss-500";
  let label = `${minutesLeft >= 60 ? Math.round(minutesLeft / 60) + "h" : minutesLeft + "m"} left to claim`;

  if (isLocked) {
    colorClass = "bg-char-600";
    label = status === "CLAIMED" ? "Claimed" : status === "COMPLETED" ? "Picked up" : "Expired";
  } else if (remainingPct < 20) {
    colorClass = "bg-clay-500";
  } else if (remainingPct < 50) {
    colorClass = "bg-marigold-500";
  }

  return (
    <div className="space-y-1.5">
      <div className="h-1.5 w-full bg-char-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClass} transition-all duration-1000 ease-out rounded-full`}
          style={{ width: isLocked ? "100%" : `${remainingPct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span className={isLocked ? "text-paper/40" : remainingPct < 20 ? "text-clay-400" : "text-paper/60"}>
          {label}
        </span>
        {!isLocked && remainingPct < 20 && (
          <span className="flex items-center gap-1 text-clay-400 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-clay-500 animate-pulse-dot" />
            Going fast
          </span>
        )}
      </div>
    </div>
  );
}
