import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

const [page,css,route,manifest,worker]=await Promise.all([
  readFile("app/page.tsx","utf8"),
  readFile("app/features.css","utf8"),
  readFile("app/[...route]/page.tsx","utf8"),
  readFile("public/manifest.webmanifest","utf8"),
  readFile("public/sw.js","utf8"),
]);

assert.match(page,/useState<AuthPhase>\("checking"\)/,"o app deve iniciar verificando a sessão");
assert.match(page,/if\(authPhase==="checking"\)return <SplashScreen\/>/,"a splash deve bloquear a interface durante a verificação");
assert.match(page,/if\(authPhase==="anonymous"\)return <Login required/,"usuários anônimos devem receber somente o portal de autenticação");
assert.match(page,/response\.status===401[\s\S]*signOut\(auth\)/,"sessões inválidas devem ser limpas");
assert.match(page,/setAuthPhase\("checking"\);[\s\S]*await signOut\(auth\)/,"logout deve bloquear a interface antes de encerrar a sessão");

for(const path of ["/feed","/perfil","/listas","/buscar","/mensagens","/notificacoes"]){
  assert.ok(page.includes(`path==="${path}"`)||page.includes(`startsWith("${path}/")`),`rota protegida ausente: ${path}`);
}
for(const path of ["/login","/criar-conta","/recuperar-senha","/termos","/privacidade"]){
  assert.ok(page.includes(path),`rota pública de autenticação ausente: ${path}`);
}

assert.match(route,/import App from "\.\.\/page"/,"rotas diretas devem carregar o portão central");
assert.equal(JSON.parse(manifest).start_url,"/feed","o aplicativo instalado deve iniciar pelo fluxo protegido");
assert.match(worker,/nerdora-public-v6/,"o cache público deve ser renovado");
assert.match(css,/\.nerdora-splash/);
assert.match(css,/@media\(max-width:520px\)/,"a entrada deve ter ajuste para celulares");
assert.match(css,/@media\(prefers-reduced-motion:reduce\)/,"a animação deve respeitar redução de movimento");

console.log("Fluxo de autenticação e Splash Screen verificado.");
