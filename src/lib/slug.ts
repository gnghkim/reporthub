import { customAlphabet } from "nanoid";
import { slugExists } from "./db";

// URL·쿠키·파일명에 모두 안전한 소문자+숫자 알파벳
export const shortId = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 12);

export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,98}[a-z0-9]$/;

export function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  let slug = base.length >= 3 ? base : shortId();
  while (slugExists(slug)) {
    slug = `${base.length >= 3 ? base : "r"}-${shortId().slice(0, 6)}`;
  }
  return slug;
}
