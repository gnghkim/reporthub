"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type NavReport = {
  id: string;
  slug: string;
  title: string;
  category: string;
  tags: string;
};

export default function Sidebar({ reports }: { reports: NavReport[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = needle
      ? reports.filter((r) =>
          `${r.title} ${r.category} ${r.tags}`.toLowerCase().includes(needle),
        )
      : reports;
    const map = new Map<string, NavReport[]>();
    for (const r of filtered) {
      const key = r.category || "미분류";
      const list = map.get(key);
      if (list) list.push(r);
      else map.set(key, [r]);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], "ko"));
  }, [q, reports]);

  return (
    <>
      <button
        type="button"
        aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
        onClick={() => setOpen(!open)}
        className="fixed left-3 top-3 z-50 rounded-md border border-gray-200 bg-white/90 p-2 text-gray-600 shadow-sm backdrop-blur hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-900/90 dark:text-gray-300 dark:hover:bg-gray-800 dark:focus:ring-offset-gray-950 lg:hidden"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? (
            <>
              <line x1="5" y1="5" x2="19" y2="19" />
              <line x1="19" y1="5" x2="5" y2="19" />
            </>
          ) : (
            <>
              <line x1="4" y1="6" x2="20" y2="6" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="18" x2="20" y2="18" />
            </>
          )}
        </svg>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-gray-200 bg-white transition-transform duration-200 dark:border-gray-800 dark:bg-gray-950 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="border-b border-gray-100 px-4 pb-3 pt-14 dark:border-gray-800 lg:pt-6">
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="text-lg font-bold hover:underline"
          >
            ReportHub
          </Link>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="제목·태그·분류 검색"
            aria-label="리포트 목록 필터"
            className="mt-3 w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-900 dark:focus:ring-blue-950"
          />
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-3">
          {groups.length === 0 ? (
            <p className="px-2 text-sm text-gray-400">
              {q ? "검색 결과가 없습니다." : "공개된 리포트가 없습니다."}
            </p>
          ) : (
            groups.map(([category, items]) => (
              <div key={category} className="mb-4">
                <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  {category}
                </p>
                <ul>
                  {items.map((r) => (
                    <li key={r.id}>
                      <Link
                        href={`/r/${r.slug}`}
                        onClick={() => setOpen(false)}
                        className="block truncate rounded px-2 py-1.5 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"
                      >
                        {r.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </nav>
      </aside>
    </>
  );
}
