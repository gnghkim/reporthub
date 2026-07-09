import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { login } from "../actions";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect("/admin");
  const { error } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center px-6 py-12 lg:pl-72">
      <div className="w-full max-w-sm rounded-lg border border-gray-200 p-8 dark:border-gray-700">
        <h1 className="text-xl font-semibold">관리자 로그인</h1>
        <form action={login} className="mt-6 space-y-3">
          <input
            type="password"
            name="password"
            required
            autoFocus
            placeholder="관리자 비밀번호"
            aria-label="관리자 비밀번호"
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-900 dark:focus:ring-blue-950"
          />
          {error && <p className="text-sm text-red-500">비밀번호가 올바르지 않습니다.</p>}
          <button
            type="submit"
            className="w-full rounded bg-blue-600 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            로그인
          </button>
        </form>
      </div>
    </div>
  );
}
