import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { hasReportAccess, isAdmin } from "@/lib/auth";
import { getReportBySlug } from "@/lib/db";
import { unlockReport } from "../actions";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const report = getReportBySlug(slug);
  return { title: report ? `${report.title} | ReportHub` : "ReportHub" };
}

export default async function ReportPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { error } = await searchParams;
  const report = getReportBySlug(slug);
  if (!report) notFound();

  const unlocked =
    report.is_public === 1 || (await hasReportAccess(report.id)) || (await isAdmin());

  if (!unlocked) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 py-12 lg:pl-72">
        <div className="w-full max-w-sm rounded-lg border border-gray-200 p-8 text-center dark:border-gray-700">
          <div className="text-4xl">🔒</div>
          <h1 className="mt-4 text-xl font-semibold">{report.title}</h1>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            비공개 리포트입니다. 비밀번호를 입력하세요.
          </p>
          <form action={unlockReport} className="mt-6 space-y-3">
            <input type="hidden" name="slug" value={report.slug} />
            <input
              type="password"
              name="password"
              required
              autoFocus
              placeholder="비밀번호"
              aria-label="리포트 비밀번호"
              className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-900 dark:focus:ring-blue-950"
            />
            {error && <p className="text-sm text-red-500">비밀번호가 올바르지 않습니다.</p>}
            <button
              type="submit"
              className="w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              열람하기
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col lg:ml-72">
      <header className="flex min-h-14 items-center gap-3 border-b border-gray-200 px-4 py-2.5 pl-14 dark:border-gray-800 lg:pl-4">
        <Link href="/" className="shrink-0 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
          ← 목록
        </Link>
        <h1 className="min-w-0 flex-1 text-sm font-semibold leading-snug sm:truncate">{report.title}</h1>
        {report.category && (
          <span className="shrink-0 rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            {report.category}
          </span>
        )}
        <div className="hidden min-w-0 flex-wrap gap-1 sm:flex">
          {report.tags &&
            report.tags.split(",").map((tag) => (
              <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                #{tag.trim()}
              </span>
            ))}
        </div>
        {report.is_public !== 1 && (
          <span className="ml-auto shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700 dark:bg-amber-900 dark:text-amber-200">
            비공개
          </span>
        )}
      </header>
      <iframe
        src={`/api/files/${report.slug}`}
        title={report.title}
        className="w-full flex-1 border-0 bg-white"
        sandbox={
          report.type === "html"
            ? "allow-scripts allow-popups allow-forms allow-downloads"
            : undefined
        }
      />
    </div>
  );
}
