import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import ts from "typescript";

async function importTs(path){
  const source=await readFile(path,"utf8");
  const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
}

const [{calculateAge},{IBGE_STATES},page,profileRoute,publicRoute,socialRoute,migration]=await Promise.all([
  importTs("app/profile-personal.ts"),
  importTs("app/ibge-locations.ts"),
  readFile("app/page.tsx","utf8"),
  readFile("app/api/profile/route.ts","utf8"),
  readFile("app/api/public-profile/route.ts","utf8"),
  readFile("app/api/social/route.ts","utf8"),
  readFile("drizzle/0014_bent_whiplash.sql","utf8"),
]);

assert.equal(calculateAge("1998-04-18",new Date("2026-04-17T12:00:00Z")),27);
assert.equal(calculateAge("1998-04-18",new Date("2026-04-18T00:00:00Z")),28);
assert.equal(calculateAge("2027-01-01",new Date("2026-09-21T00:00:00Z")),null);
assert.equal(calculateAge("2024-02-30"),null);
assert.equal(IBGE_STATES.length,27);
assert.deepEqual([...IBGE_STATES].map(s=>s.nome),[...IBGE_STATES].map(s=>s.nome).sort((a,b)=>a.localeCompare(b,"pt-BR")));

assert.match(page,/estados\/\$\{profile\.stateUf\}\/municipios/);
assert.match(page,/cityIbgeId:null,cityName:"",showCity:false,nearbyEnabled:false/);
assert.match(page,/city\.nome\.toLocaleLowerCase\("pt-BR"\)\.includes/);
assert.match(page,/nerdora-ibge-cities-/);
assert.match(page,/Sua localização já salva foi preservada/);
assert.match(profileRoute,/birth_date/);
assert.match(profileRoute,/show_age/);
assert.match(profileRoute,/nearby_enabled/);
assert.match(publicRoute,/row\.show_age \? calculateAge/);
assert.match(publicRoute,/row\.show_city && row\.city_name/);
assert.match(socialRoute,/mode==="nearby"/);
assert.match(socialRoute,/CASE WHEN p\.city_ibge_id=\? THEN 0 WHEN p\.state_ibge_id=\? THEN 1/);
assert.match(socialRoute,/p\.nearby_enabled=1/);
assert.match(migration,/idx_user_profiles_nearby_city/);
assert.match(migration,/idx_user_profiles_nearby_state/);

console.log("PASS: informações pessoais, idade dinâmica, IBGE, privacidade, cache e Pessoas próximas.");
