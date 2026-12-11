import { NextRequest, NextResponse } from "next/server";
import { getOllamaBaseUrl } from "@/lib/ollama";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";

    if (!name || /\s/.test(name)) {
      return NextResponse.json(
        { error: "Enter a valid Ollama model tag (e.g. llama3.2:3b or qwen2.5:7b)." },
        { status: 400 }
      );
    }

    const baseUrl = getOllamaBaseUrl();
    const ollamaRes = await fetch(`${baseUrl}/api/pull`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, stream: true }),
    });

    if (!ollamaRes.ok) {
      const details = await ollamaRes.text();
      return NextResponse.json(
        { error: `Ollama pull failed: ${ollamaRes.statusText}`, details },
        { status: ollamaRes.status }
      );
    }

    if (!ollamaRes.body) {
      return NextResponse.json(
        { error: "No progress stream received from Ollama." },
        { status: 500 }
      );
    }

    return new Response(ollamaRes.body, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: `Cannot reach local Ollama (${getOllamaBaseUrl()}). Make sure Ollama is running.`,
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 502 }
    );
  }
}
