import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";
import { getBaseUrl } from "@/lib/env";
import {
  canManageWorkspace,
  getCurrentWorkspaceContext,
} from "@/lib/workspace-access";

export const dynamic = "force-dynamic";

// Instagram accepts JPEG, PNG and GIF image attachments up to 8 MB. The builder
// resizes photos before upload, and Vercel caps request bodies at 4.5 MB, so
// 4 MB is the ceiling here.
const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/gif"]);

/** Upload one image for a campaign DM. Returns its public URL. */
export async function POST(request: NextRequest) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json(
      { success: false, error: "Only owners and admins can upload images" },
      { status: 403 }
    );
  }

  let file: File | null = null;
  try {
    const form = await request.formData();
    const value = form.get("file");
    file = value instanceof File ? value : null;
  } catch {
    file = null;
  }
  if (!file) {
    return NextResponse.json(
      { success: false, error: "No image received" },
      { status: 400 }
    );
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { success: false, error: "Use a JPG, PNG or GIF image" },
      { status: 400 }
    );
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { success: false, error: "Image must be under 4 MB" },
      { status: 400 }
    );
  }

  const data = Buffer.from(await file.arrayBuffer());
  const asset = await prisma.mediaAsset.create({
    data: {
      workspaceId: context.workspaceId,
      mimeType: file.type,
      size: data.length,
      data,
    },
    select: { id: true },
  });

  const extension = file.type === "image/png" ? "png" : file.type === "image/gif" ? "gif" : "jpg";
  return NextResponse.json({
    success: true,
    url: `${getBaseUrl()}/api/media/${asset.id}.${extension}`,
  });
}
