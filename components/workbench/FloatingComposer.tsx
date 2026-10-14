"use client";

import React, { useRef, useEffect } from "react";
import { ArrowUp, Square, Bot, X } from "lucide-react";
import { useWorkbenchStore } from "@/lib/store";

interface FloatingComposerProps {
  inputPrompt: string;
  setInputPrompt: (val: string) => void;
  onSubmit: () => void;
  onStop: () => void;
}

export function FloatingComposer({
  inputPrompt,
  setInputPrompt,
  onSubmit,
  onStop,
}: FloatingComposerProps) {
  const {
    isGenerating,
    systemPrompt,
    setSystemPrompt,
    setSidebarOpen,
    setSidebarTab,
  } = useWorkbenchStore();

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea height
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        220
      )}px`;
    }
  }, [inputPrompt]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      if (!isGenerating && inputPrompt.trim()) {
        onSubmit();
      }
    } else if (e.key === "Escape" && isGenerating) {
      e.preventDefault();
      onStop();
    }
  };

  return (
    <div className="pointer-events-none sticky bottom-0 z-30 w-full px-4 pb-5 pt-2">
      <div className="pointer-events-auto mx-auto max-w-3xl">
        <div className="relative rounded-2xl border border-[#e5e5e5] bg-[#ffffff]/98 p-3.5 shadow-xl backdrop-blur-2xl transition-all duration-200 focus-within:border-[#fca311] focus-within:ring-2 focus-within:ring-[#fca311]/20">
          {/* Active System Instruction Pill */}
          {systemPrompt.trim().length > 0 && (
            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-[#ffffff] border border-[#e5e5e5] px-2.5 py-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(true);
                  setSidebarTab("inspector");
                }}
                title="Click to edit system instruction in Studio"
                className="flex items-center gap-1.5 text-left text-[#14213d] hover:text-[#000000] truncate"
              >
                <Bot className="size-3.5 text-[#fca311] shrink-0" />
                <span className="font-bold text-[#14213d] shrink-0">
                  System Instruction Active:
                </span>
                <span className="truncate text-[#14213d]/80 font-mono text-[11px]">
                  "{systemPrompt.slice(0, 75)}{systemPrompt.length > 75 ? "..." : ""}"
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSystemPrompt("")}
                title="Clear system instruction"
                className="ml-2 rounded p-0.5 text-[#14213d]/40 hover:bg-[#e5e5e5] hover:text-[#fca311] transition-colors"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {/* Auto-expanding textarea */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question, analyze code, or write a prompt..."
            className="w-full resize-none bg-transparent px-1 py-1 font-sans text-sm text-[#000000] placeholder:text-[#14213d]/50 outline-none leading-relaxed"
          />

          {/* Bottom Dock Controls Bar */}
          <div className="mt-2 flex items-center justify-between pt-1 border-t border-[#e5e5e5]">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-[11px] text-[#14213d]/70">
                <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14213d] shadow-2xs">
                  Ctrl
                </kbd>
                <span>+</span>
                <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14213d] shadow-2xs">
                  Enter
                </kbd>
                <span className="hidden sm:inline text-[#14213d]/60 ml-1">to run</span>
              </span>
            </div>

            {/* Glowing Run or Stop Button */}
            {isGenerating ? (
              <button
                onClick={onStop}
                type="button"
                className="flex items-center gap-1.5 rounded-xl bg-[#14213d] px-3.5 py-1.5 font-mono text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#000000] active:scale-95"
              >
                <Square className="size-3 fill-current text-[#fca311]" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                onClick={onSubmit}
                disabled={!inputPrompt.trim()}
                type="button"
                className="flex items-center gap-1.5 rounded-xl bg-[#fca311] px-4 py-1.5 font-mono text-xs font-bold text-[#000000] shadow-xs transition-all hover:bg-[#e5940f] active:scale-95 disabled:pointer-events-none disabled:opacity-40"
              >
                <span>Run</span>
                <ArrowUp className="size-3.5 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
