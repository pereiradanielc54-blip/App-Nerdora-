import {getD1} from "../../../../db";
import {socialIdentity,json,failure,limit} from "../../../social-server";
import {isekaiCount} from "../../../achievement-server";
export async function POST(request:Request){try{
 const i=await socialIdentity(request);await limit(i.userId,"classify",5);const db=getD1(),l=await db.prepare("SELECT completed FROM user_lists WHERE user_id=?").bind(i.userId).first<any>();
 const count=await isekaiCount(JSON.parse(l?.completed||"[]")),profile=await db.prepare("SELECT achievements FROM user_profiles WHERE user_id=?").bind(i.userId).first<any>();
 const old:string[]=JSON.parse(profile?.achievements||"[]"),next=[...old];if(count>=1&&!next.includes("ser-de-outro-mundo"))next.push("ser-de-outro-mundo");if(count>=5&&!next.includes("caminhao-kun"))next.push("caminhao-kun");
 if(next.length!==old.length){const results=await db.batch([
 db.prepare("UPDATE user_profiles SET achievements=? WHERE user_id=? AND achievements=?").bind(JSON.stringify(next),i.userId,profile.achievements),
 db.prepare("INSERT INTO notifications(user_id,type,title,message) SELECT ?,'achievement','Nova conquista','Uma conquista isekai foi desbloqueada no seu perfil.' WHERE changes()>0 AND NOT EXISTS(SELECT 1 FROM social_settings WHERE user_id=? AND notifications_enabled=0)").bind(i.userId,i.userId)
 ]);if(!results[0].meta.changes)return json({ok:true});}
 return json({ok:true,achievements:next});
}catch(e){return failure(e);}}
