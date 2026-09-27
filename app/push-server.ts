import webpush from "web-push";
import {env} from "cloudflare:workers";
import {getD1} from "../db";

const category:Record<string,string>={message:"notify_messages",follow:"notify_followers",friend:"notify_friends",like:"notify_likes",comment:"notify_comments",reply:"notify_comments",mention:"notify_mentions",recommendation:"notify_recommendations",news:"notify_news"};
const pushEnv=()=>env as unknown as {VAPID_PUBLIC_KEY?:string;VAPID_PRIVATE_KEY?:string;VAPID_SUBJECT?:string};
export const notificationPath=(type:string,referenceId:string,actorUsername="")=>type==="message"?`/mensagens/${encodeURIComponent(actorUsername)}`:["comment","reply","like","mention","post","status","repost"].includes(type)?`/publicacao/${encodeURIComponent(referenceId)}`:actorUsername?`/perfil/${encodeURIComponent(actorUsername)}`:"/notificacoes";

export async function sendPush(userId:string,input:{type:string;title:string;body:string;referenceId:string;actorId?:string;actorUsername?:string;tag?:string}){
 const keys=pushEnv();if(!keys.VAPID_PUBLIC_KEY||!keys.VAPID_PRIVATE_KEY)return;
 const db=getD1(),column=category[input.type];
 const settings=await db.prepare(`SELECT push_enabled,push_message_preview,${column||"notifications_enabled"} category_enabled FROM social_settings WHERE user_id=?`).bind(userId).first<any>();
 if(!settings?.push_enabled||!settings.category_enabled)return;
 if(input.type==="message"&&input.actorId){const muted=await db.prepare("SELECT 1 FROM conversation_settings WHERE user_id=? AND peer_id=? AND (notifications_enabled=0 OR muted_until>CURRENT_TIMESTAMP)").bind(userId,input.actorId).first();if(muted)return;}
 const devices=await db.prepare("SELECT id,endpoint,p256dh,auth FROM notification_devices WHERE user_id=? AND enabled=1").bind(userId).all<any>();
 if(!devices.results.length)return;
 webpush.setVapidDetails(keys.VAPID_SUBJECT||"mailto:contato@nerdora.app",keys.VAPID_PUBLIC_KEY,keys.VAPID_PRIVATE_KEY);
 let body=input.type==="message"&&!settings.push_message_preview?"Você recebeu uma nova mensagem.":input.body;
 if(input.type==="message"&&input.actorId){const recent=await db.prepare("SELECT COUNT(*) total FROM notifications WHERE user_id=? AND actor_id=? AND type='message' AND created_at>datetime('now','-1 minute')").bind(userId,input.actorId).first<any>();if(Number(recent?.total||0)>1)body=`${recent.total} novas mensagens`;}
 const payload=JSON.stringify({title:input.title,body,url:notificationPath(input.type,input.referenceId,input.actorUsername),tag:input.tag||`${input.type}:${input.actorId||input.referenceId}`,type:input.type,referenceId:input.referenceId});
 await Promise.all(devices.results.map(async device=>{try{await webpush.sendNotification({endpoint:device.endpoint,keys:{p256dh:device.p256dh,auth:device.auth}},payload,{TTL:86400,urgency:input.type==="message"?"high":"normal"});}catch(error:any){if(error?.statusCode===404||error?.statusCode===410)await db.prepare("DELETE FROM notification_devices WHERE id=?").bind(device.id).run();else console.error("push delivery",error?.message||error);}}));
}
