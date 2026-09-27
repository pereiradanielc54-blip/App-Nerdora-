import {getD1} from "../db";
import {requireFirebaseIdentity} from "./firebase-server";
import {sendPush} from "./push-server";

export class SocialError extends Error { constructor(message:string,public status=400){super(message);} }
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
export function failure(e:unknown){console.error("Social request failed",e instanceof Error?e.message:"unknown");return json({error:e instanceof SocialError?e.message:e instanceof Error&&e.message==="unauthorized"?"Entre na sua conta para continuar.":"Não foi possível concluir. Tente novamente."},e instanceof SocialError?e.status:e instanceof Error&&e.message==="unauthorized"?401:503);}
export async function viewer(request:Request){return request.headers.has("authorization")?(await requireFirebaseIdentity(request)).userId:"";}
export async function socialIdentity(request:Request){
 const i=await requireFirebaseIdentity(request), db=getD1();
 await db.prepare("UPDATE users SET last_seen_at=CURRENT_TIMESTAMP WHERE id=?").bind(i.userId).run();
 await db.prepare("INSERT INTO social_settings (user_id) VALUES (?) ON CONFLICT DO NOTHING").bind(i.userId).run();
 const s=await db.prepare("SELECT suspended,migrated FROM social_settings WHERE user_id=?").bind(i.userId).first<any>();
 if(s?.suspended)throw new SocialError("Esta conta está suspensa. Entre em contato com a administração.",403);
 if(!s?.migrated)await db.batch([
  db.prepare("INSERT OR IGNORE INTO follows (follower_id,following_id) SELECT requester_id,addressee_id FROM friendships WHERE status='accepted' AND (requester_id=? OR addressee_id=?)").bind(i.userId,i.userId),
  db.prepare("INSERT OR IGNORE INTO follows (follower_id,following_id) SELECT addressee_id,requester_id FROM friendships WHERE status='accepted' AND (requester_id=? OR addressee_id=?)").bind(i.userId,i.userId),
  db.prepare("UPDATE social_settings SET migrated=1 WHERE user_id=?").bind(i.userId)
 ]);
 return i;
}
export async function limit(userId:string,action:string,max=30){
 const row=await getD1().prepare(`INSERT INTO rate_limits (key,count,bucket) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN bucket=excluded.bucket THEN count+1 ELSE 1 END,bucket=excluded.bucket RETURNING count`).bind(`${userId}:${action}`,Math.floor(Date.now()/60000)).first<any>();
 if(row.count>max)throw new SocialError("Muitas ações em pouco tempo. Aguarde um minuto.",429);
}
export async function blocked(a:string,b:string){return !!(a&&b&&await getD1().prepare("SELECT 1 FROM blocks WHERE (user_id=? AND target_id=?) OR (user_id=? AND target_id=?)").bind(a,b,b,a).first());}
export async function audience(owner:string,who:string,visibility:string){
 if(owner===who)return true;
 if(await blocked(owner,who))return false;
 if(visibility==="public")return true;
 if(!who||visibility==="private"||visibility==="nobody")return false;
 const f=await getD1().prepare("SELECT 1 FROM follows WHERE follower_id=? AND following_id=?").bind(who,owner).first();
 if(!f)return false;
 return visibility==="followers"||!!await getD1().prepare("SELECT 1 FROM follows WHERE follower_id=? AND following_id=?").bind(owner,who).first();
}
// The same predicate is used by feeds, interactions and media delivery.
export const visibleSQL=`s.hidden=0 AND (s.kind='post' OR s.expires_at>CURRENT_TIMESTAMP)
 AND NOT EXISTS(SELECT 1 FROM social_settings st WHERE st.user_id=s.author_id AND st.suspended=1)
 AND NOT EXISTS(SELECT 1 FROM blocks b WHERE (b.user_id=? AND b.target_id=s.author_id) OR (b.target_id=? AND b.user_id=s.author_id))
 AND (s.author_id=? OR s.visibility='public' OR (s.visibility IN ('followers','friends') AND EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.following_id=s.author_id) AND (s.visibility='followers' OR EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=s.author_id AND f.following_id=?))))`;
export const visibleArgs=(id:string)=>[id,id,id,id,id];
export async function getPost(id:number,userId:string){const p=await getD1().prepare(`SELECT s.* FROM social_posts s WHERE s.id=? AND ${visibleSQL}`).bind(id,...visibleArgs(userId)).first<any>();if(!p)throw new SocialError("Publicação indisponível ou expirada.",404);return p;}
export async function notify(to:string,actor:string,type:string,title:string,message:string,ref:string){
 if(to===actor||await blocked(to,actor))return;
 const db=getD1(),result=await db.prepare(`INSERT INTO notifications(user_id,actor_id,type,title,message,reference_id) SELECT ?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM social_settings WHERE user_id=? AND notifications_enabled=0) AND NOT EXISTS(SELECT 1 FROM notifications WHERE user_id=? AND actor_id=? AND type=? AND reference_id=? AND created_at>datetime('now','-1 minute'))`).bind(to,actor,type,title,message,ref,to,to,actor,type,ref).run();
 if(Number(result.meta.changes||0)>0){const profile=await db.prepare("SELECT username,COALESCE(public_name,'Otaku') public_name FROM user_profiles WHERE user_id=?").bind(actor).first<any>();await sendPush(to,{type,title:profile?.public_name||title,body:message,referenceId:ref,actorId:actor,actorUsername:profile?.username||""});}
}
export async function mentions(text:string,actor:string,postId:number){
 const names=[...new Set([...text.matchAll(/(?:^|\s)@([a-z0-9._-]{3,24})/gi)].map(m=>m[1].toLowerCase()))].slice(0,10);
 for(const name of names){const target=await getD1().prepare("SELECT user_id FROM user_profiles WHERE username=?").bind(name).first<any>();if(target){try{await getPost(postId,target.user_id);}catch{continue;}await notify(target.user_id,actor,"mention","Você foi mencionado","Veja a conversa em que mencionaram você.",String(postId));}}
}
