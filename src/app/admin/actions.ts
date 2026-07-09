"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminSession, destroyAdminSession, isAdmin } from "@/lib/auth";
import {
  deleteReport,
  getReportById,
  slugExists,
  updateReport,
  updateReportContentText,
} from "@/lib/db";
import { extractHtmlText, extractPdfText } from "@/lib/extract";
import { indexReport } from "@/lib/indexer";
import { SLUG_PATTERN } from "@/lib/slug";
import { deleteReportFile, readReportFile } from "@/lib/storage";

async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function login(formData: FormData): Promise<void> {
  const password = String(formData.get("password") ?? "");
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!hash) throw new Error("ADMIN_PASSWORD_HASH 환경변수가 설정되지 않았습니다.");
  if (!password || !(await bcrypt.compare(password, hash))) {
    redirect("/admin/login?error=1");
  }
  await createAdminSession();
  redirect("/admin");
}

export async function logout(): Promise<void> {
  await destroyAdminSession();
  redirect("/admin/login");
}

export async function saveReport(formData: FormData): Promise<void> {
  await requireAdmin();
  const fail = (msg: string): never => redirect(`/admin?error=${encodeURIComponent(msg)}`);

  const id = String(formData.get("id") ?? "");
  const report = getReportById(id);
  if (!report) {
    redirect(`/admin?error=${encodeURIComponent("리포트를 찾을 수 없습니다.")}`);
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const isPublic = formData.get("visibility") === "public";
  const password = String(formData.get("password") ?? "");
  const category = String(formData.get("category") ?? "").trim().slice(0, 30);
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .join(",");

  if (!title) fail("제목을 입력하세요.");
  if (!SLUG_PATTERN.test(slug)) fail("슬러그는 3~100자의 영소문자·숫자·하이픈만 가능합니다.");
  if (slugExists(slug, id)) fail("이미 사용 중인 슬러그입니다.");

  let passwordHash: string | null | undefined;
  if (isPublic) {
    passwordHash = null;
  } else if (password) {
    passwordHash = await bcrypt.hash(password, 10);
  } else if (report.password_hash) {
    passwordHash = undefined; // 기존 비밀번호 유지
  } else {
    fail("비공개로 전환하려면 비밀번호를 설정해야 합니다.");
  }

  updateReport(
    id,
    { title, description, is_public: isPublic ? 1 : 0, slug, category, tags },
    passwordHash,
  );
  revalidatePath("/");
  redirect("/admin");
}

export async function reindexReport(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  // 기능 추가 이전에 업로드된 리포트는 본문이 없으므로 파일에서 다시 추출
  const report = getReportById(id);
  if (report && !report.content_text) {
    const data = await readReportFile(report.filename);
    if (data) {
      const text =
        report.type === "pdf" ? await extractPdfText(data) : extractHtmlText(data.toString("utf-8"));
      if (text) updateReportContentText(id, text);
    }
  }
  const ok = await indexReport(id);
  revalidatePath("/");
  if (!ok) {
    redirect(
      `/admin?error=${encodeURIComponent(
        "태그 생성에 실패했습니다. GEMINI_API_KEY 설정과 서버 로그를 확인하세요.",
      )}`,
    );
  }
  redirect("/admin");
}

export async function removeReport(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const report = getReportById(id);
  if (report) {
    await deleteReportFile(report.filename);
    deleteReport(id);
  }
  revalidatePath("/");
  redirect("/admin");
}
