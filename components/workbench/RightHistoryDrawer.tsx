"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  History,
  Search,
  Trash2,
  Zap,
  Clock,
  ArrowUpRight,
  Database,
  RefreshCw,
  Check,
} from "lucide-react";
import { useWorkbenchStore } from "@/lib/store";
import { PromptRun } from "@/lib/db";

interface RightHistoryDrawerProps {
  onRefreshHistory: () => void;
  onClearHistory: () => void;
  onDeleteRun: (id: number) => void;
}

export function RightHistoryDrawer({
  onRefreshHistory,
  onClearHistory,
  onDeleteRun,
}: RightHistoryDrawerProps) {
  const {
    rightSidebarOpen,
    historyRuns,
    restoreRun,
    searchQuery,
    setSearchQuery,
    isLoadingHistory,
  } = useWorkbenchStore();

  const [restoredId, setRestoredId] = useState<number | null>(null);

  // Filter runs based on searchQuery
  const filteredRuns = useMemo(() => {
    if (!searchQuery.trim()) return historyRuns;
    const q = searchQuery.toLowerCase();
    return historyRuns.filter(
      (r) =>
        r.user_prompt.toLowerCase().includes(q) ||
        r.response.toLowerCase().includes(q) ||
        (r.system_prompt && r.system_prompt.toLowerCase().includes(q)) ||
        r.model.toLowerCase().includes(q)
    );
  }, [historyRuns, searchQuery]);

  const handleRestore = (run: PromptRun) => {
    restoreRun(run);
    setRestoredId(run.id);
    setTimeout(() => setRestoredId(null), 1800);
  };

  const formatRelativeTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
      if (diffSec < 60) return "Just now";
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) return `${diffHr}h ago`;
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    } catch {
      return dateStr;
    }
  };

  return (
    <AnimatePresence initial={false}>
      {rightSidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 330, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 flex h-full shrink-0 flex-col overflow-hidden border-l border-white/[0.07] bg-[#0c0c0f]/85 backdrop-blur-2xl"
        >
          {/* Drawer Top Header */}
          <div className="flex h-11 items-center justify-between border-b border-white/[0.06] px-4">
            <div className="flex items-center gap-2">
              <History className="size-3.5 text-indigo-400" />
              <span className="text-[11px] font-medium tracking-[0.08em] text-zinc-400 uppercase">
                EXPERIMENT LOG
              </span>
              <span className="rounded bg-zinc-800 px-1.5 py-0.2 font-mono text-[9px] text-zinc-400">
                {historyRuns.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={onRefreshHistory}
                disabled={isLoadingHistory}
                title="Refresh SQLite runs"
                className="rounded p-1 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-3 ${isLoadingHistory ? "animate-spin text-indigo-400" : ""}`}
                />
              </button>
              {historyRuns.length > 0 && (
                <button
                  onClick={onClearHistory}
                  title="Clear all history"
                  className="rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-rose-400 transition-colors"
                >
                  <Trash2 className="size-3" />
                </button>
              )}
            </div>
          </div>

          {/* Search Bar */}
          <div className="border-b border-white/[0.06] p-3">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-2.5 size-3.5 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SQLite runs..."
                className="w-full rounded-lg border border-white/[0.08] bg-zinc-900/70 py-1.5 pl-8 pr-3 font-sans text-xs text-zinc-200 placeholder:text-zinc-600 outline-none transition-all hover:border-white/[0.14] focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
            </div>
          </div>

          {/* Runs Timeline List */}
          <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
            {filteredRuns.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center text-center p-4">
                <Database className="size-6 text-zinc-600 mb-2" />
                <p className="text-xs font-medium text-zinc-400">
                  {searchQuery ? "No matching experiments" : "No saved runs yet"}
                </p>
                <p className="mt-1 text-[11px] text-zinc-600">
                  Executed prompts are auto-persisted to SQLite (@libsql/client)
                </p>
              </div>
            ) : (
              filteredRuns.map((run) => {
                const isRestored = restoredId === run.id;
                return (
                  <div
                    key={run.id}
                    onClick={() => handleRestore(run)}
                    className={`group relative flex cursor-pointer flex-col rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 ${
                      isRestored
                        ? "border-emerald-500/60 bg-emerald-950/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                        : "border-white/[0.07] bg-zinc-900/40 hover:border-white/[0.16] hover:bg-zinc-800/50 hover:shadow-lg"
                    }`}
                  >
                    {/* Top row: Model badge & Relative Timestamp */}
                    <div className="flex items-center justify-between pb-1.5 font-mono text-[10px]">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.2 font-semibold text-indigo-300">
                          {run.model}
                        </span>
                        <span className="text-zinc-500">T:{run.temperature.toFixed(1)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-500">
                          {formatRelativeTime(run.created_at)}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteRun(run.id);
                          }}
                          title="Delete run"
                          className="opacity-0 group-hover:opacity-100 text-zinc-500 hover:text-rose-400 transition-opacity"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    </div>

                    {/* Truncated Prompt Preview */}
                    <p className="line-clamp-2 font-sans text-xs font-medium text-zinc-200 group-hover:text-white leading-relaxed">
                      {run.user_prompt}
                    </p>

                    {/* Telemetry Metrics Footer */}
                    <div className="mt-2.5 flex items-center justify-between border-t border-white/[0.04] pt-2 font-mono text-[10px] text-zinc-500">
                      <div className="flex items-center gap-2">
                        {run.tokens_per_sec > 0 && (
                          <div className="flex items-center gap-1 text-emerald-400/90">
                            <Zap className="size-2.5" />
                            <span>{run.tokens_per_sec.toFixed(1)} tok/s</span>
                          </div>
                        )}
                        {run.duration_ms > 0 && (
                          <div className="flex items-center gap-1 text-zinc-400">
                            <Clock className="size-2.5" />
                            <span>{run.duration_ms}ms</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 text-indigo-400 font-semibold group-hover:text-indigo-300">
                        {isRestored ? (
                          <>
                            <Check className="size-3 text-emerald-400" />
                            <span className="text-emerald-400 text-[10px]">Restored</span>
                          </>
                        ) : (
                          <>
                            <span>Restore</span>
                            <ArrowUpRight className="size-3" />
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
