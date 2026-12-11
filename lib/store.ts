import { create } from "zustand";
import { PromptRun, NotebookSource } from "./db";
import { RECOMMENDED_MODELS } from "./ollama";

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
    "Concise and direct. When asked for code, provide clean, modular TypeScript with strict type safety. For conversational greetings or general questions, respond naturally without code.",
  selectedStyles: [
    "Concise & direct",
    "Air-gapped & confidential",
  ],
  memories: [
    "Workstation is strictly air-gapped; never suggest cloud dependencies or external APIs.",
    "When code is requested, prefer clean modular TypeScript with strict type safety.",
  ],
  customDirectives: "",
};

export function compilePersonalIntelligencePrompt(pi: PersonalIntelligence): string {
  if (!pi.enabled) return "";
  const parts: string[] = [];
  parts.push("You are a helpful, sovereign AI assistant running on an air-gapped Sovereign Industrial AI Workbench.");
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
    parts.push(`[Saved Memories & Preferences]\n${pi.memories.map((m) => `• ${m}`).join("\n")}`);
  }
  if (pi.customDirectives.trim()) {
    parts.push(`[Custom Directives]\n${pi.customDirectives.trim()}`);
  }
  parts.push(
    "IMPORTANT: Respond naturally and conversationally to greetings, questions, and casual discussion. Do NOT generate code unless specifically requested by the user."
  );
  return parts.join("\n\n");
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  images?: string[];
  tokensPerSec?: number;
  durationMs?: number;
}

interface WorkbenchState {
  // Model & Server
  model: string;
  availableModels: string[];
  installedModels: string[];
  ollamaEndpoint: string;
  isOnline: boolean;
  setModel: (model: string) => void;
  setAvailableModels: (models: string[]) => void;
  setInstalledModels: (models: string[]) => void;
  setOllamaEndpoint: (endpoint: string) => void;
  setIsOnline: (online: boolean) => void;

  // Inference Settings & Personal Intelligence
  systemPrompt: string;
  temperature: number;
  personalIntelligence: PersonalIntelligence;
  setSystemPrompt: (prompt: string) => void;
  setTemperature: (temp: number) => void;
  setPersonalIntelligence: (pi: PersonalIntelligence) => void;
  updatePersonalIntelligence: (patch: Partial<PersonalIntelligence>) => void;
  resetPersonalIntelligence: () => void;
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

  // NotebookLM Sources & Grounding
  sources: NotebookSource[];
  selectedSourceIds: number[];
  isLoadingSources: boolean;
  activeSourceModal: NotebookSource | null;
  setSources: (sources: NotebookSource[]) => void;
  addSourceState: (source: NotebookSource) => void;
  removeSourceState: (id: number) => void;
  updateSourceState: (id: number, patch: Partial<NotebookSource>) => void;
  toggleSourceSelection: (id: number) => void;
  selectAllSources: () => void;
  clearSelectedSources: () => void;
  setIsLoadingSources: (loading: boolean) => void;
  setActiveSourceModal: (source: NotebookSource | null) => void;
}

const STORAGE_KEY = "swaraj_personal_intelligence_v3";

const initialPI: PersonalIntelligence = (() => {
  if (typeof window !== "undefined") {
    try {
      const savedV3 = localStorage.getItem(STORAGE_KEY);
      if (savedV3) {
        return { ...DEFAULT_PERSONAL_INTELLIGENCE, ...JSON.parse(savedV3) };
      }

      // Check legacy keys (v1 and v2) and sanitize out toxic prompts that force code output
      for (const oldKey of ["swaraj_personal_intelligence_v2", "swaraj_personal_intelligence"]) {
        const oldRaw = localStorage.getItem(oldKey);
        if (oldRaw) {
          const parsed = JSON.parse(oldRaw);
          const sanitizedMemories = (Array.isArray(parsed.memories) ? parsed.memories : []).filter(
            (m: string) =>
              typeof m === "string" &&
              !m.toLowerCase().includes("palette") &&
              !m.toLowerCase().includes("target model is local gemma") &&
              !m.toLowerCase().includes("always use clean, modular typescript")
          );
          const sanitizedStyles = (Array.isArray(parsed.selectedStyles) ? parsed.selectedStyles : []).filter(
            (s: string) => s !== "Code-first & typed"
          );

          const migrated: PersonalIntelligence = {
            ...DEFAULT_PERSONAL_INTELLIGENCE,
            ...parsed,
            selectedStyles: sanitizedStyles.length > 0 ? sanitizedStyles : DEFAULT_PERSONAL_INTELLIGENCE.selectedStyles,
            memories: sanitizedMemories.length > 0 ? sanitizedMemories : DEFAULT_PERSONAL_INTELLIGENCE.memories,
            responseStyle:
              parsed.responseStyle && !parsed.responseStyle.includes("Prioritize production-ready, clean code with zero fluff")
                ? parsed.responseStyle
                : DEFAULT_PERSONAL_INTELLIGENCE.responseStyle,
          };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          return migrated;
        }
      }
    } catch {}
  }
  return DEFAULT_PERSONAL_INTELLIGENCE;
})();

