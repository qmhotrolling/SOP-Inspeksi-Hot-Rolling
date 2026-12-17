import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { ChatMessage } from "../types";
import { Send, Bot, User, Loader2, Sparkles, HelpCircle, AlertCircle, Maximize2, X, Image as ImageIcon } from "lucide-react";
import { defectsData } from "../data/defects";
import { staticImagesBase64 } from "../staticimages";
import { collectAllDefectImages } from "../lib/googleDrive";

interface AiAssistantProps {
  isDarkMode?: boolean;
}

function getInitialSyncImages(): Record<string, string> {
  const initial: Record<string, string> = {};
  for (const defect of defectsData) {
    if (defect.imageUrl) initial[defect.code] = defect.imageUrl;
    if (defect.subCodes) {
      for (const sub of defect.subCodes) {
        if (sub.imageUrl) initial[sub.code] = sub.imageUrl;
      }
    }
    if (defect.severities) {
      const levels: Array<"L" | "M" | "H" | "S"> = ["L", "M", "H", "S"];
      for (const lvl of levels) {
        const sev = defect.severities[lvl];
        if (sev?.imageUrl) initial[`${defect.code}-severity-${lvl}`] = sev.imageUrl;
      }
    }
  }
  return { ...initial, ...(staticImagesBase64 || {}) };
}

