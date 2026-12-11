"use client";

import React, { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  SquarePen,
  Sparkles,
  Folder,
  Sliders,
  History,
  Search,
  PanelLeftClose,
  Trash2,
  RotateCw,
  X,
  ArrowLeft,
  Check,
  CheckCircle2,
  Info,
  ChevronDown,
  Cpu,
  Settings,
  HardDrive,
  Plus,
  BrainCircuit,
  Eye,
  EyeOff,
  User,
  SlidersHorizontal,
  Bookmark,
  RotateCcw,
  Layers,
  FileText,
  BookOpen,
  HelpCircle,
  CheckSquare,
  Edit3,
} from "lucide-react";
import {
  useWorkbenchStore,
  SYSTEM_PRESETS,
  STYLE_OPTIONS,
  DEFAULT_PERSONAL_INTELLIGENCE,
} from "@/lib/store";
import { PromptRun, NotebookSource } from "@/lib/db";
import { ModelSelector } from "./ModelSelector";

interface UnifiedSidebarProps {
  onRefreshModels: () => void;
  onRefreshHistory: () => void;
  onClearHistory: () => void;
  onDeleteRun: (id: number) => void;
  isRefreshingModels?: boolean;
  onTriggerStudioAction?: (prompt: string) => void;
  onOpenSourceModal?: (sourceToEdit?: NotebookSource | null) => void;
  onDeleteSource?: (id: number) => void;
}

type SidebarView = "chats" | "sources" | "instruction" | "history";

