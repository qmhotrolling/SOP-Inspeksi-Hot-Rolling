import React, { useState, useEffect } from "react";
import { Defect } from "../types";
import { X, AlertTriangle, CheckCircle, ShieldAlert, FileText, Info, Camera, Trash2, Loader2, Table, Globe, CloudCheck, Pencil, LogIn } from "lucide-react";
import type { User } from "firebase/auth";
import { getCustomImagesDB, saveCustomImageDB, deleteCustomImageDB } from "../utils/db";
import { auth, authFetch, onAuthChange, signInWithGoogle, isValidImageData, isAdminEmail } from "../lib/firebase";
import { notifySyncToast } from "../utils/toastEvent";
import ImageEditorModal from "./ImageEditorModal";

interface DefectDetailsProps {
  defect: Defect;
  onClose: () => void;
  isDarkMode?: boolean;
}

// SVG Placeholder jika gambar kustom maupun bawaan gagal dimuat
const FALLBACK_SVG = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250" fill="%230f172a"><rect width="100%" height="100%" fill="%231e293b"/><text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="13" font-weight="bold">Foto tidak dapat dimuat</text><text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" fill="%2364748b" font-family="sans-serif" font-size="10">Silakan unggah foto baru</text></svg>`;

const handleImgError = (e: React.SyntheticEvent<HTMLImageElement, Event>, defaultUrl?: string) => {
  const target = e.currentTarget;
  const isDefaultValid = defaultUrl && (
    defaultUrl.startsWith("/assets/aistudio/") ||
    defaultUrl.startsWith("/assets/defect_photos/") || (
      !defaultUrl.startsWith("/src/assets/") && 
      !defaultUrl.startsWith("/assets/") && 
      !defaultUrl.startsWith("src/assets/") && 
      !defaultUrl.startsWith("assets/")
    )
  );

  if (isDefaultValid && target.src !== defaultUrl && !target.src.includes(defaultUrl)) {
    target.src = defaultUrl!;
  } else if (target.src !== FALLBACK_SVG) {
    target.src = FALLBACK_SVG;
  }
};

// Mengompres file gambar menggunakan Canvas agar ukurannya kecil (maksimal 1200px lebar/tinggi, kualitas 0.8) demi keandalan dan kecepatan pengunggahan
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (!e.target?.result) {
        reject(new Error("Gagal membaca file gambar"));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          
          const MAX_SIZE = 800;
          if (width > MAX_SIZE || height > MAX_SIZE) {
            if (width > height) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            } else {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(e.target.result as string);
            return;
          }
          
          ctx.drawImage(img, 0, 0, width, height);
          let dataUrl = canvas.toDataURL("image/jpeg", 0.75);
          if (dataUrl.length > 750000) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.55);
          }
          resolve(dataUrl);
        } catch (err) {
          resolve(e.target.result as string);
        }
      };
      img.onerror = () => {
        resolve(e.target.result as string);
      };
      img.src = e.target.result as string;
    };
    reader.onerror = () => reject(new Error("FileReader error"));
    reader.readAsDataURL(file);
  });
}

// Mengompres string Base64 yang sudah ada di IndexedDB jika terlalu besar sebelum dipulihkan ke server
function compressBase64(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith("data:image/")) {
      resolve(dataUrl);
      return;
    }
    // Jika dataUrl sudah cukup kecil (kurang dari 400KB), tidak perlu dikompres ulang
    if (dataUrl.length < 400000) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const MAX_SIZE = 1200;
        if (width > MAX_SIZE || height > MAX_SIZE) {
          if (width > height) {
            height = Math.round((height * MAX_SIZE) / width);
            width = MAX_SIZE;
          } else {
            width = Math.round((width * MAX_SIZE) / height);
            height = MAX_SIZE;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      } catch (e) {
        resolve(dataUrl);
      }
    };
    img.onerror = () => {
      resolve(dataUrl);
    };
    img.src = dataUrl;
  });
}

export default function DefectDetails({ defect, onClose, isDarkMode = true }: DefectDetailsProps) {
  const isAdminHost = typeof window !== "undefined" && (
    window.location.hostname.includes("-dev-") ||
    window.location.hostname.includes("localhost") ||
    window.location.hostname.includes("127.0.0.1")
  );

  const [activeTab, setActiveTab] = useState<"desc" | "causes" | "handling">("desc");
  const [enlargedImage, setEnlargedImage] = useState<{ url: string; title: string } | null>(null);
  
  const [customImages, setCustomImages] = useState<Record<string, string>>({});
  const [currentUser, setCurrentUser] = useState<User | null>(() => auth.currentUser);
  const isAdmin = isAdminHost && isAdminEmail(currentUser?.email);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [uploadingSlots, setUploadingSlots] = useState<Record<string, "uploading" | "success" | null>>({});
  const [toast, setToast] = useState<{ message: string; submessage?: string; type?: "success" | "info" } | null>(null);

  const [editorModal, setEditorModal] = useState<{
    isOpen: boolean;
    imageCode: string;
    title?: string;
    imageUrl: string;
    isCustomImage: boolean;
  } | null>(null);

  useEffect(() => {
    return onAuthChange(setCurrentUser);
  }, []);

  const handleAdminSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      notifySyncToast({
        message: "Login Berhasil",
        submessage: "Anda sekarang dapat mengunggah, mengedit, atau menghapus foto referensi.",
        type: "success",
      });
    } catch (err: any) {
      console.error("Login error:", err);
      notifySyncToast({
        message: "Login Dibatalkan atau Gagal",
        submessage: "Silakan izinkan pop-up login Google lalu coba lagi.",
        type: "error",
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSaveCroppedImage = async (code: string, dataUrl: string) => {
    await auth.authStateReady();
    if (!auth.currentUser) {
      try {
        await signInWithGoogle();
      } catch {
        notifySyncToast({
          message: "Login Google Diperlukan",
          submessage: "Masuk dengan Google terlebih dahulu untuk menyimpan hasil edit.",
          type: "error",
        });
        return;
      }
    }

    setUploadingSlots((prev) => ({ ...prev, [code]: "uploading" }));
    const previousUrl = customImages[code];
    const safeDataUrl = await compressBase64(dataUrl);

    // Update state lokal & IndexedDB secara optimistik
    setCustomImages((prev) => ({ ...prev, [code]: safeDataUrl }));
    saveCustomImageDB(code, safeDataUrl).catch(() => {});
    window.dispatchEvent(new CustomEvent("custom-images-updated"));

    try {
      const response = await authFetch("/api/custom-images", {
        method: "POST",
        body: JSON.stringify({ code, dataUrl: safeDataUrl }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error || "Gagal menyimpan foto hasil edit.");
      }

      setUploadingSlots((prev) => ({ ...prev, [code]: "success" }));

      notifySyncToast({
        message: "Hasil Edit Tersimpan Permanen",
        submessage: `Foto [${code}] berhasil diperbarui & otomatis tersedia di seluruh perangkat.`,
        type: "success",
      });
      setToast({
        message: "Hasil Edit Tersimpan Permanen!",
        submessage: `Foto [${code}] berhasil diperbarui & disinkronkan ke seluruh perangkat.`,
        type: "success",
      });

      setTimeout(() => {
        setUploadingSlots((prev) => ({ ...prev, [code]: null }));
      }, 2000);
      setTimeout(() => {
        setToast(null);
      }, 4000);
    } catch (err: any) {
      console.error("Gagal mengunggah foto hasil edit:", err);
      // Rollback state optimistik jika gagal menyimpan ke server
      setCustomImages((prev) => {
        const reverted = { ...prev };
        if (previousUrl) {
          reverted[code] = previousUrl;
        } else {
          delete reverted[code];
        }
        return reverted;
      });
      if (previousUrl) {
        saveCustomImageDB(code, previousUrl).catch(() => {});
      } else {
        deleteCustomImageDB(code).catch(() => {});
      }
      window.dispatchEvent(new CustomEvent("custom-images-updated"));

      setUploadingSlots((prev) => ({ ...prev, [code]: null }));
      notifySyncToast({
        message: "Gagal Menyimpan Hasil Edit",
        submessage: err?.message || "Periksa koneksi internet Anda lalu coba lagi.",
        type: "error",
      });
      setToast({
        message: "Gagal Menyimpan Hasil Edit",
        submessage: err?.message || "Silakan coba lagi.",
        type: "info",
      });
      setTimeout(() => setToast(null), 4000);
    }
  };

  const renderAdminImageActions = (code: string, titleName: string, defaultUrl: string) => {
    if (!isAdmin) return null;
    const currentUrl = customImages[code] || defaultUrl;
    const isCustom = !!customImages[code];

    return (
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-auto z-10">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setEditorModal({
              isOpen: true,
              imageCode: code,
              title: titleName,
              imageUrl: currentUrl,
              isCustomImage: isCustom,
            });
          }}
          className="p-1.5 sm:p-2 rounded-xl bg-sky-600/90 hover:bg-sky-500 text-white transition-colors border border-white/10 shadow-lg cursor-pointer hover:scale-105 active:scale-95 flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold"
          title="Edit foto: potong (crop), putar, atau sesuaikan filter foto"
        >
          <Pencil className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-sky-200" />
          <span>Edit</span>
        </button>

        <label className="p-1.5 sm:p-2 rounded-xl bg-slate-900/85 hover:bg-slate-800 text-white transition-colors border border-white/10 shadow-lg cursor-pointer hover:scale-105 active:scale-95 flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold">
          <input 
            type="file" 
            accept="image/*" 
            onChange={(e) => handleImageUpload(code, e)} 
            className="hidden" 
          />
          <Camera className="w-3 sm:w-3.5 h-3 sm:h-3.5 text-sky-400" />
          <span>Ganti</span>
        </label>
      </div>
    );
  };

  useEffect(() => {
    // 1. Ambil dari IndexedDB lokal untuk pemuatan instan
    const loadLocal = () => {
      getCustomImagesDB()
        .then((localImages) => {
          const filtered: Record<string, string> = {};
          if (localImages && typeof localImages === "object") {
            for (const [key, val] of Object.entries(localImages)) {
              if (typeof val === "string" && isValidImageData(val)) {
                filtered[key] = val;
              }
            }
          }
          setCustomImages(filtered);
        })
        .catch((err) => console.warn("Gagal membaca cache lokal:", err));
    };

    loadLocal();

    window.addEventListener("custom-images-updated", loadLocal);
    return () => {
      window.removeEventListener("custom-images-updated", loadLocal);
    };
  }, []);

  const handleImageUpload = (code: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!auth.currentUser) {
      notifySyncToast({
        message: "Login Google Diperlukan",
        submessage: "Klik tombol 'Masuk Google' di bagian atas sebelum mengunggah foto.",
        type: "error",
      });
      setToast({
        message: "Login Google Diperlukan",
        submessage: "Silakan klik tombol 'Masuk Google' di panel Admin terlebih dahulu.",
        type: "info",
      });
      setTimeout(() => setToast(null), 4000);
      e.target.value = "";
      return;
    }

    setUploadingSlots((prev) => ({ ...prev, [code]: "uploading" }));
    const previousUrl = customImages[code];

    compressImage(file)
      .then(async (dataUrl) => {
        setCustomImages((prev) => ({ ...prev, [code]: dataUrl }));
        saveCustomImageDB(code, dataUrl).catch((err) => console.warn("Gagal simpan ke cache lokal:", err));
        window.dispatchEvent(new CustomEvent("custom-images-updated"));

        try {
          const response = await authFetch("/api/custom-images", {
            method: "POST",
            body: JSON.stringify({ code, dataUrl }),
          });

          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData?.error || "Gagal menyimpan foto ke server.");
          }

          setUploadingSlots((prev) => ({ ...prev, [code]: "success" }));

          notifySyncToast({
            message: "Foto Tersimpan Permanen",
            submessage: `Foto [${code}] berhasil disimpan & otomatis tersedia di seluruh perangkat tim.`,
            type: "success"
          });

          setToast({
            message: "Foto Tersimpan Permanen!",
            submessage: `Foto [${code}] berhasil disimpan & akan otomatis muncul di semua HP/laptop tim.`,
            type: "success"
          });

          setTimeout(() => {
            setUploadingSlots((prev) => ({ ...prev, [code]: null }));
          }, 2000);

          setTimeout(() => {
            setToast(null);
          }, 5000);
        } catch (err: any) {
          console.error("Gagal mengunggah foto:", err);
          setCustomImages((prev) => {
            const reverted = { ...prev };
            if (previousUrl) {
              reverted[code] = previousUrl;
            } else {
              delete reverted[code];
            }
            return reverted;
          });
          if (previousUrl) {
            saveCustomImageDB(code, previousUrl).catch(() => {});
          } else {
            deleteCustomImageDB(code).catch(() => {});
          }
          window.dispatchEvent(new CustomEvent("custom-images-updated"));

          setUploadingSlots((prev) => ({ ...prev, [code]: null }));
          notifySyncToast({
            message: "Gagal Mengunggah Foto",
            submessage: err?.message || "Periksa koneksi internet Anda lalu coba lagi.",
            type: "error"
          });
          setToast({
            message: "Gagal Mengunggah Foto",
            submessage: err?.message || "Periksa koneksi internet Anda lalu coba lagi.",
            type: "info"
          });
          setTimeout(() => setToast(null), 4000);
        }
      })
      .catch((err) => {
        console.error("Gagal mengompres gambar:", err);
        setUploadingSlots((prev) => ({ ...prev, [code]: null }));
      });
  };

  const renderUploadOverlay = (code: string) => {
    const status = uploadingSlots[code];
    if (!status) return null;

    return (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/85 backdrop-blur-sm rounded-xl transition-all duration-300 animate-fade-in text-white p-4 text-center">
        {status === "uploading" ? (
          <div className="flex flex-col items-center gap-2">
            <div className="relative flex items-center justify-center">
              {/* Outer spinning ring */}
              <div className="w-12 h-12 rounded-full border-4 border-white/10 border-t-sky-500 animate-spin" />
              {/* Center icon */}
              <Loader2 className="w-5 h-5 text-sky-400 animate-spin absolute" />
            </div>
            <span className="text-[11px] font-bold tracking-wide text-sky-400 mt-2 animate-pulse">
              Menyimpan Foto...
            </span>
            <span className="text-[8.5px] text-slate-400 font-medium max-w-[160px] leading-normal">
              Foto sedang disinkronkan agar bisa diakses semua tim
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 animate-scale-up">
            <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
              <CheckCircle className="w-6 h-6 text-emerald-400 animate-bounce" />
            </div>
            <span className="text-[11px] font-bold tracking-wide text-emerald-400 mt-1">
              Tersimpan Permanen!
            </span>
            <span className="text-[8.5px] text-emerald-300/90 font-medium max-w-[160px] leading-normal">
              Berhasil dibagikan ke seluruh perangkat tim ✓
            </span>
          </div>
        )}
      </div>
    );
  };

  const handleImageDelete = async (code: string, e: React.MouseEvent) => {
    e.stopPropagation();

    await auth.authStateReady();
    if (!auth.currentUser) {
      try {
        await signInWithGoogle();
      } catch {
        notifySyncToast({
          message: "Login Google Diperlukan",
          submessage: "Masuk dengan Google terlebih dahulu untuk menghapus foto.",
          type: "error",
        });
        return;
      }
    }

    const previousUrl = customImages[code];

    // Update state lokal & hapus dari IndexedDB secara optimistik
    setCustomImages((prev) => {
      const updated = { ...prev };
      delete updated[code];
      return updated;
    });
    deleteCustomImageDB(code).catch((err) => console.warn("Gagal menghapus dari cache lokal:", err));
    window.dispatchEvent(new CustomEvent("custom-images-updated"));

    try {
      const response = await authFetch(`/api/custom-images/${encodeURIComponent(code)}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData?.error || "Gagal menghapus foto.");
      }

      notifySyncToast({
        message: "Foto Kustom Dihapus",
        submessage: `Foto kustom [${code}] berhasil dihapus secara permanen.`,
        type: "info"
      });

      setToast({
        message: "Gambar Kustom Dihapus",
        submessage: `Foto kustom [${code}] telah dihapus dari semua perangkat.`,
        type: "info"
      });
      setTimeout(() => setToast(null), 3500);
    } catch (err: any) {
      console.error("Gagal menghapus gambar kustom:", err);
      if (previousUrl) {
        setCustomImages((prev) => ({ ...prev, [code]: previousUrl }));
        saveCustomImageDB(code, previousUrl).catch(() => {});
        window.dispatchEvent(new CustomEvent("custom-images-updated"));
      }
      notifySyncToast({
        message: "Gagal Menghapus Foto",
        submessage: err?.message || `Foto [${code}] gagal dihapus.`,
        type: "error"
      });
    }
  };

  const severityBadge = (level: "L" | "M" | "H" | "S", title: string) => {
    const colors = isDarkMode ? {
      L: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      M: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      H: "bg-orange-500/15 text-orange-400 border-orange-500/30",
      S: "bg-red-500/15 text-red-400 border-red-500/30",
    } : {
      L: "bg-emerald-50 text-emerald-700 border-emerald-200",
      M: "bg-amber-50 text-amber-700 border-amber-200",
      H: "bg-orange-50 text-orange-700 border-orange-200",
      S: "bg-red-50 text-red-700 border-red-200",
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${colors[level]}`}>
        {level} • {title}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4 animate-fade-in">
      <div className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-slide-up transition-all duration-300 ${
        isDarkMode 
          ? "bg-slate-900 border border-white/10 text-slate-100" 
          : "bg-white border border-slate-200 text-slate-800"
      }`}>
        
        {/* Header */}
        <div className={`p-4 border-b flex items-start justify-between transition-colors duration-300 ${
          isDarkMode ? "bg-slate-950 border-white/5" : "bg-slate-50 border-slate-200"
        }`}>
          <div>
            <div className="flex items-center gap-1.5">
              <span className={`font-mono text-[9px] font-bold px-1.5 py-0.2 rounded ${
                isDarkMode ? "bg-sky-500 text-slate-950" : "bg-sky-600 text-white"
              }`}>
                {defect.code}
              </span>
              <span className={`text-[9px] font-semibold uppercase tracking-wider ${
                isDarkMode ? "text-slate-400" : "text-slate-500"
              }`}>
                Proses: {defect.process}
              </span>
            </div>
            <h3 className={`text-base font-bold mt-1 ${
              isDarkMode ? "text-slate-100" : "text-slate-900"
            }`}>
              {defect.name}
            </h3>
          </div>
          <button 
            id={`btn-close-details-${defect.code}`}
            onClick={onClose} 
            className={`p-1 rounded-full transition-colors ${
              isDarkMode 
                ? "hover:bg-white/10 text-slate-400 hover:text-white" 
                : "hover:bg-slate-200 text-slate-500 hover:text-slate-950"
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs navigation */}
        <div className={`flex border-b px-2 shrink-0 transition-colors duration-300 ${
          isDarkMode ? "border-white/5 bg-slate-950/50" : "border-slate-200 bg-slate-100/50"
        }`}>
          <button
            id={`tab-desc-${defect.code}`}
            onClick={() => setActiveTab("desc")}
            className={`flex-1 py-2.5 text-center text-xs font-bold border-b-2 transition-all ${
              activeTab === "desc" 
                ? isDarkMode ? "border-sky-500 text-sky-400" : "border-sky-600 text-sky-600 font-extrabold"
                : isDarkMode ? "border-transparent text-slate-400 hover:text-slate-200" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <Info className="w-3.5 h-3.5" />
              <span>Deskripsi</span>
            </div>
          </button>
          <button
            id={`tab-causes-${defect.code}`}
            onClick={() => setActiveTab("causes")}
            className={`flex-1 py-2.5 text-center text-xs font-bold border-b-2 transition-all ${
              activeTab === "causes" 
                ? isDarkMode ? "border-sky-500 text-sky-400" : "border-sky-600 text-sky-600 font-extrabold"
                : isDarkMode ? "border-transparent text-slate-400 hover:text-slate-200" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Penyebab</span>
            </div>
          </button>
          <button
            id={`tab-handling-${defect.code}`}
            onClick={() => setActiveTab("handling")}
            className={`flex-1 py-2.5 text-center text-xs font-bold border-b-2 transition-all ${
              activeTab === "handling" 
                ? isDarkMode ? "border-sky-500 text-sky-400" : "border-sky-600 text-sky-600 font-extrabold"
                : isDarkMode ? "border-transparent text-slate-400 hover:text-slate-200" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>SOP</span>
            </div>
          </button>
        </div>

        {/* Admin Google Sign-In Prompt */}
        {isAdminHost && !currentUser && (
          <div className={`px-4 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${
            isDarkMode ? "bg-sky-950/40 border-sky-500/20 text-sky-200" : "bg-sky-50 border-sky-200 text-sky-900"
          }`}>
            <span className="text-[10px] font-medium leading-snug">
              Masuk dengan Google untuk mengunggah atau mengubah foto referensi.
            </span>
            <button
              type="button"
              onClick={handleAdminSignIn}
              disabled={isSigningIn}
              className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-[10px] flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            >
              <LogIn className="w-3 h-3" />
              <span>{isSigningIn ? "Masuk..." : "Masuk Google"}</span>
            </button>
          </div>
        )}

        {/* Content Area */}
        <div className={`p-4 overflow-y-auto flex-1 space-y-4 transition-colors duration-300 ${
          isDarkMode ? "bg-slate-900/60 text-slate-200" : "bg-white text-slate-700"
        }`}>
          
          {activeTab === "desc" && (
            <div className="space-y-3.5">
              {/* Image Gallery: Custom Upload */}
              <div className="space-y-2.5">
              {/* Image of Defect Code (either custom override or the built-in preset) */}
              {customImages[defect.code] || defect.imageUrl ? (
                <div 
                  onClick={() => setEnlargedImage({ url: customImages[defect.code] || defect.imageUrl, title: defect.name })}
                  className={`relative w-full aspect-[16/10] rounded-2xl overflow-hidden border shadow-lg group cursor-zoom-in transition-colors duration-300 ${
                    isDarkMode ? "border-white/10 bg-slate-950" : "border-slate-200 bg-slate-50"
                  }`}
                  title="Klik untuk memperbesar gambar"
                >
                  <img
                    src={customImages[defect.code] || defect.imageUrl}
                    alt={defect.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImgError(e, defect.imageUrl)}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                  
                  {/* Admin Actions */}
                  {renderAdminImageActions(defect.code, defect.name, defect.imageUrl)}

                  {customImages[defect.code] ? (
                    <span className="absolute bottom-3 left-3 flex items-center gap-1.5 text-[9px] font-bold font-sans bg-slate-950/90 text-emerald-400 px-2.5 py-1.5 rounded-lg border border-emerald-500/30 backdrop-blur-md shadow-md">
                      <CloudCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Foto Referensi Tersimpan (Multi-Perangkat)</span>
                    </span>
                  ) : (
                    <span className="absolute bottom-3 left-3 text-[9px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2.5 py-1.5 rounded-lg border border-emerald-500/10 backdrop-blur-md">
                      Gambar Referensi (Klik untuk memperbesar)
                    </span>
                  )}

                  {/* Overlay animasi circular & sukses */}
                  {renderUploadOverlay(defect.code)}
                </div>
              ) : (
                /* Elegant File Upload placeholder button - Only visible to Admins */
                isAdmin && (
                  <div className="relative w-full overflow-hidden rounded-2xl">
                    <label className={`relative w-full py-5 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      isDarkMode 
                        ? "border-white/10 bg-slate-900/30 hover:bg-slate-900/60 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                        : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                    }`}>
                      <input 
                        type="file" 
                        accept="image/*" 
                        onChange={(e) => handleImageUpload(defect.code, e)} 
                        className="hidden" 
                      />
                      <Camera className="w-5 h-5 mb-0.5 opacity-80" />
                      <span className="text-[10px] font-bold tracking-tight">Unggah Gambar Kustom untuk {defect.code}</span>
                      <span className="text-[8px] opacity-60 font-medium">Klik untuk memilih dari galeri atau kamera</span>
                    </label>
                    {/* Overlay animasi circular & sukses */}
                    {renderUploadOverlay(defect.code)}
                  </div>
                )
              )}
              </div>

              <div className={`border-l-3 border-sky-500 p-3 rounded-r-xl ${
                isDarkMode ? "bg-sky-500/5" : "bg-sky-50"
              }`}>
                <h4 className={`text-[9px] font-bold uppercase tracking-wider mb-1 ${
                  isDarkMode ? "text-sky-400" : "text-sky-700"
                }`}>
                  Definisi Cacat
                </h4>
                <p className={`text-[11px] leading-relaxed whitespace-pre-line ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                  {defect.definition}
                </p>
              </div>

              {defect.subCodes && defect.subCodes.length > 0 && (
                <div className={`p-3 rounded-xl border space-y-2.5 ${
                  isDarkMode ? "border-sky-500/20 bg-sky-950/20" : "border-sky-100 bg-sky-50/40"
                }`}>
                  <h4 className={`text-[9px] font-bold uppercase tracking-wider ${isDarkMode ? "text-sky-400" : "text-sky-700"}`}>
                    Daftar Sub-Kode Cacat ({defect.subCodes.length})
                  </h4>
                  <div className="space-y-2">
                    {defect.subCodes.map((sub, idx) => {
                      const customSubImg = customImages[sub.code];

                      return (
                        <div key={idx} className={`p-3.5 rounded-xl border text-xs flex flex-col gap-3 transition-all ${
                          isDarkMode 
                            ? "bg-slate-900/60 border-white/5 hover:border-sky-500/30 text-slate-200" 
                            : "bg-white border-slate-200/80 hover:border-sky-500/30 text-slate-800"
                        }`}>
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-start gap-1.5 min-w-0 flex-1">
                              <span className={`font-mono text-[9px] font-extrabold px-1.5 py-0.5 rounded shrink-0 ${
                                isDarkMode ? "bg-sky-500/20 text-sky-400" : "bg-sky-100 text-sky-700"
                              }`}>
                                {sub.code}
                              </span>
                              <span className="font-semibold text-[11.5px] leading-normal pt-0.5">{sub.name}</span>
                            </div>

                            {/* Delete Button for sub-defect custom image */}
                            {isAdmin && customSubImg && (
                              <button
                                onClick={(e) => handleImageDelete(sub.code, e)}
                                className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer hover:scale-105 active:scale-95 shadow-sm shrink-0"
                                title="Hapus gambar kustom"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Sub-defect Description */}
                          {sub.description && (
                            <p className={`text-[10.5px] leading-relaxed whitespace-pre-line ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                              {sub.description}
                            </p>
                          )}

                          {/* Large Image container - same aspect ratio and style as the main defect image! */}
                          {customSubImg || sub.imageUrl ? (
                            <div 
                              onClick={() => setEnlargedImage({ url: customSubImg || sub.imageUrl, title: `${sub.code}: ${sub.name}` })}
                              className={`relative w-full aspect-[16/10] rounded-xl overflow-hidden border shadow-md group/subimg cursor-zoom-in transition-all duration-300 ${
                                isDarkMode ? "border-white/10 bg-slate-950 hover:border-sky-500/30" : "border-slate-200 bg-slate-50 hover:border-sky-500/30"
                              }`}
                              title="Klik untuk memperbesar gambar"
                            >
                              <img
                                src={customSubImg || sub.imageUrl}
                                alt={sub.name}
                                className="w-full h-full object-cover transition-transform duration-500 group-hover/subimg:scale-105"
                                referrerPolicy="no-referrer"
                                onError={(e) => handleImgError(e, sub.imageUrl)}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                              
                              {/* Admin Actions for Sub-Defect */}
                              {renderAdminImageActions(sub.code, `${sub.code}: ${sub.name}`, sub.imageUrl)}

                              {!customSubImg && (
                                <span className="absolute bottom-2.5 left-2.5 text-[8px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2.5 py-1.5 rounded-lg border border-emerald-500/10 backdrop-blur-md">
                                  Gambar Referensi (Klik untuk memperbesar)
                                </span>
                              )}
                              {/* Overlay animasi circular & sukses */}
                              {renderUploadOverlay(sub.code)}
                            </div>
                          ) : (
                            /* Camera upload placeholder when no image is uploaded - Only visible to Admins */
                            isAdmin && (
                              <div className="relative w-full overflow-hidden rounded-xl">
                                <label className={`relative w-full aspect-[16/10] rounded-xl border border-dashed flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-all ${
                                  isDarkMode 
                                    ? "border-white/10 bg-slate-950/20 hover:bg-slate-950/50 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                                    : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                                }`}>
                                  <input 
                                    type="file" 
                                    accept="image/*" 
                                    onChange={(e) => handleImageUpload(sub.code, e)} 
                                    className="hidden" 
                                  />
                                  <Camera className="w-5 h-5 mb-0.5 opacity-80" />
                                  <span className="text-[10px] font-bold tracking-tight">Unggah Gambar Kustom {sub.code}</span>
                                  <span className="text-[8px] opacity-60 font-medium">Klik untuk memilih dari galeri atau kamera</span>
                                </label>
                                {/* Overlay animasi circular & sukses */}
                                {renderUploadOverlay(sub.code)}
                              </div>
                            )
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div className={`p-2.5 rounded-xl border ${
                  isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                }`}>
                  <span className={`text-[8px] block font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Posisi Terjadinya
                  </span>
                  <span className={`text-xs font-medium mt-0.5 block ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                    {defect.position}
                  </span>
                </div>
                <div className={`p-2.5 rounded-xl border ${
                  isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                }`}>
                  <span className={`text-[8px] block font-bold uppercase tracking-wider ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Proses Produksi
                  </span>
                  <span className={`text-xs font-medium mt-0.5 block ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                    {defect.process}
                  </span>
                </div>
              </div>

              {defect.otherInfo && defect.otherInfo !== "/" && (
                <div className={`p-3 rounded-xl border ${
                  isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                }`}>
                  <h4 className={`text-[9px] font-bold uppercase mb-1 ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                    Keterangan Lain
                  </h4>
                  <p className={`text-[11px] leading-normal ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                    {defect.otherInfo}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === "causes" && (
            <div className="space-y-3.5">
              <div>
                <h4 className={`text-[9px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1 ${
                  isDarkMode ? "text-slate-400" : "text-slate-600"
                }`}>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Faktor Penyebab ({defect.causes.length})</span>
                </h4>
                <ul className="space-y-2">
                  {defect.causes.map((cause, idx) => (
                    <li key={idx} className={`flex gap-2.5 items-start text-[11px] leading-relaxed p-2.5 rounded-xl border ${
                      isDarkMode 
                        ? "bg-white/5 border-white/5 text-slate-300" 
                        : "bg-slate-50 border-slate-100 text-slate-700"
                    }`}>
                      <span className={`inline-flex items-center justify-center rounded-full w-4 h-4 text-[9px] font-bold shrink-0 mt-0.5 ${
                        isDarkMode ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-800"
                      }`}>
                        {idx + 1}
                      </span>
                      <span>{cause}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className={`pt-3.5 border-t ${isDarkMode ? "border-white/5" : "border-slate-100"}`}>
                <h4 className={`text-[9px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1 ${
                  isDarkMode ? "text-slate-400" : "text-slate-600"
                }`}>
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Tindakan Perbaikan & Pencegahan</span>
                </h4>
                <ul className="space-y-2">
                  {defect.actions.map((action, idx) => (
                    <li key={idx} className={`flex gap-2 items-start text-[11px] leading-relaxed p-2.5 rounded-xl border ${
                      isDarkMode 
                        ? "bg-emerald-500/5 border-emerald-500/10 text-slate-300" 
                        : "bg-emerald-50/50 border-emerald-100 text-slate-700"
                    }`}>
                      <span className="text-emerald-500 font-bold shrink-0">•</span>
                      <span>{action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {activeTab === "handling" && (
            <div className="space-y-3.5">
              {defect.handling && defect.handling.trim() !== "" && (
                <div className={`p-3 rounded-xl border ${
                  isDarkMode ? "bg-sky-500/5 border-sky-500/10" : "bg-sky-50 border-sky-100"
                }`}>
                  <h4 className={`text-[9px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 ${
                    isDarkMode ? "text-sky-400" : "text-sky-700"
                  }`}>
                    <FileText className="w-3.5 h-3.5" />
                    <span>SOP Penanganan Resmi</span>
                  </h4>
                  <div className={`text-[11px] leading-relaxed space-y-2.5 whitespace-pre-line ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                    {defect.handling.split('\n\n').map((paragraph, pIdx) => (
                      <p key={pIdx}>{paragraph}</p>
                    ))}
                  </div>
                </div>
              )}

              {(!defect.handling || defect.handling.trim() === "") && defect.standardsTable && (
                <div className={`p-3 rounded-xl border ${
                  isDarkMode ? "bg-sky-500/5 border-sky-500/10" : "bg-sky-50 border-sky-100"
                }`}>
                  <h4 className={`text-[9px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1 ${
                    isDarkMode ? "text-sky-400" : "text-sky-700"
                  }`}>
                    <FileText className="w-3.5 h-3.5" />
                    <span>SOP Penanganan Resmi</span>
                  </h4>
                  {defect.standardsTable.title && (
                    <h5 className={`text-[10px] font-bold uppercase tracking-wider mb-2.5 flex items-center gap-1.5 ${
                      isDarkMode ? "text-amber-400" : "text-amber-700"
                    }`}>
                      <Table className="w-3.5 h-3.5" />
                      <span>{defect.standardsTable.title}</span>
                    </h5>
                  )}
                  <div className="overflow-x-auto rounded-lg border border-slate-200/60 dark:border-white/10">
                    <table className="w-full text-left text-[10.5px] border-collapse">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? "border-white/10 bg-white/5 text-slate-200" : "border-slate-200 bg-slate-200/60 text-slate-800"}`}>
                          {defect.standardsTable.headers.map((head, hIdx) => (
                            <th key={hIdx} className="p-2 font-bold whitespace-nowrap">{head}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
                        {defect.standardsTable.rows.map((row, rIdx) => (
                          <tr key={rIdx} className={isDarkMode ? "hover:bg-white/5" : "hover:bg-slate-100/50"}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={`p-2 ${cIdx === 0 ? "font-medium" : "text-slate-600 dark:text-slate-300"}`}>
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {defect.handling && defect.handling.trim() !== "" && defect.standardsTable && (
                <div className={`p-3 rounded-xl border overflow-hidden ${
                  isDarkMode ? "bg-slate-900/50 border-white/10" : "bg-slate-50 border-slate-200"
                }`}>
                  {defect.standardsTable.title && (
                    <h4 className={`text-[10px] font-bold uppercase tracking-wider mb-2.5 flex items-center gap-1.5 ${
                      isDarkMode ? "text-amber-400" : "text-amber-700"
                    }`}>
                      <Table className="w-3.5 h-3.5" />
                      <span>{defect.standardsTable.title}</span>
                    </h4>
                  )}
                  <div className="overflow-x-auto rounded-lg border border-slate-200/60 dark:border-white/10">
                    <table className="w-full text-left text-[10.5px] border-collapse">
                      <thead>
                        <tr className={`border-b ${isDarkMode ? "border-white/10 bg-white/5 text-slate-200" : "border-slate-200 bg-slate-200/60 text-slate-800"}`}>
                          {defect.standardsTable.headers.map((head, hIdx) => (
                            <th key={hIdx} className="p-2 font-bold whitespace-nowrap">{head}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/50 dark:divide-white/5">
                        {defect.standardsTable.rows.map((row, rIdx) => (
                          <tr key={rIdx} className={isDarkMode ? "hover:bg-white/5" : "hover:bg-slate-100/50"}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={`p-2 ${cIdx === 0 ? "font-medium" : "text-slate-600 dark:text-slate-300"}`}>
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {defect.severities && Object.keys(defect.severities).length > 0 && (!defect.subCodes || !defect.subCodes.some((sub) => sub.severities)) && (
                <div>
                  <h4 className={`text-[9px] font-bold uppercase tracking-wider mb-2 ${
                    isDarkMode ? "text-slate-400" : "text-slate-500"
                  }`}>
                    Klasifikasi Tingkat Keparahan
                  </h4>
                  <div className="space-y-3">
                    {defect.severities.L && (
                      <div className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                        isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                      }`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="mb-0.5">{severityBadge("L", "Ringan")}</div>
                          {customImages[`${defect.code}-severity-L`] && isAdmin && (
                            <button
                              onClick={(e) => handleImageDelete(`${defect.code}-severity-L`, e)}
                              className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer hover:scale-105 active:scale-95 shadow-sm"
                              title="Hapus gambar kustom"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className={`text-[10px] leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>{defect.severities.L.description}</p>
                        
                        {customImages[`${defect.code}-severity-L`] || defect.severities.L.imageUrl ? (
                          <div 
                            onClick={() => setEnlargedImage({ url: customImages[`${defect.code}-severity-L`] || defect.severities.L.imageUrl, title: `${defect.code} - Tingkat Ringan (L)` })}
                            className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border shadow-sm group/sev cursor-zoom-in transition-all duration-300 ${
                              isDarkMode ? "border-white/10 bg-slate-950 hover:border-sky-500/30" : "border-slate-200 bg-slate-50 hover:border-sky-500/30"
                            }`}
                            title="Klik untuk memperbesar gambar"
                          >
                            <img
                              src={customImages[`${defect.code}-severity-L`] || defect.severities.L.imageUrl}
                              alt={`${defect.code} L`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover/sev:scale-105"
                              referrerPolicy="no-referrer"
                              onError={(e) => handleImgError(e, defect.severities?.L?.imageUrl || defect.imageUrl)}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                            
                            {/* Admin Actions for Severity L */}
                            {renderAdminImageActions(`${defect.code}-severity-L`, `${defect.code} - Tingkat Ringan (L)`, defect.severities.L.imageUrl)}

                            {!customImages[`${defect.code}-severity-L`] && (
                              <span className="absolute bottom-2 left-2 text-[8px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2 py-1 rounded-md border border-emerald-500/10 backdrop-blur-md">
                                Gambar Referensi (Klik untuk memperbesar)
                              </span>
                            )}
                            {/* Overlay animasi circular & sukses */}
                            {renderUploadOverlay(`${defect.code}-severity-L`)}
                          </div>
                        ) : (
                          isAdmin && (
                            <div className="relative w-full overflow-hidden rounded-lg">
                              <label className={`relative w-full py-2 rounded-lg border border-dashed flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                                isDarkMode 
                                  ? "border-white/10 bg-slate-950/20 hover:bg-slate-950/50 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                                  : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                              }`}>
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  onChange={(e) => handleImageUpload(`${defect.code}-severity-L`, e)} 
                                  className="hidden" 
                                />
                                <div className="flex items-center gap-1 text-[9px] font-bold tracking-tight">
                                  <Camera className="w-3.5 h-3.5 opacity-80" />
                                  <span>Unggah Gambar Tingkat Ringan</span>
                                </div>
                              </label>
                              {/* Overlay animasi circular & sukses */}
                              {renderUploadOverlay(`${defect.code}-severity-L`)}
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {defect.severities.M && (
                      <div className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                        isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                      }`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="mb-0.5">{severityBadge("M", "Sedang")}</div>
                          {customImages[`${defect.code}-severity-M`] && isAdmin && (
                            <button
                              onClick={(e) => handleImageDelete(`${defect.code}-severity-M`, e)}
                              className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer hover:scale-105 active:scale-95 shadow-sm"
                              title="Hapus gambar kustom"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className={`text-[10px] leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>{defect.severities.M.description}</p>
                        
                        {customImages[`${defect.code}-severity-M`] || defect.severities.M.imageUrl ? (
                          <div 
                            onClick={() => setEnlargedImage({ url: customImages[`${defect.code}-severity-M`] || defect.severities.M.imageUrl, title: `${defect.code} - Tingkat Sedang (M)` })}
                            className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border shadow-sm group/sev cursor-zoom-in transition-all duration-300 ${
                              isDarkMode ? "border-white/10 bg-slate-950 hover:border-sky-500/30" : "border-slate-200 bg-slate-50 hover:border-sky-500/30"
                            }`}
                            title="Klik untuk memperbesar gambar"
                          >
                            <img
                              src={customImages[`${defect.code}-severity-M`] || defect.severities.M.imageUrl}
                              alt={`${defect.code} M`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover/sev:scale-105"
                              referrerPolicy="no-referrer"
                              onError={(e) => handleImgError(e, defect.severities?.M?.imageUrl || defect.imageUrl)}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                            
                            {/* Admin Actions for Severity M */}
                            {renderAdminImageActions(`${defect.code}-severity-M`, `${defect.code} - Tingkat Sedang (M)`, defect.severities.M.imageUrl)}

                            {!customImages[`${defect.code}-severity-M`] && (
                              <span className="absolute bottom-2 left-2 text-[8px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2 py-1 rounded-md border border-emerald-500/10 backdrop-blur-md">
                                Gambar Referensi (Klik untuk memperbesar)
                              </span>
                            )}
                            {/* Overlay animasi circular & sukses */}
                            {renderUploadOverlay(`${defect.code}-severity-M`)}
                          </div>
                        ) : (
                          isAdmin && (
                            <div className="relative w-full overflow-hidden rounded-lg">
                              <label className={`relative w-full py-2 rounded-lg border border-dashed flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                                isDarkMode 
                                  ? "border-white/10 bg-slate-950/20 hover:bg-slate-950/50 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                                  : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                              }`}>
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  onChange={(e) => handleImageUpload(`${defect.code}-severity-M`, e)} 
                                  className="hidden" 
                                />
                                <div className="flex items-center gap-1 text-[9px] font-bold tracking-tight">
                                  <Camera className="w-3.5 h-3.5 opacity-80" />
                                  <span>Unggah Gambar Tingkat Sedang</span>
                                </div>
                              </label>
                              {/* Overlay animasi circular & sukses */}
                              {renderUploadOverlay(`${defect.code}-severity-M`)}
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {defect.severities.H && (
                      <div className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                        isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                      }`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="mb-0.5">{severityBadge("H", "Parah")}</div>
                          {customImages[`${defect.code}-severity-H`] && isAdmin && (
                            <button
                              onClick={(e) => handleImageDelete(`${defect.code}-severity-H`, e)}
                              className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer hover:scale-105 active:scale-95 shadow-sm"
                              title="Hapus gambar kustom"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className={`text-[10px] leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>{defect.severities.H.description}</p>
                        
                        {customImages[`${defect.code}-severity-H`] || defect.severities.H.imageUrl ? (
                          <div 
                            onClick={() => setEnlargedImage({ url: customImages[`${defect.code}-severity-H`] || defect.severities.H.imageUrl, title: `${defect.code} - Tingkat Parah (H)` })}
                            className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border shadow-sm group/sev cursor-zoom-in transition-all duration-300 ${
                              isDarkMode ? "border-white/10 bg-slate-950 hover:border-sky-500/30" : "border-slate-200 bg-slate-50 hover:border-sky-500/30"
                            }`}
                            title="Klik untuk memperbesar gambar"
                          >
                            <img
                              src={customImages[`${defect.code}-severity-H`] || defect.severities.H.imageUrl}
                              alt={`${defect.code} H`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover/sev:scale-105"
                              referrerPolicy="no-referrer"
                              onError={(e) => handleImgError(e, defect.severities?.H?.imageUrl || defect.imageUrl)}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                            
                            {/* Admin Actions for Severity H */}
                            {renderAdminImageActions(`${defect.code}-severity-H`, `${defect.code} - Tingkat Parah (H)`, defect.severities.H.imageUrl)}

                            {!customImages[`${defect.code}-severity-H`] && (
                              <span className="absolute bottom-2 left-2 text-[8px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2 py-1 rounded-md border border-emerald-500/10 backdrop-blur-md">
                                Gambar Referensi (Klik untuk memperbesar)
                              </span>
                            )}
                            {/* Overlay animasi circular & sukses */}
                            {renderUploadOverlay(`${defect.code}-severity-H`)}
                          </div>
                        ) : (
                          isAdmin && (
                            <div className="relative w-full overflow-hidden rounded-lg">
                              <label className={`relative w-full py-2 rounded-lg border border-dashed flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                                isDarkMode 
                                  ? "border-white/10 bg-slate-950/20 hover:bg-slate-950/50 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                                  : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                              }`}>
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  onChange={(e) => handleImageUpload(`${defect.code}-severity-H`, e)} 
                                  className="hidden" 
                                />
                                <div className="flex items-center gap-1 text-[9px] font-bold tracking-tight">
                                  <Camera className="w-3.5 h-3.5 opacity-80" />
                                  <span>Unggah Gambar Tingkat Parah</span>
                                </div>
                              </label>
                              {/* Overlay animasi circular & sukses */}
                              {renderUploadOverlay(`${defect.code}-severity-H`)}
                            </div>
                          )
                        )}
                      </div>
                    )}

                    {defect.severities.S && (
                      <div className={`p-3 rounded-xl border space-y-2.5 transition-all ${
                        isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                      }`}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="mb-0.5">{severityBadge("S", "Sangat Parah")}</div>
                          {customImages[`${defect.code}-severity-S`] && isAdmin && (
                            <button
                              onClick={(e) => handleImageDelete(`${defect.code}-severity-S`, e)}
                              className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-500 text-white transition-colors cursor-pointer hover:scale-105 active:scale-95 shadow-sm"
                              title="Hapus gambar kustom"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <p className={`text-[10px] leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>{defect.severities.S.description}</p>
                        
                        {customImages[`${defect.code}-severity-S`] || defect.severities.S.imageUrl ? (
                          <div 
                            onClick={() => setEnlargedImage({ url: customImages[`${defect.code}-severity-S`] || defect.severities.S.imageUrl, title: `${defect.code} - Tingkat Sangat Parah (S)` })}
                            className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border shadow-sm group/sev cursor-zoom-in transition-all duration-300 ${
                              isDarkMode ? "border-white/10 bg-slate-950 hover:border-sky-500/30" : "border-slate-200 bg-slate-50 hover:border-sky-500/30"
                            }`}
                            title="Klik untuk memperbesar gambar"
                          >
                            <img
                              src={customImages[`${defect.code}-severity-S`] || defect.severities.S.imageUrl}
                              alt={`${defect.code} S`}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover/sev:scale-105"
                              referrerPolicy="no-referrer"
                              onError={(e) => handleImgError(e, defect.severities?.S?.imageUrl || defect.imageUrl)}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                            
                            {/* Admin Actions for Severity S */}
                            {renderAdminImageActions(`${defect.code}-severity-S`, `${defect.code} - Tingkat Sangat Parah (S)`, defect.severities.S.imageUrl)}

                            {!customImages[`${defect.code}-severity-S`] && (
                              <span className="absolute bottom-2 left-2 text-[8px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2 py-1 rounded-md border border-emerald-500/10 backdrop-blur-md">
                                Gambar Referensi (Klik untuk memperbesar)
                              </span>
                            )}
                            {/* Overlay animasi circular & sukses */}
                            {renderUploadOverlay(`${defect.code}-severity-S`)}
                          </div>
                        ) : (
                          isAdmin && (
                            <div className="relative w-full overflow-hidden rounded-lg">
                              <label className={`relative w-full py-2 rounded-lg border border-dashed flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                                isDarkMode 
                                  ? "border-white/10 bg-slate-950/20 hover:bg-slate-950/50 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                                  : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                              }`}>
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  onChange={(e) => handleImageUpload(`${defect.code}-severity-S`, e)} 
                                  className="hidden" 
                                />
                                <div className="flex items-center gap-1 text-[9px] font-bold tracking-tight">
                                  <Camera className="w-3.5 h-3.5 opacity-80" />
                                  <span>Unggah Gambar Tingkat Sangat Parah</span>
                                </div>
                              </label>
                              {/* Overlay animasi circular & sukses */}
                              {renderUploadOverlay(`${defect.code}-severity-S`)}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Klasifikasi Tingkat Keparahan Sub-Kode (jika ada) */}
              {defect.subCodes && defect.subCodes.some((sub) => sub.severities) && (
                <div className="space-y-3 pt-2">
                  <h4 className={`text-[9px] font-bold uppercase tracking-wider ${
                    isDarkMode ? "text-slate-400" : "text-slate-500"
                  }`}>
                    Kriteria Tingkat Keparahan Per Sub-Kode
                  </h4>
                  {defect.subCodes.map((sub) => {
                    if (!sub.severities) return null;
                    return (
                      <div key={sub.code} className={`p-3 rounded-xl border space-y-2.5 ${
                        isDarkMode ? "border-white/5 bg-white/5" : "border-slate-100 bg-slate-50"
                      }`}>
                        <div className="flex items-center gap-2 pb-1 border-b border-slate-200/50 dark:border-white/10">
                          <span className="font-mono font-bold text-xs text-sky-500 px-2 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                            {sub.code}
                          </span>
                          <span className={`text-xs font-bold ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                            {sub.name}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2.5">
                          {(["L", "M", "H", "S"] as const).map((levelKey) => {
                            const sevData = sub.severities?.[levelKey];
                            if (!sevData) return null;

                            const slotKey = `${sub.code}-severity-${levelKey}`;
                            const imgUrl = customImages[slotKey] || sevData.imageUrl;

                            const levelConfig: Record<string, { label: string; bg: string; darkBg: string; badgeBg: string }> = {
                              L: { label: "L - Ringan", bg: "bg-emerald-50/80 border-emerald-200 text-emerald-900", darkBg: "bg-emerald-950/20 border-emerald-500/20 text-emerald-200", badgeBg: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" },
                              M: { label: "M - Sedang", bg: "bg-amber-50/80 border-amber-200 text-amber-900", darkBg: "bg-amber-950/20 border-amber-500/20 text-amber-200", badgeBg: "bg-amber-500/20 text-amber-600 dark:text-amber-400" },
                              H: { label: "H - Parah", bg: "bg-rose-50/80 border-rose-200 text-rose-900", darkBg: "bg-rose-950/20 border-rose-500/20 text-rose-200", badgeBg: "bg-rose-500/20 text-rose-600 dark:text-rose-400" },
                              S: { label: "S - Sangat Parah", bg: "bg-purple-50/80 border-purple-200 text-purple-900", darkBg: "bg-purple-950/20 border-purple-500/20 text-purple-200", badgeBg: "bg-purple-500/20 text-purple-600 dark:text-purple-400" },
                            };
                            const config = levelConfig[levelKey];

                            return (
                              <div 
                                key={levelKey} 
                                className={`p-3 rounded-xl text-[10.5px] leading-relaxed border space-y-2 transition-all ${
                                  isDarkMode ? config.darkBg : config.bg
                                }`}
                              >
                                <div className="flex gap-2 items-start">
                                  <span className={`font-mono font-bold px-1.5 py-0.5 rounded text-[9px] shrink-0 mt-0.5 ${config.badgeBg}`}>
                                    {config.label}
                                  </span>
                                  <span className="flex-1 font-medium">{sevData.description}</span>
                                </div>

                                {/* Gambar atau tombol unggah untuk tingkat keparahan ini */}
                                {imgUrl ? (
                                  <div 
                                    onClick={() => setEnlargedImage({ url: imgUrl, title: `${sub.code} - ${config.label}` })}
                                    className={`relative w-full aspect-[16/10] rounded-lg overflow-hidden border shadow-sm group/subsev cursor-zoom-in transition-all duration-300 mt-2 ${
                                      isDarkMode ? "border-white/10 bg-slate-950 hover:border-sky-500/30" : "border-slate-200 bg-slate-50 hover:border-sky-500/30"
                                    }`}
                                    title="Klik untuk memperbesar gambar"
                                  >
                                    <img
                                      src={imgUrl}
                                      alt={`${sub.code} ${levelKey}`}
                                      className="w-full h-full object-cover transition-transform duration-500 group-hover/subsev:scale-105"
                                      referrerPolicy="no-referrer"
                                      onError={(e) => handleImgError(e, sub.imageUrl || defect.imageUrl)}
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent pointer-events-none" />
                                    
                                    {/* Action Buttons for Admin */}
                                    {renderAdminImageActions(slotKey, `${sub.code} - ${config.label}`, sevData.imageUrl)}

                                    {!customImages[slotKey] && (
                                      <span className="absolute bottom-2 left-2 text-[8px] font-bold uppercase tracking-wider font-sans bg-emerald-950/90 text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-500/10 backdrop-blur-md">
                                        Foto Referensi
                                      </span>
                                    )}
                                    {renderUploadOverlay(slotKey)}
                                  </div>
                                ) : (
                                  isAdmin && (
                                    <div className="relative w-full overflow-hidden rounded-lg mt-1.5">
                                      <label className={`relative w-full py-2.5 rounded-lg border border-dashed flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                                        isDarkMode 
                                          ? "border-white/10 bg-slate-950/20 hover:bg-slate-950/50 hover:border-sky-500/40 text-slate-400 hover:text-sky-400" 
                                          : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-sky-500/40 text-slate-500 hover:text-sky-600"
                                      }`}>
                                        <input 
                                          type="file" 
                                          accept="image/*" 
                                          onChange={(e) => handleImageUpload(slotKey, e)} 
                                          className="hidden" 
                                        />
                                        <div className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-tight">
                                          <Camera className="w-3.5 h-3.5 text-sky-400" />
                                          <span>Unggah Foto Tingkat {config.label} ({sub.code})</span>
                                        </div>
                                      </label>
                                      {renderUploadOverlay(slotKey)}
                                    </div>
                                  )
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer info */}
        <div className={`p-3 border-t flex justify-between items-center text-[9px] font-mono shrink-0 transition-colors duration-300 ${
          isDarkMode ? "bg-slate-950 border-white/5 text-slate-500" : "bg-slate-50 border-slate-200 text-slate-400"
        }`}>
          <span>QMRSS - 2026</span>
          <span>Versi: 1/A</span>
        </div>

      </div>

      {/* Enlarged Image Lightbox */}
      {enlargedImage && (
        <div 
          id="image-lightbox"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-slate-950/95 backdrop-blur-lg p-4 transition-all duration-300 animate-fade-in cursor-zoom-out"
          onClick={() => setEnlargedImage(null)}
        >
          <div className="absolute top-4 right-4 flex items-center gap-2 z-[70]">
            <button
              id="btn-close-lightbox"
              onClick={() => setEnlargedImage(null)}
              className="p-2.5 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors border border-white/10 backdrop-blur-md"
              title="Tutup (Close)"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div 
            className="relative max-w-4xl max-h-[80vh] w-full flex items-center justify-center animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={enlargedImage.url}
              alt={enlargedImage.title}
              className="max-w-full max-h-[80vh] object-contain rounded-xl border border-white/10 shadow-2xl"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="mt-4 text-center max-w-lg px-4 select-none">
            <p className="text-white font-bold text-sm font-sans tracking-wide">
              {enlargedImage.title}
            </p>
            <p className="text-slate-400 text-xs mt-1">
              Klik di mana saja untuk menutup gambar
            </p>
          </div>
        </div>
      )}

      {/* Floating Toast Notification / Status Badge */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[90] flex items-center gap-3 px-4 py-3 bg-slate-900/95 border border-emerald-500/50 text-white rounded-2xl shadow-2xl backdrop-blur-xl animate-bounce-in max-w-sm">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
            <CloudCheck className="w-6 h-6 text-emerald-400 animate-pulse" />
          </div>
          <div className="flex flex-col text-left pr-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-emerald-400">{toast.message}</span>
              <span className="inline-flex items-center gap-0.5 text-[8.5px] font-extrabold bg-emerald-500/20 text-emerald-300 px-1.5 py-0.5 rounded-full border border-emerald-500/40 uppercase tracking-wider">
                <Globe className="w-2.5 h-2.5" /> Sync
              </span>
            </div>
            {toast.submessage && (
              <span className="text-[10px] text-slate-300 mt-0.5 font-medium leading-snug">
                {toast.submessage}
              </span>
            )}
          </div>
          <button 
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Image Editor Modal for Admin */}
      {editorModal && (
        <ImageEditorModal
          isOpen={editorModal.isOpen}
          onClose={() => setEditorModal(null)}
          imageCode={editorModal.imageCode}
          title={editorModal.title}
          currentImageUrl={editorModal.imageUrl}
          isDarkMode={isDarkMode}
          isCustomImage={editorModal.isCustomImage}
          onSave={handleSaveCroppedImage}
          onDelete={async (code) => {
            const fakeEvent = { stopPropagation: () => {} } as React.MouseEvent;
            handleImageDelete(code, fakeEvent);
            setEditorModal(null);
          }}
        />
      )}

    </div>
  );
}

