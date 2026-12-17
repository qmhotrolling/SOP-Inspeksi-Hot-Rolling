export interface ToastNotification {
  id: string;
  message: string;
  submessage?: string;
  type: "success" | "error" | "info" | "syncing";
}

type ToastListener = (toast: ToastNotification) => void;
const listeners: Set<ToastListener> = new Set();

export function subscribeSyncToast(listener: ToastListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifySyncToast(toast: Omit<ToastNotification, "id">) {
  const fullToast: ToastNotification = {
    ...toast,
    id: Math.random().toString(36).substring(2, 9),
  };
  listeners.forEach((listener) => listener(fullToast));
}
