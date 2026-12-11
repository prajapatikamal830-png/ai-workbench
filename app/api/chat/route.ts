import { NextRequest, NextResponse } from "next/server";

function isVisionModel(modelName: string): boolean {
  const lower = modelName.toLowerCase();
  return (
    lower.includes("minicpm") ||
    lower.includes("moondream") ||
    lower.includes("llava") ||
    lower.includes("vision") ||
    lower.includes("vl")
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      model = "moondream:latest",
      messages = [],
      systemPrompt = "",
      temperature = 0.7,
    } = body;

    const hasIncomingImages = messages.some(
      (m: { images?: string[] }) => m.images && m.images.length > 0
    );
    let effectiveModel = model;
    let isVision = isVisionModel(effectiveModel);

    // If multimodal images are present, but the requested model is strictly text-only:
    // Auto-route to an installed vision model (minicpm-v or moondream) to prevent 400 Bad Request
    if (hasIncomingImages && !isVision) {
      try {
        const tagsRes = await fetch("http://127.0.0.1:11434/api/tags", {
          signal: AbortSignal.timeout(1500),
        });
        if (tagsRes.ok) {
          const tagsData = await tagsRes.json();
          const installedNames: string[] = (tagsData.models || []).map(
            (m: { name: string }) => m.name
          );
          const candidate =
            installedNames.find((n) => n.toLowerCase().includes("minicpm")) ||
            installedNames.find((n) => n.toLowerCase().includes("moondream")) ||
            installedNames.find((n) => isVisionModel(n));
          if (candidate) {
            effectiveModel = candidate;
            isVision = true;
          }
        }
      } catch {
        // Fallback silently if tags check times out
      }
    }

    // Filter and sanitize messages, removing any previous system messages from history
    const formattedMessages = messages
      .filter((m: { role: string; content?: string }) => m.role !== "system" && m.content && m.content.trim().length > 0)
      .map((m: { role: string; content: string; images?: string[] }) => ({
        role: m.role,
        content: m.content,
        // Only forward images if the target model supports multimodal data
        ...(isVision && m.images && m.images.length > 0
          ? {
              images: m.images.map((img) =>
                img.replace(/^data:image\/[a-zA-Z0-9.+]+;base64,/, "")
              ),
            }
          : {}),
      }));

    // Inject system prompt (Prepend for Moondream compatibility, native role for others)
    if (systemPrompt && typeof systemPrompt === "string" && systemPrompt.trim().length > 0) {
      const isMoondream = effectiveModel.toLowerCase().includes("moondream");
      if (isMoondream) {
        const firstUser = formattedMessages.find((m: { role: string }) => m.role === "user");
        if (firstUser) {
          firstUser.content = `[Instructions: ${systemPrompt.trim()}]\n\n${firstUser.content}`;
        } else {
          formattedMessages.unshift({
            role: "user",
            content: `[Instructions: ${systemPrompt.trim()}]`,
          });
        }
      } else {
        formattedMessages.unshift({
          role: "system",
          content: systemPrompt.trim(),
        });
      }
    }

    const ollamaResponse = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: effectiveModel,
        messages: formattedMessages,
        stream: true,
        options: {
          temperature: typeof temperature === "number" ? temperature : 0.7,
          num_ctx: 8192,
          num_predict: 2048,
        },
      }),
    });

    if (!ollamaResponse.ok) {
      const errorText = await ollamaResponse.text();
      return NextResponse.json(
        { error: `Ollama error: ${ollamaResponse.statusText}`, details: errorText },
        { status: ollamaResponse.status }
      );
    }

    if (!ollamaResponse.body) {
      return NextResponse.json(
        { error: "No response stream received from local Ollama" },
        { status: 500 }
      );
    }

    // Forward the ReadableStream directly to client as NDJSON
    return new Response(ollamaResponse.body, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to communicate with local Ollama server (http://127.0.0.1:11434)",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}
