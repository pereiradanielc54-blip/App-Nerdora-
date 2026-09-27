import {adminOptions,adminResponse} from '../../../admin-cors';
import {isAdmin,requireAdminRequest} from "../../../admin-auth";
import {getD1} from "../../../../db";
import {getChatGPTUser} from "../../../chatgpt-auth";
async function handlePOST(request:Request){
 const respond=(url:URL,status:number)=>request.headers.get("accept")?.includes("application/json")?Response.json({ok:!url.searchParams.has("erro"),error:url.searchParams.get("erro"),message:url.searchParams.get("ok")},{status:url.searchParams.has("erro")?400:200}):Response.redirect(url,status);
 let admin;try{admin=await requireAdminRequest(request);}catch(e){return Response.json({error:e instanceof Error?e.message:"Acesso negado"},{status:403});}if(!await isAdmin(admin))return new Response("Acesso negado",{status:403});

 const f=await request.formData(),action=String(f.get("action")),id=String(f.get("id")||""),reason=String(f.get("reason")||"").trim().slice(0,500),db=getD1();if(reason.length<3)return new Response("Informe o motivo da ação.",{status:400});
 const commands:D1PreparedStatement[]=[];
 if(action==="dismiss"||action==="resolve")commands.push(db.prepare("UPDATE reports SET status=? WHERE id=?").bind(action==="dismiss"?"dismissed":"resolved",Number(id)));
 else if(action==="hide-post"||action==="restore-post")commands.push(db.prepare("UPDATE social_posts SET hidden=? WHERE id=?").bind(action==="hide-post"?1:0,Number(id)));
 else if(action==="suspend"||action==="unsuspend"){
  const target=await db.prepare("SELECT id FROM users WHERE id=? AND lower(email)!=?").bind(id,"pereiradanielc54@gmail.com").first();if(!target)return new Response("Conta inválida",{status:400});
  commands.push(db.prepare("INSERT INTO social_settings(user_id,suspended) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET suspended=excluded.suspended").bind(id,action==="suspend"?1:0));
 }else return new Response("Ação inválida",{status:400});
 commands.push(db.prepare("INSERT INTO admin_audit(actor_id,action,target_id,reason) VALUES(?,?,?,?)").bind(admin!.userId,action,id,reason));await db.batch(commands);return respond(new URL("/admin",request.url),303);
}

export const OPTIONS=adminOptions;
export async function POST(request:Request){return adminResponse(request,handlePOST);}
