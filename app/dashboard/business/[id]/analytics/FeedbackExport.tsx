"use client";

type Row = { date: string; rating: number; tags: string[]; comment: string };

export default function FeedbackExport({ rows }: { rows: Row[] }) {
  function download() {
    // Protect spreadsheet users from formula injection, including leading whitespace.
    const cell = (value: string | number) => {
      const text = String(value);
      const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const csv = [["Date (UTC)", "Rating", "Experience options", "Comment"], ...rows.map(r => [r.date, r.rating, r.tags.join("; "), r.comment])]
      .map(row => row.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "reviewai-feedback.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <button type="button" onClick={download} disabled={!rows.length}
    className="rounded-xl border border-indigo-500/40 px-4 py-2 text-sm text-indigo-300 disabled:opacity-50">Export displayed feedback (CSV)</button>;
}
