"use client";

import React from "react";
import {
  FileText,
  BookOpen,
  HelpCircle,
  CheckSquare,
  Mic,
  Sparkles,
  Layers,
} from "lucide-react";

interface NotebookStudioToolbarProps {
  onTriggerStudioAction: (prompt: string) => void;
  selectedSourcesCount: number;
  totalSourcesCount: number;
  onOpenSourcesDrawer: () => void;
}

export function NotebookStudioToolbar({
  onTriggerStudioAction,
  selectedSourcesCount,
  totalSourcesCount,
  onOpenSourcesDrawer,
}: NotebookStudioToolbarProps) {
  if (totalSourcesCount === 0) return null;

  const actions = [
    {
      id: "briefing",
      label: "Briefing Doc",
      icon: FileText,
      description: "Executive summary & key takeaways",
      prompt:
        "Please generate a comprehensive, executive-level Briefing Document derived strictly from the selected sources. Include:\n1. Executive Summary\n2. Key Highlights & Findings\n3. Detailed Section Breakdown with source citations [1], [2]\n4. Strategic Takeaways.",
    },
    {
      id: "study_guide",
      label: "Study Guide",
      icon: BookOpen,
      description: "Concepts, glossary & quiz",
      prompt:
        "Create an in-depth Study Guide based strictly on the selected notes:\n1. Key Concepts & Vocabulary (with definitions)\n2. Core Summary of Principles\n3. 5 Short-Answer Quiz Questions with an Answer Key citing the sources.",
    },
    {
      id: "faq",
      label: "Generate FAQ",
      icon: HelpCircle,
      description: "Top questions & grounded answers",
      prompt:
        "Extract the top 5 most critical Frequently Asked Questions (FAQ) that someone would ask based on these notes, along with complete, grounded answers citing [1], [2].",
    },
    {
      id: "action_plan",
      label: "Action Items",
      icon: CheckSquare,
      description: "Tasks, to-dos & deliverables",
      prompt:
        "Identify and extract all action items, to-dos, formulas, deliverables, and next steps mentioned across the notes. Format them neatly as markdown checkboxes (- [ ]).",
    },
    {
      id: "podcast",
      label: "Audio Overview Script",
      icon: Mic,
      description: "2-host discussion script",
      prompt:
        "Write an engaging 2-host audio briefing conversation (Host A and Host B) who are deeply reviewing and breaking down these notes for a podcast episode. Make it natural, conversational, and informative.",
    },
  ];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e5e5e5] bg-[#ffffff]/90 p-2 shadow-xs backdrop-blur-md">
        {/* Left: Source Grounding Status Pill */}
        <button
          type="button"
          onClick={onOpenSourcesDrawer}
          className="flex items-center gap-1.5 rounded-xl bg-[#14213d]/5 px-2.5 py-1 text-xs font-semibold text-[#14213d] hover:bg-[#14213d]/10 transition-colors cursor-pointer"
          title="Click to view and manage active notebook sources"
        >
          <Layers className="size-3.5 text-[#fca311]" />
          <span>
            {selectedSourcesCount > 0
              ? `${selectedSourcesCount} ${
                  selectedSourcesCount === 1 ? "Source" : "Sources"
                } Active`
              : "No Sources Selected"}
          </span>
          <span className="rounded-full bg-[#fca311] px-1.5 py-0.2 text-[9px] font-bold text-black font-mono">
            Grounding ON
          </span>
        </button>

        {/* Right: Studio 1-Click Action Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-[#14213d]/50 uppercase tracking-wider mr-1">
            <Sparkles className="size-3 text-[#fca311]" />
            <span>Studio:</span>
          </div>
          {actions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => onTriggerStudioAction(act.prompt)}
                disabled={selectedSourcesCount === 0}
                className="flex items-center gap-1 rounded-xl border border-[#e5e5e5] bg-white px-2.5 py-1 text-xs font-medium text-[#14213d] hover:border-[#fca311] hover:bg-[#fca311]/10 hover:text-black transition-all cursor-pointer disabled:pointer-events-none disabled:opacity-40 shadow-2xs"
                title={act.description}
              >
                <Icon className="size-3.5 text-[#14213d]/70" />
                <span className="text-[11px] font-semibold">{act.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

