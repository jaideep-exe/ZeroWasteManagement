import { useState, useEffect, useCallback, useRef } from "react";
import { donationsApi } from "../lib/api.js";
import { useSocket } from "../context/SocketContext.jsx";

export function useDonations(statusFilter = "ALL") {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { events } = useSocket();
  const lastProcessedIdx = useRef(0);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await donationsApi.list(statusFilter);
      setDonations(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Apply only new socket events since last render, merging into local state
  // instead of refetching the whole list on every event.
  useEffect(() => {
    const newEvents = events.slice(lastProcessedIdx.current);
    lastProcessedIdx.current = events.length;
    if (newEvents.length === 0) return;

    setDonations((prev) => {
      let next = [...prev];
      for (const { type, payload } of newEvents) {
        if (type === "NEW_DONATION") {
          if (statusFilter === "ALL" || statusFilter === "AVAILABLE") {
            if (!next.find((d) => d.id === payload.donation.id)) {
              next = [payload.donation, ...next];
            }
          }
        } else if (type === "DONATION_CLAIMED") {
          next = next.map((d) =>
            d.id === payload.donationId ? { ...d, status: "CLAIMED", claimedByName: payload.claimedByName } : d
          );
        } else if (type === "DONATION_RESET") {
          next = next.map((d) =>
            d.id === payload.donationId ? { ...d, status: "AVAILABLE", claimedByName: null } : d
          );
        } else if (type === "DONATION_EXPIRED") {
          next = next.filter((d) => d.id !== payload.donationId);
        } else if (type === "DONATION_STATUS_UPDATE") {
          next = next.map((d) => (d.id === payload.donation.id ? payload.donation : d));
        }
      }
      // A live status change (e.g. AVAILABLE -> EXPIRED, or -> CLAIMED) can make
      // an item no longer belong on the tab currently being viewed — drop it
      // instead of leaving a stale/mislabeled card sitting there.
      if (statusFilter !== "ALL") {
        next = next.filter((d) => d.status === statusFilter);
      }
      // Re-sort: available first, then newest — same rule the backend applies.
      return next.sort((a, b) => {
        if (a.status === "AVAILABLE" && b.status !== "AVAILABLE") return -1;
        if (a.status !== "AVAILABLE" && b.status === "AVAILABLE") return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
    });
  }, [events, statusFilter]);

  return { donations, loading, error, refresh, setDonations };
}
