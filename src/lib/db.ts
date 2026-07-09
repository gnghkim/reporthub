import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export const DATA_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.DATA_DIR ?? "data",
);
export const FILES_DIR = path.join(DATA_DIR, "files");

export type Report = {
  id: string;
  slug: string;
  title: string;
  description: string;
  type: "html" | "pdf";
  filename: string;
  is_public: number;
  password_hash: string | null;
  category: string;
  tags: string; // 쉼표 구분
  content_text: string; // 검색·인덱싱용 추출 본문
  created_at: string;
  updated_at: string;
};

function createDb() {
  fs.mkdirSync(FILES_DIR, { recursive: true });
  const db = new Database(path.join(DATA_DIR, "db.sqlite"));
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS reports (
      id            TEXT PRIMARY KEY,
      slug          TEXT UNIQUE NOT NULL,
      title         TEXT NOT NULL,
      description   TEXT NOT NULL DEFAULT '',
      type          TEXT NOT NULL CHECK (type IN ('html', 'pdf')),
      filename      TEXT NOT NULL,
      is_public     INTEGER NOT NULL DEFAULT 1,
      password_hash TEXT,
      created_at    TEXT NOT NULL,
      updated_at    TEXT NOT NULL
    )
  `);
  // 기존 DB 마이그레이션: 없는 컬럼만 추가
  const cols = (db.prepare("PRAGMA table_info(reports)").all() as { name: string }[]).map(
    (c) => c.name,
  );
  const migrations: Record<string, string> = {
    category: "ALTER TABLE reports ADD COLUMN category TEXT NOT NULL DEFAULT ''",
    tags: "ALTER TABLE reports ADD COLUMN tags TEXT NOT NULL DEFAULT ''",
    content_text: "ALTER TABLE reports ADD COLUMN content_text TEXT NOT NULL DEFAULT ''",
  };
  for (const [col, sql] of Object.entries(migrations)) {
    if (!cols.includes(col)) db.exec(sql);
  }
  return db;
}

// dev 핫리로드 시 커넥션이 중복 생성되지 않도록 전역에 캐시
const globalForDb = globalThis as unknown as { _reporthubDb?: Database.Database };
const db = (globalForDb._reporthubDb ??= createDb());

export function listPublicReports(): Report[] {
  return db
    .prepare("SELECT * FROM reports WHERE is_public = 1 ORDER BY created_at DESC")
    .all() as Report[];
}

export function listAllReports(): Report[] {
  return db.prepare("SELECT * FROM reports ORDER BY created_at DESC").all() as Report[];
}

export function getReportBySlug(slug: string): Report | undefined {
  return db.prepare("SELECT * FROM reports WHERE slug = ?").get(slug) as Report | undefined;
}

export function getReportById(id: string): Report | undefined {
  return db.prepare("SELECT * FROM reports WHERE id = ?").get(id) as Report | undefined;
}

export function slugExists(slug: string, excludeId?: string): boolean {
  const row = excludeId
    ? db.prepare("SELECT 1 FROM reports WHERE slug = ? AND id != ?").get(slug, excludeId)
    : db.prepare("SELECT 1 FROM reports WHERE slug = ?").get(slug);
  return row !== undefined;
}

export function insertReport(
  r: Omit<Report, "created_at" | "updated_at">,
): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO reports (id, slug, title, description, type, filename, is_public, password_hash, category, tags, content_text, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    r.id, r.slug, r.title, r.description, r.type, r.filename, r.is_public,
    r.password_hash, r.category, r.tags, r.content_text, now, now,
  );
}

export function updateReport(
  id: string,
  fields: {
    title: string;
    description: string;
    is_public: number;
    slug: string;
    category: string;
    tags: string;
  },
  // undefined = 기존 해시 유지, null = 해시 제거(공개 전환), string = 새 해시
  passwordHash?: string | null,
): void {
  const now = new Date().toISOString();
  if (passwordHash === undefined) {
    db.prepare(
      "UPDATE reports SET title = ?, description = ?, is_public = ?, slug = ?, category = ?, tags = ?, updated_at = ? WHERE id = ?",
    ).run(fields.title, fields.description, fields.is_public, fields.slug, fields.category, fields.tags, now, id);
  } else {
    db.prepare(
      "UPDATE reports SET title = ?, description = ?, is_public = ?, slug = ?, category = ?, tags = ?, password_hash = ?, updated_at = ? WHERE id = ?",
    ).run(fields.title, fields.description, fields.is_public, fields.slug, fields.category, fields.tags, passwordHash, now, id);
  }
}

export function updateReportContentText(id: string, contentText: string): void {
  db.prepare("UPDATE reports SET content_text = ? WHERE id = ?").run(contentText, id);
}

export function updateReportIndex(id: string, fields: { category: string; tags: string }): void {
  db.prepare("UPDATE reports SET category = ?, tags = ?, updated_at = ? WHERE id = ?").run(
    fields.category, fields.tags, new Date().toISOString(), id,
  );
}

export function searchPublicReports(q: string): Report[] {
  const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  return db
    .prepare(
      `SELECT * FROM reports
       WHERE is_public = 1
         AND (title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\'
              OR category LIKE ? ESCAPE '\\' OR content_text LIKE ? ESCAPE '\\')
       ORDER BY created_at DESC`,
    )
    .all(like, like, like, like, like) as Report[];
}

export function listCategories(): string[] {
  return (
    db
      .prepare("SELECT DISTINCT category FROM reports WHERE category != '' ORDER BY category")
      .all() as { category: string }[]
  ).map((r) => r.category);
}

export function deleteReport(id: string): void {
  db.prepare("DELETE FROM reports WHERE id = ?").run(id);
}
