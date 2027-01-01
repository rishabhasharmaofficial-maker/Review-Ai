const MAX_JSON_BYTES = 32 * 1024;

export async function readJson(request: Request): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return null;
  if (request.headers.get("sec-fetch-site") === "cross-site") return null;
  const origin = request.headers.get("origin");
  const configuredOrigin = URL.canParse(process.env.AUTH_URL || "")
    ? new URL(process.env.AUTH_URL!).origin : undefined;
  if (origin && origin !== new URL(request.url).origin && origin !== configuredOrigin) return null;
  if (Number(request.headers.get("content-length")) > MAX_JSON_BYTES || !request.body) return null;

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_JSON_BYTES) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
