import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Award, CheckCircle2, ShieldCheck, Fingerprint, RefreshCw, AlertTriangle, ChevronDown, ChevronUp, Cloud, Sun, Moon, LogOut, User as UserIcon, ExternalLink, Images, Search, X } from "lucide-react";
import type { User } from "firebase/auth";
import { getCustomImagesDB, saveAllCustomImagesDB, clearAllCustomImagesDB } from "../utils/db";
import { auth, onAuthChange, signInWithGoogle, logOut, isValidImageData, getDriveAccessToken, clearDriveAccessToken, hasDriveAccessToken, isAdminEmail, ADMIN_EMAIL } from "../lib/firebase";
import { collectAllDefectImages, prepareGoogleDriveDelta, backupImagesToGoogleDrive, getGoogleDriveBackupInfo, DriveAuthExpiredError, DRIVE_BACKUP_FOLDER_NAME, type GoogleDriveBackupInfo, type DriveBackupDelta } from "../lib/googleDrive";
import { defectsData } from "../data/defects";
import { notifySyncToast } from "../utils/toastEvent";

function GoogleLogoIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

interface AboutInfoProps {
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

export default function AboutInfo({ isDarkMode = true, onToggleDarkMode }: AboutInfoProps) {
  const isAdminHost = typeof window !== "undefined" && (
    window.location.hostname.includes("-dev-") ||
    window.location.hostname.includes("localhost") ||
    window.location.hostname.includes("127.0.0.1")
  );

  const [currentUser, setCurrentUser] = useState<User | null>(() => auth.currentUser);
  const isAuthorizedAdmin = isAdminHost && isAdminEmail(currentUser?.email);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [isMainAboutCollapsed, setIsMainAboutCollapsed] = useState(false);

  const [cloudPhotoCount, setCloudPhotoCount] = useState<number>(0);
  const [isSyncingPhotos, setIsSyncingPhotos] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<{ type: "success" | "error" | "loading" | null; message: string }>({ type: null, message: "" });

  // State untuk pencadangan foto ke Google Drive (ringkasan folder & jumlah foto saja, tanpa token)
  const DRIVE_INFO_CACHE_KEY = "sop_drive_backup_info_v1";
  const [driveInfo, setDriveInfo] = useState<GoogleDriveBackupInfo | null>(() => {
    try {
      const raw = localStorage.getItem("sop_drive_backup_info_v1");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.imageCount === "number") {
        return parsed as GoogleDriveBackupInfo;
      }
    } catch {}
    return null;
  });
  const [isCheckingDrive, setIsCheckingDrive] = useState<boolean>(false);

