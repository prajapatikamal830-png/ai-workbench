"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";

interface CodeBlockProps {
  language?: string;
  value: string;
}

export function CodeBlock({ language, value }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const displayLang = language || "text";

  return (
    <div className="my-3.5 overflow-hidden rounded-xl border border-[#14213d] bg-[#000000] shadow-md group">
      {/* Code Header Bar */}
      <div className="flex h-9 items-center justify-between border-b border-[#14213d]/80 bg-[#14213d] px-3.5">
        <div className="flex items-center gap-2">
          <Terminal className="size-3.5 text-[#fca311]" />
          <span className="font-mono text-[11px] font-bold tracking-wide text-[#e5e5e5] uppercase">
            {displayLang}
          </span>
        </div>
        <button
          onClick={handleCopy}
          type="button"
          aria-label="Copy code"
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-[#e5e5e5] transition-all hover:bg-[#000000]/40 hover:text-[#fca311] active:scale-95"
        >
          {copied ? (
            <>
              <Check className="size-3 text-[#fca311]" />
              <span className="text-[#fca311] font-bold">Copied</span>
            </>
          ) : (
            <>
              <Copy className="size-3 text-[#e5e5e5] group-hover:text-[#fca311]" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      {/* Code Content */}
      <div className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <pre className="font-mono text-[#ffffff] selection:bg-[#fca311]/40">
          <code>{value}</code>
        </pre>
      </div>
    </div>
  );
}
