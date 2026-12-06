import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

interface RouteProps {
  params: Promise<{ id: string }>;
}

/**
 * Serve an uploaded campaign image. Public on purpose: Instagram downloads the
 * file from this URL when it delivers the DM. Ids are unguessable cuids.
 * The URL may end in an extension (".jpg") so link previews recognise it.
 */
export async function GET(_request: NextRequest, { params }: RouteProps) {
  const { id: raw } = await params;
  const id = raw.replace(/\.(jpe?g|png|gif)$/i, "");

  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { mimeType: true, data: true },
  });
  if (!asset) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(asset.data), {
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(asset.data.length),
      // Content never changes for an id.
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
