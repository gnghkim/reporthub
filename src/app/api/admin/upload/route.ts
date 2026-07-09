import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { insertReport } from "@/lib/db";
import { extractHtmlText, extractPdfText } from "@/lib/extract";
import { indexReport } from "@/lib/indexer";
import { generateSlug, shortId } from "@/lib/slug";
import { saveReportFile } from "@/lib/storage";

const MAX_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_EXTS = [".html", ".htm", ".pdf"];

export async function POST(req: NextRequest) {
  // 프록시 뒤에서 req.url이 내부 주소(0.0.0.0:3000)가 되므로 상대 경로 Location 사용
  const redirectTo = (path: string) =>
    new NextResponse(null, { status: 303, headers: { Location: path } });

  if (!(await isAdmin())) {
    return redirectTo("/admin/login");
  }
  const fail = (msg: string) => redirectTo(`/admin?error=${encodeURIComponent(msg)}`);

  const form = await req.formData();
  const file = form.get("file");
  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const isPublic = form.get("visibility") !== "private";
  const password = String(form.get("password") ?? "");

  if (!(file instanceof File) || file.size === 0) return fail("파일을 선택하세요.");
  if (!title) return fail("제목을 입력하세요.");
  if (file.size > MAX_SIZE) return fail("파일이 50MB를 초과합니다.");
  const ext = (file.name.match(/\.[^.]+$/)?.[0] ?? "").toLowerCase();
  if (!ALLOWED_EXTS.includes(ext)) {
    return fail("HTML(.html/.htm) 또는 PDF(.pdf) 파일만 업로드할 수 있습니다.");
  }
  if (!isPublic && !password) return fail("비공개 리포트는 비밀번호가 필요합니다.");

  const type = ext === ".pdf" ? "pdf" : "html";
  const id = shortId();
  const filename = `${id}${type === "pdf" ? ".pdf" : ".html"}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await saveReportFile(filename, buffer);

  const contentText =
    type === "pdf" ? await extractPdfText(buffer) : extractHtmlText(buffer.toString("utf-8"));

  insertReport({
    id,
    slug: generateSlug(title),
    title,
    description,
    type,
    filename,
    is_public: isPublic ? 1 : 0,
    password_hash: isPublic ? null : await bcrypt.hash(password, 10),
    category: "",
    tags: "",
    content_text: contentText,
  });

  // Gemini 자동 태깅 — 실패해도 업로드는 성공 처리
  await indexReport(id);

  return redirectTo("/admin");
}
