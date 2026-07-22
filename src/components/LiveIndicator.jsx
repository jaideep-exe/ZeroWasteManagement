import { useSocket } from "../context/SocketContext.jsx";

export default function LiveIndicator() {
  const { connected } = useSocket();
  return (
    <div className="flex items-center gap-1.5 text-xs text-paper/50">
      <span className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-moss-400 animate-pulse-dot" : "bg-clay-500"}`} />
      {connected ? "Live" : "Reconnecting…"}
    </div>
  );
}
