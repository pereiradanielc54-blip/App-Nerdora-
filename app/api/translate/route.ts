import { createHash } from "node:crypto";
import { getD1 } from "../../../db";

const normalize = (value: unknown) =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, 480) : "";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: unknown };
    const text = normalize(body.text);
    if (!text) return Response.json({ translation: "" });

    const hash = createHash("sha256").update(`en|pt-BR|${text}`).digest("hex");
    const db = getD1();
    const cached = await db
      .prepare("SELECT translated_text FROM translation_cache WHERE source_hash = ?")
      .bind(hash)
      .first<{ translated_text: string }>();
    if (cached?.translated_text) {
      return Response.json({ translation: cached.translated_text, cached: true });
    }

    const url = new URL("https://api.mymemory.translated.net/get");
    url.searchParams.set("q", text);
    url.searchParams.set("langpair", "en|pt-BR");
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("Serviço de tradução indisponível");
    const result = (await response.json()) as { responseData?: { translatedText?: string } };
    const translation = normalize(result.responseData?.translatedText);
    if (!translation) throw new Error("Tradução vazia");

    await db.prepare(`INSERT INTO translation_cache
      (source_hash, source_text, translated_text, source_language, target_language)
      VALUES (?, ?, ?, 'en', 'pt-BR')
      ON CONFLICT(source_hash) DO UPDATE SET translated_text = excluded.translated_text`)
      .bind(hash, text, translation)
      .run();
    return Response.json({ translation, cached: false });
  } catch {
    return Response.json({ error: "Tradução temporariamente indisponível" }, { status: 503 });
  }
}
