import Link from "next/link";
import { redirect } from "next/navigation";
import ConfirmSubmitButton from "@/components/ConfirmSubmitButton";
import CopyLinkButton from "@/components/CopyLinkButton";
import VisibilityPasswordFields from "@/components/VisibilityPasswordFields";
import { isAdmin } from "@/lib/auth";
import { listAllReports } from "@/lib/db";
import { logout, reindexReport, removeReport, saveReport } from "./actions";

export const dynamic = "force-dynamic";

const inputCls =
  "w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-900 dark:focus:ring-blue-950";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { error } = await searchParams;
  const reports = listAllReports();

  return (
    <div className="flex w-full px-6 py-10 lg:pl-72">
      <div className="mx-auto w-full max-w-4xl">
      <header className="mb-8 flex items-center justify-between gap-4 pt-8 lg:pt-0">
        <div>
          <h1 className="text-2xl font-bold">관리자 대시보드</h1>
          <Link href="/" className="text-sm text-gray-400 hover:underline">
            ← 공개 목록 보기
          </Link>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="rounded border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 dark:focus:ring-offset-gray-950"
          >
            로그아웃
          </button>
        </form>
      </header>

      {error && (
        <div className="mb-6 rounded border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          {error}
        </div>
      )}

      <section className="mb-10 rounded-lg border border-gray-200 p-6 dark:border-gray-700">
        <h2 className="mb-4 text-lg font-semibold">새 리포트 업로드</h2>
        <form
          action="/api/admin/upload"
          method="post"
          encType="multipart/form-data"
          className="space-y-4"
        >
          <div>
            <label className="mb-1 block text-sm font-medium">파일 (HTML / PDF, 최대 50MB)</label>
            <input
              type="file"
              name="file"
              required
              accept=".html,.htm,.pdf"
              className="block w-full text-sm text-gray-600 file:mr-3 file:rounded file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-sm file:text-blue-700 dark:text-gray-300 dark:file:bg-gray-800 dark:file:text-blue-300"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">제목</label>
            <input type="text" name="title" required className={inputCls} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">설명 (선택)</label>
            <textarea name="description" rows={2} className={inputCls} />
          </div>
          <VisibilityPasswordFields
            passwordPlaceholder="비공개 리포트 비밀번호"
            passwordRequiredLabel="비공개 비밀번호"
          />
          <button
            type="submit"
            className="rounded bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
          >
            업로드
          </button>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">리포트 목록 ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">등록된 리포트가 없습니다.</p>
        ) : (
          <ul className="space-y-4">
            {reports.map((r) => (
              <li key={r.id} className="rounded-lg border border-gray-200 p-5 dark:border-gray-700">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/r/${r.slug}`} className="font-semibold hover:underline">
                    {r.title}
                  </Link>
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                    {r.type}
                  </span>
                  {r.is_public === 1 ? (
                    <span className="rounded bg-green-100 px-1.5 py-0.5 text-xs text-green-700 dark:bg-green-900 dark:text-green-300">
                      공개
                    </span>
                  ) : (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-700 dark:bg-amber-900 dark:text-amber-200">
                      비공개
                    </span>
                  )}
                  {r.category && (
                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {r.category}
                    </span>
                  )}
                  <span className="basis-full text-xs text-gray-400 sm:ml-auto sm:basis-auto">{formatDate(r.created_at)}</span>
                </div>
                <p className="mt-1 font-mono text-xs text-gray-400">/r/{r.slug}</p>
                {r.tags && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {r.tags.split(",").map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                      >
                        #{tag.trim()}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <CopyLinkButton slug={r.slug} />
                  <form action={reindexReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <button
                      type="submit"
                      className="rounded border border-gray-300 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800 dark:focus:ring-offset-gray-950"
                    >
                      태그 재생성
                    </button>
                  </form>
                  <form action={removeReport}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmSubmitButton
                      message={`"${r.title}" 리포트를 삭제할까요? 되돌릴 수 없습니다.`}
                      className="rounded border border-red-300 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950 dark:focus:ring-offset-gray-950"
                    >
                      삭제
                    </ConfirmSubmitButton>
                  </form>
                </div>

                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                    수정
                  </summary>
                  <form action={saveReport} className="mt-3 space-y-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                    <input type="hidden" name="id" value={r.id} />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">제목</label>
                        <input type="text" name="title" defaultValue={r.title} required className={inputCls} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">슬러그 (URL)</label>
                        <input type="text" name="slug" defaultValue={r.slug} required className={inputCls} />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-gray-500">설명</label>
                      <textarea name="description" rows={2} defaultValue={r.description} className={inputCls} />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">카테고리</label>
                        <input type="text" name="category" defaultValue={r.category} className={inputCls} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-gray-500">태그 (쉼표로 구분)</label>
                        <input type="text" name="tags" defaultValue={r.tags} className={inputCls} />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-6">
                      <label className="flex items-center gap-2 text-sm">
                        <input type="radio" name="visibility" value="public" defaultChecked={r.is_public === 1} /> 공개
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="radio" name="visibility" value="private" defaultChecked={r.is_public !== 1} /> 비공개
                      </label>
                      <input
                        type="password"
                        name="password"
                        placeholder="비밀번호 변경 시에만 입력"
                        className={`${inputCls} max-w-60`}
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded bg-gray-800 px-4 py-1.5 text-sm text-white hover:bg-gray-700 dark:bg-gray-200 dark:text-gray-900 dark:hover:bg-gray-300"
                    >
                      저장
                    </button>
                  </form>
                </details>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </div>
  );
}
