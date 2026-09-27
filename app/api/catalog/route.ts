import {getD1} from "../../../db";
import {json,failure} from "../../social-server";
export async function GET(){try{const rows=await getD1().prepare("SELECT key,data,aliases,status,version FROM catalog_entries WHERE status!='draft' ORDER BY updated_at DESC").all<any>();return json({entries:rows.results.map(r=>({key:r.key,aliases:JSON.parse(r.aliases),status:r.status,version:r.version,data:r.status==='published'?JSON.parse(r.data):{}}))});}catch(e){return failure(e);}}
