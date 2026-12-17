import React, { useState } from "react";
import { motion } from "motion/react";
import { Defect } from "../types";
import { defectsData } from "../data/defects";
import { Compass, HelpCircle, ArrowRight, RotateCcw, AlertCircle, FileText, Check } from "lucide-react";

interface TroubleshooterProps {
  onSelectDefect: (defect: Defect) => void;
  isDarkMode?: boolean;
}

export default function Troubleshooter({ onSelectDefect, isDarkMode = true }: TroubleshooterProps) {
  const [position, setPosition] = useState<string>("");
  const [visual, setVisual] = useState<string>("");
  const [processType, setProcessType] = useState<string>("");

  const positionsList = [
    { id: "tepi", label: "Tepi / Edge (Samping strip)" },
    { id: "tengah", label: "Tengah / Center" },
    { id: "permukaan", label: "Permukaan Atas / Bawah" },
    { id: "kepala", label: "Ujung Kepala / Ekor" }
  ];

  const visualsList = [
    { id: "goresan", label: "Goresan / Cekungan Garis" },
    { id: "penyok", label: "Penyok / Benturan / Luka" },
    { id: "gelombang", label: "Gelombang / Kerutan" },
    { id: "lipatan", label: "Lipatan / Tumpang Tindih" },
    { id: "lubang", label: "Lubang Tembus / Pori" },
    { id: "benda", label: "Benda Asing Tertanam" },
    { id: "hitam", label: "Oksida / Karat / Hitam" }
  ];

  const processesList = [
    { id: "casting", label: "Continuous Casting" },
    { id: "rolling", label: "Hot Rolling" },
    { id: "coiling", label: "Coiling / Wrapper" },
    { id: "furnace", label: "Tungku Furnace" }
  ];

  // Scoring engine to recommend matching defects
  const getRecommendations = () => {
    if (!position && !visual && !processType) return [];

    return defectsData.map(defect => {
      let score = 0;
      
      // Match Position
      if (position === "tepi") {
        if (defect.position.toLowerCase().includes("tepi") || defect.position.toLowerCase().includes("kedua posisi") || defect.position.toLowerCase().includes("sisi")) score += 3;
      } else if (position === "tengah") {
        if (defect.position.toLowerCase().includes("tengah") || defect.position.toLowerCase().includes("seluruh permukaan")) score += 3;
      } else if (position === "permukaan") {
        if (defect.position.toLowerCase().includes("permukaan") || defect.position.toLowerCase().includes("atas dan bawah") || defect.position.toLowerCase().includes("tidak terdapat posisi")) score += 3;
      } else if (position === "kepala") {
        if (defect.position.toLowerCase().includes("kepala") || defect.position.toLowerCase().includes("ekor") || defect.position.toLowerCase().includes("ujung")) score += 3;
      }

      // Match Visual Characteristics
      const textToSearch = (defect.name + " " + defect.definition + " " + defect.causes.join(" ")).toLowerCase();
      
      if (visual === "goresan") {
        if (textToSearch.includes("goresan") || textToSearch.includes("garis") || textToSearch.includes("cekungan memanjang")) score += 4;
      } else if (visual === "penyok") {
        if (textToSearch.includes("penyok") || textToSearch.includes("benturan") || textToSearch.includes("luka") || textToSearch.includes("cekungan tidak beraturan")) score += 4;
      } else if (visual === "gelombang") {
        if (textToSearch.includes("gelombang") || textToSearch.includes("tidak rata") || textToSearch.includes("flatness") || textToSearch.includes("kerutan")) score += 4;
      } else if (visual === "lipatan") {
        if (textToSearch.includes("lipatan") || textToSearch.includes("tumpang tindih") || textToSearch.includes("melipat") || textToSearch.includes("jepitan")) score += 4;
      } else if (visual === "lubang") {
        if (textToSearch.includes("lubang") || textToSearch.includes("tembus") || textToSearch.includes("celah")) score += 4;
      } else if (visual === "benda") {
        if (textToSearch.includes("benda asing") || textToSearch.includes("kawat") || textToSearch.includes("serpihan") || textToSearch.includes("impuritas")) score += 4;
      } else if (visual === "hitam") {
        if (textToSearch.includes("hitam") || textToSearch.includes("oksida") || textToSearch.includes("penghitaman") || textToSearch.includes("karat") || textToSearch.includes("korosi")) score += 4;
      }

      // Match Process Type
      const processLower = defect.process.toLowerCase();
      const causesLower = defect.causes.join(" ").toLowerCase();
      
      if (processType === "casting") {
        if (processLower.includes("pengecoran") || processLower.includes("casting") || processLower.includes("d03") || processLower.includes("d21") || processLower.includes("s03") || processLower.includes("s04") || processLower.includes("s11") || processLower.includes("f18")) score += 3;
      } else if (processType === "rolling") {
        if (processLower.includes("finishing") || processLower.includes("pengerolan") || processLower.includes("rolling") || processLower.includes("kasar") || processLower.includes("r01") || processLower.includes("r03") || processLower.includes("r11") || processLower.includes("r13") || processLower.includes("r25")) score += 3;
      } else if (processType === "coiling") {
        if (processLower.includes("penggulung") || processLower.includes("coiler") || processLower.includes("coiling") || processLower.includes("r02") || processLower.includes("r05") || processLower.includes("r06") || processLower.includes("r57") || processLower.includes("r58") || processLower.includes("r62")) score += 3;
      } else if (processType === "furnace") {
        if (processLower.includes("tungku") || processLower.includes("furnace") || processLower.includes("pemanas") || causesLower.includes("tungku")) score += 3;
      }

      return { defect, score };
    })
    .filter(item => item.score > 2)
    .sort((a, b) => b.score - a.score)
    .map(item => item.defect);
  };

  const matches = getRecommendations();

  const handleReset = () => {
    setPosition("");
    setVisual("");
    setProcessType("");
  };

  return (
    <div className={`flex-1 flex flex-col overflow-hidden h-full space-y-3 transition-colors duration-300 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>
      
      {/* Title block */}
      <div className={`p-4 rounded-2xl shadow-md border shrink-0 transition-all duration-300 backdrop-blur-md relative overflow-hidden ${
        isDarkMode 
          ? "bg-slate-900/60 border-white/5 text-white" 
          : "bg-white/80 border-slate-200 text-slate-800 shadow-slate-200/50"
      }`}>
        <div className="relative z-10">
          <div className={`flex items-center gap-1.5 ${isDarkMode ? "text-sky-400" : "text-sky-600"}`}>
            <Compass className="w-4 h-4" />
            <span className="text-[9px] font-bold font-mono uppercase tracking-widest">
              DIAGNOSIS ASISTEN MANDIRI
            </span>
          </div>
          <h2 className={`text-sm font-bold mt-1 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>
            Uji Gejala Kualitas Coil Hot Rolling
          </h2>
          <p className={`text-[10px] mt-1 leading-normal ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
            Pilih lokasi temuan cacat, penampakan visual, dan area proses pengerolan untuk diagnosis otomatis.
          </p>
        </div>
      </div>

      {/* Scrollable Content Container (Posisi, Karakteristik, Perkiraan, Hasil Rekomendasi) */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-3 pb-2 scroll-smooth z-10">
        
        {/* Step 1: Position */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 backdrop-blur-md ${
          isDarkMode 
            ? "bg-slate-900/40 border-white/5 shadow-lg shadow-black/20" 
            : "bg-white/70 border-slate-200/80 shadow-sm"
        }`}>
          <div className="flex items-center gap-1.5 mb-3">
            <span className="w-5 h-5 rounded-full bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold text-xs shrink-0">
              1
            </span>
            <h3 className={`font-bold text-xs ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
              Posisi / Lokasi Temuan Cacat
            </h3>
          </div>
          
          <div className="grid grid-cols-2 gap-1.5">
            {positionsList.map((item) => (
              <button
                id={`btn-pos-${item.id}`}
                key={item.id}
                onClick={() => setPosition(position === item.id ? "" : item.id)}
                className={`text-left p-2.5 rounded-xl border text-[11px] font-semibold transition-all flex items-center justify-between min-h-11 cursor-pointer active:scale-98 ${
                  position === item.id
                    ? isDarkMode
                      ? "bg-sky-500/20 border-sky-500 text-sky-400 font-extrabold shadow-md shadow-sky-500/10"
                      : "bg-sky-500/15 border-sky-500 text-sky-700 font-extrabold shadow-sm"
                    : isDarkMode
                      ? "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
                      : "bg-slate-50/50 border-slate-200/80 text-slate-600 hover:bg-slate-100/50"
                }`}
              >
                <span className="line-clamp-2">{item.label}</span>
                {position === item.id && <Check className="w-3.5 h-3.5 shrink-0 text-sky-400 ml-1" />}
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Visual */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 backdrop-blur-md ${
          isDarkMode 
            ? "bg-slate-900/40 border-white/5 shadow-lg shadow-black/20" 
            : "bg-white/70 border-slate-200/80 shadow-sm"
        }`}>
          <div className="flex items-center gap-1.5 mb-3">
            <span className="w-5 h-5 rounded-full bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold text-xs shrink-0">
              2
            </span>
            <h3 className={`font-bold text-xs ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
              Karakteristik Tampilan Visual
            </h3>
          </div>
          
          <div className="grid grid-cols-2 gap-1.5">
            {visualsList.map((item) => (
              <button
                id={`btn-vis-${item.id}`}
                key={item.id}
                onClick={() => setVisual(visual === item.id ? "" : item.id)}
                className={`text-left p-2.5 rounded-xl border text-[11px] font-semibold transition-all flex items-center justify-between min-h-11 cursor-pointer active:scale-98 ${
                  visual === item.id
                    ? isDarkMode
                      ? "bg-sky-500/20 border-sky-500 text-sky-400 font-extrabold shadow-md shadow-sky-500/10"
                      : "bg-sky-500/15 border-sky-500 text-sky-700 font-extrabold shadow-sm"
                    : isDarkMode
                      ? "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
                      : "bg-slate-50/50 border-slate-200/80 text-slate-600 hover:bg-slate-100/50"
                }`}
              >
                <span className="line-clamp-2">{item.label}</span>
                {visual === item.id && <Check className="w-3.5 h-3.5 shrink-0 text-sky-400 ml-1" />}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Process */}
        <div className={`p-4 rounded-2xl border transition-all duration-300 backdrop-blur-md ${
          isDarkMode 
            ? "bg-slate-900/40 border-white/5 shadow-lg shadow-black/20" 
            : "bg-white/70 border-slate-200/80 shadow-sm"
        }`}>
          <div className="flex items-center gap-1.5 mb-3">
            <span className="w-5 h-5 rounded-full bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold text-xs shrink-0">
              3
            </span>
            <h3 className={`font-bold text-xs ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
              Perkiraan Proses
            </h3>
          </div>
          
          <div className="grid grid-cols-2 gap-1.5">
            {processesList.map((item) => (
              <button
                id={`btn-proc-${item.id}`}
                key={item.id}
                onClick={() => setProcessType(processType === item.id ? "" : item.id)}
                className={`text-left p-2.5 rounded-xl border text-[11px] font-semibold transition-all flex items-center justify-between min-h-11 cursor-pointer active:scale-98 ${
                  processType === item.id
                    ? isDarkMode
                      ? "bg-sky-500/20 border-sky-500 text-sky-400 font-extrabold shadow-md shadow-sky-500/10"
                      : "bg-sky-500/15 border-sky-500 text-sky-700 font-extrabold shadow-sm"
                    : isDarkMode
                      ? "bg-white/5 border-white/5 text-slate-300 hover:bg-white/10"
                      : "bg-slate-50/50 border-slate-200/80 text-slate-600 hover:bg-slate-100/50"
                }`}
              >
                <span className="line-clamp-2">{item.label}</span>
                {processType === item.id && <Check className="w-3.5 h-3.5 shrink-0 text-sky-400 ml-1" />}
              </button>
            ))}
          </div>
        </div>

        {/* Recommendations result */}
        <div className={`rounded-2xl p-4 border transition-all duration-300 backdrop-blur-md ${
          isDarkMode 
            ? "bg-slate-900/60 border-white/5 shadow-lg shadow-black/25" 
            : "bg-slate-100/60 border-slate-200/80"
        }`}>
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-1.5">
              <h3 className={`font-bold text-xs ${isDarkMode ? "text-slate-200" : "text-slate-800"}`}>
                Hasil Rekomendasi Cacat ({matches.length})
              </h3>
              {matches.length > 0 && (
                <span className="bg-sky-500 text-slate-950 text-[8px] font-extrabold px-1.5 py-0.5 rounded font-mono">
                  MATCH
                </span>
              )}
            </div>
            {(position || visual || processType) && (
              <button
                id="btn-reset-trouble"
                onClick={handleReset}
                className={`text-[10px] flex items-center gap-1 font-bold transition-colors cursor-pointer ${
                  isDarkMode ? "text-slate-400 hover:text-rose-400" : "text-slate-500 hover:text-rose-600"
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                Reset Saringan
              </button>
            )}
          </div>

          {matches.length === 0 ? (
            <div className={`p-6 text-center border rounded-xl transition-all duration-300 ${
              isDarkMode ? "bg-slate-950/40 border-white/5 text-slate-400" : "bg-white border-slate-200/60 text-slate-500"
            }`}>
              <AlertCircle className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
              <p className="text-[10px] font-bold">
                Belum ada pilihan saringan atau tidak ditemukan yang sesuai.
              </p>
              <p className="text-[9px] mt-0.5">
                Klik opsi di atas untuk mendiagnosis otomatis gejala cacat di lapangan.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {matches.map((defect, index) => {
                const categoryChar = defect.code.charAt(0).toUpperCase();
                const borderLeftColor = 
                  categoryChar === "R" ? "border-l-4 border-l-rose-500" :
                  categoryChar === "S" ? "border-l-4 border-l-amber-500" :
                  categoryChar === "D" ? "border-l-4 border-l-sky-500" :
                  categoryChar === "F" ? "border-l-4 border-l-emerald-500" :
                  "border-l-4 border-l-slate-400";

                return (
                  <motion.div
                    id={`trouble-match-${defect.code}`}
                    key={defect.code}
                    initial={{ opacity: 0, y: 8, scale: 0.99 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: {
                        duration: 0.22,
                        delay: Math.min(index * 0.015, 0.12),
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }}
                    whileHover={{ y: -3, scale: 1.014 }}
                    whileTap={{ scale: 0.982, y: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 25,
                      mass: 0.75,
                    }}
                    onClick={() => onSelectDefect(defect)}
                    className={`relative overflow-hidden p-3 rounded-xl border cursor-pointer flex items-center justify-between group backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 ease-out will-change-transform ${borderLeftColor} ${
                      isDarkMode 
                        ? "bg-slate-900/45 border-white/5 hover:border-sky-500/45 hover:bg-slate-900/75 hover:shadow-[0_10px_28px_-8px_rgba(56,189,248,0.22)]" 
                        : "bg-white/75 border-slate-200 hover:border-sky-400/70 hover:bg-white hover:shadow-[0_10px_24px_-8px_rgba(14,165,233,0.18)]"
                    }`}
                  >
                    <div
                      className={`pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-out ${
                        isDarkMode
                          ? "bg-gradient-to-r from-sky-500/[0.06] via-transparent to-transparent"
                          : "bg-gradient-to-r from-sky-400/[0.08] via-transparent to-transparent"
                      }`}
                    />
                    <div className="relative z-10 min-w-0 pr-2">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={`font-mono text-[9px] font-bold px-1.5 py-0.2 rounded border transition-all duration-300 ease-out ${
                          isDarkMode
                            ? "bg-slate-950 text-sky-400 border-transparent group-hover:border-sky-500/30"
                            : "bg-sky-50 text-sky-600 border-sky-100 group-hover:border-sky-300"
                        }`}>
                          {defect.code}
                        </span>
                        <span className={`text-[8px] font-mono transition-colors duration-300 ease-out ${isDarkMode ? "text-slate-400 group-hover:text-slate-300" : "text-slate-500 group-hover:text-slate-600"}`}>
                          {defect.process}
                        </span>
                      </div>
                      <h4 className={`font-bold text-xs transition-colors duration-300 ease-out truncate ${
                        isDarkMode ? "text-slate-100 group-hover:text-sky-400" : "text-slate-800 group-hover:text-sky-600"
                      }`}>
                        {defect.name}
                      </h4>
                      <p className={`text-[10px] transition-colors duration-300 ease-out truncate ${isDarkMode ? "text-slate-400 group-hover:text-slate-300" : "text-slate-500 group-hover:text-slate-600"}`}>
                        {defect.definition}
                      </p>
                    </div>
                    
                    <div className={`relative z-10 shrink-0 p-1.5 rounded-lg transition-all duration-300 ease-out group-hover:scale-105 ${
                      isDarkMode 
                        ? "bg-white/5 text-slate-400 group-hover:bg-sky-500/20 group-hover:text-sky-400" 
                        : "bg-slate-50 text-slate-400 group-hover:bg-sky-50 group-hover:text-sky-600"
                    }`}>
                      <ArrowRight className="w-4 h-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

