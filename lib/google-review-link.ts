export function googleReviewLink(value: string | undefined): string | undefined {
  const reviewUrl = URL.canParse(value || "")
    ? new URL(value!)
    : null;
  return
    reviewUrl &&
    reviewUrl.protocol === "https:" &&
    !reviewUrl.username && !reviewUrl.password && !reviewUrl.port &&
    ((reviewUrl.hostname === "g.page" && reviewUrl.pathname.endsWith("/review")) ||
      (reviewUrl.hostname === "search.google.com" &&
        reviewUrl.pathname === "/local/writereview" &&
        reviewUrl.searchParams.get("placeid")))
      ? reviewUrl.href : undefined;

}
