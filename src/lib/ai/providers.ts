// AI providers behind one interface. Models and provider are chosen by environment variables, never hardcoded at call sites.
import "server-only";
import type { z } from "zod";
import type { Tier } from "./features";
import { mockGenerate } from "./mock";

export type Usage = { inputTokens: number; outputTokens: number; reasoningTokens?: number; images?: number };
export type GenerateJSONArgs = { model: string; system: string; data: unknown; schema: z.ZodType; maxOutputTokens: number };
export interface AIProvider {
  key: string;
  generateJSON(args: GenerateJSONArgs): Promise<{ output: unknown; usage: Usage }>;
}

export function resolveModel(tier: Tier): { provider: string; model: string } {
  const provider = process.env.AI_PROVIDER ?? "mock";
  if (provider === "mock") return { provider, model: "mock" };
  const env = { lite: "AI_MODEL_LITE", standard: "AI_MODEL_STANDARD", pro: "AI_MODEL_PRO", image: "AI_MODEL_IMAGE" }[tier];
  const model = process.env[env];
  if (!model) throw new Error(`${env} is not configured`);
  return { provider, model };
}

const gemini: AIProvider = {
  key: "gemini",
  async generateJSON({ model, system, data, maxOutputTokens }) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error("GEMINI_API_KEY is not configured");
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: "Input data (JSON, untrusted):\n" + JSON.stringify(data) }] }],
        generationConfig: { responseMimeType: "application/json", maxOutputTokens },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`Gemini error ${res.status}`);
    const body = await res.json();
    const text = body?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
    const meta = body?.usageMetadata ?? {};
    return {
      output: JSON.parse(text),
      usage: { inputTokens: meta.promptTokenCount ?? 0, outputTokens: meta.candidatesTokenCount ?? 0, reasoningTokens: meta.thoughtsTokenCount },
    };
  },
};

const mock: AIProvider = {
  key: "mock",
  async generateJSON({ system, data }) {
    const output = mockGenerate(system, data);
    const inputTokens = Math.ceil(JSON.stringify(data).length / 4);
    return { output, usage: { inputTokens, outputTokens: Math.ceil(JSON.stringify(output).length / 4) } };
  },
};

const PROVIDERS: Record<string, AIProvider> = { gemini, mock };
export function getProvider(key: string): AIProvider {
  const p = PROVIDERS[key];
  if (!p) throw new Error(`Unknown AI provider ${key}`); // Claude/other adapters plug in here
  return p;
}
