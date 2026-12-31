"use client";

import { useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode } from "lucide-react";

export default function BusinessQRCode({ slug }: { slug: string }) {
  const [reviewUrl, setReviewUrl] = useState("");
  const svgRef = useRef<SVGSVGElement>(null);

  function downloadQR() {
    if (!svgRef.current) return;
    const svg = new XMLSerializer().serializeToString(svgRef.current);
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug}-qr.svg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={Boolean(reviewUrl)}
        onClick={() =>
          setReviewUrl(reviewUrl ? "" : `${window.location.origin}/r/${slug}`)
        }
        className="flex flex-col items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-600/10 p-4 text-indigo-400 transition hover:bg-indigo-600/20"
      >
        <QrCode size={21} />
        <span className="text-xs font-medium">QR Code</span>
      </button>

      {reviewUrl && (
        <div className="col-span-2 order-last space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4 text-center">
          <QRCodeSVG
            ref={svgRef}
            value={reviewUrl}
            size={256}
            marginSize={4}
            level="M"
            className="mx-auto h-auto max-w-full"
            title="Customer review QR code"
          />
          <p className="break-all text-xs text-slate-400">{reviewUrl}</p>
          {(reviewUrl.startsWith("http://localhost:") || reviewUrl.startsWith("http://127.0.0.1:")) && (
            <p className="text-xs text-amber-400">Local QR codes only work on this computer. Use your public app URL for customer phones.</p>
          )}
          <button
            type="button"
            onClick={downloadQR}
            className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold hover:bg-indigo-500"
          >
            Download QR Code (SVG)
          </button>
        </div>
      )}
    </>
  );
}