const initialSystemPrompt = compilePersonalIntelligencePrompt(initialPI);

const initialSelectedModel = (() => {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("wb_selected_model");
      if (saved) return saved;
    } catch {}
  }
  return "moondream:latest";
})();

export const useWorkbenchStore = create<WorkbenchState>((set, get) => ({
  // Defaults
  model: initialSelectedModel,
  availableModels: [...RECOMMENDED_MODELS],
  installedModels: [],
  ollamaEndpoint: "127.0.0.1:11434",
  isOnline: true,
  setModel: (model) => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("wb_selected_model", model);
      } catch {}
    }
    set({ model });
  },
  setAvailableModels: (availableModels) => set({ availableModels }),
  setInstalledModels: (installedModels) => set({ installedModels }),
  setOllamaEndpoint: (ollamaEndpoint) => set({ ollamaEndpoint }),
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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(personalIntelligence));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(personalIntelligence);
    set({ personalIntelligence, systemPrompt: compiled });
  },
  updatePersonalIntelligence: (patch) => {
    const updated = { ...get().personalIntelligence, ...patch };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(updated);
    set({ personalIntelligence: updated, systemPrompt: compiled });
  },
  resetPersonalIntelligence: () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PERSONAL_INTELLIGENCE));
      } catch {}
    }
    const compiled = compilePersonalIntelligencePrompt(DEFAULT_PERSONAL_INTELLIGENCE);
    set({ personalIntelligence: DEFAULT_PERSONAL_INTELLIGENCE, systemPrompt: compiled });
  },
  addMemory: (memory) => {
    const trimmed = memory.trim();
    if (!trimmed) return;
    const current = get().personalIntelligence;
    if (current.memories.includes(trimmed)) return;
    const updated = { ...current, memories: [...current.memories, trimmed] };
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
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
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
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

  // NotebookLM Sources & Grounding
  sources: [],
  selectedSourceIds: [],
  isLoadingSources: false,
  activeSourceModal: null,
  setSources: (sources) => {
    const existing = get().selectedSourceIds;
    set({
      sources,
      selectedSourceIds:
        existing.length === 0
          ? sources.map((s) => s.id)
          : existing.filter((id) => sources.some((s) => s.id === id)),
    });
  },
  addSourceState: (source) =>
    set({
      sources: [source, ...get().sources],
      selectedSourceIds: [...get().selectedSourceIds, source.id],
    }),
  removeSourceState: (id) =>
    set({
      sources: get().sources.filter((s) => s.id !== id),
      selectedSourceIds: get().selectedSourceIds.filter((sId) => sId !== id),
    }),
  updateSourceState: (id, patch) =>
    set({
      sources: get().sources.map((s) =>
        s.id === id ? { ...s, ...patch } : s
      ),
    }),
  toggleSourceSelection: (id) => {
    const current = get().selectedSourceIds;
    if (current.includes(id)) {
      set({ selectedSourceIds: current.filter((sId) => sId !== id) });
    } else {
      set({ selectedSourceIds: [...current, id] });
    }
  },
  selectAllSources: () =>
    set({ selectedSourceIds: get().sources.map((s) => s.id) }),
  clearSelectedSources: () => set({ selectedSourceIds: [] }),
  setIsLoadingSources: (isLoadingSources) => set({ isLoadingSources }),
  setActiveSourceModal: (activeSourceModal) => set({ activeSourceModal }),
}));
