import { NextResponse } from "next/server";

export async function GET() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch("http://127.0.0.1:11434/api/tags", {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Ollama responded with status: ${res.status}`);
    }

    const data = await res.json();
    const defaultModels = ["llama3.2:3b", "minicpm-v:latest", "moondream:latest", "gemma2:2b"];
    const models = Array.isArray(data?.models)
      ? data.models.map((m: { name?: string; model?: string }) => m.name || m.model || "moondream:latest")
      : defaultModels;

    return NextResponse.json({
      online: true,
      models: models.length > 0 ? models : defaultModels,
      details: data?.models || [],
    });
  } catch (error) {
    return NextResponse.json({
      online: false,
      models: ["llama3.2:3b", "minicpm-v:latest", "moondream:latest", "gemma2:2b"],
      error: error instanceof Error ? error.message : "Unable to connect to Ollama",
    });
  }
}
