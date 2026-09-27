import { getChatGPTUser } from "../../chatgpt-auth";
import { getD1 } from "../../../db";

const allowedEvents = new Set([
  "app_open",
  "search",
  "anime_view",
  "trailer_play",
  "list_add",
  "list_remove",
  "watched",
]);

const clean = (value: unknown, max: number) =>
  typeof value === "string" ? value.trim().slice(0, max) : null;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const eventType = clean(body.eventType, 40);
    const visitorId = clean(body.visitorId, 80);
    if (!eventType || !allowedEvents.has(eventType) || !visitorId) {
      return Response.json({ error: "Evento inválido" }, { status: 400 });
    }

    const user = await getChatGPTUser();
    const db = getD1();
    const statements = [];
    if (user) {
      statements.push(
        db.prepare(`INSERT INTO users (id, email, display_name, first_seen_at, last_seen_at)
          VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT(id) DO UPDATE SET email = excluded.email,
          display_name = excluded.display_name, last_seen_at = CURRENT_TIMESTAMP`)
          .bind(user.userId, user.email, user.displayName),
      );
    }
    statements.push(
      db.prepare(`INSERT INTO activity_events
        (visitor_id, user_id, event_type, anime_id, anime_title, search_term)
        VALUES (?, ?, ?, ?, ?, ?)`)
        .bind(
          visitorId,
          user?.userId ?? null,
          eventType,
          typeof body.animeId === "number" ? body.animeId : null,
          clean(body.animeTitle, 180),
          clean(body.searchTerm, 120),
        ),
    );
    await db.batch(statements);
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return Response.json({ error: "Não foi possível registrar a atividade" }, { status: 500 });
  }
}
