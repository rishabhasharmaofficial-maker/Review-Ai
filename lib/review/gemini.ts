type GeminiResult = { kind: "ok"; review: string } | { kind: "transient" | "rejected" | "invalid" };

export async function generateGemini(key: string, systemPrompt: string, userPrompt: string, onUsage: (input: number, output: number) => Promise<void>): Promise<GeminiResult> {
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) return { kind: "invalid" };
  let response: Response;
  try {
    response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { maxOutputTokens: 512 },
      }),
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });
  } catch { return { kind: "transient" }; }
  if (!response.ok) {
    // Invalid requests, authentication failures and content blocks do not trigger fallback.
    return { kind: response.status === 408 || response.status === 429 || response.status >= 500 ? "transient" : "invalid" };
  }
  const data = await response.json().catch(() => null);
  if (!data) return { kind: "invalid" };
  const input = data?.usageMetadata?.promptTokenCount;
  const total = data?.usageMetadata?.totalTokenCount;
  if (typeof total === "number" && typeof input === "number") await onUsage(input, total - input);
  if (data?.promptFeedback?.blockReason) return { kind: "rejected" };
  const candidate = data?.candidates?.[0];
  if (!candidate) return { kind: "invalid" };
  if (candidate.finishReason === "MAX_TOKENS") return { kind: "invalid" };
  if (candidate.finishReason !== "STOP") return { kind: "rejected" };
  const parts = candidate.content?.parts;
  if (!Array.isArray(parts)) return { kind: "invalid" };
  const review = parts.filter((part: { thought?: boolean; text?: unknown }) => !part.thought && typeof part.text === "string")
    .map((part: { text: string }) => part.text).join("").trim();
  return review && review.length <= 1500 ? { kind: "ok", review } : { kind: "invalid" };
}

