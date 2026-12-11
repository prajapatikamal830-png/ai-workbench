"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check, Eye, Cpu, RotateCw, Sparkles } from "lucide-react";

export interface ModelMetadata {
  label: string;
  badge: string;
  desc: string;
  isVision: boolean;
}

export function isVisionModel(modelName: string): boolean {
  const lower = modelName.toLowerCase();
  return (
    lower.includes("minicpm") ||
    lower.includes("moondream") ||
    lower.includes("llava") ||
    lower.includes("vision") ||
    lower.includes("vl")
  );
}

export function getModelMetadata(modelName: string): ModelMetadata {
  const lower = modelName.toLowerCase();

  if (lower.includes("minicpm")) {
    return {
      label: "MiniCPM-V",
      badge: "Vision HD",
      desc: "High-res document OCR, resumes & handwriting • 5.5 GB",
      isVision: true,
    };
  }
  if (lower.includes("moondream")) {
    return {
      label: "Moondream 2",
      badge: "Vision",
      desc: "Multimodal image & visual reasoning • 1.7 GB",
      isVision: true,
    };
  }
  if (lower.includes("gemma")) {
    return {
      label: "Gemma 2",
      badge: "2.6B",
      desc: "High-efficiency Google reasoning engine",
      isVision: false,
    };
  }
  if (lower.includes("llama3.2")) {
    return {
      label: "Llama 3.2",
      badge: "3B Fast",
      desc: "Meta ultra-fast reasoning, chat & scheduling • 2.0 GB",
      isVision: false,
    };
  }
  if (lower.includes("llama")) {
    return {
      label: "Llama 3",
      badge: "Meta",
      desc: "Open-weight foundational language model",
      isVision: false,
    };
  }
  if (lower.includes("mistral") || lower.includes("mixtral")) {
    return {
      label: "Mistral",
      badge: "Fast",
      desc: "High-throughput instruction-tuned model",
      isVision: false,
    };
  }
  if (lower.includes("qwen") || lower.includes("deepseek") || lower.includes("phi")) {
    return {
      label: modelName.split(":")[0],
      badge: "Neural",
      desc: "Local high-performance reasoning model",
      isVision: false,
    };
  }

  return {
    label: modelName.split(":")[0],
    badge: "Ollama",
    desc: "Local offline neural model",
    isVision: false,
  };
}

