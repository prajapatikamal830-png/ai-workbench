"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  Check,
  Eye,
  Cpu,
  RotateCw,
  Download,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { RECOMMENDED_MODELS, isVisionModel } from "@/lib/ollama";
import { useWorkbenchStore } from "@/lib/store";

export { isVisionModel };

export interface ModelMetadata {
  label: string;
  badge: string;
  desc: string;
  isVision: boolean;
}

export function getModelMetadata(modelName: string): ModelMetadata {
  const lower = modelName.toLowerCase();

  if (lower.includes("minicpm")) {
    return {
      label: "MiniCPM-V",
      badge: "Vision HD",
      desc: "High-res OCR & handwriting",
      isVision: true,
    };
  }
  if (lower.includes("moondream")) {
    return {
      label: "Moondream",
      badge: "Vision",
      desc: "Fast visual reasoning",
      isVision: true,
    };
  }
  if (lower.includes("gemma")) {
    return {
      label: "Gemma 2",
      badge: "2.6B",
      desc: "Reasoning & chat",
      isVision: false,
    };
  }
  if (lower.includes("llama3.2")) {
    return {
      label: "Llama 3.2",
      badge: "3B",
      desc: "Fast reasoning & chat",
      isVision: false,
    };
  }
  if (isVisionModel(modelName)) {
    return {
      label: modelName.split(":")[0],
      badge: "Vision",
      desc: "Multimodal model",
      isVision: true,
    };
  }
  return {
    label: modelName.split(":")[0],
    badge: "Local",
    desc: "Offline Ollama model",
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
  installedModels?: string[];
  isOnline?: boolean;
  endpoint?: string;
}

interface PullProgress {
  model: string;
  status: string;
  percent: number | null;
}

export function ModelSelector({
  variant = "topbar",
  model,
  availableModels,
  onSelect,
  onRefresh,
  isRefreshing = false,
  installedModels: installedProp,
  isOnline: onlineProp,
  endpoint: endpointProp,
}: ModelSelectorProps) {
  const storeInstalled = useWorkbenchStore((s) => s.installedModels);
  const storeOnline = useWorkbenchStore((s) => s.isOnline);
  const storeEndpoint = useWorkbenchStore((s) => s.ollamaEndpoint);

  const installedModels = installedProp ?? storeInstalled;
  const isOnline = onlineProp ?? storeOnline;
  const endpoint = endpointProp ?? storeEndpoint;

  const [isOpen, setIsOpen] = useState(false);
  const [customModel, setCustomModel] = useState("");
  const [pullProgress, setPullProgress] = useState<PullProgress | null>(null);
  const [pullError, setPullError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const pullAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isOpen) return;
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
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handlePullModel = async (targetName: string) => {
    const trimmed = targetName.trim();
    if (!trimmed || pullProgress) return;

    setPullError(null);
    setPullProgress({ model: trimmed, status: "Connecting to Ollama...", percent: null });

    const controller = new AbortController();
    pullAbortRef.current = controller;

    try {
      const res = await fetch("/api/models/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Pull failed (${res.status})`);
      }

      if (!res.body) {
        throw new Error("No stream returned from Ollama");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const clean = line.trim();
          if (!clean) continue;
          let parsed: {
            status?: string;
            completed?: number;
            total?: number;
            error?: string;
          };
          try {
            parsed = JSON.parse(clean);
          } catch {
            continue;
          }
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          const percent =
            typeof parsed.completed === "number" &&
            typeof parsed.total === "number" &&
            parsed.total > 0
              ? Math.min(100, Math.round((parsed.completed / parsed.total) * 100))
              : null;
          setPullProgress({
            model: trimmed,
            status: parsed.status || "Downloading...",
            percent,
          });
        }
      }

      setCustomModel("");
      setPullProgress(null);
      onRefresh?.();
      onSelect(trimmed);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setPullError(err instanceof Error ? err.message : "Failed to pull model");
      }
      setPullProgress(null);
    } finally {
      pullAbortRef.current = null;
    }
  };

  const isDark = variant === "sidebar";
  const activeMeta = getModelMetadata(model);

  const readyModels =
    installedModels.length > 0
      ? installedModels
      : isOnline
        ? []
        : availableModels;

  const missingRecommended = RECOMMENDED_MODELS.filter(
    (rec) => !installedModels.includes(rec)
  );

  const theme = isDark
    ? {
        panel:
          "left-0 w-full min-w-[260px] border-[#1e2840] bg-[#131929] text-white ring-1 ring-black/40",
        divider: "border-[#1e2840]",
        muted: "text-[#8a96b2]",
        input:
          "border-[#1e2840] bg-[#0d121f] text-white placeholder-[#717e9c] focus:border-[#fca311]",
        rowIdle: "text-[#c5cde0] hover:bg-[#161e32] hover:text-white",
        rowActive: "bg-[#161e32] text-white ring-1 ring-[#fca311]/40",
        iconIdle: "bg-[#1e2840] text-[#8a96b2]",
        iconActive: "bg-[#fca311] text-[#000000]",
        badgeIdle: "bg-[#1e2840] text-[#8a96b2]",
        badgeVision: "bg-[#fca311]/20 text-[#fca311]",
        pullBtn:
          "bg-[#1e2840] text-[#fca311] hover:bg-[#fca311] hover:text-[#000000]",
      }
    : {
        panel:
          "left-0 w-80 border-[#e5e5e5] bg-[#ffffff] text-[#000000] ring-1 ring-black/5",
        divider: "border-[#e5e5e5]/70",
        muted: "text-[#14213d]/60",
        input:
          "border-[#e5e5e5] bg-[#f8f9fa] text-[#000000] placeholder-[#14213d]/45 focus:border-[#14213d]",
        rowIdle: "text-[#14213d]/85 hover:bg-[#e5e5e5]/55 hover:text-[#000000]",
        rowActive: "bg-[#14213d]/6 text-[#000000] ring-1 ring-[#14213d]/15",
        iconIdle: "bg-[#e5e5e5]/80 text-[#14213d]",
        iconActive: "bg-[#14213d] text-[#fca311]",
        badgeIdle: "bg-[#e5e5e5] text-[#14213d]/70",
        badgeVision: "bg-[#fca311]/20 text-[#b36b00]",
        pullBtn:
          "bg-[#14213d]/8 text-[#14213d] hover:bg-[#14213d] hover:text-white",
      };

  return (
    <div ref={containerRef} className={`relative ${isDark ? "w-full" : "inline-block text-left"}`}>
      {isDark ? (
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
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-sans font-bold uppercase shrink-0 ${theme.badgeIdle}`}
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
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`group flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
            isOpen
              ? "bg-[#e5e5e5] text-[#000000]"
              : "text-[#000000] hover:bg-[#e5e5e5]/60"
          }`}
          title="Switch or pull local Ollama model"
          aria-haspopup="true"
          aria-expanded={isOpen}
        >
          <span
            className={`size-2 rounded-full shrink-0 ${
              isOnline ? "bg-emerald-500" : "bg-amber-500"
            }`}
            title={isOnline ? "Ollama connected" : "Ollama offline"}
          />
          {activeMeta.isVision ? (
            <Eye className="size-3.5 text-[#fca311]" />
          ) : (
            <Cpu className="size-3.5 text-[#14213d]" />
          )}
          <span className="font-mono text-xs sm:text-sm font-semibold tracking-tight">
            {model}
          </span>
          <ChevronDown
            className={`size-3.5 text-[#14213d]/60 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      )}

      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-50 rounded-2xl border p-2 shadow-2xl ${theme.panel}`}
        >
          {/* Header */}
          <div className={`flex items-center justify-between px-2 py-1.5 border-b ${theme.divider}`}>
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-bold tracking-wider uppercase ${theme.muted}`}>
                Local Models
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                  isOnline
                    ? "bg-emerald-500/15 text-emerald-500"
                    : "bg-amber-500/15 text-amber-500"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${
                    isOnline ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {isOnline ? "Online" : "Offline"}
              </span>
            </div>

            {onRefresh && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onRefresh();
                }}
                disabled={isRefreshing}
                className={`flex items-center gap-1 text-[11px] font-mono transition-colors cursor-pointer disabled:opacity-50 ${theme.muted} hover:text-[#fca311]`}
                title="Refresh local Ollama models"
              >
                <RotateCw
                  className={`size-3 ${isRefreshing ? "animate-spin text-[#fca311]" : ""}`}
                />
                <span>Sync</span>
              </button>
            )}
          </div>

          {/* Pull any custom model */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlePullModel(customModel);
            }}
            className="flex items-center gap-1.5 pt-2 pb-1.5 px-1"
          >
            <input
              type="text"
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              placeholder="Pull model (e.g. qwen2.5, llama3.2:3b)"
              disabled={Boolean(pullProgress)}
              className={`min-w-0 flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-mono outline-none transition-colors ${theme.input}`}
            />
            <button
              type="submit"
              disabled={!customModel.trim() || Boolean(pullProgress)}
              className="flex items-center gap-1 rounded-lg bg-[#fca311] px-2.5 py-1.5 text-[11px] font-bold text-[#000000] transition-opacity hover:opacity-90 disabled:opacity-40 cursor-pointer shrink-0"
              title="Download model into local Ollama"
            >
              {pullProgress ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Download className="size-3" />
              )}
              <span>Pull</span>
            </button>
          </form>

          {/* Pull progress or error */}
          {pullProgress && (
            <div className={`mx-1 mb-2 rounded-lg border p-2 text-[11px] ${theme.divider}`}>
              <div className="flex items-center justify-between gap-2 font-mono">
                <span className="truncate font-semibold">{pullProgress.model}</span>
                <span>
                  {pullProgress.percent !== null ? `${pullProgress.percent}%` : "..."}
                </span>
              </div>
              <div className={`mt-1 truncate text-[10px] ${theme.muted}`}>
                {pullProgress.status}
              </div>
              {pullProgress.percent !== null && (
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-black/10">
                  <div
                    className="h-full bg-[#fca311] transition-all duration-200"
                    style={{ width: `${pullProgress.percent}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {pullError && (
            <div className="mx-1 mb-2 flex items-start gap-1.5 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[11px] text-red-500">
              <AlertCircle className="size-3.5 shrink-0 mt-0.5" />
              <span className="leading-snug">{pullError}</span>
            </div>
          )}

          {/* Model Lists */}
          <div className="max-h-64 space-y-1 overflow-y-auto px-0.5 py-1">
            {readyModels.length > 0 ? (
              readyModels.map((m) => {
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
                    className={`w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected ? theme.rowActive : theme.rowIdle
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex size-6 shrink-0 items-center justify-center rounded-lg ${
                          isSelected ? theme.iconActive : theme.iconIdle
                        }`}
                      >
                        {meta.isVision ? (
                          <Eye className="size-3.5" />
                        ) : (
                          <Cpu className="size-3.5" />
                        )}
                      </div>
                      <span className="truncate font-mono text-xs font-semibold">
                        {m}
                      </span>
                      {meta.isVision && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0 ${theme.badgeVision}`}
                        >
                          {meta.badge}
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="size-3.5 text-[#fca311] shrink-0 ml-2 stroke-[2.5]" />
                    )}
                  </button>
                );
              })
            ) : (
              <div className={`px-2.5 py-2 text-xs ${theme.muted}`}>
                No models pulled yet. Pull a starter model below or enter any tag above.
              </div>
            )}

            {/* Starter models not yet installed */}
            {missingRecommended.length > 0 && isOnline && (
              <div className={`mt-2 border-t pt-2 ${theme.divider}`}>
                <div className={`px-2 pb-1 text-[10px] font-bold uppercase tracking-wider ${theme.muted}`}>
                  Available to Pull
                </div>
                <div className="space-y-1">
                  {missingRecommended.map((rec) => {
                    const meta = getModelMetadata(rec);
                    const isPullingThis = pullProgress?.model === rec;
                    return (
                      <div
                        key={rec}
                        className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 ${theme.rowIdle}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {meta.isVision ? (
                            <Eye className="size-3.5 text-[#fca311] shrink-0" />
                          ) : (
                            <Cpu className={`size-3.5 shrink-0 ${theme.muted}`} />
                          )}
                          <span className="truncate font-mono text-xs">{rec}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePullModel(rec)}
                          disabled={Boolean(pullProgress)}
                          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-40 shrink-0 ${theme.pullBtn}`}
                        >
                          {isPullingThis ? (
                            <Loader2 className="size-3 animate-spin" />
                          ) : (
                            <Download className="size-3" />
                          )}
                          <span>Pull</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div
            className={`mt-1 border-t pt-1.5 px-2 flex items-center justify-between text-[10px] font-mono ${theme.divider} ${theme.muted}`}
          >
            <span>Ollama • {endpoint}</span>
            <span>{installedModels.length} ready</span>
          </div>
        </div>
      )}
    </div>
  );
}
