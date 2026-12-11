"use client";

import React, { useState, useRef, useEffect } from "react";
import { ArrowUp, Square, Bot, X, ImagePlus, Eye, Sparkles, BookOpen, Layers } from "lucide-react";
import { useWorkbenchStore } from "@/lib/store";
import { isVisionModel } from "@/components/workbench/ModelSelector";

interface FloatingComposerProps {
  inputPrompt: string;
  setInputPrompt: (val: string) => void;
  onSubmit: (images?: string[]) => void;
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
    model,
    setModel,
    availableModels,
  } = useWorkbenchStore();

  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageLoaded = (dataUrl: string) => {
    setAttachedImage(dataUrl);
    // If current model is text-only (e.g. llama3.2:3b), auto-switch to minicpm-v for high-res OCR
    if (!isVisionModel(model)) {
      const visionCandidate =
        availableModels.find((m) => m.toLowerCase().includes("minicpm")) ||
        availableModels.find((m) => isVisionModel(m)) ||
        "minicpm-v:latest";
      setModel(visionCandidate);
    }
  };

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

  const handleTriggerSubmit = () => {
    if (!isGenerating && (inputPrompt.trim() || attachedImage)) {
      const imagesToSend = attachedImage ? [attachedImage] : undefined;
      setAttachedImage(null);
      onSubmit(imagesToSend);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleTriggerSubmit();
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleTriggerSubmit();
    } else if (e.key === "Escape" && isGenerating) {
      e.preventDefault();
      onStop();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          handleImageLoaded(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      // Document or text file (.txt, .md, etc.)
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const docContent = reader.result;
          setInputPrompt(
            inputPrompt.trim()
              ? `${inputPrompt.trim()}\n\n---\n[Document: ${file.name}]\n${docContent}`
              : `Analyze this resume / document (${file.name}):\n\n${docContent}`
          );
        }
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              handleImageLoaded(reader.result);
            }
          };
          reader.readAsDataURL(file);
          e.preventDefault();
          break;
        }
      }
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

          {/* Attached Image Preview with NotebookLM Quick Action Chips */}
          {attachedImage && (
            <div className="mb-2 space-y-2 border-b border-[#e5e5e5]/80 pb-2.5">
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative inline-block max-w-[200px] rounded-xl overflow-hidden border border-[#e5e5e5] shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={attachedImage}
                      alt="Attachment preview"
                      className="max-h-20 w-auto object-cover rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => setAttachedImage(null)}
                      className="absolute top-1 right-1 rounded-full bg-[#14213d]/80 p-1 text-white hover:bg-black transition-colors cursor-pointer"
                      title="Remove image"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                  <div className="flex flex-col gap-0.5 text-xs text-[#14213d]/80">
                    <div className="flex items-center gap-1.5 font-medium text-[#000000]">
                      <Eye className="size-3.5 text-[#fca311]" />
                      <span>Notebook OCR Engine Active</span>
                    </div>
                    <span className="text-[11px] text-[#14213d]/60">
                      Processing with: <strong className="font-mono text-[#14213d]">{model}</strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* 1-Click Digital Notes Action Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] font-mono text-[#14213d]/50 mr-1 uppercase font-semibold">
                  Quick Action:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setInputPrompt(
                      "Convert these handwritten notes into comprehensive, well-structured digital notes in Markdown. Reconstruct the diagram, transcribe all concepts into structured sections, and include key takeaways. Do not describe the image in third person; write the actual notes directly."
                    );
                  }}
                  className="flex items-center gap-1 rounded-lg border border-[#fca311]/40 bg-[#fca311]/10 px-2 py-0.5 text-[11px] font-semibold text-[#b36b00] hover:bg-[#fca311]/20 transition-colors cursor-pointer"
                >
                  <Sparkles className="size-3 text-[#fca311]" />
                  <span>📝 Create Digital Notes</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputPrompt(
                      "Reconstruct the architecture diagram in these handwritten notes as a clean ASCII flow diagram, and explain the interaction between all components."
                    );
                  }}
                  className="flex items-center gap-1 rounded-lg border border-[#e5e5e5] bg-[#ffffff] px-2 py-0.5 text-[11px] font-medium text-[#14213d] hover:bg-[#e5e5e5]/60 transition-colors cursor-pointer"
                >
                  <Layers className="size-3 text-[#14213d]/70" />
                  <span>📐 Reconstruct Diagram</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputPrompt(
                      "Create a comprehensive study guide, summary bullets, and 3 review quiz questions based on these handwritten notes."
                    );
                  }}
                  className="flex items-center gap-1 rounded-lg border border-[#e5e5e5] bg-[#ffffff] px-2 py-0.5 text-[11px] font-medium text-[#14213d] hover:bg-[#e5e5e5]/60 transition-colors cursor-pointer"
                >
                  <BookOpen className="size-3 text-[#14213d]/70" />
                  <span>💡 Study Guide & Quiz</span>
                </button>
              </div>
            </div>
          )}

          {/* Auto-expanding textarea */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              attachedImage
                ? "Click '📝 Create Digital Notes' above, or type custom instructions..."
                : "Ask a question, analyze code, or write a prompt..."
            }
            className="w-full resize-none bg-transparent px-1 py-1 font-sans text-sm text-[#000000] placeholder:text-[#14213d]/50 outline-none leading-relaxed"
          />

          {/* Bottom Dock Controls Bar */}
          <div className="mt-2 flex items-center justify-between pt-1 border-t border-[#e5e5e5]">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.txt,.md,.json,.csv"
                onChange={handleFileChange}
                className="hidden"
                id="composer-image-upload"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Attach photo/image or document"
                className="flex items-center gap-1 rounded-lg border border-[#e5e5e5] bg-[#ffffff] px-2 py-1 text-xs font-semibold text-[#14213d] hover:bg-[#e5e5e5]/50 transition-colors cursor-pointer"
              >
                <ImagePlus className="size-3.5 text-[#fca311]" />
                <span className="hidden sm:inline text-[11px]">Attach</span>
              </button>
              <span className="flex items-center gap-1 text-[11px] text-[#14213d]/70">
                <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14213d] shadow-2xs">
                  Enter
                </kbd>
                <span className="text-[#14213d]/60">to run</span>
                <span className="mx-1 text-[#14213d]/30">•</span>
                <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14213d] shadow-2xs">
                  Shift
                </kbd>
                <span>+</span>
                <kbd className="rounded border border-[#e5e5e5] bg-[#ffffff] px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#14213d] shadow-2xs">
                  Enter
                </kbd>
                <span className="hidden sm:inline text-[#14213d]/60 ml-0.5">new line</span>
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
                onClick={handleTriggerSubmit}
                disabled={!inputPrompt.trim() && !attachedImage}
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
