import {getD1,getMediaBucket} from "../../../../db";
import {viewer,visibleSQL,visibleArgs,failure,SocialError} from "../../../social-server";
export async function GET(request:Request){try{
 const key=new URL(request.url).searchParams.get("key")||"",id=await viewer(request);
 if(!/^social\/[\w-]+\/[\w-]+\.(jpg|jpeg|png|webp|gif|mp4|webm|mov)$/.test(key))throw new SocialError("Arquivo inválido");
 const row=await getD1().prepare(`SELECT s.id FROM social_posts s WHERE s.media_key=? AND ${visibleSQL}`).bind(key,...visibleArgs(id)).first();
 if(!row)return new Response("Mídia indisponível ou expirada",{status:404,headers:{"Cache-Control":"no-store"}});
 const object=await getMediaBucket().get(key);if(!object)return new Response("Arquivo não encontrado",{status:404});
 const headers=new Headers();object.writeHttpMetadata(headers);headers.set("Cache-Control","private, no-store");headers.set("X-Content-Type-Options","nosniff");return new Response(object.body,{headers});
}catch(e){return failure(e);}}
