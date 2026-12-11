import { NextResponse } from "next/server";
import {
  RECOMMENDED_MODELS,
  getOllamaBaseUrl,
  getOllamaDisplayEndpoint,
} from "@/lib/ollama";

export async function GET() {
  const baseUrl = getOllamaBaseUrl();
  const endpoint = getOllamaDisplayEndpoint(baseUrl);
  const recommended = [...RECOMMENDED_MODELS];

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);

    const res = await fetch(`${baseUrl}/api/tags`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Ollama responded with status: ${res.status}`);
    }

    const data = await res.json();
    const installedModels: string[] = Array.isArray(data?.models)
      ? data.models
          .map((m: { name?: string; model?: string }) => m.name || m.model)
          .filter((name: string | undefined): name is string => Boolean(name))
      : [];

    return NextResponse.json({
      online: true,
      endpoint,
      installedModels,
      recommendedModels: recommended,
      models: installedModels.length > 0 ? installedModels : recommended,
      details: data?.models || [],
    });
  } catch (error) {
    return NextResponse.json({
      online: false,
      endpoint,
      installedModels: [],
      recommendedModels: recommended,
      models: recommended,
      error: error instanceof Error ? error.message : "Unable to connect to Ollama",
    });
  }
}
