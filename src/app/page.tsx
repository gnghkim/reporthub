import Link from "next/link";
import { listPublicReports, searchPublicReports } from "@/lib/db";

export const dynamic = "force-dynamic";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const reports = query ? searchPublicReports(query) : listPublicReports();

  return (
    <div className="flex w-full flex-1 px-6 py-12 lg:pl-72">
      <div className="mx-auto flex w-full max-w-3xl flex-col">
        <header className="mb-8 pt-8 lg:pt-0">
          <h1 className="text-3xl font-bold">ReportHub</h1>
          <p className="mt-2 text-gray-500 dark:text-gray-400">공개된 리포트 목록입니다.</p>
          <form action="/" method="get" className="mt-4">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="제목·태그·본문 내용으로 검색..."
              aria-label="리포트 전체 검색"
              className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-900 dark:focus:ring-blue-950"
            />
          </form>
          {query && (
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              &ldquo;{query}&rdquo; 검색 결과 {reports.length}건 ·{" "}
              <Link href="/" className="text-blue-600 hover:underline dark:text-blue-400">
                전체 보기
              </Link>
            </p>
          )}
        </header>

        <main className="flex-1">
          {reports.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">
              {query ? "검색 결과가 없습니다." : "아직 공개된 리포트가 없습니다."}
            </p>
          ) : (
            <ul className="space-y-4">
              {reports.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/r/${r.slug}`}
                    className="block rounded-lg border border-gray-200 p-5 transition hover:border-blue-400 hover:shadow-sm dark:border-gray-700 dark:hover:border-blue-500"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-semibold">{r.title}</span>
                      <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                        {r.type}
                      </span>
                      {r.category && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {r.category}
                        </span>
                      )}
                    </div>
                    {r.description && (
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{r.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {r.tags &&
                        r.tags.split(",").map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                          >
                            #{tag.trim()}
                          </span>
                        ))}
                      <span className="basis-full text-xs text-gray-400 sm:ml-auto sm:basis-auto">{formatDate(r.created_at)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </main>

        <footer className="mt-12 border-t border-gray-200 pt-4 text-sm text-gray-400 dark:border-gray-800">
          <Link href="/admin" className="hover:underline">
            관리자
          </Link>
        </footer>
      </div>
    </div>
  );
}