export default function AiAssistant({ isDarkMode = true }: AiAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "model",
      parts: [
        {
          text: "Halo rekan kerja! Saya adalah **Asisten AI Kualitas RSS**. \n\nAda gejala cacat, SOP pengerolan panas, atau foto referensi cacat yang ingin Anda tanyakan? Saya dibekali seluruh isi **Buku Panduan Pengerolan Cacat Kualitas RSS 2026** beserta katalog gambar cacatnya. \n\nTanyakan apa saja, misal: *'Cara mengatasi gelombang tepi?'* atau *'Tunjukkan gambar cacat R04 tingkat H'*"
        }
      ]
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [defectImages, setDefectImages] = useState<Record<string, string>>(() => getInitialSyncImages());
  const [previewImage, setPreviewImage] = useState<{ code: string; label: string; url: string } | null>(null);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const hasInteractedScrollRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const suggestionChips = [
    "Bagaimana menangani R36?",
    "Tunjukkan gambar cacat R04 tingkat H",
    "Contoh foto cacat bekas roll R13?",
    "Mengatasi cacat gelombang central R37?"
  ];

  useEffect(() => {
    const loadAllImages = () => {
      collectAllDefectImages()
        .then((imgs) => {
          if (imgs && Object.keys(imgs).length > 0) {
            setDefectImages((prev) => {
              const prevKeys = Object.keys(prev);
              const nextKeys = Object.keys(imgs);
              if (
                prevKeys.length === nextKeys.length &&
                nextKeys.every((k) => prev[k] === imgs[k])
              ) {
                return prev;
              }
              return imgs;
            });
          }
        })
        .catch(() => {});
    };
    const timerId = window.setTimeout(loadAllImages, 300);
    window.addEventListener("custom-images-updated", loadAllImages);
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("custom-images-updated", loadAllImages);
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!hasInteractedScrollRef.current) {
      if (messages.length <= 1 && !isLoading && !isStreaming) {
        return;
      }
      hasInteractedScrollRef.current = true;
    }

    const container = messagesContainerRef.current;
    if (!container) return;

    if (isStreaming) {
      container.scrollTop = container.scrollHeight;
    } else {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isLoading, isStreaming]);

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
    return defectLabelMap[code] || `Referensi Cacat ${code}`;
  }, [defectLabelMap]);

  const resolveImageEntry = useCallback((rawCode: string): { code: string; url: string; label: string } | null => {
    const cleaned = rawCode.trim().toUpperCase();
    if (!cleaned) return null;

    const entries = Object.entries(defectImages) as Array<[string, string]>;

    // 1. Direct exact or case-insensitive key lookup
    for (const [key, url] of entries) {
      if (key.toUpperCase() === cleaned) {
        return { code: key, url, label: formatDefectCodeLabel(key) };
      }
    }

    // 2. Alias normalization (e.g. "R04-H", "S04 TINGKAT H", "R04 H")
    const aliasMatch = cleaned.match(/^([A-Z]\d+(?:-\d+)?)\s*(?:-|TINGKAT\s+|LEVEL\s+|\s)\s*([LMHS])$/);
    if (aliasMatch) {
      const candidate = `${aliasMatch[1]}-severity-${aliasMatch[2]}`;
      for (const [key, url] of entries) {
        if (key.toUpperCase() === candidate.toUpperCase()) {
          return { code: key, url, label: formatDefectCodeLabel(key) };
        }
      }
    }

    // 3. Fallback to first matching prefix (e.g. "S04" -> "S04-severity-H" or "R02-1")
    const prefixEntry = entries.find(([key]) =>
      key.toUpperCase().startsWith(`${cleaned}-`)
    );
    if (prefixEntry) {
      return {
        code: prefixEntry[0],
        url: prefixEntry[1],
        label: formatDefectCodeLabel(prefixEntry[0]),
      };
    }

    return null;
  }, [defectImages, formatDefectCodeLabel]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading || isStreaming) return;

    if (!textToSend) setInput("");
    setErrorMsg("");

    const newMessages = [...messages, { role: "user" as const, parts: [{ text }] }];
    setMessages(newMessages);
    setIsLoading(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: newMessages,
          availableImageCodes: Object.keys(defectImages),
          stream: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Gagal menghubungi asisten AI.");
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let accumulatedText = "";
        let hasAppendedModelBubble = false;

        setIsLoading(false);
        setIsStreaming(true);

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const jsonStr = line.slice(5).trim();
            if (!jsonStr) continue;

            let parsed: { delta?: string; done?: boolean; error?: string };
            try {
              parsed = JSON.parse(jsonStr);
            } catch {
              continue;
            }

            if (parsed.error) {
              throw new Error(parsed.error);
            }

            if (parsed.delta) {
              accumulatedText += parsed.delta;
              if (!hasAppendedModelBubble) {
                hasAppendedModelBubble = true;
                setMessages((prev) => [
                  ...prev,
                  { role: "model" as const, parts: [{ text: accumulatedText }] },
                ]);
              } else {
                setMessages((prev) => {
                  const updated = [...prev];
                  const lastIdx = updated.length - 1;
                  if (lastIdx >= 0 && updated[lastIdx].role === "model") {
                    updated[lastIdx] = { role: "model", parts: [{ text: accumulatedText }] };
                  }
                  return updated;
                });
              }
            }
          }
        }

        if (!hasAppendedModelBubble) {
          setMessages((prev) => [
            ...prev,
            {
              role: "model" as const,
              parts: [{ text: "Maaf, saya tidak dapat memproses tanggapan saat ini." }],
            },
          ]);
        }
      } else {
        const data = await response.json();
        setMessages((prev) => [
          ...prev,
          { role: "model" as const, parts: [{ text: data.text }] },
        ]);
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      console.error(err);
      setErrorMsg(err.message || "Koneksi terputus atau server sedang sibuk.");
    } finally {
      setIsLoading(false);
      setIsStreaming(false);
    }
  };

  const renderInlineMarkdown = (text: string) => {
    return text.split("\n").map((line, lineIdx) => {
      let content = line;
      const isListItem = content.trim().startsWith("-") || content.trim().startsWith("*");
      if (isListItem) {
        content = content.replace(/^\s*[-*]\s*/, "");
      }

      const parts = content.split(/\*\*(.*?)\*\*/g);
      const renderedText = parts.map((part, idx) => {
        if (idx % 2 === 1) {
          return (
            <strong
              key={idx}
              className={`font-bold px-1 rounded ${
                isDarkMode ? "text-sky-300 bg-sky-500/20" : "text-sky-700 bg-sky-500/10"
              }`}
            >
              {part}
            </strong>
          );
        }
        return part;
      });

      if (isListItem) {
        return (
          <div key={lineIdx} className="flex gap-2 items-start pl-2 py-0.5">
            <span className={`font-bold text-xs mt-0.5 ${isDarkMode ? "text-sky-400" : "text-sky-500"}`}>•</span>
            <span className={`text-[11px] leading-relaxed ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
              {renderedText}
            </span>
          </div>
        );
      }

      if (!line.trim()) {
        return <div key={lineIdx} className="h-1.5" />;
      }

      return (
        <p key={lineIdx} className={`text-[11px] leading-relaxed my-0.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
          {renderedText}
        </p>
      );
    });
  };

  const renderModelContent = (rawText: string) => {
    // Strip incomplete trailing [[GAMBAR:... tag while streaming so raw brackets don't flicker
    const displaySafeText = rawText.replace(/\[\[GAMBAR:[^\]]*$/i, "");

    const tokens: Array<{ type: "text"; value: string } | { type: "image"; code: string }> = [];
    const regex = /\[\[GAMBAR:\s*([^\]]+?)\s*\]\]/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(displaySafeText)) !== null) {
      if (match.index > lastIndex) {
        const textChunk = displaySafeText.slice(lastIndex, match.index).trim();
        if (textChunk) {
          tokens.push({ type: "text", value: textChunk });
        }
      }
      tokens.push({ type: "image", code: match[1].trim() });
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < displaySafeText.length) {
      const tail = displaySafeText.slice(lastIndex).trim();
      if (tail) {
        tokens.push({ type: "text", value: tail });
      }
    }

    // Group consecutive image tokens so multiple defect photos display neatly in a responsive grid
    const groupedBlocks: Array<
      | { type: "text"; value: string }
      | { type: "images"; items: Array<{ code: string; url: string; label: string }> }
    > = [];

    for (const token of tokens) {
      if (token.type === "text") {
        groupedBlocks.push(token);
      } else {
        const resolved = resolveImageEntry(token.code);
        if (!resolved) continue;
        const lastBlock = groupedBlocks[groupedBlocks.length - 1];
        if (lastBlock && lastBlock.type === "images") {
          if (!lastBlock.items.some((it) => it.code === resolved.code)) {
            lastBlock.items.push(resolved);
          }
        } else {
          groupedBlocks.push({ type: "images", items: [resolved] });
        }
      }
    }

    return groupedBlocks.map((block, idx) => {
      if (block.type === "text") {
        return <div key={idx} className="space-y-0.5">{renderInlineMarkdown(block.value)}</div>;
      }

      return (
        <div
          key={idx}
          className={`my-2 grid gap-2 ${block.items.length > 1 ? "grid-cols-2" : "grid-cols-1 max-w-xs"}`}
        >
          {block.items.map((imgItem) => (
            <button
              key={imgItem.code}
              type="button"
              onClick={() => setPreviewImage(imgItem)}
              className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer active:scale-[0.98] ${
                isDarkMode
                  ? "bg-slate-950/80 border-sky-500/30 hover:border-sky-400"
                  : "bg-slate-50 border-slate-200 hover:border-sky-500"
              }`}
              title={`Perbesar foto ${imgItem.code}`}
            >
              <div className="aspect-[4/3] w-full bg-slate-900 relative overflow-hidden">
                <img
                  src={imgItem.url}
                  alt={imgItem.code}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-sky-300 border border-white/15 font-mono font-bold text-[9px] flex items-center gap-1">
                  <ImageIcon className="w-2.5 h-2.5" />
                  <span>{imgItem.code}</span>
                </span>
                <span className="absolute bottom-1.5 right-1.5 p-1 rounded-md bg-slate-950/75 text-white/90 border border-white/15 opacity-85 group-hover:opacity-100">
                  <Maximize2 className="w-3 h-3" />
                </span>
              </div>
              <div className="px-2 py-1.5">
                <div className={`text-[10px] font-semibold line-clamp-2 leading-snug ${
                  isDarkMode ? "text-slate-200" : "text-slate-700"
                }`}>
                  {imgItem.label}
                </div>
              </div>
            </button>
          ))}
        </div>
      );
    });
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
            <Sparkles className="w-4 h-4" />
            <span className="text-[9px] font-bold font-mono uppercase tracking-widest">
              ASISTEN AI
            </span>
          </div>
          <h2 className={`text-sm font-bold mt-1 ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>
            Asisten AI Kualitas RSS
          </h2>
          <p className={`text-[10px] mt-1 leading-normal ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
            Respon Cepat • Mendukung Penampilan Foto Referensi Cacat
          </p>
        </div>
      </div>

      <div className={`flex-1 flex flex-col border rounded-2xl overflow-hidden shadow-sm transition-all duration-300 backdrop-blur-md ${
        isDarkMode 
          ? "bg-slate-900/40 border-white/5 shadow-lg shadow-black/20" 
          : "bg-white/70 border-slate-200/80 shadow-sm"
      }`}>
        
        {/* Status indicator inside header or top of chat container */}
        <div className={`px-3 py-2 flex items-center justify-between shrink-0 border-b transition-all duration-300 ${
          isDarkMode ? "bg-slate-950/40 border-white/5" : "bg-slate-50 border-slate-200/60"
        }`}>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>AI ENGINE CONNECTED</span>
          </div>
          <div className="flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 text-emerald-400 text-[8px] font-bold font-mono">
            <span>FAST STREAM</span>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={messagesContainerRef}
          className={`flex-1 p-3 overflow-y-auto space-y-3 transition-colors duration-300 ${
            isDarkMode ? "bg-slate-950/20" : "bg-slate-50/50"
          }`}
        >
          {messages.map((m, idx) => (
            <React.Fragment key={idx}>
              <div
                className={`flex items-start gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}
              >
                {/* Avatar */}
                <div className={`p-1.5 rounded-lg shrink-0 ${
                  m.role === "user" 
                    ? "bg-sky-600 text-white" 
                    : isDarkMode 
                      ? "bg-slate-950 text-sky-400 border border-white/5" 
                      : "bg-slate-900 text-sky-400"
                }`}>
                  {m.role === "user" ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>

                {/* Message Bubble */}
                <div className={`max-w-[85%] p-2.5 rounded-2xl border text-xs transition-all duration-300 ${
                  m.role === "user"
                    ? "bg-sky-600 text-white border-sky-600/20 rounded-tr-none font-medium leading-relaxed"
                    : isDarkMode
                      ? "bg-slate-900/80 text-slate-100 border-white/5 rounded-tl-none shadow-md shadow-black/10"
                      : "bg-white text-slate-800 border-slate-200/80 rounded-tl-none shadow-sm"
                }`}>
                  {m.role === "user" ? (
                    <p className="text-[11px] leading-relaxed">{m.parts[0].text}</p>
                  ) : (
                    <div className="space-y-1">{renderModelContent(m.parts[0].text)}</div>
                  )}
                </div>
              </div>

              {/* Suggestion Chips rendered as part of scrollable messages container to avoid keyboard/tabbar overlap */}
              {idx === 0 && messages.length === 1 && !isLoading && !isStreaming && (
                <div className={`ml-9 mt-2 p-3 border rounded-2xl space-y-2 shadow-sm transition-colors duration-300 ${
                  isDarkMode ? "bg-slate-900/60 border-white/5" : "bg-white border-slate-200/80"
                }`}>
                  <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mb-1 flex items-center gap-1">
                    <HelpCircle className="w-3.5 h-3.5 text-sky-500" />
                    <span className={isDarkMode ? "text-slate-400" : "text-slate-500"}>PERTANYAAN TERKAIT</span>
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {suggestionChips.map((chip, chipIdx) => (
                      <button
                        id={`btn-chip-${chipIdx}`}
                        key={chipIdx}
                        onClick={() => handleSend(chip)}
                        className={`text-[10.5px] px-3 py-2 rounded-xl text-left flex items-center justify-between shadow-sm active:scale-[0.99] transition-all cursor-pointer ${
                          isDarkMode 
                            ? "bg-white/5 hover:bg-sky-500/10 hover:text-sky-400 border-white/5 hover:border-sky-500/30 text-slate-300" 
                            : "bg-slate-50 hover:bg-sky-50 hover:text-sky-700 border-slate-200 hover:border-sky-300 text-slate-600"
                        }`}
                      >
                        <span className="font-bold">{chip}</span>
                        <Send className="w-2.5 h-2.5 text-slate-400 shrink-0 ml-2" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}

          {isLoading && (
            <div className="flex items-start gap-2">
              <div className={`p-1.5 rounded-lg shrink-0 ${isDarkMode ? "bg-slate-950 text-sky-400 border border-white/5" : "bg-slate-900 text-sky-400"}`}>
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className={`border p-3 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2 text-[10px] font-semibold transition-all duration-300 ${
                isDarkMode ? "bg-slate-900/80 border-white/5 text-slate-400" : "bg-white border-slate-200/80 text-slate-500"
              }`}>
                <Loader2 className="w-3.5 h-3.5 text-sky-500 animate-spin" />
                <span>Memeriksa Buku Panduan RSS...</span>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className={`p-2.5 rounded-xl text-[10px] flex items-center gap-1.5 border transition-all duration-300 ${
              isDarkMode ? "bg-rose-950/40 border-rose-500/20 text-rose-300" : "bg-rose-50 border-rose-200 text-rose-700"
            }`}>
              <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div className={`p-2.5 flex gap-1.5 shrink-0 border-t transition-all duration-300 ${
          isDarkMode ? "bg-slate-950/40 border-white/5" : "bg-white border-slate-200/80"
        }`}>
          <input
            id="input-ai-chat"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Tanyakan penanganan, penyebab, atau foto cacat..."
            className={`flex-1 text-xs px-3 py-2 rounded-xl transition-all font-medium focus:ring-1 focus:ring-sky-500/30 ${
              isDarkMode 
                ? "bg-slate-900/60 border border-white/5 text-white hover:bg-slate-900/80" 
                : "bg-slate-100 hover:bg-slate-50/50 border border-slate-200 text-slate-800"
            }`}
            disabled={isLoading || isStreaming}
          />
          <button
            id="btn-send-ai-chat"
            onClick={() => handleSend()}
            className="p-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl transition-all shadow-sm flex items-center justify-center disabled:opacity-50 cursor-pointer"
            disabled={isLoading || isStreaming || !input.trim()}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Preview Modal for Defect Photo shown by AI Assistant */}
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
  );
}
