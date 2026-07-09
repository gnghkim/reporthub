"use client";

import { useState } from "react";

const optionCls =
  "flex h-9 items-center rounded border px-3 text-sm transition has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-700 dark:has-[:checked]:border-blue-400 dark:has-[:checked]:bg-blue-950 dark:has-[:checked]:text-blue-200";

export default function VisibilityPasswordFields({
  passwordPlaceholder,
  passwordRequiredLabel,
}: {
  passwordPlaceholder: string;
  passwordRequiredLabel: string;
}) {
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const isPrivate = visibility === "private";

  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="mb-2 block text-sm font-medium">공개 설정</legend>
        <div className="flex flex-wrap gap-2">
          <label className={optionCls}>
            <input
              type="radio"
              name="visibility"
              value="public"
              defaultChecked
              onChange={() => setVisibility("public")}
              className="sr-only"
            />
            공개
          </label>
          <label className={optionCls}>
            <input
              type="radio"
              name="visibility"
              value="private"
              onChange={() => setVisibility("private")}
              className="sr-only"
            />
            비공개
          </label>
        </div>
      </fieldset>
      {isPrivate && (
        <div>
          <label className="mb-1 block text-sm font-medium">{passwordRequiredLabel}</label>
          <input
            type="password"
            name="password"
            required
            placeholder={passwordPlaceholder}
            className="w-full max-w-sm rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-600 dark:bg-gray-900 dark:focus:ring-blue-950"
          />
        </div>
      )}
    </div>
  );
}
