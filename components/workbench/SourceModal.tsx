"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Save,
  Trash2,
  Loader2,
  Check,
  Upload,
  FileDown,
} from "lucide-react";
import { useWorkbenchStore } from "@/lib/store";
import { NotebookSource } from "@/lib/db";
import { exportMarkdownToPdf } from "@/lib/pdf";
import { isVisionModel } from "@/components/workbench/ModelSelector";

interface SourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceToEdit?: NotebookSource | null;
  onSourceSaved: (source: NotebookSource) => void;
  onSourceDeleted?: (id: number) => void;
}

export function SourceModal({
  isOpen,
  onClose,
  sourceToEdit,
  onSourceSaved,
  onSourceDeleted,
}: SourceModalProps) {
  const { model, availableModels } = useWorkbenchStore();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sourceType, setSourceType] = useState<"note" | "handwritten" | "document">("note");
  const [imageData, setImageData] = useState<string | null>(null);

  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sourceToEdit) {
      setTitle(sourceToEdit.title);
      setContent(sourceToEdit.content);
      setSourceType(sourceToEdit.source_type);
      setImageData(sourceToEdit.image_data || null);
    } else {
      setTitle("New Note");
      setContent("");
      setSourceType("note");
      setImageData(null);
    }
  }, [sourceToEdit, isOpen]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setImageData(reader.result);
          setSourceType("handwritten");
          if (!title || title === "New Note") {
            setTitle(file.name.replace(/\.[^/.]+$/, "") || `Handwritten Note - ${new Date().toLocaleDateString()}`);
          }
        }
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setContent(reader.result);
          setSourceType("document");
          if (!title || title === "New Note") {
            setTitle(file.name.replace(/\.[^/.]+$/, "") || "Uploaded Document");
          }
        }
      };
      reader.readAsText(file);
    }
    e.target.value = "";
  };

  const handleTranscribeWithAI = async () => {
    if (!imageData) return;
    setIsTranscribing(true);

    try {
      const visionModel =
        availableModels.find((m) => m.toLowerCase().includes("minicpm")) ||
        availableModels.find((m) => isVisionModel(m)) ||
        (isVisionModel(model) ? model : "minicpm-v:latest");

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: visionModel,
          messages: [
            {
              role: "user",
              content:
                "Transcribe all handwritten text, notes, and diagrams from this image verbatim. Organize with clean markdown headers and bullet points. If any word is completely illegible, write [unclear].",
              images: [imageData],
            },
          ],
          temperature: 0.1,
        }),
      });

      if (!res.ok) throw new Error("Transcription request failed");
      if (!res.body) throw new Error("No response stream");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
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
              fullText += data.message.content;
              setContent(fullText);
            }
          } catch {}
        }
      }
    } catch (err) {
      alert("Failed to transcribe image with local vision model: " + String(err));
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alert("Please provide a title for the source.");
      return;
    }

    setIsSaving(true);
    try {
      if (sourceToEdit) {
        // Update
        const res = await fetch("/api/sources", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: sourceToEdit.id,
            title: title.trim(),
            content: content.trim(),
          }),
        });
        if (!res.ok) throw new Error("Update failed");
        onSourceSaved({
          ...sourceToEdit,
          title: title.trim(),
          content: content.trim(),
        });
      } else {
        // Create
        const res = await fetch("/api/sources", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            content: content.trim(),
            source_type: sourceType,
            image_data: imageData,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Save failed");
        onSourceSaved({
          id: data.id,
          title: title.trim(),
          content: content.trim(),
          source_type: sourceType,
          image_data: imageData,
          created_at: new Date().toISOString(),
        });
      }
      onClose();
    } catch (err) {
      alert("Failed to save source: " + String(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-2xl border border-[#1e2840] bg-[#131929] text-white shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1e2840] px-5 py-3.5 bg-[#161e32]">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-[#fca311]/20 text-[#fca311]">
              {sourceType === "handwritten" ? (
                <ImageIcon className="size-4" />
              ) : (
                <FileText className="size-4" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-sans">
                {sourceToEdit ? "Edit Notebook Source" : "Add Notebook Source"}
              </h3>
              <p className="text-[11px] text-[#8a96b2]">
                Used for NotebookLM zero-hallucination grounded context
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="rounded-lg p-1.5 text-[#8a96b2] hover:bg-[#1e2840] hover:text-white transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Title input */}
          <div>
            <label className="block text-xs font-semibold text-[#8a96b2] uppercase tracking-wider mb-1.5">
              Source Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 4 Thermodynamics Notes, Oct 30 Brainstorm..."
              className="w-full rounded-xl border border-[#1e2840] bg-[#0c101b] px-3.5 py-2 text-sm text-white placeholder:text-[#8a96b2]/40 outline-none focus:border-[#fca311] focus:ring-1 focus:ring-[#fca311] transition-all font-sans"
            />
          </div>

          {/* Photo / Handwritten Note Uploader */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#8a96b2] uppercase tracking-wider">
                Handwritten Note Image (Optional)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.txt,.md,.json,.csv"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-[#1e2840] bg-[#161e32] px-2.5 py-1 text-xs font-semibold text-[#fca311] hover:bg-[#1e2840] transition-colors cursor-pointer"
              >
                <Upload className="size-3.5" />
                <span>Upload Document / Photo</span>
              </button>
            </div>

            {imageData && (
              <div className="relative rounded-xl border border-[#1e2840] bg-[#0c101b] p-2 flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageData}
                  alt="Handwritten source preview"
                  className="size-20 rounded-lg object-cover border border-[#1e2840]"
                />
                <div className="flex-1">
                  <span className="text-xs font-semibold text-white block">
                    Handwritten Image Attached
                  </span>
                  <span className="text-[11px] text-[#8a96b2] block mb-2">
                    Use your local vision model ({model}) to extract the notes
                  </span>
                  <button
                    type="button"
                    onClick={handleTranscribeWithAI}
                    disabled={isTranscribing}
                    className="flex items-center gap-1.5 rounded-lg bg-[#fca311] px-3 py-1 font-mono text-xs font-bold text-black hover:bg-[#e5940f] transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isTranscribing ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5" />
                    )}
                    <span>
                      {isTranscribing
                        ? "Transcribing with AI..."
                        : "AI Transcribe Handwriting"}
                    </span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImageData(null);
                    setSourceType("note");
                  }}
                  className="rounded-lg p-1.5 text-[#8a96b2] hover:bg-[#1e2840] hover:text-red-400 transition-colors"
                  title="Remove image"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            )}
          </div>

          {/* Content Textarea */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-[#8a96b2] uppercase tracking-wider">
                Source Content (Text / Notes)
              </label>
              <span className="text-[10px] font-mono text-[#8a96b2]">
                {content.length} characters
              </span>
            </div>
            <textarea
              rows={9}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste or type notes here, or click 'AI Transcribe Handwriting' above to read from your photo..."
              className="w-full resize-y rounded-xl border border-[#1e2840] bg-[#0c101b] p-3 font-mono text-xs text-white placeholder:text-[#8a96b2]/40 outline-none focus:border-[#fca311] focus:ring-1 focus:ring-[#fca311] transition-all leading-relaxed"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#1e2840] px-5 py-3 bg-[#161e32]">
          {sourceToEdit && onSourceDeleted ? (
            <button
              type="button"
              onClick={() => {
                if (confirm("Delete this source from your notebook?")) {
                  onSourceDeleted(sourceToEdit.id);
                  onClose();
                }
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
            >
              <Trash2 className="size-3.5" />
              <span>Delete Source</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {content.trim().length > 0 && (
              <button
                type="button"
                onClick={() =>
                  exportMarkdownToPdf({
                    title: title || "Handwritten Notes Document",
                    markdown: content,
                    modelName: model,
                  })
                }
                className="flex items-center gap-1.5 rounded-xl border border-[#1e2840] bg-[#161e32] px-3 py-1.5 text-xs font-semibold text-[#fca311] hover:bg-[#1e2840] transition-colors cursor-pointer"
                title="Download notes as PDF"
              >
                <FileDown className="size-3.5" />
                <span>Export PDF</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#1e2840] px-4 py-1.5 text-xs font-semibold text-[#8a96b2] hover:bg-[#1e2840] hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving || !title.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-[#fca311] px-4 py-1.5 font-mono text-xs font-bold text-black shadow-xs hover:bg-[#e5940f] transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              <span>{isSaving ? "Saving..." : "Save to Notebook"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

