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
} from "lucide-react";
import { ChatMessage, useWorkbenchStore } from "@/lib/store";
import { CodeBlock } from "./CodeBlock";

interface MessageItemProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRerun?: (prompt: string) => void;
}

export function MessageItem({
  message,
  isStreaming = false,
  onRerun,
}: MessageItemProps) {
  const { model } = useWorkbenchStore();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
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
            className="flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-[11px] text-[#14213d]/70 transition-colors hover:bg-[#e5e5e5]/50 hover:text-[#000000]"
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
