import {env} from "cloudflare:workers";
import {getD1} from "../../../db";
import {socialIdentity,json,failure,SocialError} from "../../social-server";

export async function GET(request:Request){try{await socialIdentity(request);const keys=env as unknown as {VAPID_PUBLIC_KEY?:string};return json({publicKey:keys.VAPID_PUBLIC_KEY||""});}catch(error){return failure(error);}}
export async function POST(request:Request){try{const identity=await socialIdentity(request),body=await request.json() as any,db=getD1();
 if(body.action==="remove"){if(!body.deviceId)throw new SocialError("Dispositivo inválido.");await db.prepare("DELETE FROM notification_devices WHERE user_id=? AND device_id=?").bind(identity.userId,String(body.deviceId).slice(0,120)).run();return json({ok:true});}
 const subscription=body.subscription;if(!subscription?.endpoint||!subscription?.keys?.p256dh||!subscription?.keys?.auth)throw new SocialError("Inscrição de notificações inválida.");
 const deviceId=String(body.deviceId||"").slice(0,120);if(!deviceId)throw new SocialError("Dispositivo inválido.");
 await db.batch([
  db.prepare("DELETE FROM notification_devices WHERE user_id=? AND device_id=?").bind(identity.userId,deviceId),
  db.prepare("INSERT INTO notification_devices(user_id,device_id,endpoint,p256dh,auth,platform,enabled,last_seen) VALUES(?,?,?,?,?,?,1,CURRENT_TIMESTAMP) ON CONFLICT(endpoint) DO UPDATE SET user_id=excluded.user_id,device_id=excluded.device_id,p256dh=excluded.p256dh,auth=excluded.auth,platform=excluded.platform,enabled=1,last_seen=CURRENT_TIMESTAMP").bind(identity.userId,deviceId,String(subscription.endpoint).slice(0,2000),String(subscription.keys.p256dh).slice(0,300),String(subscription.keys.auth).slice(0,200),String(body.platform||"web").slice(0,30)),
  db.prepare("UPDATE social_settings SET push_enabled=1 WHERE user_id=?").bind(identity.userId)
 ]);return json({ok:true});
 }catch(error){return failure(error);}}
export async function DELETE(request:Request){try{const identity=await socialIdentity(request),db=getD1(),deviceId=new URL(request.url).searchParams.get("deviceId");if(deviceId)await db.prepare("DELETE FROM notification_devices WHERE user_id=? AND device_id=?").bind(identity.userId,deviceId.slice(0,120)).run();else await db.prepare("DELETE FROM notification_devices WHERE user_id=?").bind(identity.userId).run();const remaining=await db.prepare("SELECT COUNT(*) total FROM notification_devices WHERE user_id=? AND enabled=1").bind(identity.userId).first<any>();await db.prepare("UPDATE social_settings SET push_enabled=? WHERE user_id=?").bind(Number(remaining?.total||0)>0?1:0,identity.userId).run();return json({ok:true});}catch(error){return failure(error);}}
