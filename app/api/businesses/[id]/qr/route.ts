import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { auth } from "@/auth";
import { connectDB } from "@/lib/db/mongoose";
import Business from "@/lib/db/models/Business";
import User from "@/lib/db/models/User";
import { publicOrigin } from "@/lib/validation/urls";
import { qrcodegen } from "@/lib/vendor/qrcodegen";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const session = await auth();
    const ownerId = session?.user?.id;
    if (!ownerId || !mongoose.isObjectIdOrHexString(ownerId))
      return NextResponse.json({ error: "Access denied." }, { status: 401 });
    if (!mongoose.isObjectIdOrHexString(id))
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    await connectDB();
    const owner = await User.exists({ _id: ownerId, role: "business", isActive: true });
    if (!owner) return NextResponse.json({ error: "Access denied." }, { status: 403 });
    const business = await Business.findOne({ _id: id, ownerId, isActive: true }).select("slug").lean();
    if (!business) return NextResponse.json({ error: "Not found." }, { status: 404 });
    const origin = publicOrigin();
    if (!origin) return NextResponse.json({ error: "Public app URL is not configured." }, { status: 503 });
    const qr = qrcodegen.QrCode.encodeText(origin + "/r/" + business.slug, qrcodegen.QrCode.Ecc.MEDIUM);
    const border = 4;
    const size = qr.size + border * 2;
    const paths: string[] = [];
    for (let y = 0; y < qr.size; y++)
      for (let x = 0; x < qr.size; x++)
        if (qr.getModule(x, y)) paths.push("M" + (x + border) + " " + (y + border) + "h1v1h-1z");
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" width="512" height="512" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path fill="black" d="' + paths.join("") + '"/></svg>';
    return new Response(svg, { headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="reviewai-' + business.slug + '.svg"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return NextResponse.json({ error: "Unable to generate QR code." }, { status: 500 });
  }
}
