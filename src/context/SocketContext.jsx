import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { API_BASE_URL } from "../lib/api.js";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState([]); // append-only log other components can subscribe to

  useEffect(() => {
    const socket = io(API_BASE_URL, { transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    const pushEvent = (type) => (payload) =>
      setEvents((prev) => [...prev.slice(-49), { type, payload, ts: Date.now() }]);

    socket.on("NEW_DONATION", pushEvent("NEW_DONATION"));
    socket.on("DONATION_CLAIMED", pushEvent("DONATION_CLAIMED"));
    socket.on("DONATION_EXPIRED", pushEvent("DONATION_EXPIRED"));
    socket.on("DONATION_RESET", pushEvent("DONATION_RESET"));
    socket.on("DONATION_STATUS_UPDATE", pushEvent("DONATION_STATUS_UPDATE"));

    return () => socket.disconnect();
  }, []);

  return (
    <SocketContext.Provider value={{ connected, events }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
}
