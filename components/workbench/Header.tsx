"use client";

import React from "react";
import {
  Sparkles,
  Zap,
  Clock,
  Sliders,
  RotateCcw,
  PlusCircle,
  Radio,
  PanelLeft,
  MessageSquare,
} from "lucide-react";
import { useWorkbenchStore } from "@/lib/store";

interface HeaderProps {
  onCheckStatus?: () => void;
}

export function Header({ onCheckStatus }: HeaderProps) {
  const {
    model,
    isOnline,
    lastTokensPerSec,
    lastDurationMs,
    sidebarOpen,
    toggleSidebar,
    sidebarTab,
    setSidebarTab,
    clearMessages,
  } = useWorkbenchStore();

  return (
    <header className="relative z-30 flex h-13 w-full shrink-0 items-center justify-between border-b border-zinc-200/90 bg-white/95 px-4 backdrop-blur-md select-none">
      {/* Left zone: Sidebar toggle + Brand + Local Server Status */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          type="button"
          title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          className={`flex size-8 items-center justify-center rounded-lg border transition-all ${
            sidebarOpen
              ? "border-zinc-200 bg-zinc-100 text-zinc-800"
              : "border-zinc-200/80 bg-white text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <PanelLeft className="size-4" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-xs">
            <Sparkles className="size-3.5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[12px] font-bold tracking-tight text-zinc-900 font-mono">
              ANTIGRAVITY
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">//</span>
            <span className="text-[11px] font-semibold tracking-wider text-zinc-600 uppercase">
              LOCAL WORKBENCH
            </span>
          </div>
        </div>

        {/* Local Ollama Status Pill */}
        <button
          onClick={onCheckStatus}
          title="Click to check Ollama server status"
          className="group flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 transition-all hover:bg-zinc-100 hover:border-zinc-300"
        >
          <div className="relative flex items-center justify-center">
            {isOnline ? (
              <>
                <span className="emerald-pulse absolute size-2 rounded-full bg-emerald-500" />
                <span className="relative size-1.5 rounded-full bg-emerald-600" />
              </>
            ) : (
              <span className="size-2 rounded-full bg-amber-500" />
            )}
          </div>
          <span className="font-mono text-[11px] font-medium text-zinc-700">
            127.0.0.1:11434
          </span>
          <span className="text-[9px] text-zinc-400">•</span>
          <span
            className={`font-mono text-[10px] font-bold tracking-wider uppercase ${
              isOnline ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {isOnline ? "ONLINE" : "OFFLINE"}
          </span>
        </button>
      </div>

      {/* Center zone: Active Model Pill & Performance Telemetry Badge */}
      <div className="hidden md:flex items-center gap-2.5">
        {/* Active Model Pill */}
        <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 shadow-2xs">
          <Radio className="size-3 text-indigo-600 animate-pulse" />
          <span className="font-mono text-[11px] font-semibold text-zinc-800">
            {model}
          </span>
        </div>

        {/* Live Telemetry Badge */}
        <div className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3 py-1 font-mono text-xs text-zinc-600 shadow-2xs">
          <div className="flex items-center gap-1">
            <Zap className="size-3 text-amber-500" />
            <span className="text-zinc-600 text-[10px] uppercase font-semibold">Speed:</span>
            <span className="font-semibold text-zinc-900">
              {lastTokensPerSec !== null ? `${lastTokensPerSec.toFixed(1)} tok/s` : "--.- tok/s"}
            </span>
          </div>

          <span className="text-zinc-300">|</span>

          <div className="flex items-center gap-1">
            <Clock className="size-3 text-indigo-600" />
            <span className="text-zinc-600 text-[10px] uppercase font-semibold">Latency:</span>
            <span className="font-semibold text-zinc-900">
              {lastDurationMs !== null ? `${lastDurationMs} ms` : "--- ms"}
            </span>
          </div>
        </div>
      </div>

      {/* Right zone: Switch to Studio / New Session */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            if (!sidebarOpen) toggleSidebar();
            setSidebarTab(sidebarTab === "inspector" ? "history" : "inspector");
          }}
          type="button"
          title="Toggle Studio Parameters"
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all ${
            sidebarTab === "inspector" && sidebarOpen
              ? "border-indigo-300 bg-indigo-50 text-indigo-700"
              : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          <Sliders className="size-3.5 text-indigo-600" />
          <span className="hidden sm:inline">Parameters</span>
        </button>

        <button
          onClick={clearMessages}
          type="button"
          title="Start New Session"
          className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow-xs transition-all hover:bg-indigo-700 active:scale-95"
        >
          <PlusCircle className="size-3.5" />
          <span className="hidden sm:inline">New Session</span>
        </button>
      </div>
    </header>
  );
}
