import { create } from "zustand";
import { PromptRun } from "./db";

export interface SystemPreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  prompt: string;
}

export const SYSTEM_PRESETS: SystemPreset[] = [
  {
    id: "architect",
    name: "Code Architect",
    badge: "ARCHITECT",
    description: "Production-grade, clean modular TypeScript & systems",
    prompt:
      "You are a Principal Software Architect and Senior Staff Engineer. Write elegant, production-grade, modular code with strict typing, clean design patterns, and high resilience. Keep explanations concise, surgical, and laser-focused on core mechanics.",
  },
  {
    id: "debugger",
    name: "Concise Debugger",
    badge: "DEBUGGER",
    description: "Root-cause diagnosis and minimal diff fixes",
    prompt:
      "You are an elite debugging engineer. Immediately pinpoint the root cause of the error or bottleneck. Outline the exact failure mechanism in 1-2 bullets, followed by the precise, minimal code fix.",
  },
  {
    id: "analyst",
    name: "Data Analyst",
    badge: "ANALYST",
    description: "Quantitative metrics, structured breakdowns, and insights",
    prompt:
      "You are a Senior Quantitative Analyst. Analyze requirements or data with statistical precision, clear trade-off tables, latency/complexity bounds, and actionable executive summaries.",
  },
  {
    id: "creative",
    name: "Creative Strategist",
    badge: "PRODUCT",
    description: "Bold ideation, product positioning, and crisp copy",
    prompt:
      "You are a visionary Product & Design Strategist. Produce bold, punchy ideation, high-converting product copy, and inventive UX paradigms with distinct polish.",
  },
];

export interface PersonalIntelligence {
  enabled: boolean;
  userProfile: string;
  responseStyle: string;
  selectedStyles: string[];
  memories: string[];
  customDirectives: string;
}

export const STYLE_OPTIONS = [
  "Concise & direct",
  "Code-first & typed",
  "Zero fluff / minimal filler",
  "Step-by-step reasoning",
  "Air-gapped & confidential",
  "Structured bullet points",
];

export const DEFAULT_PERSONAL_INTELLIGENCE: PersonalIntelligence = {
  enabled: true,
  userProfile:
    "Kamal Prajapati, Industrial AI & Systems Engineer working on confidential, sovereign computing architectures. My environment is 100% offline and air-gapped.",
  responseStyle:
    "Concise and direct. Prioritize production-ready, clean code with zero fluff. Explain architecture trade-offs with structured clarity.",
  selectedStyles: [
    "Concise & direct",
    "Code-first & typed",
    "Air-gapped & confidential",
  ],
  memories: [
    "Workstation is strictly air-gapped; never suggest cloud dependencies or external APIs.",
    "Target model is local Gemma 2 (2B) running on Ollama 127.0.0.1:11434.",
    "Always use clean, modular TypeScript with strict type safety.",
    "Palette: Prussian Blue (#14213d), Orange (#fca311), Alabaster (#e5e5e5).",
  ],
  customDirectives: "",
};

export function compilePersonalIntelligencePrompt(pi: PersonalIntelligence): string {
  if (!pi.enabled) return "";
  const parts: string[] = [];
  parts.push("You are Gemini Personal Intelligence running on an air-gapped Sovereign Industrial AI Workbench.");
  if (pi.userProfile.trim()) {
    parts.push(`[User Context]\n${pi.userProfile.trim()}`);
  }
  if (pi.selectedStyles.length > 0 || pi.responseStyle.trim()) {
    const styleParts = [];
    if (pi.selectedStyles.length > 0) {
      styleParts.push(`Selected Tone: ${pi.selectedStyles.join(", ")}`);
    }
    if (pi.responseStyle.trim()) {
      styleParts.push(pi.responseStyle.trim());
    }
    parts.push(`[Response Guidelines]\n${styleParts.join("\n")}`);
  }
  if (pi.memories.length > 0) {
    parts.push(`[Saved Memories & Persistent Facts]\n${pi.memories.map((m) => `• ${m}`).join("\n")}`);
  }
  if (pi.customDirectives.trim()) {
    parts.push(`[Custom Directives]\n${pi.customDirectives.trim()}`);
  }
  return parts.join("\n\n");
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  tokensPerSec?: number;
  durationMs?: number;
}

interface WorkbenchState {
  // Model & Server
  model: string;
  availableModels: string[];
  isOnline: boolean;
  setModel: (model: string) => void;
  setAvailableModels: (models: string[]) => void;
  setIsOnline: (online: boolean) => void;

  // Inference Settings & Personal Intelligence
  systemPrompt: string;
  temperature: number;
  personalIntelligence: PersonalIntelligence;
  setSystemPrompt: (prompt: string) => void;
  setTemperature: (temp: number) => void;
  setPersonalIntelligence: (pi: PersonalIntelligence) => void;
  updatePersonalIntelligence: (patch: Partial<PersonalIntelligence>) => void;
  addMemory: (memory: string) => void;
  removeMemory: (index: number) => void;
  applyPreset: (presetId: string) => void;

  // Unified Sidebar
  sidebarOpen: boolean;
  sidebarTab: "history" | "inspector";
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarTab: (tab: "history" | "inspector") => void;

  // Backwards compat aliases
  leftSidebarOpen: boolean;
  rightSidebarOpen: boolean;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;

  // Telemetry
  lastTokensPerSec: number | null;
  lastDurationMs: number | null;
  isGenerating: boolean;
  setTelemetry: (tokPerSec: number | null, durationMs: number | null) => void;
  setIsGenerating: (isGenerating: boolean) => void;