export function UnifiedSidebar({
  onRefreshModels,
  onRefreshHistory,
  onClearHistory,
  onDeleteRun,
  isRefreshingModels = false,
  onTriggerStudioAction,
  onOpenSourceModal,
  onDeleteSource,
}: UnifiedSidebarProps) {
  const {
    sidebarOpen,
    toggleSidebar,
    model,
    setModel,
    availableModels,
    systemPrompt,
    temperature,
    setTemperature,
    personalIntelligence,
    updatePersonalIntelligence,
    resetPersonalIntelligence,
    addMemory,
    removeMemory,
    historyRuns,
    activeRunId,
    restoreRun,
    searchQuery,
    setSearchQuery,
    clearMessages,
    isOnline,
    sources,
    selectedSourceIds,
    toggleSourceSelection,
    selectAllSources,
    clearSelectedSources,
  } = useWorkbenchStore();

  const [currentView, setCurrentView] = useState<SidebarView>("chats");
  const [newMemoryInput, setNewMemoryInput] = useState("");
  const [justSavedPI, setJustSavedPI] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);

  // Local state copy for Personal Intelligence inputs
  const [draftProfile, setDraftProfile] = useState(personalIntelligence.userProfile);
  const [draftResponseStyle, setDraftResponseStyle] = useState(personalIntelligence.responseStyle);
  const [draftCustomDirectives, setDraftCustomDirectives] = useState(personalIntelligence.customDirectives);

  // Sync draft states when personalIntelligence updates externally
  useEffect(() => {
    setDraftProfile(personalIntelligence.userProfile);
    setDraftResponseStyle(personalIntelligence.responseStyle);
    setDraftCustomDirectives(personalIntelligence.customDirectives);
  }, [personalIntelligence]);

  const handleToggleStyleOption = (styleName: string) => {
    const current = personalIntelligence.selectedStyles;
    const next = current.includes(styleName)
      ? current.filter((s) => s !== styleName)
      : [...current, styleName];
    updatePersonalIntelligence({ selectedStyles: next });
    setJustSavedPI(true);
    setTimeout(() => setJustSavedPI(false), 2000);
  };

  const handleAddMemorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMemoryInput.trim()) {
      addMemory(newMemoryInput.trim());
      setNewMemoryInput("");
      setJustSavedPI(true);
      setTimeout(() => setJustSavedPI(false), 2000);
    }
  };

  const handleSaveAllPI = () => {
    updatePersonalIntelligence({
      userProfile: draftProfile.trim(),
      responseStyle: draftResponseStyle.trim(),
      customDirectives: draftCustomDirectives.trim(),
    });
    setJustSavedPI(true);
    setTimeout(() => setJustSavedPI(false), 2200);
  };

  const handleResetPI = () => {
    resetPersonalIntelligence();
    setDraftProfile(DEFAULT_PERSONAL_INTELLIGENCE.userProfile);
    setDraftResponseStyle(DEFAULT_PERSONAL_INTELLIGENCE.responseStyle);
    setDraftCustomDirectives(DEFAULT_PERSONAL_INTELLIGENCE.customDirectives);
    setJustSavedPI(true);
    setTimeout(() => setJustSavedPI(false), 2000);
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = SYSTEM_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      updatePersonalIntelligence({
        enabled: true,
        customDirectives: preset.prompt,
      });
      setDraftCustomDirectives(preset.prompt);
      setJustSavedPI(true);
      setTimeout(() => setJustSavedPI(false), 2000);
    }
  };

  const handleRestore = (run: PromptRun) => {
    restoreRun(run);
    setCurrentView("chats");
  };

  const filteredRuns = useMemo(() => {
    if (!searchQuery.trim()) return historyRuns;
    const q = searchQuery.toLowerCase();
    return historyRuns.filter(
      (r) =>
        r.user_prompt.toLowerCase().includes(q) ||
        r.response.toLowerCase().includes(q) ||
        (r.system_prompt && r.system_prompt.toLowerCase().includes(q))
    );
  }, [historyRuns, searchQuery]);

  const getRunTitle = (userPrompt: string): string => {
    const clean = userPrompt
      .replace(/^\[.*?\]\s*/, "")
      .replace(/[#*`_]/g, "")
      .trim();
    const firstLine = clean.split("\n")[0].trim();
    if (firstLine.length <= 32) return firstLine;
    return firstLine.slice(0, 32) + "...";
  };

  const getTempLabel = (val: number) => {
    if (val < 0.3) return "Deterministic & Precise";
    if (val <= 0.8) return "Balanced Reasoning";
    return "High Variance & Creative";
  };

  return (
    <AnimatePresence initial={false}>
      {sidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 280, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-20 flex h-full shrink-0 flex-col overflow-hidden border-r border-[#1a2236] bg-[#0c101c] select-none text-[#e5e5e5] font-sans"
        >
          {/* ─────────────────────────────────────────────────────────────
              TOP BAR: USER'S CUSTOM RIBBON LOGO + SWARAJ NAME + SEARCH & COLLAPSE
             ───────────────────────────────────────────────────────────── */}
          <div className="flex h-14 shrink-0 items-center justify-between px-3.5 pt-1">
            {/* Custom Ribbon S Logo + Swaraj Name */}
            <div
              onClick={() => setCurrentView("chats")}
              className="flex items-center gap-2.5 cursor-pointer group"
              title="Swaraj AI Workbench"
            >
              <div className="flex size-7 items-center justify-center overflow-hidden rounded-lg bg-[#14213d] ring-1 ring-[#2a3754] transition-transform group-hover:scale-105">
                <img
                  src="/logo.png"
                  alt="Swaraj Logo"
                  className="size-full object-cover"
                />
              </div>
              <span className="text-[17px] font-semibold tracking-tight text-white font-sans">
                Swaraj
              </span>
            </div>

            {/* Right Icons: Search & Collapse (Matching Gemini Layout) */}
            <div className="flex items-center gap-1 text-[#8a96b2]">
              <button
                onClick={() => {
                  if (currentView !== "chats" && currentView !== "history") {
                    setCurrentView("chats");
                  }
                  setIsSearchVisible(!isSearchVisible);
                }}
                type="button"
                title="Search recent chats"
                className="flex size-8 items-center justify-center rounded-full hover:bg-[#161e32] hover:text-white transition-colors cursor-pointer"
              >
                <Search className="size-4" />
              </button>

              <button
                onClick={toggleSidebar}
                type="button"
                title="Collapse sidebar"
                className="flex size-8 items-center justify-center rounded-full hover:bg-[#161e32] hover:text-white transition-colors cursor-pointer"
              >
                <PanelLeftClose className="size-4" />
              </button>
            </div>
          </div>

          {/* ─────────────────────────────────────────────────────────────
              DYNAMIC CONTENT: EITHER CHATS LIST VIEW OR DEDICATED PANEL VIEW
             ───────────────────────────────────────────────────────────── */}
          {currentView === "chats" ? (
            /* 1. MAIN CHATS VIEW */
            <div className="flex flex-1 flex-col overflow-hidden">
              {/* PRIMARY NAVIGATION BUTTONS */}
              <div className="px-2 pt-1.5 space-y-1">
                {/* New chat */}
                <button
                  onClick={() => {
                    clearMessages();
                    setCurrentView("chats");
                  }}
                  type="button"
                  className="flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-[#161e32] active:bg-[#1b253e] cursor-pointer"
                >
                  <SquarePen className="size-4 text-[#fca311]" />
                  <span>New chat</span>
                </button>

                {/* Agent */}
                <button
                  onClick={() => setCurrentView("chats")}
                  type="button"
                  className="flex w-full items-center gap-3 rounded-full px-3.5 py-2.5 text-[13.5px] font-semibold text-white bg-[#161e32] shadow-xs cursor-pointer"
                >
                  <Sparkles className="size-4 text-[#fca311]" />
                  <span>Agent</span>
                </button>

                {/* NotebookLM Sources & Notes */}
                <button
                  onClick={() => setCurrentView("sources")}
                  type="button"
                  className="flex w-full items-center justify-between rounded-full px-3.5 py-2.5 text-[13.5px] font-medium text-[#929eb9] hover:bg-[#121828] hover:text-white transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Layers className="size-4 text-[#fca311]" />
                    <span>Notebook Sources</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-[#1e2840] px-2 py-0.5 font-mono text-[10px] font-bold text-[#fca311]">
                      {selectedSourceIds.length}/{sources.length}
                    </span>
                  </div>
                </button>

                {/* System Instruction (Personal Intelligence) */}
                <button
                  onClick={() => setCurrentView("instruction")}
                  type="button"
                  className="flex w-full items-center justify-between rounded-full px-3.5 py-2.5 text-[13.5px] font-medium text-[#929eb9] hover:bg-[#121828] hover:text-white transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Sliders className="size-4 text-[#717e9c]" />
                    <span>System Instruction</span>
                  </div>
                  {personalIntelligence.enabled && (
                    <span className="size-2 rounded-full bg-[#fca311] ring-2 ring-[#fca311]/30" />
                  )}
                </button>

                {/* History */}
                <button
                  onClick={() => setCurrentView("history")}
                  type="button"
                  className="flex w-full items-center justify-between rounded-full px-3.5 py-2.5 text-[13.5px] font-medium text-[#929eb9] hover:bg-[#121828] hover:text-white transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <History className="size-4 text-[#717e9c]" />
                    <span>History</span>
                  </div>
                  {historyRuns.length > 0 && (
                    <span className="font-mono text-[10px] text-[#717e9c] rounded-full bg-[#131929] px-2 py-0.5 border border-[#1e2840]">
                      {historyRuns.length}
                    </span>
                  )}
                </button>
              </div>

              {/* RECENT CHATS SECTION */}
              <div className="flex flex-1 flex-col overflow-hidden pt-3">
                {isSearchVisible && (
                  <div className="px-3 pb-2">
                    <div className="relative flex items-center">
                      <Search className="pointer-events-none absolute left-2.5 size-3.5 text-[#717e9c]" />
                      <input
                        type="text"
                        autoFocus
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search recent chats..."
                        className="w-full rounded-full border border-[#1e2840] bg-[#131929] py-1.5 pl-8 pr-7 text-xs text-white placeholder:text-[#717e9c] outline-none focus:border-[#fca311]"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery("")}
                          className="absolute right-2.5 text-[#717e9c] hover:text-white"
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between px-4 pb-1.5 pt-1 text-[12px] font-medium text-[#717e9c]">
                  <span>Recent</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={onRefreshHistory}
                      title="Refresh chat history"
                      className="rounded p-0.5 hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCw className="size-3" />
                    </button>
                    {historyRuns.length > 0 && (
                      <button
                        onClick={onClearHistory}
                        title="Clear chat history"
                        className="rounded p-0.5 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
                  {filteredRuns.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <p className="text-xs text-[#717e9c]">
                        {searchQuery
                          ? "No matching chats"
                          : "Your recent chats will appear here"}
                      </p>
                    </div>
                  ) : (
                    filteredRuns.map((run) => {
                      const isActive = activeRunId === run.id;
                      const title = getRunTitle(run.user_prompt);

                      return (
                        <div
                          key={run.id}
                          onClick={() => handleRestore(run)}
                          title={run.user_prompt}
                          className={`group relative flex cursor-pointer items-center justify-between rounded-full px-3.5 py-2 text-[13px] transition-colors ${
                            isActive
                              ? "bg-[#161e32] text-white font-semibold"
                              : "text-[#929eb9] hover:bg-[#121828] hover:text-white"
                          }`}
                        >
                          <span className="truncate pr-2">{title}</span>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteRun(run.id);
                              }}
                              title="Delete chat"
                              className="opacity-0 group-hover:opacity-100 rounded p-1 text-[#717e9c] hover:text-rose-400 transition-all cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          ) : currentView === "sources" ? (
            /* 2. DEDICATED NOTEBOOKLM SOURCES VIEW */
            <div className="flex flex-1 flex-col overflow-y-auto px-3.5 pt-2 pb-6 space-y-4">
              {/* Header with Back button and Add Source */}
              <div className="flex items-center justify-between pb-2 border-b border-[#1a2236]">
                <button
                  onClick={() => setCurrentView("chats")}
                  className="flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#fca311] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Notebook Sources ({sources.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSourceModal?.(null)}
                  className="flex items-center gap-1 rounded-lg bg-[#fca311] px-2.5 py-1 text-xs font-bold text-black hover:bg-[#e5940f] transition-all cursor-pointer shadow-xs"
                >
                  <Plus className="size-3.5" />
                  <span>Add Note</span>
                </button>
              </div>

              {/* Zero-Hallucination Grounding Status Card */}
              <div className="rounded-xl border border-[#1e2840] bg-[#131929] p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <Layers className="size-3.5 text-[#fca311]" />
                    <span>Grounding Context</span>
                  </div>
                  <span className="rounded-full bg-[#fca311]/20 px-2 py-0.5 text-[9.5px] font-mono font-bold text-[#fca311]">
                    {selectedSourceIds.length} of {sources.length} Active
                  </span>
                </div>
                <p className="text-[11px] text-[#8a96b2] leading-relaxed">
                  Only checked sources are injected into the model. The AI cites facts using [1], [2] and refuses to hallucinate facts outside your notes.
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={selectAllSources}
                    className="text-[10.5px] font-mono text-[#fca311] hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-[#1e2840]">•</span>
                  <button
                    type="button"
                    onClick={clearSelectedSources}
                    className="text-[10.5px] font-mono text-[#8a96b2] hover:text-white cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>
              </div>

              {/* Sources List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider">
                  <span>Your Notes & Uploads</span>
                </div>

                {sources.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#1e2840] p-6 text-center">
                    <BookOpen className="size-8 text-[#717e9c] mx-auto mb-2 opacity-50" />
                    <p className="text-xs font-semibold text-white">No Sources Added Yet</p>
                    <p className="text-[11px] text-[#717e9c] mt-1 mb-3">
                      Add handwritten photos or typed notes to start NotebookLM grounding.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenSourceModal?.(null)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#fca311] px-3 py-1.5 text-xs font-bold text-black hover:bg-[#e5940f] transition-all cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                      <span>Add First Note</span>
                    </button>
                  </div>
                ) : (
                  sources.map((source, idx) => {
                    const isChecked = selectedSourceIds.includes(source.id);
                    return (
                      <div
                        key={source.id}
                        className={`group rounded-xl border p-3 transition-all ${
                          isChecked
                            ? "border-[#fca311]/50 bg-[#161e32]"
                            : "border-[#1e2840] bg-[#131929] opacity-75 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSourceSelection(source.id)}
                            className="mt-1 size-4 rounded border-[#1e2840] accent-[#fca311] cursor-pointer"
                            title="Toggle source in grounding context"
                          />
                          <div
                            onClick={() => onOpenSourceModal?.(source)}
                            className="flex-1 min-w-0 cursor-pointer"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-bold text-[#fca311]">
                                [{idx + 1}]
                              </span>
                              <span className="text-xs font-bold text-white truncate">
                                {source.title}
                              </span>
                              <span className="rounded px-1 text-[8.5px] font-mono font-semibold uppercase bg-[#1e2840] text-[#8a96b2]">
                                {source.source_type}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#8a96b2] line-clamp-2 mt-1 leading-snug">
                              {source.content || "Empty content"}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5 text-[9.5px] font-mono text-[#717e9c]">
                              <span>{source.content.length} chars</span>
                              <span>•</span>
                              <span>{new Date(source.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => onOpenSourceModal?.(source)}
                              className="p-1 text-[#8a96b2] hover:text-white transition-colors cursor-pointer"
                              title="Edit source"
                            >
                              <Edit3 className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSource?.(source.id)}
                              className="p-1 text-[#8a96b2] hover:text-red-400 transition-colors cursor-pointer"
                              title="Delete source"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* NotebookLM Studio Quick Tools */}
              {sources.length > 0 && (
                <div className="pt-2 border-t border-[#1a2236] space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-white uppercase tracking-wider">
                    <Sparkles className="size-3 text-[#fca311]" />
                    <span>NotebookLM Studio Tools</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerStudioAction?.(
                          "Generate a comprehensive, executive-level Briefing Document derived strictly from the selected sources. Include: 1) Executive Summary, 2) Key Highlights, 3) Detailed Breakdown with citations [1], [2], 4) Strategic Takeaways."
                        );
                        setCurrentView("chats");
                      }}
                      disabled={selectedSourceIds.length === 0}
                      className="w-full flex items-center justify-between rounded-xl border border-[#1e2840] bg-[#131929] px-3 py-2 text-xs font-semibold text-white hover:border-[#fca311] hover:bg-[#161e32] transition-all cursor-pointer disabled:opacity-40"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="size-3.5 text-[#fca311]" />
                        <span>Executive Briefing Doc</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8a96b2]">1-Click</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onTriggerStudioAction?.(
                          "Create an in-depth Study Guide based strictly on the selected notes: 1) Key Concepts & Glossary, 2) Core Summary of Principles, 3) 5 Short-Answer Quiz Questions with an Answer Key citing the sources."
                        );
                        setCurrentView("chats");
                      }}
                      disabled={selectedSourceIds.length === 0}
                      className="w-full flex items-center justify-between rounded-xl border border-[#1e2840] bg-[#131929] px-3 py-2 text-xs font-semibold text-white hover:border-[#fca311] hover:bg-[#161e32] transition-all cursor-pointer disabled:opacity-40"
                    >
                      <div className="flex items-center gap-2">
                        <BookOpen className="size-3.5 text-[#fca311]" />
                        <span>Study Guide & Quiz</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8a96b2]">1-Click</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onTriggerStudioAction?.(
                          "Extract the top 5 most critical Frequently Asked Questions (FAQ) that someone would ask based on these notes, along with complete, grounded answers citing [1], [2]."
                        );
                        setCurrentView("chats");
                      }}
                      disabled={selectedSourceIds.length === 0}
                      className="w-full flex items-center justify-between rounded-xl border border-[#1e2840] bg-[#131929] px-3 py-2 text-xs font-semibold text-white hover:border-[#fca311] hover:bg-[#161e32] transition-all cursor-pointer disabled:opacity-40"
                    >
                      <div className="flex items-center gap-2">
                        <HelpCircle className="size-3.5 text-[#fca311]" />
                        <span>Grounded FAQ Generator</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8a96b2]">1-Click</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onTriggerStudioAction?.(
                          "Identify and extract all action items, to-dos, formulas, deliverables, and next steps mentioned across the notes. Format them neatly as markdown checkboxes (- [ ])."
                        );
                        setCurrentView("chats");
                      }}
                      disabled={selectedSourceIds.length === 0}
                      className="w-full flex items-center justify-between rounded-xl border border-[#1e2840] bg-[#131929] px-3 py-2 text-xs font-semibold text-white hover:border-[#fca311] hover:bg-[#161e32] transition-all cursor-pointer disabled:opacity-40"
                    >
                      <div className="flex items-center gap-2">
                        <CheckSquare className="size-3.5 text-[#fca311]" />
                        <span>Action Items & Checklist</span>
                      </div>
                      <span className="text-[10px] font-mono text-[#8a96b2]">1-Click</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : currentView === "instruction" ? (
            /* 2. DEDICATED PERSONAL INTELLIGENCE VIEW */
            <div className="flex flex-1 flex-col overflow-y-auto px-3.5 pt-2 pb-6 space-y-4">
              {/* Header with Back button and Master Toggle */}
              <div className="flex items-center justify-between pb-2 border-b border-[#1a2236]">
                <button
                  onClick={() => setCurrentView("chats")}
                  className="flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#fca311] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Personal Intelligence</span>
                </button>

                {/* Master Switch ON/OFF */}
                <button
                  type="button"
                  onClick={() => {
                    updatePersonalIntelligence({
                      enabled: !personalIntelligence.enabled,
                    });
                    setJustSavedPI(true);
                    setTimeout(() => setJustSavedPI(false), 2000);
                  }}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    personalIntelligence.enabled
                      ? "bg-[#fca311]"
                      : "bg-[#1e2840]"
                  }`}
                  title={
                    personalIntelligence.enabled
                      ? "Personal Intelligence is Active"
                      : "Personal Intelligence is Disabled"
                  }
                >
                  <span
                    className={`pointer-events-none inline-block size-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      personalIntelligence.enabled
                        ? "translate-x-4"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Status Banner */}
              <div
                className={`rounded-xl border p-2.5 text-xs transition-colors ${
                  personalIntelligence.enabled
                    ? "border-[#fca311]/40 bg-[#161e32] text-white"
                    : "border-[#1e2840] bg-[#131929] text-[#717e9c]"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`size-2 rounded-full ${
                      personalIntelligence.enabled
                        ? "bg-[#fca311] ring-2 ring-[#fca311]/30 animate-pulse"
                        : "bg-[#717e9c]"
                    }`}
                  />
                  <span className="font-semibold text-[11.5px]">
                    {personalIntelligence.enabled
                      ? "Personal Intelligence Active"
                      : "Personal Intelligence Paused"}
                  </span>
                </div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-[#929eb9]">
                  {personalIntelligence.enabled
                    ? "Injected automatically into Gemma 2 so responses tailor to your role, rules, and memory."
                    : "Model operates in standard generic mode without injected profile or memories."}
                </p>
              </div>

              {/* 1. About You */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider">
                  <User className="size-3 text-[#717e9c]" />
                  <span>About you</span>
                </label>
                <p className="text-[10px] text-[#717e9c]">
                  What would you like the model to know about you to provide better responses?
                </p>
                <textarea
                  value={draftProfile}
                  onChange={(e) => setDraftProfile(e.target.value)}
                  onBlur={() =>
                    updatePersonalIntelligence({
                      userProfile: draftProfile.trim(),
                    })
                  }
                  rows={3}
                  placeholder="e.g. Kamal Prajapati, Industrial AI & Systems Engineer working on confidential offline architectures..."
                  className="w-full resize-none rounded-xl border border-[#1e2840] bg-[#131929] p-2.5 text-xs text-white placeholder:text-[#717e9c] outline-none transition-all hover:border-[#2b395a] focus:border-[#fca311] focus:ring-1 focus:ring-[#fca311] leading-relaxed shadow-2xs"
                />
              </div>

              {/* 2. Response Style Chips */}
              <div className="space-y-2 pt-1 border-t border-[#1a2236]">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider">
                  <SlidersHorizontal className="size-3 text-[#717e9c]" />
                  <span>How the model should respond</span>
                </label>
                <p className="text-[10px] text-[#717e9c]">
                  Choose preferred response characteristics:
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {STYLE_OPTIONS.map((style) => {
                    const isSelected =
                      personalIntelligence.selectedStyles.includes(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => handleToggleStyleOption(style)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#fca311] text-[#000000] font-bold shadow-xs"
                            : "border border-[#1e2840] bg-[#131929] text-[#929eb9] hover:border-[#2b395a] hover:text-white"
                        }`}
                      >
                        {isSelected && <span className="mr-1">✓</span>}
                        {style}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  value={draftResponseStyle}
                  onChange={(e) => setDraftResponseStyle(e.target.value)}
                  onBlur={() =>
                    updatePersonalIntelligence({
                      responseStyle: draftResponseStyle.trim(),
                    })
                  }
                  rows={2}
                  placeholder="Additional formatting preferences or tone requirements..."
                  className="w-full resize-none rounded-xl border border-[#1e2840] bg-[#131929] p-2.5 text-xs text-white placeholder:text-[#717e9c] outline-none transition-all hover:border-[#2b395a] focus:border-[#fca311] focus:ring-1 focus:ring-[#fca311] leading-relaxed shadow-2xs"
                />
              </div>

              {/* 3. Saved Memories */}
              <div className="space-y-2 pt-1 border-t border-[#1a2236]">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider">
                    <Bookmark className="size-3 text-[#717e9c]" />
                    <span>Saved Memories ({personalIntelligence.memories.length})</span>
                  </label>
                  <span className="text-[10px] text-[#717e9c] font-mono">
                    PERSISTENT
                  </span>
                </div>
                <p className="text-[10px] text-[#717e9c]">
                  Key facts and constraints remembered across every conversation:
                </p>

                {/* Add new memory input */}
                <form
                  onSubmit={handleAddMemorySubmit}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={newMemoryInput}
                    onChange={(e) => setNewMemoryInput(e.target.value)}
                    placeholder="Add a new fact or rule..."
                    className="flex-1 rounded-xl border border-[#1e2840] bg-[#131929] px-2.5 py-1.5 text-xs text-white placeholder:text-[#717e9c] outline-none focus:border-[#fca311]"
                  />
                  <button
                    type="submit"
                    disabled={!newMemoryInput.trim()}
                    className="flex items-center gap-1 rounded-xl bg-[#1e2840] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2b395a] hover:text-[#fca311] transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                {/* List of active memories */}
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                  {personalIntelligence.memories.length === 0 ? (
                    <p className="text-[11px] text-[#717e9c] italic py-2">
                      No memories saved yet. Add key rules above.
                    </p>
                  ) : (
                    personalIntelligence.memories.map((mem, idx) => (
                      <div
                        key={idx}
                        className="group flex items-start justify-between rounded-xl border border-[#1e2840] bg-[#131929] p-2 text-[11.5px] text-[#e5e5e5] transition-colors hover:border-[#2b395a]"
                      >
                        <span className="leading-snug pr-2">• {mem}</span>
                        <button
                          type="button"
                          onClick={() => removeMemory(idx)}
                          title="Delete memory"
                          className="opacity-0 group-hover:opacity-100 text-[#717e9c] hover:text-rose-400 p-0.5 transition-all cursor-pointer shrink-0"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* 4. One-Click Personas */}
              <div className="space-y-1.5 pt-1 border-t border-[#1a2236]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider">
                    Quick Personas
                  </span>
                  <span className="text-[10px] text-[#717e9c] font-mono">
                    PRESETS
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {SYSTEM_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset.id)}
                      type="button"
                      className="group relative flex flex-col items-start rounded-xl border border-[#1e2840] bg-[#131929] p-2 text-left transition-all hover:border-[#2b395a] hover:bg-[#161e32] cursor-pointer"
                    >
                      <span className="text-[11px] font-bold text-white group-hover:text-[#fca311]">
                        {preset.name}
                      </span>
                      <span className="mt-1 line-clamp-1 text-[9.5px] leading-tight text-[#717e9c]">
                        {preset.description}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Target Model & Temperature Settings */}
              <div className="space-y-2 pt-1 border-t border-[#1a2236]">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="unified-model-select"
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider"
                  >
                    <Cpu className="size-3 text-[#717e9c]" />
                    <span>Target Model</span>
                  </label>
                  <button
                    onClick={onRefreshModels}
                    disabled={isRefreshingModels}
                    title="Refresh local Ollama models list"
                    className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-mono text-[#8a96b2] hover:bg-[#161e32] hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCw
                      className={`size-3 ${
                        isRefreshingModels ? "animate-spin text-[#fca311]" : ""
                      }`}
                    />
                    <span>Sync</span>
                  </button>
                </div>

                <ModelSelector
                  variant="sidebar"
                  model={model}
                  availableModels={availableModels}
                  onSelect={setModel}
                  onRefresh={onRefreshModels}
                  isRefreshing={isRefreshingModels}
                />

                {/* Temperature slider */}
                <div className="flex items-center justify-between pt-1">
                  <span className="text-[11px] font-semibold text-[#8a96b2] uppercase tracking-wider">
                    Temperature
                  </span>
                  <span className="rounded-full bg-[#131929] border border-[#1e2840] px-2 py-0.5 font-mono text-xs font-bold text-[#fca311]">
                    {temperature.toFixed(2)}
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full cursor-pointer accent-[#fca311] bg-[#1e2840] h-1.5 rounded-lg"
                />

                <div className="flex justify-between font-mono text-[9px] text-[#717e9c]">
                  <span>0.0 Det</span>
                  <span>0.7 Bal</span>
                  <span>1.5 Cre</span>
                </div>

                <div className="flex items-center gap-1.5 rounded-xl border border-[#1e2840] bg-[#131929] p-2 text-[11px] text-[#929eb9] shadow-2xs">
                  <Info className="size-3 text-[#fca311] shrink-0" />
                  <span>{getTempLabel(temperature)}</span>
                </div>
              </div>

              {/* 6. Prompt Preview Accordion */}
              <div className="space-y-1.5 pt-1 border-t border-[#1a2236]">
                <button
                  type="button"
                  onClick={() => setShowPromptPreview(!showPromptPreview)}
                  className="flex w-full items-center justify-between text-[11px] font-semibold text-[#8a96b2] hover:text-white transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    {showPromptPreview ? (
                      <EyeOff className="size-3 text-[#fca311]" />
                    ) : (
                      <Eye className="size-3 text-[#717e9c]" />
                    )}
                    <span>View Injected System Prompt</span>
                  </div>
                  <span className="font-mono text-[10px] text-[#717e9c]">
                    {systemPrompt.length} chars
                  </span>
                </button>

                {showPromptPreview && (
                  <div className="rounded-xl border border-[#1e2840] bg-[#101524] p-2.5 font-mono text-[10.5px] text-[#929eb9] leading-relaxed whitespace-pre-wrap select-text max-h-48 overflow-y-auto">
                    {systemPrompt || "No system prompt compiled."}
                  </div>
                )}
              </div>

              {/* 7. Save & Apply Bar */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1a2236]">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleResetPI}
                    type="button"
                    title="Reset Personal Intelligence to balanced defaults"
                    className="flex items-center gap-1 rounded-lg border border-[#1e2840] bg-[#131929] px-2.5 py-1 text-[11px] font-medium text-[#929eb9] hover:border-amber-400/40 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="size-3 text-[#fca311]" />
                    <span>Reset Defaults</span>
                  </button>
                  {justSavedPI && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                      <CheckCircle2 className="size-3.5 text-emerald-400" />
                      <span>Saved!</span>
                    </span>
                  )}
                </div>

                <button
                  onClick={handleSaveAllPI}
                  type="button"
                  className="flex items-center gap-1.5 rounded-full bg-[#fca311] px-4 py-1.5 text-xs font-bold text-[#000000] shadow-xs transition-all hover:bg-[#e5940f] active:scale-95 cursor-pointer"
                >
                  <Check className="size-3.5" />
                  <span>{justSavedPI ? "Applied!" : "Save & Apply"}</span>
                </button>
              </div>
            </div>
          ) : currentView === "history" ? (
            /* 3. DEDICATED HISTORY VIEW */
            <div className="flex flex-1 flex-col overflow-y-auto px-3.5 pt-2 pb-6 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#1a2236]">
                <button
                  onClick={() => setCurrentView("chats")}
                  className="flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#fca311] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Chat History ({historyRuns.length})</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    onClick={onRefreshHistory}
                    title="Refresh"
                    className="rounded p-1 text-[#717e9c] hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCw className="size-3" />
                  </button>
                  {historyRuns.length > 0 && (
                    <button
                      onClick={onClearHistory}
                      title="Clear All"
                      className="rounded p-1 text-[#717e9c] hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Search History */}
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 size-3.5 text-[#717e9c]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter past chats..."
                  className="w-full rounded-full border border-[#1e2840] bg-[#131929] py-1.5 pl-8 pr-7 text-xs text-white placeholder:text-[#717e9c] outline-none focus:border-[#fca311]"
                />
              </div>

              {/* Detailed History List */}
              <div className="space-y-1.5 pt-1">
                {filteredRuns.length === 0 ? (
                  <p className="text-center py-8 text-xs text-[#717e9c]">
                    No chats found in SQLite database.
                  </p>
                ) : (
                  filteredRuns.map((run) => (
                    <div
                      key={run.id}
                      onClick={() => handleRestore(run)}
                      className={`group cursor-pointer rounded-xl border p-2.5 transition-all ${
                        activeRunId === run.id
                          ? "border-[#fca311] bg-[#161e32]"
                          : "border-[#1e2840] bg-[#131929] hover:border-[#2b395a] hover:bg-[#161e32]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#717e9c]">
                        <span className="font-mono text-[#fca311]">
                          {run.model || "moondream:latest"}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span>
                            {new Date(run.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteRun(run.id);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-0.5 text-[#717e9c] hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-medium text-white">
                        {run.user_prompt}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            /* 4. DEDICATED PROJECTS VIEW */
            <div className="flex flex-1 flex-col overflow-y-auto px-3.5 pt-2 pb-6 space-y-4">
              <div className="flex items-center justify-between pb-1 border-b border-[#1a2236]">
                <button
                  onClick={() => setCurrentView("chats")}
                  className="flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#fca311] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Projects & Workspaces</span>
                </button>
              </div>

              {/* Connected GitHub Repository Card */}
              <div className="rounded-xl border border-[#fca311]/40 bg-[#161e32] p-3 text-xs space-y-2.5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-white font-semibold">
                    <HardDrive className="size-4 text-[#fca311]" />
                    <span>ai-workbench</span>
                  </div>
                  <span className="rounded-full bg-[#fca311]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#fca311] border border-[#fca311]/30">
                    MAIN
                  </span>
                </div>

                <p className="text-[11px] text-[#929eb9] leading-relaxed">
                  Sovereign On-Premise Agentic AI Workbench using local multimodal LLMs.
                </p>

                <div className="space-y-1.5 pt-1 text-[11px] border-t border-[#1e2840]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#717e9c]">Remote Origin:</span>
                    <a
                      href="https://github.com/prajapatikamal830-png/ai-workbench"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#fca311] hover:underline font-mono text-[10.5px] truncate max-w-[150px]"
                      title="https://github.com/prajapatikamal830-png/ai-workbench.git"
                    >
                      prajapatikamal830-png/ai-workbench
                    </a>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#717e9c]">Local Path:</span>
                    <span className="font-mono text-[10px] text-[#929eb9] truncate max-w-[140px]" title="c:\Users\KAMAL PRAJAPATI\OneDrive\Desktop\aiworkbench">
                      aiworkbench
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#717e9c]">SQLite DB:</span>
                    <span className="font-mono text-[10px] text-emerald-400">
                      workbench.db (air-gapped)
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#717e9c]">Sync Status:</span>
                    <span className="font-mono text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                      <span className="size-1.5 rounded-full bg-emerald-400" />
                      Git Configured
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              BOTTOM PROFILE BAR (Gemini Style)
             ───────────────────────────────────────────────────────────── */}
          <div className="mt-auto border-t border-[#1a2236] p-2.5">
            <div
              onClick={() =>
                setCurrentView(
                  currentView === "instruction" ? "chats" : "instruction"
                )
              }
              className="group flex cursor-pointer items-center justify-between rounded-full p-1.5 hover:bg-[#161e32] transition-colors"
            >
              <div className="flex items-center gap-2.5 truncate">
                {/* Circular Avatar with Ribbon Logo */}
                <div className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#14213d] shadow-2xs ring-1 ring-[#2a3754]">
                  <img
                    src="/logo.png"
                    alt="Kamal prajapati"
                    className="size-full object-cover"
                  />
                  {isOnline && (
                    <span className="absolute bottom-0 right-0 size-2 rounded-full bg-[#fca311] ring-1.5 ring-[#0c101c]" />
                  )}
                </div>

                <div className="flex flex-col truncate">
                  <span className="truncate text-xs font-semibold text-white">
                    Kamal prajapati
                  </span>
                  <div className="flex items-center gap-1 text-[10.5px] text-[#717e9c]">
                    <span suppressHydrationWarning>Local {model}</span>
                    <span>•</span>
                    <span className="text-emerald-400 font-medium">Offline</span>
                  </div>
                </div>
              </div>

              <div className="pr-1 text-[#717e9c] group-hover:text-white transition-colors">
                <Settings className="size-4" />
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
