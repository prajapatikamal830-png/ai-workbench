"use client";

import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Sparkles,
  User,
  Copy,
  Check,
  Zap,
  Clock,
  RotateCcw,
  FileDown,
  BookPlus,
} from "lucide-react";
import { ChatMessage, useWorkbenchStore } from "@/lib/store";
import { CodeBlock } from "./CodeBlock";
import { exportMarkdownToPdf } from "@/lib/pdf";

interface MessageItemProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRerun?: (prompt: string) => void;
  onSaveAsSource?: (title: string, content: string) => Promise<void>;
  onStructureWithLlama?: (content: string) => void;
}

export function MessageItem({
  message,
  isStreaming = false,
  onRerun,
  onSaveAsSource,
  onStructureWithLlama,
}: MessageItemProps) {
  const { model } = useWorkbenchStore();
  const [copied, setCopied] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleSaveNote = async () => {
    if (!onSaveAsSource || savedNote || !message.content.trim()) return;
    const lines = message.content.split("\n").filter((l) => l.trim().length > 0);
    const titleCandidate =
      lines[0]?.replace(/^[#*\s-]+/, "").trim().slice(0, 50) || "Digital Study Note";
    await onSaveAsSource(titleCandidate, message.content);
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 2500);
  };

  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex w-full justify-end py-1.5">
        <div className="group relative max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-xs bg-[#14213d] px-4 py-3 text-[#ffffff] shadow-sm">
          <div className="flex items-center justify-between gap-3 pb-1 border-b border-[#e5e5e5]/20 mb-2 font-mono text-[10px] text-[#e5e5e5]">
            <div className="flex items-center gap-1.5">
              <User className="size-3 text-[#fca311]" />
              <span className="font-bold tracking-wider uppercase text-[#ffffff]">
                YOU
              </span>
            </div>
            <span className="text-[#e5e5e5]/80">{message.timestamp}</span>
          </div>

          {message.images && message.images.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {message.images.map((img, idx) => (
                <div key={idx} className="max-w-xs overflow-hidden rounded-xl border border-white/20 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.startsWith("data:") ? img : `data:image/jpeg;base64,${img}`}
                    alt="User uploaded attachment"
                    className="max-h-60 w-auto object-contain rounded-xl"
                  />
                </div>
              ))}
            </div>
          )}

          <p className="whitespace-pre-wrap font-sans text-sm leading-relaxed selection:bg-[#fca311]/30">
            {message.content}
          </p>

          {onRerun && (
            <div className="mt-2 flex justify-end opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onRerun(message.content)}
                type="button"
                className="flex items-center gap-1 text-[10px] font-mono text-[#e5e5e5] hover:text-[#fca311]"
              >
                <RotateCcw className="size-2.5" />
                <span>Rerun</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Assistant Editorial Block
  return (
    <div className="group relative w-full rounded-2xl border border-[#e5e5e5] bg-[#ffffff] p-5 shadow-xs transition-colors my-2">
      {/* Header bar of Assistant Response */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5] pb-3 mb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex size-7 items-center justify-center overflow-hidden rounded-lg bg-[#14213d] shadow-2xs ring-1 ring-[#e5e5e5]">
            <img
              src="/logo.png"
              alt="Swaraj logo"
              className="size-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#000000]">
                {model}
              </span>
              <span className="rounded bg-[#ffffff] px-1.5 py-0.2 font-mono text-[9px] font-bold text-[#14213d] border border-[#e5e5e5]">
                LOCAL
              </span>
            </div>
          </div>
        </div>

        {/* Telemetry metrics & actions */}
        <div className="flex items-center gap-3">
          {(message.tokensPerSec !== undefined || message.durationMs !== undefined) && (
            <div className="flex items-center gap-2 font-mono text-[11px]">
              {message.tokensPerSec !== undefined && (
                <div className="flex items-center gap-1 text-[#14213d] font-bold">
                  <Zap className="size-3 text-[#fca311]" />
                  <span>{message.tokensPerSec.toFixed(1)} tok/s</span>
                </div>
              )}
              {message.durationMs !== undefined && (
                <div className="flex items-center gap-1 text-[#14213d]/70 font-medium">
                  <Clock className="size-3 text-[#14213d]/60" />
                  <span>{message.durationMs}ms</span>
                </div>
              )}
            </div>
          )}

          <div className="h-3 w-px bg-[#e5e5e5]" />

          <button
            onClick={handleCopy}
            type="button"
            title="Copy entire response"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#14213d]/70 transition-colors hover:bg-[#e5e5e5]/50 hover:text-[#000000] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="size-3 text-[#fca311]" />
                <span className="text-[#fca311] font-bold">Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-3" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            onClick={() =>
              exportMarkdownToPdf({
                title: "Digital Study Notes",
                markdown: message.content,
                modelName: model,
              })
            }
            type="button"
            title="Export as styled PDF document"
            className="flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#14213d]/70 transition-colors hover:bg-[#e5e5e5]/50 hover:text-[#000000] cursor-pointer"
          >
            <FileDown className="size-3 text-[#fca311]" />
            <span>PDF</span>
          </button>

          {/* 1-Click Save to Notebook Sources */}
          {onSaveAsSource && !isStreaming && (
            <button
              onClick={handleSaveNote}
              type="button"
              title="Save directly into your Notebook Sources for grounding"
              className="flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#14213d]/80 transition-colors hover:bg-[#e5e5e5]/50 hover:text-[#000000] cursor-pointer"
            >
              {savedNote ? (
                <>
                  <Check className="size-3 text-[#fca311]" />
                  <span className="text-[#fca311] font-bold">Saved!</span>
                </>
              ) : (
                <>
                  <BookPlus className="size-3 text-[#14213d]/70" />
                  <span>+ Note</span>
                </>
              )}
            </button>
          )}

          {/* 1-Click Format with Llama 3.2 */}
          {onStructureWithLlama && !isStreaming && (
            <button
              onClick={() => onStructureWithLlama(message.content)}
              type="button"
              title="Re-structure this output into clean study notes with Llama 3.2"
              className="flex items-center gap-1.5 rounded-md bg-[#fca311]/10 border border-[#fca311]/30 px-2 py-1 font-mono text-[11px] text-[#b36b00] transition-colors hover:bg-[#fca311]/25 cursor-pointer"
            >
              <Sparkles className="size-3 text-[#fca311]" />
              <span className="hidden sm:inline">⚡ Structure Note</span>
            </button>
          )}
        </div>
      </div>

      {/* Message Body with Markdown and Code Blocks */}
      <div className="markdown-body">
        <ReactMarkdown
          components={{
            code({ node, className, children, ...props }: any) {
              const match = /language-(\w+)/.exec(className || "");
              const codeString = String(children).replace(/\n$/, "");
              const isInline = !match && !codeString.includes("\n");

              if (!isInline) {
                return (
                  <CodeBlock
                    language={match ? match[1] : ""}
                    value={codeString}
                  />
                );
              }

              return (
                <code className={className} {...props}>
                  {children}
                </code>
              );
            },
          }}
        >
          {message.content}
        </ReactMarkdown>

        {isStreaming && (
          <span className="inline-block size-2 ml-1 rounded-sm bg-[#fca311] animate-pulse align-middle" />
        )}
      </div>
    </div>
  );
}
