import {adminOptions,adminResponse} from '../../../admin-cors';
import {getMediaBucket} from "../../../../db";
import {requireAdminRequest} from "../../../admin-auth";
import {json,failure,SocialError} from "../../../social-server";
async function handlePOST(request:Request){try{await requireAdminRequest(request);const form=await request.formData(),file=form.get('file');if(!(file instanceof File)||file.size>6*1024*1024)throw new SocialError('Escolha uma imagem de até 6 MB.');
 const extensions:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'},ext=extensions[file.type];if(!ext)throw new SocialError('Use JPG, PNG ou WebP.');const bytes=await file.arrayBuffer(),h=new Uint8Array(bytes.slice(0,12)),s=String.fromCharCode(...h);if(!(ext==='jpg'?h[0]===255&&h[1]===216:ext==='png'?h[0]===137&&s.slice(1,4)==='PNG':s.startsWith('RIFF')&&s.slice(8,12)==='WEBP'))throw new SocialError('A imagem não corresponde ao formato informado.');
 const key=`catalog/${crypto.randomUUID()}.${ext}`;await getMediaBucket().put(key,bytes,{httpMetadata:{contentType:file.type}});return json({url:`${new URL(request.url).origin}/api/catalog/image?key=${encodeURIComponent(key)}`});
}catch(e){return failure(e);}}

export const OPTIONS=adminOptions;
export async function POST(request:Request){return adminResponse(request,handlePOST);}
