// Accept only official HTTPS channel and profile links.
export function socialLink(value: string | undefined, platform: "whatsapp" | "instagram") {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || url.username || url.password || url.port) return undefined;
    if (platform === "whatsapp") {
      if (!["whatsapp.com", "www.whatsapp.com"].includes(url.hostname) || !/^\/channel\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) return undefined;
    } else {
      if (!["instagram.com", "www.instagram.com"].includes(url.hostname) || !/^\/[a-zA-Z0-9._]+\/?$/.test(url.pathname)) return undefined;
    }
    return url.origin + url.pathname;
  } catch {
    return undefined;
  }
}
