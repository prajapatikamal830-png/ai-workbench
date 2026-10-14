"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  RotateCw,
  Cpu,
  Sliders,
  Sparkles,
  Bot,
  Trash2,
  ChevronDown,
  Info,
} from "lucide-react";
import { useWorkbenchStore, SYSTEM_PRESETS } from "@/lib/store";

interface LeftInspectorProps {
  onRefreshModels: () => void;
  isRefreshingModels?: boolean;
}

export function LeftInspector({
  onRefreshModels,
  isRefreshingModels = false,
}: LeftInspectorProps) {
  const {
    leftSidebarOpen,
    model,
    setModel,
    availableModels,
    systemPrompt,
    setSystemPrompt,
    temperature,
    setTemperature,
    applyPreset,
  } = useWorkbenchStore();

  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const handleSelectPreset = (id: string) => {
    setActivePresetId(id);
    applyPreset(id);
  };

  // Semantic temperature label
  const getTempLabel = (val: number) => {
    if (val < 0.3) return "Deterministic & Precise";
    if (val <= 0.8) return "Balanced Reasoning";
    return "High Variance & Creative";
  };

  return (
    <AnimatePresence initial={false}>
      {leftSidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 320, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 flex h-full shrink-0 flex-col overflow-hidden border-r border-white/[0.07] bg-[#0c0c0f]/85 backdrop-blur-2xl"
        >
          {/* Sidebar Top Header */}
          <div className="flex h-11 items-center justify-between border-b border-white/[0.06] px-4">
            <div className="flex items-center gap-2">
              <Sliders className="size-3.5 text-indigo-400" />
              <span className="text-[11px] font-medium tracking-[0.08em] text-zinc-400 uppercase">
                STUDIO INSPECTOR
              </span>
            </div>
            <span className="font-mono text-[10px] text-zinc-500">PARAM // CONFIG</span>
          </div>

          {/* Scrollable Inspector Body */}
          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {/* Section 1: Model Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="model-select"
                  className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-zinc-400 uppercase"
                >
                  <Cpu className="size-3 text-zinc-400" />
                  <span>TARGET MODEL</span>
                </label>
                <button
                  onClick={onRefreshModels}
                  disabled={isRefreshingModels}
                  title="Refresh local Ollama models list"
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 disabled:opacity-50"
                >
                  <RotateCw
                    className={`size-3 ${isRefreshingModels ? "animate-spin text-indigo-400" : ""}`}
                  />
                  <span>Sync</span>
                </button>
              </div>

              {/* Model Select Box */}
              <div className="relative">
                <select
                  id="model-select"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-white/[0.08] bg-zinc-900/80 px-3 py-2 pr-8 font-mono text-xs font-medium text-zinc-200 outline-none transition-all hover:border-white/[0.15] focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
                >
                  {availableModels.map((m) => (
                    <option key={m} value={m} className="bg-zinc-900 text-zinc-200">
                      {m}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400">
                  <ChevronDown className="size-3.5" />
                </div>
              </div>

              <div className="flex items-center justify-between font-mono text-[10px] text-zinc-500 px-0.5">
                <span>Engine: Ollama Local</span>
                <span>Context: 8192 tok</span>
              </div>
            </div>

            {/* Section 2: System Persona Presets */}
            <div className="space-y-2 pt-1 border-t border-white/[0.05]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-[0.08em] text-zinc-400 uppercase">
                  SYSTEM PERSONAS
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">QUICK PRESETS</span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {SYSTEM_PRESETS.map((preset) => {
                  const isSelected = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset.id)}
                      type="button"
                      className={`group relative flex flex-col items-start rounded-lg border p-2 text-left transition-all ${
                        isSelected
                          ? "border-indigo-500/50 bg-indigo-500/10 text-white shadow-[0_0_12px_rgba(99,102,241,0.2)]"
                          : "border-white/[0.06] bg-zinc-900/40 text-zinc-400 hover:border-white/[0.14] hover:bg-zinc-800/50 hover:text-zinc-200"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-[11px] font-semibold text-zinc-200 group-hover:text-white">
                          {preset.name}
                        </span>
                        <span
                          className={`font-mono text-[8px] px-1 py-0.2 rounded ${
                            isSelected
                              ? "bg-indigo-500/30 text-indigo-200"
                              : "bg-zinc-800 text-zinc-500"
                          }`}
                        >
                          {preset.badge}
                        </span>
                      </div>
                      <span className="mt-1 line-clamp-1 text-[9.5px] leading-tight text-zinc-400">
                        {preset.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 3: System Prompt Textarea */}
            <div className="space-y-2 pt-1 border-t border-white/[0.05]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="system-prompt-textarea"
                  className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.08em] text-zinc-400 uppercase"
                >
                  <Bot className="size-3 text-zinc-400" />
                  <span>SYSTEM INSTRUCTION</span>
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-zinc-400">
                    {systemPrompt.length} chars
                  </span>
                  {systemPrompt.length > 0 && (
                    <button
                      onClick={() => {
                        setSystemPrompt("");
                        setActivePresetId(null);
                      }}
                      title="Clear system prompt"
                      className="text-zinc-500 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              </div>

              <textarea
                id="system-prompt-textarea"
                value={systemPrompt}
                onChange={(e) => {
                  setSystemPrompt(e.target.value);
                  setActivePresetId(null);
                }}
                placeholder="Define role, constraints, or behavioral guidelines. Prepended automatically to context for Gemma 2..."
                rows={5}
                className="w-full resize-none rounded-lg border border-white/[0.08] bg-zinc-900/60 p-2.5 font-sans text-xs text-zinc-200 placeholder:text-zinc-600 outline-none transition-all hover:border-white/[0.14] focus:border-indigo-500/60 focus:bg-zinc-900 focus:ring-1 focus:ring-indigo-500/30 leading-relaxed"
              />
            </div>

            {/* Section 4: Precision Temperature Slider */}
            <div className="space-y-3 pt-1 border-t border-white/[0.05]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium tracking-[0.08em] text-zinc-400 uppercase">
                  TEMPERATURE
                </span>
                <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 font-mono text-xs font-semibold text-indigo-300">
                  {temperature.toFixed(2)}
                </span>
              </div>

              {/* Native range slider styled */}
              <div className="space-y-1.5">
                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg"
                />

                <div className="flex justify-between font-mono text-[9px] text-zinc-400">
                  <span>0.0 Det</span>
                  <span>0.7 Bal</span>
                  <span>1.5 Cre</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 rounded-md border border-white/[0.04] bg-zinc-900/50 p-2 text-[11px] text-zinc-400">
                <Info className="size-3 text-zinc-400 shrink-0" />
                <span>{getTempLabel(temperature)}</span>
              </div>
            </div>

            {/* Reset to Defaults button */}
            <div className="pt-2">
              <button
                onClick={() => {
                  setTemperature(0.7);
                  setSystemPrompt("");
                  setActivePresetId(null);
                }}
                className="w-full rounded-lg border border-white/[0.06] bg-zinc-900/30 py-1.5 text-center font-mono text-[11px] text-zinc-400 transition-all hover:border-white/[0.12] hover:bg-zinc-800/40 hover:text-zinc-200"
              >
                Reset Studio Defaults
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
