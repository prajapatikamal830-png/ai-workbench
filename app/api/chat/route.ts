import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      model = "gemma2:2b",
      messages = [],
      systemPrompt = "",
      temperature = 0.7,
    } = body;

    // Deep copy messages
    const formattedMessages = messages.map((m: { role: string; content: string }) => ({
      role: m.role,
      content: m.content,
    }));

    // Gemma 2 Compatibility: prepend system instructions to the first user message
    if (systemPrompt && typeof systemPrompt === "string" && systemPrompt.trim().length > 0) {
      const firstUserIndex = formattedMessages.findIndex((m: { role: string }) => m.role === "user");
      const instructionPrefix = `[System Instructions: ${systemPrompt.trim()}]\n\n`;
      if (firstUserIndex !== -1) {
        formattedMessages[firstUserIndex].content = `${instructionPrefix}${formattedMessages[firstUserIndex].content}`;
      } else {
        formattedMessages.unshift({
          role: "user",
          content: instructionPrefix,
        });
      }
    }

    const ollamaResponse = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: formattedMessages,
        stream: true,
        options: {
          temperature: typeof temperature === "number" ? temperature : 0.7,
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
