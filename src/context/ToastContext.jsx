import { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

let idCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback((message, variant = "info") => {
    const id = ++idCounter;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => remove(id), 5000);
  }, [remove]);

  const toast = {
    success: (msg) => push(msg, "success"),
    error: (msg) => push(msg, "error"),
    info: (msg) => push(msg, "info")
  };

  const ICONS = { success: CheckCircle2, error: XCircle, info: Info };
  const COLORS = {
    success: "border-moss-500/40 text-moss-400",
    error: "border-clay-500/40 text-clay-400",
    info: "border-marigold-500/40 text-marigold-400"
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-4 right-4 z-[1000] flex flex-col gap-2 w-[calc(100%-2rem)] max-w-sm">
        {toasts.map((t) => {
          const Icon = ICONS[t.variant];
          return (
            <div
              key={t.id}
              className={`animate-slide-in flex items-start gap-3 bg-char-800 border ${COLORS[t.variant]} rounded-xl px-4 py-3 shadow-xl shadow-black/30`}
            >
              <Icon size={18} className="mt-0.5 shrink-0" />
              <p className="text-sm text-paper/90 flex-1">{t.message}</p>
              <button onClick={() => remove(t.id)} className="text-paper/40 hover:text-paper/80 transition-colors">
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
