import { getChatGPTUser } from "../../chatgpt-auth";
import { getD1 } from "../../../db";

const clean = (value: unknown, max: number) =>
  typeof value === "string"
    ? value.trim().replace(/\s+/g, " ").slice(0, max)
    : "";

const safeUrl = (value: unknown) => {
  const raw = clean(value, 500);
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch {
    return "";
  }
};

export async function GET(request: Request) {
  try {
    const animeKey = clean(
      new URL(request.url).searchParams.get("animeKey"),
      120,
    );
    if (!animeKey) return Response.json({ links: [] });
    const result = await getD1()
      .prepare(
        `SELECT platform AS site, url FROM streaming_link_submissions
        WHERE anime_key = ? AND status = 'approved' ORDER BY reviewed_at DESC, id DESC`,
      )
      .bind(animeKey)
      .all<{ site: string; url: string }>();
    const suppressed=await getD1().prepare("SELECT url FROM blocked_streaming_links WHERE anime_key=?").bind(animeKey).all<{url:string}>();
    return Response.json({ links: result.results, suppressed:suppressed.results.map(r=>r.url) },{headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json(
      { links: [], error: "Links temporariamente indisponíveis" },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const animeKey = clean(body.animeKey, 120);
    const animeTitle = clean(body.animeTitle, 180);
    const platform = clean(body.platform, 60);
    const url = safeUrl(body.url);
    if (!animeKey || !animeTitle || platform.length < 2 || !url) {
      return Response.json(
        { error: "Informe uma plataforma e um link HTTPS válido." },
        { status: 400 },
      );
    }
    const user = await getChatGPTUser();
    const existing = await getD1()
      .prepare(
        "SELECT id, status FROM streaming_link_submissions WHERE anime_key = ? AND url = ? LIMIT 1",
      )
      .bind(animeKey, url)
      .first<{ id: number; status: string }>();
    if (existing) {
      return Response.json({
        ok: true,
        status: existing.status,
        duplicate: true,
      });
    }
    await getD1()
      .prepare(
        `INSERT INTO streaming_link_submissions
        (anime_key, anime_title, platform, url, status, submitted_by)
        VALUES (?, ?, ?, ?, 'pending', ?)`,
      )
      .bind(animeKey, animeTitle, platform, url, user?.userId ?? null)
      .run();
    return Response.json({ ok: true, status: "pending" }, { status: 201 });
  } catch {
    return Response.json(
      { error: "Não foi possível enviar o link agora." },
      { status: 500 },
    );
  }
}
