import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Defect } from "./types";
import { defectsData } from "./data/defects";
import DefectDetails from "./components/DefectDetails";
import Troubleshooter from "./components/Troubleshooter";
import AiAssistant from "./components/AiAssistant";
import AboutInfo from "./components/AboutInfo";
import FirebaseSyncToast from "./components/FirebaseSyncToast";
import { getCustomImagesDB, saveAllCustomImagesDB } from "./utils/db";
import { isValidImageData } from "./lib/firebase";
import { 
  BookOpen, 
  Compass, 
  Sparkles, 
  Info, 
  Search, 
  Clock, 
  User, 
  ChevronRight, 
  ArrowRight,
  SlidersHorizontal,
  Flame,
  AlertCircle,
  Wifi,
  Battery,
  Signal,
  Sun,
  Moon,
  HelpCircle
} from "lucide-react";

type TabId = "guide" | "diagnosis" | "ai" | "about";

const TABS: TabId[] = ["guide", "diagnosis", "ai", "about"];

const tabVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? "100%" : direction < 0 ? "-100%" : 0,
    opacity: 1,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: {
      x: { type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] },
      opacity: { duration: 0.18, ease: "easeOut" },
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? "-100%" : direction < 0 ? "100%" : 0,
    opacity: 0.92,
    transition: {
      x: { type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] },
      opacity: { duration: 0.24, ease: "easeOut" },
    },
  }),
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("guide");
  const [direction, setDirection] = useState<number>(0);

  const handleTabChange = (newTab: TabId) => {
    const currentIndex = TABS.indexOf(activeTab);
    const newIndex = TABS.indexOf(newTab);
    if (newIndex !== currentIndex) {
      setDirection(newIndex > currentIndex ? 1 : -1);
      setActiveTab(newTab);
    }
  };

  const [selectedDefect, setSelectedDefect] = useState<Defect | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "R" | "D" | "S" | "F">("all");
  const [currentTime, setCurrentTime] = useState("");
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("darkMode");
    return saved !== null ? saved === "true" : true;
  });

  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    return localStorage.getItem("hasSeenOnboarding_v1") !== "true";
  });
  const [onboardingStep, setOnboardingStep] = useState<number>(1);

  const completeOnboarding = () => {
    localStorage.setItem("hasSeenOnboarding_v1", "true");
    setShowOnboarding(false);
  };

  const swipeStartRef = useRef<{ x: number; y: number; time: number; isTouch: boolean } | null>(null);
  const suppressClickUntilRef = useRef<number>(0);

  const shouldIgnoreSwipeStart = (target: EventTarget | null): boolean => {
    if (selectedDefect !== null || showOnboarding) return true;
    if (!(target instanceof HTMLElement)) return false;
    return Boolean(
      target.closest('input, textarea, select, [contenteditable="true"], [data-no-swipe="true"]')
    );
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (e.touches.length !== 1 || shouldIgnoreSwipeStart(e.target)) {
      swipeStartRef.current = null;
      return;
    }
    const touch = e.touches[0];
    swipeStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      isTouch: true,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || !start.isTouch || e.changedTouches.length === 0) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const dt = Date.now() - start.time;

    if (dt > 650) return;
    if (Math.abs(dx) < 52) return;
    if (Math.abs(dx) <= Math.abs(dy) * 1.35) return;

    const currentIndex = TABS.indexOf(activeTab);
    if (dx < 0 && currentIndex < TABS.length - 1) {
      handleTabChange(TABS[currentIndex + 1]);
    } else if (dx > 0 && currentIndex > 0) {
      handleTabChange(TABS[currentIndex - 1]);
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLElement>) => {
    if (e.button !== 0 || shouldIgnoreSwipeStart(e.target)) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      time: Date.now(),
      isTouch: false,
    };
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.isTouch) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const dt = Date.now() - start.time;

    if (dt > 450) return;
    if (Math.abs(dx) < 75) return;
    if (Math.abs(dx) <= Math.abs(dy) * 1.5) return;

    const selectedText = window.getSelection()?.toString().trim();
    if (selectedText) return;

    const currentIndex = TABS.indexOf(activeTab);
    if (dx < 0 && currentIndex < TABS.length - 1) {
      suppressClickUntilRef.current = Date.now() + 120;
      handleTabChange(TABS[currentIndex + 1]);
    } else if (dx > 0 && currentIndex > 0) {
      suppressClickUntilRef.current = Date.now() + 120;
      handleTabChange(TABS[currentIndex - 1]);
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (Date.now() < suppressClickUntilRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  // Track dynamic time for shift work and iOS status bar
  useEffect(() => {
    localStorage.setItem("darkMode", String(isDarkMode));
  }, [isDarkMode]);

  // Synchronize custom uploaded images from server storage on startup
  useEffect(() => {
    let isCancelled = false;

    const syncImagesOnStartup = async () => {
      try {
        const [localImages, serverImages] = await Promise.all([
          getCustomImagesDB().catch(() => ({} as Record<string, string>)),
          fetch("/api/custom-images")
            .then((r) => (r.ok ? r.json() : {}))
            .catch(() => ({} as Record<string, string>)),
        ]);

        if (isCancelled) return;

        const merged: Record<string, string> = {};
        for (const [code, val] of Object.entries({ ...localImages, ...serverImages })) {
          if (typeof val === "string" && isValidImageData(val)) {
            merged[code] = val;
          }
        }

        if (Object.keys(merged).length > 0) {
          await saveAllCustomImagesDB(merged);
          window.dispatchEvent(new CustomEvent("custom-images-updated"));
        }
      } catch (err) {
        console.warn("Startup image sync notice:", err);
      }
    };

    syncImagesOnStartup();

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Filter defects based on search and category tab
  const filteredDefects = defectsData.filter((defect) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      defect.code.toLowerCase().includes(query) ||
      defect.name.toLowerCase().includes(query) ||
      defect.definition.toLowerCase().includes(query) ||
      defect.process.toLowerCase().includes(query) ||
      defect.causes.some(c => c.toLowerCase().includes(query)) ||
      (defect.subCodes && defect.subCodes.some(sub => 
        sub.code.toLowerCase().includes(query) || 
        sub.name.toLowerCase().includes(query)
      ));

    if (categoryFilter === "all") return matchesSearch;
    return matchesSearch && defect.code.startsWith(categoryFilter);
  });

  const getCategoryCount = (cat: "all" | "R" | "D" | "S" | "F") => {
    if (cat === "all") return defectsData.length;
    return defectsData.filter(d => d.code.startsWith(cat)).length;
  };

  return (
    <div className={`min-h-screen flex items-center justify-center font-sans antialiased p-0 sm:p-4 md:p-8 transition-all duration-300 ${
      isDarkMode 
        ? "bg-slate-900 bg-radial from-slate-800 to-slate-950 text-slate-100" 
        : "bg-slate-100 bg-radial from-white to-slate-200 text-slate-800"
    }`}>
      
      {/* Top Floating Sync Toast Notification */}
      <FirebaseSyncToast isDarkMode={isDarkMode} />

      {/* iOS 26 Pro Device Container */}
      <div className={`w-full sm:max-w-[430px] h-screen sm:h-[880px] sm:rounded-[3rem] flex flex-col overflow-hidden relative transition-all duration-300 ${
        isDarkMode 
          ? "bg-slate-950 sm:border-4 border-slate-800 shadow-[0_0_80px_rgba(0,0,0,0.8),_inset_0_0_20px_rgba(255,255,255,0.15)] sm:ring-1 sm:ring-white/10" 
          : "bg-white sm:border-4 border-slate-250 shadow-[0_10px_50px_rgba(0,0,0,0.1)] sm:ring-1 sm:ring-slate-200"
      }`}>

        {/* iOS Ambient Glass Container Body */}
        <main
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onClickCapture={handleClickCapture}
          className={`flex-1 relative flex flex-col overflow-hidden touch-pan-y transition-all duration-300 ${
            isDarkMode 
              ? "bg-slate-950 text-slate-100" 
              : "bg-slate-50 text-slate-800"
          }`}
        >
          
          {/* Ambient background glows for glassmorphism */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
            <div className={`absolute top-[-10%] left-[-10%] w-64 h-64 rounded-full blur-[80px] transition-all duration-500 ${
              isDarkMode ? "bg-sky-500/10" : "bg-sky-400/5"
            }`} />
            <div className={`absolute bottom-[20%] right-[-10%] w-72 h-72 rounded-full blur-[100px] transition-all duration-500 ${
              isDarkMode ? "bg-indigo-500/10" : "bg-indigo-400/5"
            }`} />
          </div>
          
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={activeTab}
              custom={direction}
              variants={tabVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 w-full h-full flex flex-col px-4 pt-4 pb-[88px] overflow-hidden z-10 transform-gpu will-change-transform"
            >
              {/* TAB 1: GUIDE */}
              {activeTab === "guide" && (
                <div className="flex-1 flex flex-col overflow-hidden h-full">
                  
                  {/* Premium Welcome Banner */}
                  <div className={`p-4 rounded-2xl shadow-md border shrink-0 transition-all duration-300 backdrop-blur-md relative overflow-hidden ${
                    isDarkMode 
                      ? "bg-slate-900/60 border-white/5 text-white" 
                      : "bg-white/80 border-slate-200 text-slate-800 shadow-slate-200/50"
                  }`}>
                    <div className="relative z-10">
                      <div className={`flex items-center gap-1.5 ${isDarkMode ? "text-sky-400" : "text-sky-600"}`}>
                        <BookOpen className="w-4 h-4" />
                        <span className="text-[9px] font-bold font-mono uppercase tracking-widest">
                          STANDAR OPERASIONAL PROSEDUR
                        </span>
                      </div>
                      <h2 className={`text-sm font-bold mt-1 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>
                        SOP Inspeksi Kualitas Hot Rolling
                      </h2>
                      <p className={`text-[10px] mt-1 leading-normal ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
                        Pilih Klasifikasi atau Lakukan Pencarian Kode Cacat untuk Panduan Inspeksi Kualitas Coil Hot Rolling
                      </p>
                    </div>
                  </div>

                  {/* iOS Search Bar */}
                  <div className="relative mt-3 shrink-0">
                    <input
                      id="search-input-defects"
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari kode (R11), kata kunci..."
                      className={`w-full text-xs pl-9 pr-8 py-2.5 rounded-xl transition-all font-medium backdrop-blur-md outline-none border focus:ring-4 ${
                        isDarkMode 
                          ? "bg-slate-900/40 border-white/5 text-slate-100 placeholder-slate-500 focus:border-sky-500/50 focus:ring-sky-500/10 focus:bg-slate-900/60" 
                          : "bg-white/70 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-sky-500/50 focus:ring-sky-500/10 focus:bg-white"
                      }`}
                    />
                    <Search className={`w-4 h-4 absolute left-3 top-3 transition-colors ${isDarkMode ? "text-slate-500" : "text-slate-400"}`} />
                    {searchQuery && (
                      <button
                        id="btn-clear-search"
                        onClick={() => setSearchQuery("")}
                        className={`absolute right-3 top-2.5 text-xs font-bold transition-colors ${
                          isDarkMode ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Batal
                      </button>
                    )}
                  </div>

                  {/* iOS-Style Sliding Filters */}
                  <div data-no-swipe="true" className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none shrink-0">
                    {[
                      { id: "all", label: "Semua" },
                      { id: "R", label: "R" },
                      { id: "S", label: "S" },
                      { id: "D", label: "D" },
                      { id: "F", label: "F" },
                    ].map((cat) => (
                      <button
                        id={`pill-cat-${cat.id}`}
                        key={cat.id}
                        onClick={() => setCategoryFilter(cat.id as any)}
                        className={`text-[11px] px-3 py-1.5 rounded-full font-bold border transition-all shrink-0 flex items-center gap-1 backdrop-blur-md cursor-pointer ${
                          categoryFilter === cat.id
                            ? "bg-sky-500 border-sky-500 text-slate-950 shadow-sm font-black"
                            : isDarkMode
                              ? "bg-slate-900/40 border-white/5 text-slate-300 hover:bg-slate-900/60"
                              : "bg-white/70 border-slate-200 text-slate-600 hover:bg-white"
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span className={`text-[9px] font-mono px-1.5 rounded-full ${
                          categoryFilter === cat.id 
                            ? "bg-slate-950/20 text-slate-950 font-bold" 
                            : isDarkMode 
                              ? "bg-white/10 text-slate-400" 
                              : "bg-slate-100 text-slate-500"
                        }`}>
                          {getCategoryCount(cat.id as any)}
                        </span>
                      </button>
                    ))}
                  </div>

                  {/* Content Cards Stack - Dedicated Scrollable Container */}
                  <div className="flex-1 overflow-y-auto pr-1.5 space-y-2 pb-2 scroll-smooth">
                    {filteredDefects.length === 0 ? (
                       <div className={`p-8 text-center border rounded-2xl backdrop-blur-md ${
                         isDarkMode ? "bg-slate-900/40 border-white/5" : "bg-white border-slate-200"
                       }`}>
                        <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                        <p className={`text-xs font-semibold ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>Tidak ada cacat yang cocok.</p>
                      </div>
                    ) : (
                      filteredDefects.map((defect, index) => {
                        const categoryChar = defect.code.charAt(0).toUpperCase();
                        const borderLeftColor = 
                          categoryChar === "R" ? "border-l-4 border-l-rose-500" :
                          categoryChar === "S" ? "border-l-4 border-l-amber-500" :
                          categoryChar === "D" ? "border-l-4 border-l-sky-500" :
                          categoryChar === "F" ? "border-l-4 border-l-emerald-500" :
                          "border-l-4 border-l-slate-400";

                        return (
                          <motion.div
                            id={`defect-card-${defect.code}`}
                            key={`${categoryFilter}-${defect.code}`}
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
                            onClick={() => setSelectedDefect(defect)}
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
                      })
                    )}
                  </div>

                </div>
              )}

              {/* TAB 2: DIAGNOSIS */}
              {activeTab === "diagnosis" && (
                <Troubleshooter onSelectDefect={setSelectedDefect} isDarkMode={isDarkMode} />
              )}

              {/* TAB 3: AI ASSISTANT */}
              {activeTab === "ai" && (
                <AiAssistant isDarkMode={isDarkMode} />
              )}

              {/* TAB 5: ABOUT */}
              {activeTab === "about" && (
                <AboutInfo 
                  isDarkMode={isDarkMode} 
                  onToggleDarkMode={() => setIsDarkMode(!isDarkMode)} 
                />
              )}
            </motion.div>
          </AnimatePresence>

        </main>

        {/* iOS Floating Glass Bottom Navigation Bar */}
        <nav className={`absolute bottom-4 left-4 right-4 backdrop-blur-xl rounded-2xl py-2 px-1 z-40 flex items-center justify-around shadow-2xl transition-all duration-300 border ${
          isDarkMode 
            ? "bg-slate-950/90 border-white/10" 
            : "bg-white/95 border-slate-200 shadow-slate-300/40"
        }`}>
          
          {/* Nav item 1: Guide */}
          <button
            id="mobile-nav-guide"
            onClick={() => handleTabChange("guide")}
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-center min-w-14 rounded-xl transition-all cursor-pointer ${
              activeTab === "guide" 
                ? isDarkMode 
                  ? "text-sky-400 bg-white/5 scale-105 font-black" 
                  : "text-sky-600 bg-sky-50 scale-105 font-black border border-sky-100/50" 
                : isDarkMode 
                  ? "text-slate-400 hover:text-slate-200" 
                  : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <BookOpen className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[9px] font-bold tracking-tight mt-0.5">SOP</span>
          </button>

          {/* Nav item 2: Diagnosis */}
          <button
            id="mobile-nav-diagnosis"
            onClick={() => handleTabChange("diagnosis")}
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-center min-w-14 rounded-xl transition-all cursor-pointer ${
              activeTab === "diagnosis" 
                ? isDarkMode 
                  ? "text-sky-400 bg-white/5 scale-105 font-black" 
                  : "text-sky-600 bg-sky-50 scale-105 font-black border border-sky-100/50" 
                : isDarkMode 
                  ? "text-slate-400 hover:text-slate-200" 
                  : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Compass className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[9px] font-bold tracking-tight mt-0.5">Diagnosa</span>
          </button>

          {/* Nav item 3: AI */}
          <button
            id="mobile-nav-ai"
            onClick={() => handleTabChange("ai")}
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-center min-w-14 rounded-xl transition-all cursor-pointer ${
              activeTab === "ai" 
                ? isDarkMode 
                  ? "text-sky-400 bg-white/5 scale-105 font-black" 
                  : "text-sky-600 bg-sky-50 scale-105 font-black border border-sky-100/50" 
                : isDarkMode 
                  ? "text-slate-400 hover:text-slate-200" 
                  : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[9px] font-bold tracking-tight mt-0.5">Asisten AI</span>
          </button>

          {/* Nav item 5: About */}
          <button
            id="mobile-nav-about"
            onClick={() => handleTabChange("about")}
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-center min-w-14 rounded-xl transition-all cursor-pointer ${
              activeTab === "about" 
                ? isDarkMode 
                  ? "text-sky-400 bg-white/5 scale-105 font-black" 
                  : "text-sky-600 bg-sky-50 scale-105 font-black border border-sky-100/50" 
                : isDarkMode 
                  ? "text-slate-400 hover:text-slate-200" 
                  : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Info className="w-4.5 h-4.5 shrink-0" />
            <span className="text-[9px] font-bold tracking-tight mt-0.5">Tentang</span>
          </button>

        </nav>

        {/* iOS bottom system line (Home Indicator) */}
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-32 h-1 bg-white/40 rounded-full z-50 pointer-events-none hidden sm:block" />

        {/* Onboarding / Walkthrough Overlay */}
        <AnimatePresence>
          {showOnboarding && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/80 z-50 flex flex-col justify-between p-5 pointer-events-auto"
            >
              {/* Dynamic Spotlight */}
              {onboardingStep === 1 ? (
                // Step 1: Search & Filter highlight
                <div className="absolute inset-x-0 top-0 h-[260px] bg-transparent border-b-4 border-dashed border-sky-400/50 shadow-[0_0_40px_rgba(56,189,248,0.2)] pointer-events-none">
                  {/* Subtle pulsing glow */}
                  <div className="absolute inset-0 bg-sky-500/5 animate-pulse" />
                  <div className="absolute bottom-2 left-4 bg-sky-500/90 text-slate-950 font-mono font-extrabold text-[8px] px-2 py-0.5 rounded-full tracking-wider uppercase">
                    Fokus Area: Pencarian & Kategori
                  </div>
                </div>
              ) : (
                // Step 2: Bottom Navigation highlight
                <div className="absolute inset-x-0 bottom-0 h-[88px] bg-transparent border-t-4 border-dashed border-sky-400/50 shadow-[0_0_40px_rgba(56,189,248,0.2)] pointer-events-none">
                  {/* Subtle pulsing glow */}
                  <div className="absolute inset-0 bg-sky-500/5 animate-pulse" />
                  <div className="absolute top-2 left-4 bg-sky-500/90 text-slate-950 font-mono font-extrabold text-[8px] px-2 py-0.5 rounded-full tracking-wider uppercase">
                    Fokus Area: Diagnosa & Asisten AI
                  </div>
                </div>
              )}

              {/* Header inside overlay (just to give space) */}
              <div className="h-6" />

              {/* Floating Tooltip Card */}
              <motion.div
                key={onboardingStep}
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                className={`w-full max-w-sm mx-auto p-5 rounded-2xl border shadow-2xl backdrop-blur-md flex flex-col relative z-50 ${
                  isDarkMode 
                    ? "bg-slate-900/95 border-sky-500/30 text-white" 
                    : "bg-white/95 border-sky-400/30 text-slate-800"
                } ${
                  onboardingStep === 1 ? "mt-44" : "mb-20"
                }`}
              >
                {/* Close Button / Skip at corner */}
                <button
                  id="btn-onboarding-skip-top"
                  onClick={completeOnboarding}
                  className="absolute right-4 top-4 text-xs font-mono font-bold text-slate-400 hover:text-sky-400 transition-colors cursor-pointer"
                >
                  Skip
                </button>

                <div className="flex items-start gap-2.5 mb-3">
                  <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl">
                    {onboardingStep === 1 ? <Search className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                  </div>
                  <div>
                    <span className="text-[9px] font-bold font-mono tracking-widest text-sky-400 uppercase">
                      PANDUAN INTERAKTIF • {onboardingStep} DARI 2
                    </span>
                    <h3 className="font-extrabold text-sm tracking-tight">
                      {onboardingStep === 1 ? "Filter & Pencarian Kategori" : "Diagnosa Gejala & Asisten AI"}
                    </h3>
                  </div>
                </div>

                <p className={`text-xs leading-relaxed font-normal mb-5 ${isDarkMode ? "text-slate-300" : "text-slate-600"}`}>
                  {onboardingStep === 1 
                    ? "Gunakan kolom pencarian kata kunci atau filter kategori RSDF (Rust, Scale, Dent, Fold) di bagian atas untuk menemukan Standar Operasional Prosedur (SOP) cacat produk Hot Rolling secara cepat."
                    : "Butuh penyelesaian cepat? Beralihlah ke tab 'Diagnosa' untuk mencari cacat berdasarkan gejala visual lapangan, atau gunakan 'Asisten AI' untuk berkonsultasi mengenai standar kualitas secara langsung."
                  }
                </p>

                {/* Progress Indicators & Buttons */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100/10">
                  {/* Step dots */}
                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full transition-all duration-300 ${onboardingStep === 1 ? "bg-sky-400 w-4" : "bg-slate-600"}`} />
                    <span className={`w-2 h-2 rounded-full transition-all duration-300 ${onboardingStep === 2 ? "bg-sky-400 w-4" : "bg-slate-600"}`} />
                  </div>

                  {/* Nav buttons */}
                  <div className="flex items-center gap-2">
                    {onboardingStep === 2 ? (
                      <button
                        id="btn-onboarding-prev"
                        onClick={() => setOnboardingStep(1)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isDarkMode 
                            ? "bg-slate-800 hover:bg-slate-700 text-slate-300" 
                            : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                        }`}
                      >
                        Sebelumnya
                      </button>
                    ) : (
                      <button
                        id="btn-onboarding-skip"
                        onClick={completeOnboarding}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isDarkMode 
                            ? "hover:bg-slate-800 text-slate-400 hover:text-white" 
                            : "hover:bg-slate-100 text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        Lewati
                      </button>
                    )}

                    <button
                      id="btn-onboarding-next"
                      onClick={() => {
                        if (onboardingStep === 1) {
                          setOnboardingStep(2);
                        } else {
                          completeOnboarding();
                        }
                      }}
                      className="px-4 py-1.5 bg-sky-500 hover:bg-sky-400 text-slate-950 rounded-lg text-xs font-extrabold transition-all shadow-md shadow-sky-500/10 cursor-pointer hover:scale-[1.02] active:scale-98 flex items-center gap-1"
                    >
                      <span>{onboardingStep === 1 ? "Lanjut" : "Mulai Eksplorasi"}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Just an empty layout space placeholder */}
              <div className="h-6" />
            </motion.div>
          )}
        </AnimatePresence>

      </div>

      {/* Selected Defect Detail Modal Overlay */}
      {selectedDefect && (
        <DefectDetails 
          defect={selectedDefect} 
          onClose={() => setSelectedDefect(null)} 
          isDarkMode={isDarkMode}
        />
      )}

    </div>
  );
}

