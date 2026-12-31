export function isWebsiteUrl(value: string): boolean {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

export function isGoogleReviewUrl(value: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return false;
    return (url.hostname === "g.page" && /^\/(?:r\/)?[A-Za-z0-9_-]+\/review\/?$/.test(url.pathname))
      || (url.hostname === "search.google.com" && url.pathname === "/local/writereview"
        && Boolean(url.searchParams.get("placeid")));
  } catch { return false; }
}

export function publicOrigin(): string | null {
  const configured = process.env.APP_URL;
  if (!configured) return process.env.NODE_ENV === "development" ? "http://localhost:3000" : null;
  try {
    const url = new URL(configured);
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null;
    if (url.protocol !== "https:" && !(process.env.NODE_ENV === "development" && url.protocol === "http:")) return null;
    return url.origin;
  } catch { return null; }
}
