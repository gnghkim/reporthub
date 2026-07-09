import { NextRequest, NextResponse } from "next/server";
import { hasReportAccess, isAdmin } from "@/lib/auth";
import { getReportBySlug } from "@/lib/db";
import { readReportFile } from "@/lib/storage";

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ slug: string }> },
) {
  const { slug } = await ctx.params;
  const report = getReportBySlug(slug);
  if (!report) return new NextResponse("Not Found", { status: 404 });

  if (report.is_public !== 1) {
    const allowed = (await hasReportAccess(report.id)) || (await isAdmin());
    if (!allowed) return new NextResponse("Unauthorized", { status: 401 });
  }

  const data = await readReportFile(report.filename);
  if (!data) return new NextResponse("Not Found", { status: 404 });

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": report.type === "pdf" ? "application/pdf" : "text/html; charset=utf-8",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
