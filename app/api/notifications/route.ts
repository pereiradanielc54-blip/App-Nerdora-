import { getD1 } from "../../../db";
import { requireFirebaseIdentity } from "../../firebase-server";

export async function GET(request: Request) {
  try {
    const identity = await requireFirebaseIdentity(request);
    const db = getD1();
    const rows = await db.prepare(
      `SELECT n.id, n.type, n.title, n.message, n.reference_id, n.read_at, n.created_at,
       p.username actor_username, p.photo_key, p.google_photo_url
       FROM notifications n LEFT JOIN user_profiles p ON p.user_id = n.actor_id
       WHERE n.user_id = ? AND n.type <> 'message' AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=n.user_id AND b.target_id=n.actor_id) OR (b.user_id=n.actor_id AND b.target_id=n.user_id)) ORDER BY n.created_at DESC LIMIT 80`,
    ).bind(identity.userId).all<any>();
    return Response.json({ notifications: rows.results.map((row)=>({ id:row.id,type:row.type,title:row.title,message:row.message,referenceId:row.reference_id,read:!!row.read_at,createdAt:row.created_at,actorUsername:row.actor_username,photoUrl:row.photo_key?`/api/profile/photo?key=${encodeURIComponent(row.photo_key)}`:(row.google_photo_url||"") })), unread: (await db.prepare("SELECT count(*) total FROM notifications n WHERE user_id=? AND n.type <> 'message' AND read_at IS NULL AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=n.user_id AND b.target_id=n.actor_id) OR (b.user_id=n.actor_id AND b.target_id=n.user_id))").bind(identity.userId).first<{total:number}>())?.total||0 });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "unauthorized";
    return Response.json({ error: unauthorized ? "Sessão inválida" : "Notificações indisponíveis." }, { status: unauthorized ? 401 : 503 });
  }
}

export async function POST(request: Request) {
  try {
    const identity = await requireFirebaseIdentity(request);
    const body = await request.json() as { id?: number; all?: boolean };
    const db = getD1();
    if (body.all) await db.prepare("UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND read_at IS NULL").bind(identity.userId).run();
    else if (Number.isInteger(body.id)) await db.prepare("UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?").bind(body.id, identity.userId).run();
    else return Response.json({ error:"Notificação inválida." }, { status:400 });
    return Response.json({ ok:true });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "unauthorized";
    return Response.json({ error: unauthorized ? "Sessão inválida" : "Não foi possível atualizar." }, { status: unauthorized ? 401 : 503 });
  }
}
