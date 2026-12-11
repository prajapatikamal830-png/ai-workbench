"use client";

import React from "react";
import {
  Sparkles,
  Terminal,
  Code2,
  ArrowRight,
  Layers,
  BookOpen,
} from "lucide-react";

interface EmptyStateProps {
  onSelectPrompt: (promptText: string) => void;
}

export function EmptyState({ onSelectPrompt }: EmptyStateProps) {
  const starterPrompts = [
    {
      title: "Refactor to Pure Architecture",
      badge: "REFACTOR",
      icon: Code2,
      description: "Eliminate mutable module-level state & race conditions with type-safe state machines.",
      prompt:
        "Refactor an asynchronous caching mechanism in TypeScript to eliminate mutable module-level state and race conditions. Provide full types and explain the concurrency safety guarantees.",
    },
    {
      title: "Distributed Raft Consensus Loop",
      badge: "SYSTEMS",
      icon: Layers,
      description: "Break down leader election, term increments, and split-brain resolution with ASCII diagrams.",
      prompt:
        "Explain how leader election, log replication, and term increments operate in the Raft consensus algorithm. Include an ASCII flow diagram showing heartbeats and candidate transitions.",
    },
    {
      title: "Zero-Copy Binary Protocol Parser",
      badge: "PERFORMANCE",
      icon: Terminal,
      description: "High-throughput streaming parser using ArrayBuffer and DataView with zero allocations.",
      prompt:
        "Write a high-throughput zero-copy binary parser in TypeScript using ArrayBuffer and DataView for a 16-byte fixed-header protocol (magic bytes, version, payload length, CRC32).",
    },
    {
      title: "NotebookLM Source Synthesis",
      badge: "NOTEBOOKLM",
      icon: BookOpen,
      description: "Synthesize all active notes into a structured executive briefing and study guide.",
      prompt:
        "Synthesize all active notebook sources into a clean executive summary, key concepts breakdown, and action items list with source citations [1], [2].",
    },
  ];

  return (
    <div className="relative mx-auto flex w-full max-w-4xl flex-col items-center pt-4 pb-6 px-4 select-none">
      {/* Background soft ambient radial glow */}
      <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden">
        <div className="size-[500px] rounded-full bg-[#fca311]/10 blur-[120px]" />
        <div className="size-[320px] rounded-full bg-[#14213d]/5 blur-[90px]" />
      </div>

      {/* Hero Badge & Logo */}
      <div className="relative mb-4 flex size-16 items-center justify-center overflow-hidden rounded-2xl bg-[#14213d] shadow-lg ring-1 ring-[#e5e5e5]">
        <img
          src="/logo.png"
          alt="Swaraj logo"
          className="size-full object-cover"
        />
        <div className="absolute -inset-1 -z-10 rounded-2xl bg-[#fca311]/25 blur-md" />
      </div>

      <h1 className="text-2xl font-extrabold tracking-tight text-[#000000] sm:text-3xl text-center max-w-2xl leading-snug">
        Sovereign On-Premise Agentic AI Workbench
      </h1>

      <p className="mt-2 max-w-xl text-center text-sm font-medium text-[#14213d]/80 leading-relaxed">
        Using Open-Weight Multimodal LLMs for Confidential Industrial Work
      </p>

      {/* 3 Clickable Starter Prompt Cards */}
      <div className="mt-8 grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {starterPrompts.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={idx}
              onClick={() => onSelectPrompt(item.prompt)}
              type="button"
              className="group relative flex flex-col justify-between rounded-2xl border border-[#e5e5e5] bg-[#ffffff] p-4 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#fca311] hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex size-8 items-center justify-center rounded-xl bg-[#14213d] text-[#fca311] transition-colors">
                    <Icon className="size-4" />
                  </div>
                  <span className="font-mono text-[9px] font-bold tracking-wider text-[#14213d]/70 group-hover:text-[#14213d] uppercase">
                    {item.badge}
                  </span>
                </div>

                <h3 className="mt-3 text-xs font-bold text-[#000000] group-hover:text-[#14213d] transition-colors">
                  {item.title}
                </h3>

                <p className="mt-1.5 text-[11px] leading-relaxed text-[#14213d]/70 line-clamp-3">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-1 font-mono text-[10px] font-bold text-[#14213d] group-hover:text-[#fca311] group-hover:translate-x-0.5 transition-all">
                <span>Run Prompt</span>
                <ArrowRight className="size-3" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Keyboard Shortcut Indicator */}
      <div className="mt-7 flex items-center gap-2 text-xs text-[#14213d]/70">
        <span>Press</span>
        <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#14213d] shadow-2xs">
          Enter
        </kbd>
        <span>to execute prompt,</span>
        <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#14213d] shadow-2xs">
          Shift + Enter
        </kbd>
        <span>for new line</span>
      </div>
    </div>
  );
}
