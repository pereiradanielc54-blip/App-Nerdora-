import {getD1} from "../../../../../db";
import {socialIdentity, failure, json, SocialError} from "../../../../social-server";

const GAME_KEY = "chibi-raiders";
const MAX_SAVE_BYTES = 1_500_000;

const cleanSummary = (value: unknown) => {
  if (!value || typeof value !== "object") return {};
  const src = value as Record<string, unknown>;
  const allowed = ["version","playerLevel","power","ownedHeroes","campaignCompleted","towerBest","arenaWins","activeAngel","chronicles"];
  return Object.fromEntries(allowed.filter((key) => key in src).map((key) => [key, src[key]]));
};

export async function GET(request: Request) {
  try {
    const identity = await socialIdentity(request);
    const row = await getD1().prepare(
      "SELECT revision,save_json,summary_json,updated_at FROM game_saves WHERE user_id=? AND game_key=?"
    ).bind(identity.userId,GAME_KEY).first<any>();
    if (!row) return json({ok:true,revision:0,save:null,summary:null,updatedAt:null});
    let save=null,summary=null;
    try{save=JSON.parse(row.save_json||"null")}catch{}
    try{summary=JSON.parse(row.summary_json||"null")}catch{}
    return json({ok:true,revision:Number(row.revision||0),save,summary,updatedAt:row.updated_at});
  } catch (error) { return failure(error); }
}

export async function POST(request: Request) {
  try {
    const identity = await socialIdentity(request);
    const body:any = await request.json();
    const expectedRevision = Math.max(0,Math.floor(Number(body?.expectedRevision||0)));
    const save = body?.save;
    if (!save || typeof save !== "object" || save.game !== GAME_KEY || !save.state)
      throw new SocialError("Save do jogo inválido.");
    const saveJson = JSON.stringify(save);
    if (new TextEncoder().encode(saveJson).byteLength > MAX_SAVE_BYTES)
      throw new SocialError("O save excedeu o limite permitido.",413);
    const summaryJson = JSON.stringify(cleanSummary(save.summary));
    const db=getD1();
    const current=await db.prepare("SELECT revision FROM game_saves WHERE user_id=? AND game_key=?")
      .bind(identity.userId,GAME_KEY).first<any>();
    if (!current) {
      if (expectedRevision!==0) return json({error:"Conflito de sincronização.",revision:0},409);
      await db.prepare("INSERT INTO game_saves(user_id,game_key,revision,save_json,summary_json,updated_at) VALUES(?,?,1,?,?,CURRENT_TIMESTAMP)")
        .bind(identity.userId,GAME_KEY,saveJson,summaryJson).run();
      return json({ok:true,revision:1,savedAt:Number(save.savedAt||Date.now())});
    }
    const currentRevision=Number(current.revision||0);
    if (currentRevision!==expectedRevision)
      return json({error:"Conflito de sincronização.",revision:currentRevision},409);
    const result=await db.prepare("UPDATE game_saves SET revision=revision+1,save_json=?,summary_json=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND game_key=? AND revision=?")
      .bind(saveJson,summaryJson,identity.userId,GAME_KEY,currentRevision).run();
    if (!result.meta.changes) return json({error:"Conflito de sincronização.",revision:currentRevision},409);
    return json({ok:true,revision:currentRevision+1,savedAt:Number(save.savedAt||Date.now())});
  } catch (error) { return failure(error); }
}
