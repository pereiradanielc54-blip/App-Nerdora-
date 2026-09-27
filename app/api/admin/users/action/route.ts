import {adminOptions,adminResponse} from '../../../../admin-cors';
import {isAdmin,requireAdminRequest} from "../../../../admin-auth";
import { getD1 } from "../../../../../db";
import { getChatGPTUser } from "../../../../chatgpt-auth";
import { FREE_FRAME_IDS, PROFILE_FRAMES } from "../../../../profile-catalog";

const ADMIN_EMAIL = "pereiradanielc54@gmail.com";
const parse = (value: string | null, fallback: string[] = []) => {
  try { const data = JSON.parse(value || "[]"); return Array.isArray(data) ? data.filter((x): x is string => typeof x === "string") : fallback; } catch { return fallback; }
};

async function handlePOST(request: Request) {
 const respond=(url:URL,status:number)=>request.headers.get("accept")?.includes("application/json")?Response.json({ok:!url.searchParams.has("erro"),error:url.searchParams.get("erro"),message:url.searchParams.get("ok")},{status:url.searchParams.has("erro")?400:200}):Response.redirect(url,status);
  let admin;try{admin=await requireAdminRequest(request);}catch(e){return Response.json({error:e instanceof Error?e.message:"Acesso negado"},{status:403});}
  if (!await isAdmin(admin)) return Response.json({ error: "Acesso negado" }, { status: 403 });

  const form = await request.formData();
  const reason=String(form.get("reason")||"").trim().slice(0,500);if(reason.length<3)return new Response("Informe o motivo da alteração.",{status:400});
  const email = String(form.get("email") || "").trim().toLowerCase().slice(0, 254);
  const action = String(form.get("action") || "");
  const db = getD1();
  const exactId=String(form.get("userId")||"").slice(0,128);
  const user = exactId ? await db.prepare("SELECT id FROM users WHERE id=?").bind(exactId).first<{id:string}>() : await db.prepare("SELECT u.id FROM users u LEFT JOIN user_profiles p ON p.user_id=u.id WHERE lower(u.email)=? OR p.username=? OR u.id=? ORDER BY u.last_seen_at DESC LIMIT 1").bind(email,email.replace(/^@/,""),email).first<{ id: string }>();
  if (!user) return respond(new URL(`/admin?email=${encodeURIComponent(email)}&erro=Conta não encontrada`, request.url), 303);
  await db.prepare("INSERT INTO user_profiles (user_id, owned_frames) VALUES (?, ?) ON CONFLICT(user_id) DO NOTHING")
    .bind(user.id, JSON.stringify(FREE_FRAME_IDS)).run();
  const current = await db.prepare("SELECT owned_frames,coins FROM user_profiles WHERE user_id = ?").bind(user.id).first<{ owned_frames: string; coins:number }>();
  const owned = parse(current?.owned_frames || null, FREE_FRAME_IDS);
  let message = "Alteração concluída";
  if (action === "coins") {
    const amount = Math.max(-10000, Math.min(10000, Math.trunc(Number(form.get("amount")) || 0)));
    const actual=Math.max(-(current?.coins||0),amount);
    const results=await db.batch([
      db.prepare("UPDATE user_profiles SET coins=coins+?,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND coins=?").bind(actual,user.id,current?.coins||0),
      db.prepare("INSERT INTO coin_ledger(user_id,delta,reason,actor_id) SELECT ?,?,?,? WHERE changes()>0").bind(user.id,actual,reason,admin!.userId),
      db.prepare("INSERT INTO admin_audit(actor_id,action,target_id,reason) SELECT ?,?,?,? WHERE changes()>0").bind(admin!.userId,action,user.id,reason)
    ]);
    if(!results[0].meta.changes)return new Response("Saldo alterado por outra ação. Atualize e tente novamente.",{status:409});
    message = `${amount >= 0 ? "Adicionadas" : "Retiradas"} ${Math.abs(amount)} moedas`;
  } else if (action === "grant_all") {
    await db.prepare("UPDATE user_profiles SET owned_frames = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?")
      .bind(JSON.stringify(PROFILE_FRAMES.map((frame) => frame.id)), user.id).run();
    message = "Todas as molduras foram liberadas";
  } else if (action === "grant_frame" || action === "revoke_frame") {
    const frameId = String(form.get("frame") || "");
    const frame = PROFILE_FRAMES.find((item) => item.id === frameId);
    if (!frame) return respond(new URL(`/admin?email=${encodeURIComponent(email)}&erro=Moldura inválida`, request.url), 303);
    const next = action === "grant_frame" ? [...new Set([...owned, frameId])] : owned.filter((id) => id !== frameId || FREE_FRAME_IDS.includes(id));
    await db.prepare("UPDATE user_profiles SET owned_frames = ?, equipped_frame = CASE WHEN equipped_frame = ? AND instr(?, '\"' || equipped_frame || '\"') = 0 THEN 'inicio' ELSE equipped_frame END, equipped_theme=CASE WHEN equipped_theme=? THEN 'inicio-theme' ELSE equipped_theme END, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?")
      .bind(JSON.stringify(next), frameId, JSON.stringify(next), action==="revoke_frame"?`${frameId}-theme`:"", user.id).run();
    message = action === "grant_frame" ? `Moldura ${frame.name} liberada` : `Moldura ${frame.name} removida`;
  } else if (action === "reset_missions") {
    await db.prepare("UPDATE user_profiles SET claimed_missions = '[]', updated_at = CURRENT_TIMESTAMP WHERE user_id = ?").bind(user.id).run();
    message = "Missões liberadas para novo resgate";
  } else return respond(new URL(`/admin?email=${encodeURIComponent(email)}&erro=Ação inválida`, request.url), 303);
  if(action!=="coins")await db.prepare("INSERT INTO admin_audit(actor_id,action,target_id,reason) VALUES(?,?,?,?)").bind(admin!.userId,action,user.id,reason).run();
  await db.prepare("INSERT INTO notifications(user_id,type,title,message) VALUES(?,'admin','Atualização da administração',?)").bind(user.id,message).run();
  return respond(new URL(`/admin?email=${encodeURIComponent(email)}&ok=${encodeURIComponent(message)}`, request.url), 303);
}

export const OPTIONS=adminOptions;
export async function POST(request:Request){return adminResponse(request,handlePOST);}
