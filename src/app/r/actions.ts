"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { grantReportAccess } from "@/lib/auth";
import { getReportBySlug } from "@/lib/db";

export async function unlockReport(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const password = String(formData.get("password") ?? "");
  const report = getReportBySlug(slug);
  if (!report) redirect("/");
  if (report.is_public !== 1) {
    if (
      !report.password_hash ||
      !password ||
      !(await bcrypt.compare(password, report.password_hash))
    ) {
      redirect(`/r/${slug}?error=1`);
    }
    await grantReportAccess(report.id);
  }
  redirect(`/r/${slug}`);
}
