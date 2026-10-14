"use client";

import React, { useState, useEffect, useRef } from "react";
import { PanelLeft, ChevronDown } from "lucide-react";
import { UnifiedSidebar } from "@/components/workbench/UnifiedSidebar";
import { EmptyState } from "@/components/workbench/EmptyState";
import { MessageItem } from "@/components/workbench/MessageItem";
import { FloatingComposer } from "@/components/workbench/FloatingComposer";
import { useWorkbenchStore, ChatMessage } from "@/lib/store";

export default function WorkbenchPage() {
  const {
    model,
    systemPrompt,
    temperature,
    messages,
    addMessage,
    updateLastMessage,
    isGenerating,
    setIsGenerating,
    setTelemetry,
    setAvailableModels,
    setIsOnline,
    setHistoryRuns,
    setIsLoadingHistory,
    sidebarOpen,
    toggleSidebar,
  } = useWorkbenchStore();

  const [inputPrompt, setInputPrompt] = useState("");
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);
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
  }, []);

  const fetchModels = async () => {
    setIsRefreshingModels(true);
    try {
      const res = await fetch("/api/models");
      const data = await res.json();
      setIsOnline(Boolean(data.online));
      if (Array.isArray(data.models) && data.models.length > 0) {
        setAvailableModels(data.models);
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

  const handleSendPrompt = async (overridePrompt?: string) => {
    const promptToSend = (overridePrompt ?? inputPrompt).trim();
    if (!promptToSend || isGenerating) return;

    setInputPrompt("");

    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    // 1. Add User Message
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: promptToSend,
      timestamp,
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
      // Build history of messages including the new one
      const historyPayload = [
        ...messages.map((m) => ({ role: m.role, content: m.content })),
        { role: "user", content: promptToSend },
      ];

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: historyPayload,
          systemPrompt,
          temperature,
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.details || errorData.error || `Server responded with ${res.status}`
        );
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
            model,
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
        updateLastMessage(
          `**Error encountered while communicating with local Ollama server:**\n\n\`\`\`text\n${errMsg}\n\`\`\`\n\n*Please verify that Ollama is active on \`http://127.0.0.1:11434\`.*`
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
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#000000]">
              <span>{model}</span>
              <ChevronDown className="size-3.5 text-[#14213d]/60" />
            </div>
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
                    />
                  );
                })
              )}
              {messages.length > 0 && <div ref={messagesEndRef} className="h-6" />}
            </div>
          </div>

          {/* Floating Command Bar Dock */}
          <FloatingComposer
            inputPrompt={inputPrompt}
            setInputPrompt={setInputPrompt}
            onSubmit={() => handleSendPrompt()}
            onStop={handleStop}
          />
        </section>
    </div>
  );
}
