export interface SyncLogEntry {
  id: string;
  timestamp: string;
  defectCode?: string;
  action: "UPLOAD" | "DELETE" | "SYNC" | "RESTORE" | "CLEAR";
  status: "SUCCESS" | "LOCAL_ONLY" | "FAILED";
  message: string;
}

const LOG_STORAGE_KEY = "sop_cacat_sync_logs";
const MAX_LOGS = 100;

export function getSyncLogs(): SyncLogEntry[] {
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as SyncLogEntry[];
  } catch (e) {
    return [];
  }
}

export function addSyncLog(entry: Omit<SyncLogEntry, "id" | "timestamp">): SyncLogEntry {
  const logs = getSyncLogs();
  const now = new Date();
  const formattedTime = now.toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const formattedDate = now.toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' });
  
  const newLog: SyncLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    timestamp: `${formattedDate}, ${formattedTime}`,
    ...entry,
  };

  const updated = [newLog, ...logs].slice(0, MAX_LOGS);
  try {
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn("Gagal menyimpan log sinkronisasi:", e);
  }

  // Event custom agar komponen UI dapat merespons pembaruan log langsung
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("sync-log-updated"));
  }
  return newLog;
}

export function clearSyncLogs(): void {
  try {
    localStorage.removeItem(LOG_STORAGE_KEY);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sync-log-updated"));
    }
  } catch (e) {}
}
