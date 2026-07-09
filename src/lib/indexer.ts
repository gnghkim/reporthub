import { getReportById, listCategories, updateReportIndex } from "./db";

const DEFAULT_MODEL = "gemini-2.5-flash";

/**
 * 리포트 본문을 Gemini에 보내 카테고리·태그를 생성해 저장.
 * 실패해도(키 없음, API 오류, 타임아웃) 업로드 흐름을 막지 않도록 boolean만 반환.
 */
export async function indexReport(id: string): Promise<boolean> {
  const apiKey = process.env.GEMINI_API_KEY;
  const report = getReportById(id);
  if (!apiKey || !report) return false;

  const body = report.content_text.slice(0, 8000);
  if (!body && !report.title) return false;

  const existing = listCategories().filter((c) => c !== report.category);
  const prompt = `다음 리포트를 분석해서 분류(category)와 태그(tags)를 JSON으로 생성해줘.

규칙:
- category: 리포트의 주제 분류. 간결한 한국어 명사 1~2단어 (예: "매출분석", "마케팅", "재무").${
    existing.length ? `\n- 가능하면 기존 분류 중에서 선택: ${existing.join(", ")}` : ""
  }
- tags: 핵심 주제를 나타내는 한국어 태그 3~5개. 각각 1~3단어의 명사형.

제목: ${report.title}
${report.description ? `설명: ${report.description}\n` : ""}본문:
${body}`;

  try {
    const model = process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                category: { type: "STRING" },
                tags: { type: "ARRAY", items: { type: "STRING" } },
              },
              required: ["category", "tags"],
            },
          },
        }),
        signal: AbortSignal.timeout(15000),
      },
    );
    if (!res.ok) {
      console.error("Gemini API 오류:", res.status, (await res.text()).slice(0, 300));
      return false;
    }
    const data = await res.json();
    const jsonText: unknown = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof jsonText !== "string") return false;

    const parsed = JSON.parse(jsonText) as { category?: unknown; tags?: unknown };
    const category = String(parsed.category ?? "").trim().slice(0, 30);
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 5)
          .join(",")
      : "";
    if (!category && !tags) return false;

    updateReportIndex(id, { category, tags });
    return true;
  } catch (e) {
    console.error("리포트 인덱싱 실패:", e instanceof Error ? e.message : e);
    return false;
  }
}
