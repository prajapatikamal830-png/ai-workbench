export const RECOMMENDED_MODELS = [
  "llama3.2:3b",
  "minicpm-v:latest",
  "moondream:latest",
  "gemma2:2b",
] as const;

export function getOllamaBaseUrl(): string {
  const raw = process.env.OLLAMA_HOST?.trim() || "http://127.0.0.1:11434";
  const withScheme =
    raw.startsWith("http://") || raw.startsWith("https://")
      ? raw
      : `http://${raw}`;
  return withScheme.replace(/\/+$/, "");
}

export function getOllamaDisplayEndpoint(baseUrl = getOllamaBaseUrl()): string {
  return baseUrl.replace(/^https?:\/\//, "");
}

export function isVisionModel(modelName: string): boolean {
  const lower = modelName.toLowerCase();
  return (
    lower.includes("minicpm") ||
    lower.includes("moondream") ||
    lower.includes("llava") ||
    lower.includes("vision") ||
    lower.includes("vl")
  );
}