interface ModelSelectorProps {
  variant?: "topbar" | "sidebar";
  model: string;
  availableModels: string[];
  onSelect: (model: string) => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function ModelSelector({
  variant = "topbar",
  model,
  availableModels,
  onSelect,
  onRefresh,
  isRefreshing = false,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const activeMeta = getModelMetadata(model);

  // TOP BAR (Light Gemini Theme)
  if (variant === "topbar") {
    return (
      <div ref={containerRef} className="relative inline-block text-left">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`group flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
            isOpen
              ? "bg-[#e5e5e5] text-[#000000]"
              : "text-[#000000] hover:bg-[#e5e5e5]/60"
          }`}
          title="Switch active model"
          aria-haspopup="true"
          aria-expanded={isOpen}
        >
          <div className="flex items-center gap-1.5">
            {activeMeta.isVision ? (
              <Eye className="size-3.5 text-[#fca311]" />
            ) : (
              <Sparkles className="size-3.5 text-[#fca311]" />
            )}
            <span className="font-semibold tracking-tight">{model}</span>
          </div>
          <ChevronDown
            className={`size-3.5 text-[#14213d]/60 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute left-0 top-full mt-1.5 z-50 w-80 rounded-2xl border border-[#e5e5e5] bg-[#ffffff] p-2 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-[#e5e5e5]/70 mb-1">
              <span className="text-[11px] font-bold tracking-wider text-[#14213d]/60 uppercase">
                Active Local Model
              </span>
              {onRefresh && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRefresh();
                  }}
                  disabled={isRefreshing}
                  className="flex items-center gap-1 text-[11px] font-mono text-[#14213d]/70 hover:text-[#fca311] transition-colors cursor-pointer disabled:opacity-50"
                  title="Rescan Ollama tags"
                >
                  <RotateCw
                    className={`size-3 ${
                      isRefreshing ? "animate-spin text-[#fca311]" : ""
                    }`}
                  />
                  <span>Sync</span>
                </button>
              )}
            </div>

            {/* Models List */}
            <div className="space-y-1 max-h-72 overflow-y-auto">
              {availableModels.map((m) => {
                const isSelected = m === model;
                const meta = getModelMetadata(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      onSelect(m);
                      setIsOpen(false);
                    }}
                    className={`group w-full flex items-start justify-between rounded-xl p-2.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-[#14213d]/5 text-[#14213d] ring-1 ring-[#14213d]/15 shadow-2xs"
                        : "text-[#14213d]/80 hover:bg-[#e5e5e5]/50 hover:text-[#000000]"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div
                        className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                          isSelected
                            ? "bg-[#14213d] text-[#fca311]"
                            : "bg-[#e5e5e5] text-[#14213d] group-hover:bg-[#14213d]/10"
                        }`}
                      >
                        {meta.isVision ? (
                          <Eye className="size-3.5" />
                        ) : (
                          <Cpu className="size-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold font-mono text-[#000000] truncate">
                            {m}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[9px] font-semibold tracking-wider uppercase ${
                              meta.isVision
                                ? "bg-[#fca311]/20 text-[#b36b00]"
                                : "bg-[#e5e5e5] text-[#14213d]/70"
                            }`}
                          >
                            {meta.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#14213d]/60 line-clamp-1 mt-0.5">
                          {meta.desc}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="size-4 text-[#fca311] shrink-0 mt-1 ml-2 stroke-[2.5]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="mt-1.5 border-t border-[#e5e5e5]/60 pt-1.5 px-3 flex items-center justify-between text-[10px] font-mono text-[#14213d]/50">
              <span>Engine: Ollama</span>
              <span>127.0.0.1:11434</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // SIDEBAR (Dark Sovereign Theme)
  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between rounded-xl border border-[#1e2840] bg-[#131929] px-3 py-2 font-mono text-xs font-medium text-white transition-all cursor-pointer hover:border-[#2b395a] ${
          isOpen ? "border-[#fca311] ring-1 ring-[#fca311]" : ""
        }`}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2 truncate">
          {activeMeta.isVision ? (
            <Eye className="size-3.5 text-[#fca311] shrink-0" />
          ) : (
            <Cpu className="size-3.5 text-[#717e9c] shrink-0" />
          )}
          <span className="truncate">{model}</span>
          <span
            className={`rounded-full px-1.5 py-0.2 text-[9px] font-sans font-bold uppercase shrink-0 ${
              activeMeta.isVision
                ? "bg-[#fca311]/20 text-[#fca311]"
                : "bg-[#1e2840] text-[#8a96b2]"
            }`}
          >
            {activeMeta.badge}
          </span>
        </div>
        <ChevronDown
          className={`size-3.5 text-[#717e9c] transition-transform duration-200 shrink-0 ml-1.5 ${
            isOpen ? "rotate-180 text-[#fca311]" : ""
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1.5 z-50 w-full min-w-[260px] rounded-2xl border border-[#1e2840] bg-[#131929] p-1.5 shadow-2xl ring-1 ring-black/40 animate-in fade-in zoom-in-95 duration-150">
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {availableModels.map((m) => {
              const isSelected = m === model;
              const meta = getModelMetadata(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onSelect(m);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between rounded-xl p-2 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-[#161e32] text-white border border-[#fca311]/40"
                      : "text-[#8a96b2] hover:bg-[#161e32] hover:text-white"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`flex size-6 shrink-0 items-center justify-center rounded-lg ${
                        isSelected
                          ? "bg-[#fca311] text-[#000000]"
                          : "bg-[#1e2840] text-[#8a96b2]"
                      }`}
                    >
                      {meta.isVision ? (
                        <Eye className="size-3" />
                      ) : (
                        <Cpu className="size-3" />
                      )}
                    </div>
                    <div className="truncate">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold font-mono text-white truncate">
                          {m}
                        </span>
                        <span
                          className={`rounded px-1 text-[8.5px] font-sans font-bold uppercase ${
                            meta.isVision
                              ? "bg-[#fca311]/20 text-[#fca311]"
                              : "bg-[#1e2840] text-[#717e9c]"
                          }`}
                        >
                          {meta.badge}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="size-3.5 text-[#fca311] shrink-0 ml-2" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

