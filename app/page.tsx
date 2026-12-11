"use client";

import React, { useState, useEffect, useRef } from "react";
import { PanelLeft, ChevronDown, Layers, Plus } from "lucide-react";
import { UnifiedSidebar } from "@/components/workbench/UnifiedSidebar";
import { EmptyState } from "@/components/workbench/EmptyState";
import { MessageItem } from "@/components/workbench/MessageItem";
import { FloatingComposer } from "@/components/workbench/FloatingComposer";
import { ModelSelector, isVisionModel } from "@/components/workbench/ModelSelector";
import { NotebookStudioToolbar } from "@/components/workbench/NotebookStudioToolbar";
import { SourceModal } from "@/components/workbench/SourceModal";
import { useWorkbenchStore, ChatMessage } from "@/lib/store";
import { NotebookSource } from "@/lib/db";

export default function WorkbenchPage() {
  const {
    model,
    setModel,
    availableModels,
    systemPrompt,
    temperature,
    messages,
    addMessage,
    updateLastMessage,
    isGenerating,
    setIsGenerating,
    setTelemetry,
    setAvailableModels,
    setInstalledModels,
    setOllamaEndpoint,
    setIsOnline,
    setHistoryRuns,
    setIsLoadingHistory,
    sidebarOpen,
    toggleSidebar,
    setSidebarOpen,
    sources,
    setSources,
    selectedSourceIds,
    addSourceState,
    removeSourceState,
    updateSourceState,
  } = useWorkbenchStore();

  const [inputPrompt, setInputPrompt] = useState("");
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [sourceToEdit, setSourceToEdit] = useState<NotebookSource | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom(isGenerating ? "auto" : "smooth");
    } else if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [messages, isGenerating]);

  // Initial data loading
  useEffect(() => {
    fetchModels();
    fetchHistory();
    fetchSources();
  }, []);

  const fetchSources = async () => {
    try {
      const res = await fetch("/api/sources");
      const data = await res.json();
      if (Array.isArray(data.sources)) {
        setSources(data.sources);
      }
    } catch (err) {
      console.error("Failed to fetch sources:", err);
    }
  };

  const handleOpenSourceModal = (source?: NotebookSource | null) => {
    setSourceToEdit(source || null);
    setIsSourceModalOpen(true);
  };

  const handleSourceSaved = (saved: NotebookSource) => {
    const exists = sources.some((s) => s.id === saved.id);
    if (exists) {
      updateSourceState(saved.id, saved);
    } else {
      addSourceState(saved);
    }
  };

  const handleDeleteSource = async (id: number) => {
    try {
      await fetch(`/api/sources?id=${id}`, { method: "DELETE" });
      removeSourceState(id);
    } catch (err) {
      console.error("Failed to delete source:", err);
    }
  };

  const fetchModels = async () => {
    setIsRefreshingModels(true);
    try {
      const res = await fetch("/api/models");
      const data = await res.json();
      setIsOnline(Boolean(data.online));
      if (typeof data.endpoint === "string" && data.endpoint.length > 0) {
        setOllamaEndpoint(data.endpoint);
      }
      const installed = Array.isArray(data.installedModels)
        ? data.installedModels
        : [];
      setInstalledModels(installed);

      if (Array.isArray(data.models) && data.models.length > 0) {
        setAvailableModels(data.models);
        const currentModel = useWorkbenchStore.getState().model;
        const pool = installed.length > 0 ? installed : data.models;
        if (!pool.includes(currentModel)) {
          const preferred = pool.includes("moondream:latest")
            ? "moondream:latest"
            : pool[0];
          setModel(preferred);
        }
      }
    } catch {
      setIsOnline(false);
    } finally {
      setIsRefreshingModels(false);
    }
  };

  const fetchHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      if (Array.isArray(data.runs)) {
        setHistoryRuns(data.runs);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const handleDeleteRun = async (id: number) => {
    try {
      await fetch(`/api/history?id=${id}`, { method: "DELETE" });
      fetchHistory();
    } catch (err) {
      console.error("Failed to delete run:", err);
    }
  };

  const handleClearHistory = async () => {
    if (confirm("Clear all SQLite experiment history?")) {
      try {
        await fetch("/api/history?clearAll=true", { method: "DELETE" });
        fetchHistory();
      } catch (err) {
        console.error("Failed to clear history:", err);
      }
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
  };

  const handleSendPrompt = async (overridePrompt?: string, attachedImages?: string[]) => {
    const promptToSend = (overridePrompt ?? inputPrompt).trim();
    const hasImages = Boolean(attachedImages && attachedImages.length > 0);
    if ((!promptToSend && !hasImages) || isGenerating) return;

    setInputPrompt("");

    let finalPrompt = promptToSend;
    if (!finalPrompt && hasImages) {
      finalPrompt =
        "Convert these handwritten notes into comprehensive, well-structured digital notes in Markdown. Reconstruct all diagrams and transcribe every concept clearly without third-person commentary.";
    }

    // If the user provided an image and asked to create notes/transcribe, ensure prompt asks for direct digital notes
    if (hasImages && /^(create|make)?\s*(a\s*)?(new\s*)?notes?$/i.test(finalPrompt.trim())) {
      finalPrompt =
        "Convert these handwritten notes into comprehensive, well-structured digital notes in Markdown. Reconstruct the diagram, transcribe all concepts, and organize into clear headings and bullet points. Do not speak about the image in third person; write the actual digital note directly.";
    }

    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    // 1. Add User Message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: finalPrompt,
      timestamp,
      ...(hasImages ? { images: attachedImages } : {}),
    };

    // 2. Add Assistant placeholder message
    const assistantMessage: ChatMessage = {
      id: `asst-${Date.now() + 1}`,
      role: "assistant",
      content: "",
      timestamp,
    };

    addMessage(userMessage);
    addMessage(assistantMessage);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let fullResponse = "";
    let calculatedTokPerSec = 0;
    let calculatedDurationMs = 0;

    const startTime = performance.now();

    try {
      // Smart Model Routing:
      // If the prompt has an attached image and current model is text-only (e.g. llama3.2:3b),
      // automatically route to the best available vision model (minicpm-v:latest or moondream:latest)
      let effectiveModel = model;
      if (hasImages && !isVisionModel(model)) {
        const visionCandidate =
          availableModels.find((m) => m.toLowerCase().includes("minicpm")) ||
          availableModels.find((m) => isVisionModel(m)) ||
          "minicpm-v:latest";
        effectiveModel = visionCandidate;
        setModel(visionCandidate);
      }

      const targetIsVision = isVisionModel(effectiveModel);

      // Build history of messages including the new one, filtering out errors and empty placeholders.
      // CRITICAL: Strip images from history if target model is not a vision model (e.g. llama3.2),
      // because Ollama strictly rejects multimodal payloads on pure language models.
      const historyPayload = [
        ...messages
          .filter(
            (m) =>
              m.content.trim().length > 0 &&
              !m.content.startsWith("**Ollama Connection Issue:") &&
              !m.content.startsWith("**Ollama Notice:") &&
              !m.content.startsWith("**Error encountered")
          )
          .map((m) => ({
            role: m.role,
            content: m.content,
            ...(targetIsVision && m.images && m.images.length > 0 ? { images: m.images } : {}),
          })),
        {
          role: "user",
          content: finalPrompt,
          ...(targetIsVision && hasImages ? { images: attachedImages } : {}),
        },
      ];

      // Prepare Grounded Context if active sources are selected (NotebookLM zero-hallucination mode)
      const activeSources = sources.filter((s) => selectedSourceIds.includes(s.id));
      let effectiveSystemPrompt = systemPrompt;

      // Note Digitizer Directive: Ensure vision models output actual structured notes instead of third-person descriptions
      if (hasImages) {
        const digitizerDirective = `[NOTEBOOKLM DIGITAL NOTE CONVERTER DIRECTIVE]
You are an expert Note Digitizer & Technical Synthesizer (like Google NotebookLM).
The user has attached an image of handwritten notes or a document.

CRITICAL NON-NEGOTIABLE RULES:
1. ZERO THIRD-PERSON COMMENTARY: DO NOT write an essay or meta-commentary ABOUT the image. NEVER say "The provided image outlines...", "This image shows...", "The author's handwriting...", "It is dated and authored by...", etc.
2. WRITE THE DIGITAL NOTE DIRECTLY: Output clean, comprehensive, professional Markdown formatted notes:
   - # [Main Topic / Subject Title from the notes]
   - ## 📌 Overview & Core Concepts
   - ## 📐 Architecture / Flow Diagram (reconstruct any diagrams, circles, boxes, and arrows from the image as clear ASCII or text flow e.g. [Provider] ---> [Registry] ---> [Consumer])
   - ## 📖 Detailed Notes & Concept Breakdown (transcribe, organize, and thoroughly explain all terms, roles, definitions, and points shown in the handwriting)
   - ## 💡 Key Takeaways & Exam Points
3. Ensure every handwritten label, bullet, and relationship is accurately transcribed and clearly formatted.`;

        effectiveSystemPrompt = effectiveSystemPrompt
          ? `${digitizerDirective}\n\n${effectiveSystemPrompt}`
          : digitizerDirective;
      }

      if (activeSources.length > 0) {
        const sourcesText = activeSources
          .map(
            (s, idx) =>
              `[SOURCE ${idx + 1}]: "${s.title}"\n${s.content}\n[END SOURCE ${idx + 1}]`
          )
          .join("\n\n");

        const groundingDirective = `[NOTEBOOKLM GROUNDING DIRECTIVE]
The user has provided ${activeSources.length} verified notebook source notes below:

${sourcesText}

CRITICAL ANTI-HALLUCINATION RULES:
1. Ground your answers strictly in the notebook sources provided above. Do NOT assume, extrapolate, or invent facts outside them.
2. If any fact or answer cannot be directly determined from the sources, explicitly state: "This information is not available in the provided notes."
3. Cite the exact source for each key point using bracketed citations [1], [2], etc., corresponding to the source numbers above.`;

        effectiveSystemPrompt = effectiveSystemPrompt
          ? `${effectiveSystemPrompt}\n\n${groundingDirective}`
          : groundingDirective;
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: effectiveModel,
          messages: historyPayload,
          systemPrompt: effectiveSystemPrompt,
          temperature: activeSources.length > 0 ? Math.min(temperature, 0.4) : temperature,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errMsg = errorData.error
          ? (errorData.details ? `${errorData.error} (${errorData.details})` : errorData.error)
          : errorData.details || `Server responded with ${res.status}`;
        throw new Error(errMsg);
      }

      if (!res.body) {
        throw new Error("No readable stream received from API");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);

            if (data.message?.content) {
              fullResponse += data.message.content;
              updateLastMessage(fullResponse);
            }

            if (data.done) {
              // Extract Ollama precision metrics
              if (data.eval_count && data.eval_duration) {
                calculatedTokPerSec =
                  data.eval_count / (data.eval_duration / 1e9);
              }
              if (data.total_duration) {
                calculatedDurationMs = Math.round(data.total_duration / 1e6);
              } else {
                calculatedDurationMs = Math.round(performance.now() - startTime);
              }

              setTelemetry(calculatedTokPerSec, calculatedDurationMs);
              updateLastMessage(fullResponse, {
                tokensPerSec: calculatedTokPerSec,
                durationMs: calculatedDurationMs,
              });
            }
          } catch {
            // Buffer parsing
          }
        }
      }

      // If finished and no telemetry yet, fallback to timer
      if (calculatedDurationMs === 0) {
        calculatedDurationMs = Math.round(performance.now() - startTime);
        setTelemetry(null, calculatedDurationMs);
      }

      // 3. Persist run to SQLite via /api/history
      try {
        await fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: effectiveModel,
            system_prompt: systemPrompt || null,
            user_prompt: promptToSend,
            response: fullResponse,
            temperature,
            tokens_per_sec: calculatedTokPerSec,
            duration_ms: calculatedDurationMs,
          }),
        });
        fetchHistory();
      } catch (saveErr) {
        console.error("Failed to auto-save run to SQLite:", saveErr);
      }
    } catch (err: any) {
      if (err.name === "AbortError") {
        updateLastMessage(`${fullResponse}\n\n*[Generation stopped by user]*`);
      } else {
        const errMsg = err.message || "Unknown error communicating with Ollama.";
        let resolutionTips = `1. Ensure Ollama is running: run \`ollama serve\` in PowerShell (or launch Ollama from Windows Start menu).\n2. Ensure the model is downloaded: \`ollama run minicpm-v:latest\` or \`ollama run llama3.2:3b\`\n3. Click **Reconnect** in the top bar to resume.`;
        if (errMsg.toLowerCase().includes("multimodal")) {
          resolutionTips = `**Root Cause:** The model \`${model}\` is a text-only language model and does not accept image attachments.\n\n**Quick Fix:**\n• Switch to **\`minicpm-v:latest\`** (Vision HD) or **\`moondream:latest\`** in the model dropdown to analyze images, resumes, and handwritten notes.\n• Use **\`llama3.2:3b\`** for fast chat, writing, timetables, and structuring text notes.`;
        }
        updateLastMessage(
          `**Ollama Notice:**\n\n\`\`\`text\n${errMsg}\n\`\`\`\n\n### How to resolve:\n${resolutionTips}`
        );
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#ffffff] text-[#14213d]">
      {/* Unified Sidebar (Contains both Studio Inspector & Experiment History Log) */}
      <UnifiedSidebar
        onRefreshModels={fetchModels}
        onRefreshHistory={fetchHistory}
        onClearHistory={handleClearHistory}
        onDeleteRun={handleDeleteRun}
        isRefreshingModels={isRefreshingModels}
        onTriggerStudioAction={(prompt) => handleSendPrompt(prompt)}
        onOpenSourceModal={handleOpenSourceModal}
        onDeleteSource={handleDeleteSource}
      />

      {/* Center Execution Stage */}
      <section className="relative flex flex-1 flex-col overflow-hidden bg-[#ffffff]">
        {/* Minimal Gemini Top Bar */}
        <div className="flex h-12 shrink-0 items-center justify-between px-4 sm:px-6 border-b border-[#e5e5e5]/50">
          <div className="flex items-center gap-3">
            {!sidebarOpen && (
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleSidebar}
                  type="button"
                  title="Open sidebar"
                  className="flex size-8 items-center justify-center rounded-lg text-[#14213d] hover:bg-[#e5e5e5]/80 active:bg-[#e5e5e5] transition-colors cursor-pointer"
                >
                  <PanelLeft className="size-4" />
                </button>
                <div
                  onClick={toggleSidebar}
                  className="flex items-center gap-2 cursor-pointer group"
                  title="Open sidebar"
                >
                  <div className="flex size-6 items-center justify-center overflow-hidden rounded-md bg-[#14213d] ring-1 ring-[#2a3754] transition-transform group-hover:scale-105">
                    <img
                      src="/logo.png"
                      alt="Swaraj Logo"
                      className="size-full object-cover"
                    />
                  </div>
                  <span className="text-[15px] font-semibold tracking-tight text-[#000000]">
                    Swaraj
                  </span>
                </div>
              </div>
            )}
            {/* Custom Gemini-Style Model Selector */}
            <ModelSelector
              variant="topbar"
              model={model}
              availableModels={availableModels}
              onSelect={setModel}
              onRefresh={fetchModels}
              isRefreshing={isRefreshingModels}
            />
          </div>

          {/* Right Top Bar: NotebookLM Grounding Status & Add Note */}
          <div className="flex items-center gap-2">
            {sources.length > 0 && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex items-center gap-1.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#14213d] hover:bg-[#e5e5e5]/50 transition-colors cursor-pointer shadow-2xs"
                title="View active notebook sources in sidebar"
              >
                <Layers className="size-3.5 text-[#fca311]" />
                <span className="hidden sm:inline">Grounding:</span>
                <span className="font-mono text-[#000000]">
                  {selectedSourceIds.length}/{sources.length} Notes
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleOpenSourceModal(null)}
              className="flex items-center gap-1.5 rounded-full bg-[#14213d] px-3 py-1 text-xs font-bold text-white hover:bg-black transition-colors cursor-pointer shadow-xs"
              title="Add a handwritten or typed note to your notebook"
            >
              <Plus className="size-3.5 text-[#fca311]" />
              <span className="hidden sm:inline">Add Note</span>
            </button>
          </div>
        </div>

        {/* Scrollable Message Stream */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 md:px-12 lg:px-20">
            <div className="mx-auto max-w-4xl space-y-4">
              {messages.length === 0 ? (
                <EmptyState onSelectPrompt={(prompt) => handleSendPrompt(prompt)} />
              ) : (
                messages.map((msg, index) => {
                  const isLastAssistant =
                    index === messages.length - 1 && msg.role === "assistant";
                  return (
                    <MessageItem
                      key={msg.id}
                      message={msg}
                      isStreaming={isLastAssistant && isGenerating}
                      onRerun={(p) => handleSendPrompt(p)}
                      onSaveAsSource={async (title, content) => {
                        try {
                          const res = await fetch("/api/sources", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              title,
                              content,
                              source_type: "handwritten",
                            }),
                          });
                          if (res.ok) {
                            const newSource = await res.json();
                            addSourceState(newSource);
                          }
                        } catch (err) {
                          console.error("Failed to save as notebook source:", err);
                        }
                      }}
                      onStructureWithLlama={(content) => {
                        // Switch model to llama3.2:3b and synthesize structured digital notes
                        setModel("llama3.2:3b");
                        handleSendPrompt(
                          `Transform the following notes into clean, executive-ready digital study notes in Markdown:\n\n` +
                          `REQUIREMENTS:\n` +
                          `1. # [Main Subject Title]\n` +
                          `2. ## 📌 Executive Summary\n` +
                          `3. ## 📐 Architecture Flow Diagram (render in clean ASCII diagram e.g. [Provider] -> [Registry] -> [Consumer])\n` +
                          `4. ## 📖 Detailed Concepts, Roles & Definitions\n` +
                          `5. ## 💡 Key Study Takeaways\n\n` +
                          `NOTES TO STRUCTURE:\n${content}`
                        );
                      }}
                    />
                  );
                })
              )}
              {messages.length > 0 && <div ref={messagesEndRef} className="h-6" />}
            </div>
          </div>

          {/* NotebookLM Studio Quick Tools */}
          <NotebookStudioToolbar
            onTriggerStudioAction={(prompt) => handleSendPrompt(prompt)}
            selectedSourcesCount={selectedSourceIds.length}
            totalSourcesCount={sources.length}
            onOpenSourcesDrawer={() => setSidebarOpen(true)}
          />

          {/* Floating Command Bar Dock */}
          <FloatingComposer
            inputPrompt={inputPrompt}
            setInputPrompt={setInputPrompt}
            onSubmit={(images) => handleSendPrompt(undefined, images)}
            onStop={handleStop}
          />
        </section>

      {/* Source Modal for Viewing, Adding, and Transcribing Notes */}
      <SourceModal
        isOpen={isSourceModalOpen}
        onClose={() => setIsSourceModalOpen(false)}
        sourceToEdit={sourceToEdit}
        onSourceSaved={handleSourceSaved}
        onSourceDeleted={handleDeleteSource}
      />
    </div>
  );
}
