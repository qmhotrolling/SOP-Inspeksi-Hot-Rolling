import React, { useState, useRef, useEffect, useCallback } from "react";
import { 
  X, Crop, RotateCw, RotateCcw, FlipHorizontal, FlipVertical, 
  Sun, Contrast, Sliders, Trash2, Camera, Check, RefreshCw, ZoomIn, ZoomOut, Save, AlertCircle
} from "lucide-react";

interface ImageEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageCode: string;
  title?: string;
  currentImageUrl: string;
  isDarkMode?: boolean;
  onSave: (code: string, croppedDataUrl: string) => Promise<void>;
  onDelete?: (code: string) => Promise<void>;
  isCustomImage?: boolean;
}

export default function ImageEditorModal({
  isOpen,
  onClose,
  imageCode,
  title = "Edit Foto Cacat",
  currentImageUrl,
  isDarkMode = true,
  onSave,
  onDelete,
  isCustomImage = false,
}: ImageEditorModalProps) {
  const [imageSrc, setImageSrc] = useState<string>(currentImageUrl);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [flipV, setFlipV] = useState<boolean>(false);
  const [brightness, setBrightness] = useState<number>(100); // 50 to 150
  const [contrast, setContrast] = useState<number>(100); // 50 to 150
  const [saturation, setSaturation] = useState<number>(100); // 0 to 200
  const [aspectRatio, setAspectRatio] = useState<"free" | "16:10" | "4:3" | "1:1" | "16:9">("free");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeTab, setActiveTab] = useState<"crop" | "adjust">("crop");

  // Crop coordinates (percentages 0-100)
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 100, height: 100 });
  const [isDraggingCrop, setIsDraggingCrop] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; crop: typeof crop }>({ x: 0, y: 0, crop });

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Sync image source when currentImageUrl or isOpen changes
  useEffect(() => {
    if (isOpen) {
      setImageSrc(currentImageUrl);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setBrightness(100);
      setContrast(100);
      setSaturation(100);
      setAspectRatio("free");
      setCrop({ x: 0, y: 0, width: 100, height: 100 });
      setImgLoaded(false);
    }
  }, [isOpen, currentImageUrl]);

  // Load image object
  useEffect(() => {
    if (!imageSrc) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.onerror = () => {
      // If CORS or error, try without crossOrigin
      const imgFallback = new Image();
      imgFallback.onload = () => {
        imgRef.current = imgFallback;
        setImgLoaded(true);
      };
      imgFallback.src = imageSrc;
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Apply aspect ratio constraints when aspect ratio option changes
  useEffect(() => {
    if (aspectRatio === "free") return;
    
    let ratio = 1;
    if (aspectRatio === "16:10") ratio = 16 / 10;
    else if (aspectRatio === "4:3") ratio = 4 / 3;
    else if (aspectRatio === "1:1") ratio = 1;
    else if (aspectRatio === "16:9") ratio = 16 / 9;

    setCrop((prev) => {
      let newW = prev.width;
      let newH = newW / ratio;
      if (newH > 100) {
        newH = 100;
        newW = newH * ratio;
      }
      return {
        x: Math.max(0, Math.min(100 - newW, prev.x)),
        y: Math.max(0, Math.min(100 - newH, prev.y)),
        width: newW,
        height: newH,
      };
    });
  }, [aspectRatio]);

  // Handle image re-upload from file input
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImageSrc(event.target.result as string);
        setRotation(0);
        setFlipH(false);
        setFlipV(false);
        setCrop({ x: 0, y: 0, width: 100, height: 100 });
      }
    };
    reader.readAsDataURL(file);
  };

  // Crop Dragging logic
  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent, handleType: string) => {
    e.preventDefault();
    e.stopPropagation();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    setIsDraggingCrop(handleType);
    dragStartRef.current = {
      x: clientX,
      y: clientY,
      crop: { ...crop },
    };
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent | TouchEvent) => {
      if (!isDraggingCrop || !containerRef.current) return;

      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

      const rect = containerRef.current.getBoundingClientRect();
      const deltaXPercent = ((clientX - dragStartRef.current.x) / rect.width) * 100;
      const deltaYPercent = ((clientY - dragStartRef.current.y) / rect.height) * 100;

      const start = dragStartRef.current.crop;

      setCrop(() => {
        let { x, y, width, height } = start;

        if (isDraggingCrop === "move") {
          x = Math.max(0, Math.min(100 - width, start.x + deltaXPercent));
          y = Math.max(0, Math.min(100 - height, start.y + deltaYPercent));
        } else if (isDraggingCrop === "se") {
          width = Math.max(10, Math.min(100 - start.x, start.width + deltaXPercent));
          height = Math.max(10, Math.min(100 - start.y, start.height + deltaYPercent));
        } else if (isDraggingCrop === "sw") {
          const newW = Math.max(10, Math.min(start.x + start.width, start.width - deltaXPercent));
          x = start.x + (start.width - newW);
          width = newW;
          height = Math.max(10, Math.min(100 - start.y, start.height + deltaYPercent));
        } else if (isDraggingCrop === "ne") {
          width = Math.max(10, Math.min(100 - start.x, start.width + deltaXPercent));
          const newH = Math.max(10, Math.min(start.y + start.height, start.height - deltaYPercent));
          y = start.y + (start.height - newH);
          height = newH;
        } else if (isDraggingCrop === "nw") {
          const newW = Math.max(10, Math.min(start.x + start.width, start.width - deltaXPercent));
          const newH = Math.max(10, Math.min(start.y + start.height, start.height - deltaYPercent));
          x = start.x + (start.width - newW);
          y = start.y + (start.height - newH);
          width = newW;
          height = newH;
        }

        return { x, y, width, height };
      });
    },
    [isDraggingCrop]
  );

  const handleMouseUp = useCallback(() => {
    setIsDraggingCrop(null);
  }, []);

  useEffect(() => {
    if (isDraggingCrop) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      window.addEventListener("touchmove", handleMouseMove);
      window.addEventListener("touchend", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleMouseMove);
      window.removeEventListener("touchend", handleMouseUp);
    };
  }, [isDraggingCrop, handleMouseMove, handleMouseUp]);

  // Generate cropped & transformed image canvas
  const processImageCanvas = (): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = imgRef.current;
      if (!img) {
        reject(new Error("Gambar belum siap"));
        return;
      }

      const tempCanvas = document.createElement("canvas");
      const ctx = tempCanvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Gagal membuat konteks canvas"));
        return;
      }

      // Step 1: Handle rotation and flips on full image
      const isRotated90 = (rotation / 90) % 2 !== 0;
      const origW = img.naturalWidth || img.width;
      const origH = img.naturalHeight || img.height;

      const rotW = isRotated90 ? origH : origW;
      const rotH = isRotated90 ? origW : origH;

      tempCanvas.width = rotW;
      tempCanvas.height = rotH;

      ctx.save();
      // Apply CSS Filters (Brightness, Contrast, Saturation)
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;

      // Translate & Rotate
      ctx.translate(rotW / 2, rotH / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      ctx.drawImage(img, -origW / 2, -origH / 2);
      ctx.restore();

      // Step 2: Crop from tempCanvas
      const cropX = (crop.x / 100) * rotW;
      const cropY = (crop.y / 100) * rotH;
      const cropW = (crop.width / 100) * rotW;
      const cropH = (crop.height / 100) * rotH;

      const finalCanvas = document.createElement("canvas");
      // Set reasonable output size (max 1600px width for best speed & crispness)
      const maxW = 1600;
      let outputW = cropW;
      let outputH = cropH;

      if (cropW > maxW) {
        outputW = maxW;
        outputH = (cropH / cropW) * maxW;
      }

      finalCanvas.width = outputW;
      finalCanvas.height = outputH;

      const finalCtx = finalCanvas.getContext("2d");
      if (!finalCtx) {
        reject(new Error("Gagal memotong gambar"));
        return;
      }

      finalCtx.imageSmoothingEnabled = true;
      finalCtx.imageSmoothingQuality = "high";
      finalCtx.drawImage(
        tempCanvas,
        cropX, cropY, cropW, cropH,
        0, 0, outputW, outputH
      );

      const dataUrl = finalCanvas.toDataURL("image/jpeg", 0.88);
      resolve(dataUrl);
    });
  };

  const handleSaveCropped = async () => {
    try {
      setIsSaving(true);
      const dataUrl = await processImageCanvas();
      await onSave(imageCode, dataUrl);
      setIsSaving(false);
      onClose();
    } catch (err) {
      console.error("Gagal menyimpan hasil potong foto:", err);
      setIsSaving(false);
    }
  };

  const handleDeleteCustom = async () => {
    if (!onDelete) return;
    try {
      setIsDeleting(true);
      await onDelete(imageCode);
      setIsDeleting(false);
      onClose();
    } catch (err) {
      console.error("Gagal menghapus foto kustom:", err);
      setIsDeleting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4 animate-fade-in overflow-y-auto">
      <div className={`w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col my-auto overflow-hidden transition-all duration-300 ${
        isDarkMode ? "bg-slate-900 border border-white/10 text-slate-100" : "bg-white border border-slate-200 text-slate-800"
      }`}>
        
        {/* Modal Header */}
        <div className={`p-4 border-b flex items-center justify-between transition-colors ${
          isDarkMode ? "bg-slate-950 border-white/10" : "bg-slate-50 border-slate-200"
        }`}>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/20">
              <Crop className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <span>{title}</span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-extrabold border border-sky-500/30">
                  {imageCode}
                </span>
              </h3>
              <p className="text-[10px] text-slate-400 font-medium">
                Potong (crop), putar, ubah pencahayaan, atau ganti foto kustom
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Bar / Controls Header */}
        <div className={`flex items-center justify-between px-4 py-2 border-b text-xs transition-colors ${
          isDarkMode ? "bg-slate-900/80 border-white/5" : "bg-slate-100/80 border-slate-200"
        }`}>
          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab("crop")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeTab === "crop"
                  ? "bg-sky-500 text-white shadow-sm"
                  : isDarkMode ? "hover:bg-white/5 text-slate-400" : "hover:bg-slate-200 text-slate-600"
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              <span>Potong & Putar</span>
            </button>
            <button
              onClick={() => setActiveTab("adjust")}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
                activeTab === "adjust"
                  ? "bg-sky-500 text-white shadow-sm"
                  : isDarkMode ? "hover:bg-white/5 text-slate-400" : "hover:bg-slate-200 text-slate-600"
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Pencahayaan & Filter</span>
            </button>
          </div>

          {/* Quick File Replace */}
          <label className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 font-bold transition-all cursor-pointer flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5" />
            <span>Pilih File Baru</span>
            <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {/* Main Workspace Area (Image Container + Canvas Overlay) */}
        <div className="p-4 flex flex-col items-center justify-center bg-slate-950/60 min-h-[280px] sm:min-h-[340px] relative select-none overflow-hidden">
          <div
            ref={containerRef}
            className="relative max-w-full max-h-[380px] sm:max-h-[420px] rounded-xl overflow-hidden border border-white/10 shadow-xl flex items-center justify-center bg-black/40"
            style={{
              filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`,
            }}
          >
            {/* Display Image with CSS Transformation */}
            <img
              src={imageSrc}
              alt="Preview"
              className="max-w-full max-h-[380px] sm:max-h-[420px] object-contain pointer-events-none transition-transform duration-200"
              style={{
                transform: `rotate(${rotation}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
              }}
            />

            {/* Crop Overlay Box */}
            <div
              onMouseDown={(e) => handleMouseDown(e, "move")}
              onTouchStart={(e) => handleMouseDown(e, "move")}
              className="absolute border-2 border-sky-400 bg-sky-500/10 cursor-move shadow-[0_0_0_9999px_rgba(0,0,0,0.6)]"
              style={{
                left: `${crop.x}%`,
                top: `${crop.y}%`,
                width: `${crop.width}%`,
                height: `${crop.height}%`,
              }}
            >
              {/* Grid Lines inside crop area */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none">
                <div className="border-r border-b border-white/20" />
                <div className="border-r border-b border-white/20" />
                <div className="border-b border-white/20" />
                <div className="border-r border-b border-white/20" />
                <div className="border-r border-b border-white/20" />
                <div className="border-b border-white/20" />
                <div className="border-r border-white/20" />
                <div className="border-r border-white/20" />
                <div />
              </div>

              {/* Corner Handles */}
              <div
                onMouseDown={(e) => handleMouseDown(e, "nw")}
                onTouchStart={(e) => handleMouseDown(e, "nw")}
                className="absolute -top-2 -left-2 w-4 h-4 bg-sky-400 rounded-full border-2 border-white cursor-nwse-resize shadow-md"
              />
              <div
                onMouseDown={(e) => handleMouseDown(e, "ne")}
                onTouchStart={(e) => handleMouseDown(e, "ne")}
                className="absolute -top-2 -right-2 w-4 h-4 bg-sky-400 rounded-full border-2 border-white cursor-nesw-resize shadow-md"
              />
              <div
                onMouseDown={(e) => handleMouseDown(e, "sw")}
                onTouchStart={(e) => handleMouseDown(e, "sw")}
                className="absolute -bottom-2 -left-2 w-4 h-4 bg-sky-400 rounded-full border-2 border-white cursor-nesw-resize shadow-md"
              />
              <div
                onMouseDown={(e) => handleMouseDown(e, "se")}
                onTouchStart={(e) => handleMouseDown(e, "se")}
                className="absolute -bottom-2 -right-2 w-4 h-4 bg-sky-400 rounded-full border-2 border-white cursor-nwse-resize shadow-md"
              />
            </div>
          </div>
        </div>

        {/* Dynamic Controls Tab Content */}
        <div className={`p-4 border-t space-y-3 transition-colors ${
          isDarkMode ? "bg-slate-900 border-white/10" : "bg-white border-slate-200"
        }`}>
          {activeTab === "crop" ? (
            <div className="space-y-3 animate-fade-in">
              {/* Aspect Ratio Presets */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">Rasio:</span>
                {(["free", "16:10", "4:3", "1:1", "16:9"] as const).map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={`px-2.5 py-1 rounded-md font-extrabold uppercase tracking-wider transition-all shrink-0 ${
                      aspectRatio === ratio
                        ? "bg-sky-500 text-white shadow-sm"
                        : isDarkMode ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {ratio === "free" ? "Bebas" : ratio}
                  </button>
                ))}
              </div>

              {/* Rotate & Flip Tools */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <button
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition-all ${
                    isDarkMode ? "border-white/10 bg-slate-800 hover:bg-slate-700 text-slate-200" : "border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  <RotateCw className="w-4 h-4 text-sky-400" />
                  <span>Putar Kanan 90°</span>
                </button>
                <button
                  onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition-all ${
                    isDarkMode ? "border-white/10 bg-slate-800 hover:bg-slate-700 text-slate-200" : "border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  <RotateCcw className="w-4 h-4 text-sky-400" />
                  <span>Putar Kiri 90°</span>
                </button>
                <button
                  onClick={() => setFlipH((f) => !f)}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition-all ${
                    flipH 
                      ? "border-sky-500 bg-sky-500/20 text-sky-400" 
                      : isDarkMode ? "border-white/10 bg-slate-800 hover:bg-slate-700 text-slate-200" : "border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  <FlipHorizontal className="w-4 h-4 text-sky-400" />
                  <span>Cermin Horisontal</span>
                </button>
                <button
                  onClick={() => setFlipV((f) => !f)}
                  className={`p-2 rounded-xl border flex items-center justify-center gap-1.5 font-bold transition-all ${
                    flipV 
                      ? "border-sky-500 bg-sky-500/20 text-sky-400" 
                      : isDarkMode ? "border-white/10 bg-slate-800 hover:bg-slate-700 text-slate-200" : "border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800"
                  }`}
                >
                  <FlipVertical className="w-4 h-4 text-sky-400" />
                  <span>Cermin Vertikal</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 animate-fade-in text-xs">
              {/* Brightness slider */}
              <div className="flex items-center gap-3">
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="w-24 font-semibold text-slate-300">Kecerahan: {brightness}%</span>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="flex-1 accent-sky-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                />
              </div>

              {/* Contrast slider */}
              <div className="flex items-center gap-3">
                <Contrast className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="w-24 font-semibold text-slate-300">Kontras: {contrast}%</span>
                <input
                  type="range"
                  min="50"
                  max="150"
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="flex-1 accent-sky-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                />
              </div>

              {/* Saturation slider */}
              <div className="flex items-center gap-3">
                <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="w-24 font-semibold text-slate-300">Saturasi Warna: {saturation}%</span>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={saturation}
                  onChange={(e) => setSaturation(Number(e.target.value))}
                  className="flex-1 accent-sky-500 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                />
              </div>

              {/* Reset filter button */}
              <div className="flex justify-end pt-1">
                <button
                  onClick={() => {
                    setBrightness(100);
                    setContrast(100);
                    setSaturation(100);
                  }}
                  className="text-[10px] font-bold text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset Filter</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className={`p-4 border-t flex items-center justify-between transition-colors ${
          isDarkMode ? "bg-slate-950 border-white/10" : "bg-slate-50 border-slate-200"
        }`}>
          <div>
            {onDelete && isCustomImage && (
              <button
                type="button"
                onClick={handleDeleteCustom}
                disabled={isDeleting || isSaving}
                className="px-3.5 py-2 rounded-xl bg-red-600/90 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md active:scale-95 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? "Menghapus..." : "Hapus Foto"}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className={`px-4 py-2 rounded-xl font-bold text-xs transition-colors ${
                isDarkMode ? "bg-slate-800 hover:bg-slate-700 text-slate-300" : "bg-slate-200 hover:bg-slate-300 text-slate-700"
              }`}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSaveCropped}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-lg active:scale-95 disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan & Mengompres...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Simpan Hasil Potong</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
