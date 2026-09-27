import {ADMIN_ORIGIN} from './admin-origins';
import {getD1} from "../db";
import type {ChatGPTUser} from "./chatgpt-auth";
// Enroll the established owner using a platform-verified identity, then authorize by role.
export async function isAdmin(user:ChatGPTUser|null){if(!user)return false;const db=getD1();if(user.email.toLowerCase()==="pereiradanielc54@gmail.com")await db.prepare("INSERT INTO admin_roles(user_id,role) VALUES(?,'owner') ON CONFLICT DO NOTHING").bind(user.userId).run();return !!await db.prepare("SELECT 1 FROM admin_roles WHERE user_id=? AND role IN ('owner','admin')").bind(user.userId).first();}

export async function requireAdminRequest(request:Request){
 const {getChatGPTUser}=await import("./chatgpt-auth");
 const {requireFirebaseIdentity}=await import("./firebase-server");
 const {SocialError}=await import("./social-server");
 const origin=request.headers.get("origin");
 if(request.method!=="GET"&&origin&&origin!==new URL(request.url).origin&&!(origin===ADMIN_ORIGIN&&request.headers.has('authorization')))throw new SocialError("Origem inválida.",403);
 if(request.headers.has("authorization")){
  const i=await requireFirebaseIdentity(request);
  if(!i.emailVerified)throw new SocialError("Confirme seu e-mail ou entre com Google para acessar a administração.",403);
  const admin={userId:i.userId,email:i.email,displayName:i.displayName,fullName:i.displayName};
  if(await isAdmin(admin))return admin;
  throw new SocialError("Sua conta não tem permissão administrativa.",403);
 }
 const admin=await getChatGPTUser();
 if(!admin)throw new SocialError("Entre com a conta do administrador.",401);
 if(!await isAdmin(admin))throw new SocialError("Acesso restrito ao administrador.",403);
 return admin;
}
