import {socialIdentity} from "../../../social-server";
import { getD1 } from "../../../../db";
import { requireFirebaseIdentity } from "../../../firebase-server";
import { FREE_FRAME_IDS } from "../../../profile-catalog";

const reserved=new Set(["admin","administrador","nerdora","suporte","support","moderador","moderator","root","oficial"]);
const usernamePattern = /^[a-z0-9._-]{3,24}$/;

export async function POST(request: Request) {
  try {
    const identity = await socialIdentity(request);
    const body = await request.json() as { username?: unknown; publicName?: unknown };
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const publicName = typeof body.publicName === "string" ? body.publicName.trim().slice(0, 50) : "";
    if (reserved.has(username)) return Response.json({error:"Este nome é reservado. Escolha outro usuário."},{status:400});
    if (!usernamePattern.test(username)) return Response.json({ error: "Use de 3 a 24 caracteres: letras minúsculas, números, ponto, traço ou _." }, { status: 400 });
    if (publicName.length < 2) return Response.json({ error: "Digite um nome público com pelo menos 2 caracteres." }, { status: 400 });
    const db = getD1();
    const taken = await db.prepare("SELECT user_id FROM user_profiles WHERE username = ? AND user_id != ?").bind(username, identity.userId).first();
    if (taken) return Response.json({ error: "Este nome de usuário já está em uso." }, { status: 409 });
    await db.batch([
      db.prepare(`INSERT INTO users (id, email, display_name, first_seen_at, last_seen_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT(id) DO UPDATE SET email=excluded.email, last_seen_at=CURRENT_TIMESTAMP`).bind(identity.userId, identity.email, identity.displayName),
      db.prepare(`INSERT INTO user_profiles (user_id, username, public_name, google_photo_url, owned_frames, updated_at)
        VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_id) DO UPDATE SET username=excluded.username, public_name=excluded.public_name,
        google_photo_url=excluded.google_photo_url, updated_at=CURRENT_TIMESTAMP`).bind(identity.userId, username, publicName, identity.photoUrl, JSON.stringify(FREE_FRAME_IDS)),
    ]);
    return Response.json({ ok: true, username, publicName });
  } catch (error) {
    const unauthorized = error instanceof Error && error.message === "unauthorized";
    return Response.json({ error: unauthorized ? "Sessão inválida" : "Não foi possível salvar o usuário." }, { status: unauthorized ? 401 : 503 });
  }
}

export async function GET(request:Request){
 try {const identity=await requireFirebaseIdentity(request),name=(new URL(request.url).searchParams.get("username")||"").trim().toLowerCase();
 const valid=usernamePattern.test(name)&&!reserved.has(name),taken=valid?await getD1().prepare("SELECT 1 FROM user_profiles WHERE username=? AND user_id!=?").bind(name,identity.userId).first():true;
 return Response.json({available:valid&&!taken,message:!valid?"Use 3 a 24 caracteres e evite nomes reservados.":taken?"Este nome de usuário já está em uso.":"Usuário disponível."},{headers:{"Cache-Control":"no-store"}});
 }catch{return Response.json({error:"Entre para verificar."},{status:401});}
}