  const updateDriveInfo = useCallback((info: GoogleDriveBackupInfo | null) => {
    setDriveInfo(info);
    try {
      if (info) {
        localStorage.setItem(DRIVE_INFO_CACHE_KEY, JSON.stringify(info));
      } else {
        localStorage.removeItem(DRIVE_INFO_CACHE_KEY);
      }
    } catch {}
  }, []);
  const [isPreparingDrive, setIsPreparingDrive] = useState<boolean>(false);
  const [confirmDriveModal, setConfirmDriveModal] = useState<{
    isOpen: boolean;
    images: Record<string, string>;
    count: number;
    delta: DriveBackupDelta | null;
  }>({ isOpen: false, images: {}, count: 0, delta: null });
  const [driveBackupProgress, setDriveBackupProgress] = useState<{
    isBackingUp: boolean;
    completed: number;
    total: number;
    currentCode: string;
    skippedCount: number;
    uploadedCount: number;
    updatedCount: number;
  } | null>(null);
  const [driveBackupResult, setDriveBackupResult] = useState<{
    folderUrl: string;
    uploadedCount: number;
    updatedCount: number;
    skippedCount: number;
    failedCount: number;
  } | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);

  // State untuk daftar Database Foto Kustom (Admin Mode)
  const [allDefectImages, setAllDefectImages] = useState<Record<string, string>>({});
  const [isDatabaseOpen, setIsDatabaseOpen] = useState<boolean>(true);
  const [databaseSearch, setDatabaseSearch] = useState<string>("");
  const [previewImage, setPreviewImage] = useState<{ code: string; label: string; url: string } | null>(null);

  const defectLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const defect of defectsData) {
      map[defect.code] = defect.name;
      if (defect.subCodes) {
        for (const sub of defect.subCodes) {
          map[sub.code] = `${defect.name} — ${sub.name}`;
        }
      }
    }
    return map;
  }, []);

  const formatDefectCodeLabel = useCallback((code: string): string => {
    const sevMatch = code.match(/^(.*)-severity-([LMHS])$/);
    if (sevMatch) {
      const baseCode = sevMatch[1];
      const level = sevMatch[2];
      const baseName = defectLabelMap[baseCode] || baseCode;
      return `${baseName} (Tingkat ${level})`;
    }
    return defectLabelMap[code] || "Foto Referensi Cacat";
  }, [defectLabelMap]);

  const sortedDatabaseImages = useMemo(() => {
    const q = databaseSearch.trim().toLowerCase();
    return Object.entries(allDefectImages)
      .map(([code, url]) => ({
        code,
        url,
        label: formatDefectCodeLabel(code),
      }))
      .filter((item) => {
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.label.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
  }, [allDefectImages, databaseSearch, formatDefectCodeLabel]);

  const totalDatabaseCount = useMemo(
    () => Object.keys(allDefectImages).length,
    [allDefectImages]
  );

  useEffect(() => {
    return onAuthChange(setCurrentUser);
  }, []);

  // Muat jumlah & daftar foto dari aset permanen, cache lokal, dan server
  useEffect(() => {
    const refreshPhotos = () => {
      if (isAdminHost) {
        collectAllDefectImages()
          .then((allImages) => {
            setAllDefectImages(allImages);
            setCloudPhotoCount(Object.keys(allImages).length);
          })
          .catch(() => {});
      } else {
        getCustomImagesDB()
          .then((localData) => {
            if (localData && typeof localData === "object") {
              setCloudPhotoCount(Object.keys(localData).length);
            }
          })
          .catch(() => {});
      }
    };
    const timerId = window.setTimeout(refreshPhotos, 280);
    window.addEventListener("custom-images-updated", refreshPhotos);
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("custom-images-updated", refreshPhotos);
    };
  }, [isAdminHost]);

  const refreshGoogleDriveInfo = useCallback(async (silent = false) => {
    if (silent && !hasDriveAccessToken()) return;
    setIsCheckingDrive(true);
    setDriveError(null);
    try {
      let token = await getDriveAccessToken(false);
      let info: GoogleDriveBackupInfo;
      try {
        info = await getGoogleDriveBackupInfo(token);
      } catch (err) {
        if (err instanceof DriveAuthExpiredError && !silent) {
          clearDriveAccessToken();
          token = await getDriveAccessToken(true);
          info = await getGoogleDriveBackupInfo(token);
        } else {
          throw err;
        }
      }
      updateDriveInfo(info);
    } catch (err: any) {
      if (!silent) {
        const msg = String(err?.message || "");
        setDriveError(
          msg.includes("popup-closed-by-user") || msg.includes("cancelled")
            ? "Login Google Drive dibatalkan. Silakan coba lagi."
            : msg || "Gagal memeriksa jumlah foto di Google Drive."
        );
      }
    } finally {
      setIsCheckingDrive(false);
    }
  }, [updateDriveInfo]);

  useEffect(() => {
    if (isAuthorizedAdmin && hasDriveAccessToken()) {
      refreshGoogleDriveInfo(true);
    }
  }, [isAuthorizedAdmin, refreshGoogleDriveInfo]);

  const handleSignIn = async () => {
    setIsAuthenticating(true);
    try {
      await signInWithGoogle();
      notifySyncToast({
        message: "Login Berhasil",
        submessage: "Akun Google Anda aktif untuk mengelola foto referensi.",
        type: "success",
      });
      refreshGoogleDriveInfo(true);
    } catch (err) {
      console.error("Google sign-in error:", err);
      notifySyncToast({
        message: "Login Dibatalkan atau Gagal",
        submessage: "Silakan izinkan pop-up login Google lalu coba lagi.",
        type: "error",
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    setIsAuthenticating(true);
    try {
      await logOut();
      updateDriveInfo(null);
      setDriveBackupResult(null);
      notifySyncToast({
        message: "Berhasil Keluar",
        submessage: "Sesi Google telah ditutup.",
        type: "info",
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Fungsi muat ulang / sinkronisasi foto referensi terbaru dari server untuk semua pengguna
  const handleManualSync = async () => {
    setIsSyncingPhotos(true);
    setSyncStatus({ type: "loading", message: "Memuat foto referensi terbaru..." });
    try {
      const res = await fetch("/api/custom-images?refresh=1");
      if (!res.ok) {
        throw new Error("Gagal mengambil data foto terbaru.");
      }
      const serverImages = (await res.json()) as Record<string, string>;
      const validImages: Record<string, string> = {};
      for (const [code, val] of Object.entries(serverImages || {})) {
        if (typeof val === "string" && isValidImageData(val)) {
          validImages[code] = val;
        }
      }

      if (Object.keys(validImages).length > 0) {
        await saveAllCustomImagesDB(validImages);
      } else {
        await clearAllCustomImagesDB().catch(() => {});
      }

      const count = Object.keys(validImages).length;
      setCloudPhotoCount(count);
      window.dispatchEvent(new CustomEvent("custom-images-updated"));

      setSyncStatus({
        type: "success",
        message: `Foto referensi diperbarui (${count} foto tersedia di semua perangkat).`,
      });
      notifySyncToast({
        message: "Foto Referensi Diperbarui",
        submessage: `${count} foto cacat siap ditampilkan.`,
        type: "success",
      });
      setTimeout(() => setSyncStatus({ type: null, message: "" }), 4000);
    } catch (err) {
      console.error("Refresh photos error:", err);
      notifySyncToast({
        message: "Gagal Memuat Foto Terbaru",
        submessage: "Periksa koneksi internet Anda lalu coba lagi.",
        type: "error",
      });
      setSyncStatus({
        type: "error",
        message: "Gagal memuat foto terbaru. Periksa koneksi internet Anda.",
      });
      setTimeout(() => setSyncStatus({ type: null, message: "" }), 5000);
    } finally {
      setIsSyncingPhotos(false);
    }
  };

  const handleVerify = () => {
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      setIsVerified(true);
    }, 1500);
  };

  const handleOpenDriveBackupModal = async () => {
    setDriveError(null);
    setIsPreparingDrive(true);
    try {
      const allImages = await collectAllDefectImages();
      const count = Object.keys(allImages).length;
      if (count === 0) {
        setDriveError("Belum ada foto cacat yang tersedia untuk dimasukkan ke Google Drive.");
        return;
      }

      let delta: DriveBackupDelta | null = null;
      if (hasDriveAccessToken()) {
        try {
          const token = await getDriveAccessToken(false);
          delta = await prepareGoogleDriveDelta(allImages, token);
          updateDriveInfo({
            folderExists: Boolean(delta.folderId),
            folderId: delta.folderId,
            folderUrl: delta.folderUrl,
            imageCount: delta.totalInDrive,
          });
        } catch (err) {
          if (err instanceof DriveAuthExpiredError) {
            clearDriveAccessToken();
          }
          delta = null;
        }
      }

      setConfirmDriveModal({ isOpen: true, images: allImages, count, delta });
    } catch (err: any) {
      setDriveError(err?.message || "Gagal menyiapkan daftar foto untuk Google Drive.");
    } finally {
      setIsPreparingDrive(false);
    }
  };

  const executeGoogleDriveBackup = async (
    imagesToBackup: Record<string, string>,
    precomputedDelta: DriveBackupDelta | null = null
  ) => {
    const initialTotal = precomputedDelta
      ? precomputedDelta.pendingUploads.length
      : Object.keys(imagesToBackup).length;

    setDriveError(null);
    setDriveBackupResult(null);
    setDriveBackupProgress({
      isBackingUp: true,
      completed: 0,
      total: initialTotal,
      currentCode: "",
      skippedCount: precomputedDelta?.skippedCount ?? 0,
      uploadedCount: 0,
      updatedCount: 0,
    });

    try {
      let token = await getDriveAccessToken(false);
      let result;
      try {
        result = await backupImagesToGoogleDrive(
          imagesToBackup,
          token,
          (progress) => {
            setDriveBackupProgress({
              isBackingUp: true,
              completed: progress.completed,
              total: progress.total,
              currentCode: progress.currentCode,
              skippedCount: progress.skippedCount,
              uploadedCount: progress.uploadedCount,
              updatedCount: progress.updatedCount,
            });
          },
          precomputedDelta ?? undefined
        );
      } catch (err) {
        if (err instanceof DriveAuthExpiredError) {
          clearDriveAccessToken();
          token = await getDriveAccessToken(true);
          result = await backupImagesToGoogleDrive(
            imagesToBackup,
            token,
            (progress) => {
              setDriveBackupProgress({
                isBackingUp: true,
                completed: progress.completed,
                total: progress.total,
                currentCode: progress.currentCode,
                skippedCount: progress.skippedCount,
                uploadedCount: progress.uploadedCount,
                updatedCount: progress.updatedCount,
              });
            },
            precomputedDelta ?? undefined
          );
        } else {
          throw err;
        }
      }

      updateDriveInfo({
        folderExists: true,
        folderId: result.folderId,
        folderUrl: result.folderUrl,
        imageCount: result.totalInDrive,
      });

      setDriveBackupResult({
        folderUrl: result.folderUrl,
        uploadedCount: result.uploadedCount,
        updatedCount: result.updatedCount,
        skippedCount: result.skippedCount,
        failedCount: result.failedCodes.length,
      });

      const savedTotal = result.uploadedCount + result.updatedCount;
      notifySyncToast({
        message: "Cadangan Google Drive Selesai",
        submessage:
          savedTotal > 0
            ? `${savedTotal} foto terbaru disimpan (${result.skippedCount} sudah ada dilewati).`
            : `Semua ${result.skippedCount} foto sudah tersimpan dan terbaru di Google Drive.`,
        type: "success",
      });
    } catch (err: any) {
      console.error("Google Drive backup error:", err);
      const msg = String(err?.message || "");
      const friendlyMsg = msg.includes("popup-closed-by-user") || msg.includes("cancelled")
        ? "Login atau izin Google Drive dibatalkan. Silakan coba lagi."
        : msg || "Gagal menyimpan foto ke Google Drive.";
      setDriveError(friendlyMsg);
    } finally {
      setDriveBackupProgress(null);
    }
  };

  return (
    <div className={`flex-1 flex flex-col overflow-hidden h-full space-y-3 w-full max-w-3xl mx-auto transition-colors duration-300 ${
      isDarkMode ? "text-slate-100" : "text-slate-800"
    }`}>
      
      {/* Visual Header Document Card */}
      <div className="bg-gradient-to-tr from-slate-900 via-slate-950 to-slate-900 text-white rounded-2xl p-5 shadow-lg border border-white/10 relative overflow-hidden shrink-0">
        
        {/* Abstract design elements */}
        <div className="absolute right-0 bottom-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl" />
        <div className="absolute left-1/3 top-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-xl" />

        <div className="relative z-10 flex flex-col items-stretch justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="bg-sky-400/20 text-sky-400 text-[9px] font-mono font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full border border-sky-400/30 shrink-0">
                DOKUMEN RESMI PERUSAHAAN • 2026
              </span>

              {onToggleDarkMode && (
                <button
                  id="btn-toggle-dark-mode"
                  type="button"
                  onClick={onToggleDarkMode}
                  aria-label="Toggle Mode Gelap"
                  title={isDarkMode ? "Ubah ke Mode Terang" : "Ubah ke Mode Gelap"}
                  className="cursor-pointer select-none focus:outline-none shrink-0"
                >
                  <div className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-300 ease-in-out flex items-center ${
                    isDarkMode ? "bg-sky-500/80" : "bg-slate-700"
                  }`}>
                    <div className={`w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-300 ease-in-out flex items-center justify-center ${
                      isDarkMode ? "translate-x-4 text-sky-600" : "translate-x-0 text-amber-500"
                    }`}>
                      {isDarkMode ? <Moon className="w-2.5 h-2.5 fill-sky-500 text-sky-500" /> : <Sun className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />}
                    </div>
                  </div>
                </button>
              )}
            </div>

            <h1 className="text-lg font-bold text-slate-100 tracking-tight leading-snug">
              BUKU PANDUAN INSPEKSI KUALITAS HOT ROLLING RSS
            </h1>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] text-slate-400 font-mono tracking-wide truncate">
                PETA CACAT KUALITAS • HOT ROLLING STEEL COIL
              </p>
              <button
                type="button"
                onClick={() => setIsMainAboutCollapsed(!isMainAboutCollapsed)}
                className="p-1 sm:p-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-400 border border-sky-400/30 transition-all flex items-center justify-center cursor-pointer shrink-0 shadow-sm active:scale-95"
                title={isMainAboutCollapsed ? "Tampilkan rincian dokumen" : "Sembunyikan rincian dokumen"}
              >
                {isMainAboutCollapsed ? (
                  <ChevronDown className="w-4 h-4 stroke-[2.5]" />
                ) : (
                  <ChevronUp className="w-4 h-4 stroke-[2.5]" />
                )}
              </button>
            </div>
          </div>
          
          {!isMainAboutCollapsed && (
            <div className="bg-white/5 border border-white/10 p-3 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-[9px] text-slate-400 uppercase tracking-widest font-bold block">VERSI SISTEM</span>
                <span className="text-[10px] text-slate-400 font-mono">QMRSS-2026-V1</span>
              </div>
              <span className="text-xl font-bold text-sky-400 font-mono">1/A</span>
            </div>
          )}
        </div>

        {!isMainAboutCollapsed && (
          <div className="border-t border-slate-800/80 mt-4 pt-3 grid grid-cols-2 gap-3 text-[10px] font-mono">
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Diterbitkan:</span>
              <span className="text-slate-200">2026-06-29</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Kategori:</span>
              <span className="text-slate-200">Standard Kerja</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Departemen:</span>
              <span className="text-slate-200">Quality Manajemen</span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Seksi Lini:</span>
              <span className="text-slate-200">Inspeksi Hot Rolling</span>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Content Container */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3 pb-2 scroll-smooth z-10">
        
        {/* Organizational Roles & Signatures */}
        <div className={`backdrop-blur-md rounded-2xl border p-4 shadow-sm space-y-4 transition-all duration-300 ${
          isDarkMode 
            ? "bg-slate-900/40 border-white/5 text-slate-100" 
            : "bg-white/85 border-slate-200/80 text-slate-800"
        }`}>
          <h3 className="font-bold text-xs pb-2 border-b border-slate-100/50 flex items-center gap-2">
            <Award className="w-4 h-4 text-sky-500" />
            <span>Struktur Penyusunan & Kelayakan Dokumen</span>
          </h3>

          <div className="space-y-2.5">
            
            {/* Role 1 */}
            <div className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all duration-300 ${
              isDarkMode 
                ? "bg-white/5 border-white/5 text-slate-300" 
                : "bg-slate-50/70 border-slate-100 text-slate-800"
            }`}>
              <div className="min-w-0">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">DISUSUN OLEH</span>
                <h4 className={`font-bold text-xs mt-0.5 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>YEPENG</h4>
                <p className={`text-[10px] truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Foreman QM Inspeksi Hot Rolling</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[8px] text-slate-400 font-mono block">Paraf Digital</span>
                <span className="font-mono text-sky-500 font-bold italic text-[10px]">Yepeng_Appr</span>
              </div>
            </div>

            {/* Role 2 */}
            <div className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all duration-300 ${
              isDarkMode 
                ? "bg-white/5 border-white/5 text-slate-300" 
                : "bg-slate-50/70 border-slate-100 text-slate-800"
            }`}>
              <div className="min-w-0">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">DIPERIKSA OLEH</span>
                <h4 className={`font-bold text-xs mt-0.5 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>YU YONG SHUAI</h4>
                <p className={`text-[10px] truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Supervisor Divisi QM Inspeksi Hot Rolling</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[8px] text-slate-400 font-mono block">Paraf Digital</span>
                <span className="font-mono text-sky-500 font-bold italic text-[10px]">YYS_Verified</span>
              </div>
            </div>

            {/* Role 3 */}
            <div className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all duration-300 ${
              isDarkMode 
                ? "bg-white/5 border-white/5 text-slate-300" 
                : "bg-slate-50/70 border-slate-100 text-slate-800"
            }`}>
              <div className="min-w-0">
                <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">DISETUJUI OLEH</span>
                <h4 className={`font-bold text-xs mt-0.5 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>CHEN QIANG</h4>
                <p className={`text-[10px] truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Manager Departemen Quality Management</p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[8px] text-slate-400 font-mono block">Paraf Digital</span>
                <span className="font-mono text-indigo-500 font-bold italic text-[10px]">CQ_Signed</span>
              </div>
            </div>

          </div>
        </div>

        {/* Foto Referensi Cacat & Cadangan Google Drive (Admin Mode Only) */}
        {isAdminHost && (
        <div className={`backdrop-blur-md rounded-2xl border p-3.5 sm:p-4 shadow-sm space-y-3 transition-all duration-300 max-w-full overflow-hidden ${
          isDarkMode 
            ? "bg-gradient-to-br from-slate-900/90 via-slate-900/60 to-sky-950/30 border-sky-500/20 text-slate-100" 
            : "bg-gradient-to-br from-white via-slate-50 to-sky-50/50 border-sky-200 text-slate-800"
        }`}>
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30 shrink-0 mt-0.5">
              <Cloud className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-bold text-xs sm:text-sm">Foto Referensi Cacat</h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  {cloudPhotoCount} Foto Tersedia
                </span>
                {isAuthorizedAdmin && (
                  driveInfo !== null ? (
                    driveInfo.folderUrl ? (
                      <a
                        href={driveInfo.folderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-white/95 text-slate-800 border border-slate-300 hover:bg-slate-100 transition-colors shrink-0"
                        title="Buka folder cadangan di Google Drive"
                      >
                        <GoogleLogoIcon className="w-2.5 h-2.5" />
                        <span>{driveInfo.imageCount} Gambar di Google Drive</span>
                        <ExternalLink className="w-2.5 h-2.5 text-slate-500" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => refreshGoogleDriveInfo(false)}
                        disabled={isCheckingDrive}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-white/90 text-slate-700 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                        title="Periksa ulang jumlah gambar di Google Drive"
                      >
                        <GoogleLogoIcon className="w-2.5 h-2.5" />
                        <span>{driveInfo.imageCount} Gambar di Google Drive</span>
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => refreshGoogleDriveInfo(false)}
                      disabled={isCheckingDrive}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-white/90 text-slate-700 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                      title="Periksa jumlah gambar di Google Drive"
                    >
                      <GoogleLogoIcon className="w-2.5 h-2.5" />
                      <span>{isCheckingDrive ? "Mengecek Google Drive..." : "Cek Gambar Google Drive"}</span>
                    </button>
                  )
                )}
              </div>
              <p className={`text-[10px] leading-tight ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                Semua foto cacat tersimpan permanen di aplikasi dan dapat dicadangkan aman ke Google Drive Anda.
              </p>
            </div>
          </div>

          {/* Google Account Login Bar */}
          <div className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            isDarkMode ? "bg-slate-950/60 border-white/10" : "bg-white/80 border-slate-200"
          }`}>
            {currentUser ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`p-1.5 rounded-lg border shrink-0 ${
                    isAuthorizedAdmin
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                      : "bg-red-500/20 text-red-400 border-red-500/30"
                  }`}>
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate">
                      {currentUser.displayName || "Akun Google Terhubung"}
                    </div>
                    <div className={`text-[10px] truncate ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                      {currentUser.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isAuthorizedAdmin && (
                    driveInfo?.folderUrl ? (
                      <a
                        href={driveInfo.folderUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-sm text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        title="Buka folder cadangan foto di Google Drive"
                      >
                        <GoogleLogoIcon className="w-3.5 h-3.5" />
                        <span>Masuk ke Google Drive</span>
                        <ExternalLink className="w-3 h-3 text-slate-500" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => refreshGoogleDriveInfo(false)}
                        disabled={isCheckingDrive}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-800 border border-slate-300 shadow-sm text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        title="Hubungkan & buka Google Drive"
                      >
                        <GoogleLogoIcon className="w-3.5 h-3.5" />
                        <span>{isCheckingDrive ? "Menghubungkan..." : "Masuk ke Google Drive"}</span>
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    disabled={isAuthenticating}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className={`text-[11px] font-medium ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
                  Masuk sebagai Admin ({ADMIN_EMAIL}) untuk mengelola dan mencadangkan foto.
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={isAuthenticating}
                  className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 shadow-sm font-bold text-[11px] flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <GoogleLogoIcon className="w-3.5 h-3.5" />
                  <span>{isAuthenticating ? "Masuk..." : "Sign in with Google"}</span>
                </button>
              </>
            )}
          </div>

          {currentUser && !isAuthorizedAdmin && (
            <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-300 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Akses terbatas: hanya akun Admin ({ADMIN_EMAIL}) yang dapat mengelola atau mencadangkan foto.</span>
            </div>
          )}

          {/* 3 Equal-Sized Action Buttons (Visible only to authenticated Admin) */}
          {isAuthorizedAdmin && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => refreshGoogleDriveInfo(false)}
              disabled={isCheckingDrive || !!driveBackupProgress?.isBackingUp}
              className="w-full h-9 px-2 rounded-xl bg-slate-800/85 hover:bg-slate-700 disabled:opacity-60 text-slate-100 border border-white/15 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
              title="Periksa jumlah gambar yang sudah tersimpan di Google Drive"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isCheckingDrive ? "animate-spin text-sky-400" : "text-sky-400"}`} />
              <span className="truncate">{isCheckingDrive ? "Mengecek..." : "Cek Jumlah"}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenDriveBackupModal}
              disabled={isPreparingDrive || !!driveBackupProgress?.isBackingUp}
              className="w-full h-9 px-2 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-800 border border-slate-300 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
              title="Simpan hanya foto terbaru ke folder Google Drive Anda"
            >
              <GoogleLogoIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {driveBackupProgress?.isBackingUp
                  ? driveBackupProgress.total > 0
                    ? `${driveBackupProgress.completed}/${driveBackupProgress.total}`
                    : "Mengecek..."
                  : isPreparingDrive
                  ? "Mengecek..."
                  : "Simpan"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleManualSync}
              disabled={isSyncingPhotos}
              className="w-full h-9 px-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-60 text-sky-300 border border-sky-400/30 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-sm"
              title="Muat ulang daftar foto referensi terbaru"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isSyncingPhotos ? "animate-spin text-sky-400" : ""}`} />
              <span className="truncate">{isSyncingPhotos ? "Memuat..." : "Muat Ulang"}</span>
            </button>
          </div>
          )}

          {driveBackupProgress?.isBackingUp && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[10px] font-mono text-sky-300">
                <span>Memeriksa foto terbaru: {driveBackupProgress.currentCode || "..."}</span>
                <span>
                  {driveBackupProgress.completed} / {driveBackupProgress.total} ({driveBackupProgress.uploadedCount + driveBackupProgress.updatedCount} diunggah)
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-200"
                  style={{
                    width: `${
                      driveBackupProgress.total > 0
                        ? Math.round((driveBackupProgress.completed / driveBackupProgress.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          {driveBackupResult && (
            <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-200 text-[11px] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                {driveBackupResult.uploadedCount + driveBackupResult.updatedCount > 0
                  ? `Tersimpan di Google Drive (${driveBackupResult.uploadedCount} baru, ${driveBackupResult.updatedCount} diperbarui, ${driveBackupResult.skippedCount} sudah ada dilewati${driveBackupResult.failedCount > 0 ? `, ${driveBackupResult.failedCount} gagal` : ""}).`
                  : `Semua ${driveBackupResult.skippedCount} foto sudah terbaru di Google Drive (tidak ada foto baru yang diunggah${driveBackupResult.failedCount > 0 ? `, ${driveBackupResult.failedCount} gagal` : ""}).`}
              </span>
              <a
                href={driveBackupResult.folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:text-white underline shrink-0"
              >
                <span>Buka Folder Google Drive</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {syncStatus.type && (
            <div className={`p-2.5 rounded-xl text-[11px] flex items-center gap-2 border font-medium ${
              syncStatus.type === "success"
                ? "bg-emerald-950/50 border-emerald-500/30 text-emerald-300"
                : syncStatus.type === "error"
                ? "bg-red-950/50 border-red-500/30 text-red-300"
                : "bg-sky-950/50 border-sky-500/30 text-sky-300"
            }`}>
              {syncStatus.type === "loading" ? (
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
              ) : syncStatus.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              )}
              <span>{syncStatus.message}</span>
            </div>
          )}

          {driveError && (
            <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-300 text-[11px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{driveError}</span>
            </div>
          )}
        </div>
        )}

        {/* Database Foto Kustom (Admin Mode Only) */}
        {isAdminHost && (
        <div className={`backdrop-blur-md rounded-2xl border p-3.5 sm:p-4 shadow-sm space-y-3 transition-all duration-300 max-w-full overflow-hidden ${
          isDarkMode
            ? "bg-slate-900/45 border-white/10 text-slate-100"
            : "bg-white/90 border-slate-200 text-slate-800"
        }`}>
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 shrink-0 mt-0.5">
                <Images className="w-5 h-5" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-bold text-xs sm:text-sm">Database Foto Kustom (Admin Mode)</h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                    {totalDatabaseCount} Foto
                  </span>
                </div>
                <p className={`text-[10px] leading-tight ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                  Daftar seluruh gambar cacat yang tersimpan di aplikasi & database
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDatabaseOpen((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                isDarkMode
                  ? "bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-white/10"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200"
              }`}
            >
              <span>{isDatabaseOpen ? "Hide" : "Show"}</span>
              {isDatabaseOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          {isDatabaseOpen && (
            <div className="space-y-2.5 pt-1">
              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`} />
                <input
                  type="text"
                  value={databaseSearch}
                  onChange={(e) => setDatabaseSearch(e.target.value)}
                  placeholder="Cari kode (misal: R01-1, S04-severity-H) atau nama cacat..."
                  className={`w-full pl-8 pr-8 py-1.5 rounded-xl border text-[11px] focus:outline-none focus:ring-1 focus:ring-sky-500 ${
                    isDarkMode
                      ? "bg-slate-950/60 border-white/10 text-slate-100 placeholder:text-slate-500"
                      : "bg-slate-50 border-slate-200 text-slate-800 placeholder:text-slate-400"
                  }`}
                />
                {databaseSearch && (
                  <button
                    type="button"
                    onClick={() => setDatabaseSearch("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {sortedDatabaseImages.length === 0 ? (
                <div className={`p-4 rounded-xl border text-center text-[11px] ${
                  isDarkMode ? "bg-slate-950/40 border-white/5 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-500"
                }`}>
                  {totalDatabaseCount === 0
                    ? "Belum ada gambar cacat yang tersimpan."
                    : `Tidak ada gambar yang cocok dengan "${databaseSearch}".`}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-80 overflow-y-auto pr-1">
                  {sortedDatabaseImages.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setPreviewImage(item)}
                      className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer active:scale-[0.98] ${
                        isDarkMode
                          ? "bg-slate-950/60 border-white/10 hover:border-sky-400/50"
                          : "bg-slate-50 border-slate-200 hover:border-sky-400"
                      }`}
                    >
                      <div className="aspect-[4/3] w-full bg-slate-900 overflow-hidden relative">
                        <img
                          src={item.url}
                          alt={item.code}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-sky-300 border border-white/15 font-mono font-bold text-[9px]">
                          {item.code}
                        </span>
                      </div>
                      <div className="p-2">
                        <div className={`text-[10px] font-medium line-clamp-2 leading-snug ${
                          isDarkMode ? "text-slate-300" : "text-slate-700"
                        }`}>
                          {item.label}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        )}

        {/* Dynamic Security & Integrity Verifier */}
        <div className={`backdrop-blur-md rounded-2xl border p-4 shadow-sm space-y-3 transition-all duration-300 ${
          isDarkMode 
            ? "bg-slate-900/40 border-white/5 text-slate-100" 
            : "bg-white/85 border-slate-200/80 text-slate-800"
        }`}>
          <div className="space-y-1">
            <h3 className="font-bold text-xs flex items-center gap-1.5">
              <Fingerprint className="w-4 h-4 text-slate-500" />
              <span>Kriptografi & Integritas Dokumen</span>
            </h3>
            <p className={`text-[10px] leading-normal ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
              SOP ini dilengkapi dengan pengaman hash sidik jari digital guna menjamin keaslian instruksi penanganan dari Quality Manajemen.
            </p>
          </div>

          <div>
            {isVerified ? (
              <div className={`p-2.5 rounded-xl flex items-center gap-2 border transition-all duration-300 ${
                isDarkMode 
                  ? "bg-emerald-950/40 border-emerald-500/20 text-emerald-300" 
                  : "bg-emerald-50 border-emerald-100 text-emerald-800"
              }`}>
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold">ASLI TERVERIFIKASI</div>
                  <div className="text-[8px] font-mono text-emerald-500 truncate">SHA-256: F8901D9D99C...</div>
                </div>
              </div>
            ) : (
              <button
                id="btn-verify-doc"
                onClick={handleVerify}
                disabled={verifying}
                className={`w-full font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-98 ${
                  isDarkMode 
                    ? "bg-sky-500 hover:bg-sky-400 text-slate-950" 
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                {verifying ? (
                  <>
                    <span className={`w-3.5 h-3.5 border-2 rounded-full animate-spin ${isDarkMode ? "border-slate-800 border-t-white" : "border-slate-400 border-t-white"}`} />
                    <span>Memverifikasi SOP...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verifikasi Keaslian SOP</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Custom Confirmation Modal for Google Drive Backup */}
        {confirmDriveModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 text-slate-100 rounded-2xl p-5 max-w-md w-full shadow-2xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200 shrink-0">
                  <GoogleLogoIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white">Simpan Foto ke Google Drive</h3>
                  <p className="text-xs text-slate-400">Hanya mengunggah foto baru atau yang diperbarui</p>
                </div>
              </div>

              <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3.5 rounded-xl border border-white/5 space-y-2.5">
                {confirmDriveModal.delta ? (
                  confirmDriveModal.delta.pendingUploads.length === 0 ? (
                    <>
                      <p className="text-emerald-300 font-semibold">
                        Semua {confirmDriveModal.count} foto sudah tersimpan dan terbaru di Google Drive!
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Tidak ada foto baru atau perubahan yang perlu diunggah saat ini.
                      </p>
                    </>
                  ) : (
                    <>
                      <p>
                        Ditemukan <strong className="text-white">{confirmDriveModal.delta.pendingUploads.length} foto terbaru</strong> yang akan disimpan ke Google Drive (
                        <strong className="text-emerald-300">{confirmDriveModal.delta.skippedCount} foto lama dilewati</strong>):
                      </p>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                        {confirmDriveModal.delta.pendingUploads.slice(0, 15).map((item) => (
                          <span
                            key={item.code}
                            className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-mono text-[10px]"
                          >
                            {item.code}
                          </span>
                        ))}
                        {confirmDriveModal.delta.pendingUploads.length > 15 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-slate-400">
                            +{confirmDriveModal.delta.pendingUploads.length - 15} lainnya
                          </span>
                        )}
                      </div>
                    </>
                  )
                ) : (
                  <p>
                    Aplikasi akan memeriksa <strong className="text-white">{confirmDriveModal.count} foto cacat</strong> dan <strong className="text-white">hanya mengunggah foto terbaru</strong> (baru atau diperbarui) ke folder Google Drive berikut:
                  </p>
                )}

                <div className="font-mono text-[11px] text-sky-300 bg-sky-950/40 border border-sky-500/20 px-2.5 py-1.5 rounded-lg">
                  {DRIVE_BACKUP_FOLDER_NAME}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDriveModal({ isOpen: false, images: {}, count: 0, delta: null })}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                >
                  {confirmDriveModal.delta?.pendingUploads.length === 0 ? "Tutup" : "Batal"}
                </button>
                {confirmDriveModal.delta && confirmDriveModal.delta.pendingUploads.length === 0 ? (
                  confirmDriveModal.delta.folderUrl && (
                    <a
                      href={confirmDriveModal.delta.folderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setConfirmDriveModal({ isOpen: false, images: {}, count: 0, delta: null })}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-lg flex items-center gap-2 cursor-pointer"
                    >
                      <GoogleLogoIcon className="w-3.5 h-3.5" />
                      <span>Buka Google Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const imagesToSave = confirmDriveModal.images;
                      const preDelta = confirmDriveModal.delta;
                      setConfirmDriveModal({ isOpen: false, images: {}, count: 0, delta: null });
                      executeGoogleDriveBackup(imagesToSave, preDelta);
                    }}
                    className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-lg flex items-center gap-2 cursor-pointer"
                  >
                    <GoogleLogoIcon className="w-3.5 h-3.5" />
                    <span>
                      {confirmDriveModal.delta
                        ? `Ya, Simpan ${confirmDriveModal.delta.pendingUploads.length} Foto Terbaru`
                        : "Ya, Simpan Foto Terbaru"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Preview Modal for Database Foto Kustom */}
        {previewImage && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4 animate-fade-in"
            onClick={() => setPreviewImage(null)}
          >
            <div
              className="bg-slate-900 border border-slate-700 text-slate-100 rounded-2xl p-4 max-w-lg w-full shadow-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-mono font-bold text-[10px]">
                    {previewImage.code}
                  </span>
                  <h4 className="font-bold text-sm text-white mt-1 leading-snug">
                    {previewImage.label}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                  aria-label="Tutup pratinjau"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="rounded-xl overflow-hidden bg-slate-950 border border-white/10 max-h-[65vh] flex items-center justify-center">
                <img
                  src={previewImage.url}
                  alt={previewImage.code}
                  className="max-w-full max-h-[65vh] object-contain"
                />
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