  // Messages
  messages: ChatMessage[];
  addMessage: (msg: ChatMessage) => void;
  updateLastMessage: (content: string, meta?: { tokensPerSec?: number; durationMs?: number }) => void;
  clearMessages: () => void;
  setMessages: (messages: ChatMessage[]) => void;

  // History Drawer
  historyRuns: PromptRun[];
  activeRunId: number | null;
  setActiveRunId: (id: number | null) => void;
  searchQuery: string;
  isLoadingHistory: boolean;
  setHistoryRuns: (runs: PromptRun[]) => void;
  setSearchQuery: (query: string) => void;
  setIsLoadingHistory: (loading: boolean) => void;
  restoreRun: (run: PromptRun) => void;
}

const initialPI: PersonalIntelligence = (() => {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("swaraj_personal_intelligence");
      if (saved) return JSON.parse(saved);
    } catch {}
  }
  return DEFAULT_PERSONAL_INTELLIGENCE;
})();

const initialSystemPrompt = compilePersonalIntelligencePrompt(initialPI);

export const useWorkbenchStore = create<WorkbenchState>((set, get) => ({
  // Defaults
  model: "gemma2:2b",
  availableModels: ["gemma2:2b"],
  isOnline: true,
  setModel: (model) => set({ model }),
  setAvailableModels: (availableModels) => set({ availableModels }),
  setIsOnline: (isOnline) => set({ isOnline }),

  // Persona & Temp & Personal Intelligence
  systemPrompt: initialSystemPrompt,
  temperature: 0.7,
  personalIntelligence: initialPI,
  setSystemPrompt: (systemPrompt) => set({ systemPrompt }),
  setTemperature: (temperature) => set({ temperature }),
  setPersonalIntelligence: (personalIntelligence) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("swaraj_personal_intelligence", JSON.stringify(personalIntelligence));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(personalIntelligence);
    set({ personalIntelligence, systemPrompt: compiled });
  },
  updatePersonalIntelligence: (patch) => {
    const updated = { ...get().personalIntelligence, ...patch };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("swaraj_personal_intelligence", JSON.stringify(updated));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(updated);
    set({ personalIntelligence: updated, systemPrompt: compiled });
  },
  addMemory: (memory) => {
    const trimmed = memory.trim();
    if (!trimmed) return;
    const current = get().personalIntelligence;
    if (current.memories.includes(trimmed)) return;
    const updated = { ...current, memories: [...current.memories, trimmed] };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("swaraj_personal_intelligence", JSON.stringify(updated));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(updated);
    set({ personalIntelligence: updated, systemPrompt: compiled });
  },
  removeMemory: (index) => {
    const current = get().personalIntelligence;
    const updatedMemories = current.memories.filter((_, i) => i !== index);
    const updated = { ...current, memories: updatedMemories };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("swaraj_personal_intelligence", JSON.stringify(updated));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(updated);
    set({ personalIntelligence: updated, systemPrompt: compiled });
  },
  applyPreset: (presetId) => {
    const preset = SYSTEM_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      set({ systemPrompt: preset.prompt });
    }
  },

  // Unified Sidebar
  sidebarOpen: true,
  sidebarTab: "history",
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setSidebarTab: (sidebarTab) => set({ sidebarTab }),

  // Backwards compat
  leftSidebarOpen: true,
  rightSidebarOpen: false,
  toggleLeftSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleRightSidebar: () =>
    set((state) => ({
      sidebarOpen: true,
      sidebarTab: state.sidebarTab === "history" ? "inspector" : "history",
    })),

  // Telemetry
  lastTokensPerSec: null,
  lastDurationMs: null,
  isGenerating: false,
  setTelemetry: (lastTokensPerSec, lastDurationMs) => set({ lastTokensPerSec, lastDurationMs }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),

  // Messages
  messages: [],
  addMessage: (msg) => set((state) => ({ messages: [...state.messages, msg] })),
  updateLastMessage: (content, meta) =>
    set((state) => {
      if (state.messages.length === 0) return state;
      const updated = [...state.messages];
      const lastIndex = updated.length - 1;
      updated[lastIndex] = {
        ...updated[lastIndex],
        content,
        ...(meta?.tokensPerSec !== undefined ? { tokensPerSec: meta.tokensPerSec } : {}),
        ...(meta?.durationMs !== undefined ? { durationMs: meta.durationMs } : {}),
      };
      return { messages: updated };
    }),
  clearMessages: () =>
    set({
      messages: [],
      activeRunId: null,
      lastTokensPerSec: null,
      lastDurationMs: null,
    }),
  setMessages: (messages) => set({ messages }),

  // History
  historyRuns: [],
  activeRunId: null,
  setActiveRunId: (activeRunId) => set({ activeRunId }),
  searchQuery: "",
  isLoadingHistory: false,
  setHistoryRuns: (historyRuns) => set({ historyRuns }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setIsLoadingHistory: (isLoadingHistory) => set({ isLoadingHistory }),
  restoreRun: (run: PromptRun) => {
    set({
      activeRunId: run.id,
      model: run.model || get().model,
      systemPrompt: run.system_prompt || "",
      temperature: run.temperature ?? 0.7,
      lastTokensPerSec: run.tokens_per_sec || null,
      lastDurationMs: run.duration_ms || null,
      messages: [
        {
          id: `restored-user-${run.id}`,
          role: "user",
          content: run.user_prompt,
          timestamp: new Date(run.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
        {
          id: `restored-assistant-${run.id}`,
          role: "assistant",
          content: run.response,
          timestamp: new Date(run.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          tokensPerSec: run.tokens_per_sec,
          durationMs: run.duration_ms,
        },
      ],
    });
  },
}));
