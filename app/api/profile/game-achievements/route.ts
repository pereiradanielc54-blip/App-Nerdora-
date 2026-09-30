import {getD1} from "../../../../db";
import {socialIdentity} from "../../../social-server";
import {QUIZ_ACHIEVEMENTS} from "../../../quiz-achievements";
import {CHIBI_RAIDERS_ACHIEVEMENTS} from "../../../chibi-raiders-achievements";

const sources = {
  "quiz-nerdora": new Map(QUIZ_ACHIEVEMENTS.map((item) => [item.rawId, item.id])),
  "chibi-raiders": new Map(CHIBI_RAIDERS_ACHIEVEMENTS.map((item) => [item.rawId, item.id])),
} as const;
const parseAchievements = (value: string | null) => {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 80)))].slice(0, 120)
      : [];
  } catch {
    return [];
  }
};

export async function POST(request: Request) {
  try {
    const identity = await socialIdentity(request);
    const body: any = await request.json();
    const source = body?.source as keyof typeof sources;
    const allowed = sources[source];
    if (!allowed) return Response.json({error: "Fonte de conquistas inválida."}, {status: 400});

    const incomingRaw = Array.isArray(body.achievements)
      ? [...new Set(body.achievements.filter((item: unknown): item is string => typeof item === "string").map((item: string) => item.slice(0, 80)))]
      : [];
    const incoming = incomingRaw.map((id) => allowed.get(id)).filter((id): id is string => !!id);

    const db = getD1();
    const row = await db.prepare("SELECT achievements FROM user_profiles WHERE user_id=?")
      .bind(identity.userId)
      .first<{achievements: string | null}>();
    if (!row)
      return Response.json({error: "Conclua a criação do perfil Nerdora antes de sincronizar conquistas."}, {status: 409});

    const current = parseAchievements(row.achievements);
    const next = [...new Set([...current, ...incoming])].slice(0, 120);
    const added = next.filter((id) => !current.includes(id));

    if (added.length) {
      await db.batch([
        db.prepare("UPDATE user_profiles SET achievements=?, updated_at=CURRENT_TIMESTAMP WHERE user_id=?")
          .bind(JSON.stringify(next), identity.userId),
        db.prepare("INSERT INTO notifications(user_id,type,title,message,reference_id) SELECT ?,'achievement',?,?,? WHERE NOT EXISTS(SELECT 1 FROM social_settings WHERE user_id=? AND notifications_enabled=0)")
          .bind(identity.userId, source === "chibi-raiders" ? "Conquista do Chibi Raiders" : "Conquista do Quiz Nerdora", added.length === 1 ? "Uma conquista de jogo foi adicionada ao seu perfil Nerdora." : `${added.length} conquistas de jogo foram adicionadas ao seu perfil Nerdora.`, added[0], identity.userId),
      ]);
    }

    return Response.json({ok: true, achievements: next, added});
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "unauthorized";
    return Response.json(
      {error: unauthorized ? "Sessão inválida" : "Não foi possível sincronizar as conquistas do jogo."},
      {status: unauthorized ? 401 : 503},
    );
  }
}
