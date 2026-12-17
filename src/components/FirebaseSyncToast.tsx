import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Cloud, CheckCircle2, AlertTriangle, RefreshCw, X, Wifi } from "lucide-react";
import { subscribeSyncToast, ToastNotification } from "../utils/toastEvent";

interface FirebaseSyncToastProps {
  isDarkMode?: boolean;
}

export const FirebaseSyncToast: React.FC<FirebaseSyncToastProps> = ({ isDarkMode = true }) => {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeSyncToast((newToast) => {
      setToasts((prev) => [newToast, ...prev].slice(0, 3)); // Max 3 visible

      // Auto dismiss after 4 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, 4200);
    });

    return () => unsubscribe();
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] pointer-events-none w-full max-w-sm px-4 flex flex-col items-center gap-2">
      <AnimatePresence>
        {toasts.map((toast) => {
          const isSuccess = toast.type === "success";
          const isError = toast.type === "error";
          const isSyncing = toast.type === "syncing";

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.9 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={`pointer-events-auto w-full backdrop-blur-md rounded-2xl border p-3 shadow-xl flex items-start gap-3 transition-colors ${
                isSuccess
                  ? isDarkMode
                    ? "bg-emerald-950/90 border-emerald-500/40 text-emerald-100 shadow-emerald-950/50"
                    : "bg-emerald-50/95 border-emerald-300 text-emerald-900 shadow-emerald-200/50"
                  : isError
                  ? isDarkMode
                    ? "bg-rose-950/90 border-rose-500/40 text-rose-100 shadow-rose-950/50"
                    : "bg-rose-50/95 border-rose-300 text-rose-900 shadow-rose-200/50"
                  : isSyncing
                  ? isDarkMode
                    ? "bg-sky-950/90 border-sky-500/40 text-sky-100 shadow-sky-950/50"
                    : "bg-sky-50/95 border-sky-300 text-sky-900 shadow-sky-200/50"
                  : isDarkMode
                  ? "bg-slate-900/90 border-slate-700 text-slate-100 shadow-slate-950/50"
                  : "bg-white/95 border-slate-200 text-slate-800 shadow-slate-200/50"
              }`}
            >
              {/* Icon Container */}
              <div
                className={`p-2 rounded-xl shrink-0 mt-0.5 border ${
                  isSuccess
                    ? "bg-emerald-500/20 border-emerald-500/30 text-emerald-400"
                    : isError
                    ? "bg-rose-500/20 border-rose-500/30 text-rose-400"
                    : isSyncing
                    ? "bg-sky-500/20 border-sky-500/30 text-sky-400"
                    : "bg-slate-500/20 border-slate-500/30 text-slate-300"
                }`}
              >
                {isSuccess && <CheckCircle2 className="w-4 h-4" />}
                {isError && <AlertTriangle className="w-4 h-4" />}
                {isSyncing && <RefreshCw className="w-4 h-4 animate-spin" />}
                {!isSuccess && !isError && !isSyncing && <Cloud className="w-4 h-4" />}
              </div>

              {/* Text content */}
              <div className="flex-1 min-w-0 pr-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs leading-snug">{toast.message}</span>
                </div>
                {toast.submessage && (
                  <p
                    className={`text-[11px] leading-tight mt-0.5 font-medium ${
                      isSuccess
                        ? isDarkMode
                          ? "text-emerald-300/80"
                          : "text-emerald-700"
                        : isError
                        ? isDarkMode
                          ? "text-rose-300/80"
                          : "text-rose-700"
                        : isDarkMode
                        ? "text-slate-300/80"
                        : "text-slate-600"
                    }`}
                  >
                    {toast.submessage}
                  </p>
                )}
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 opacity-60 hover:opacity-100 transition-opacity cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default FirebaseSyncToast;
