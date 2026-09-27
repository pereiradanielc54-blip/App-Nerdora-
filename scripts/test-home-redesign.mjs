import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const page=readFileSync("app/page.tsx","utf8");
const social=readFileSync("app/social-ui.tsx","utf8");
const css=readFileSync("app/features.css","utf8");

assert(page.includes("Bem-vindo de volta"));
assert(page.includes("O que você está assistindo hoje?"));
assert(page.includes("function ContinueWatching"));
assert(page.includes("titles={lists.watching}"));
assert(page.includes("function HomeRightRail"));
assert(page.includes("Sugestões para você"));
assert(page.includes("Em alta na Nerdora"));
assert(page.includes("action:person.following?\"unfollow\":\"follow\""));
assert(page.includes("openProfile(person.username)"));
assert(page.includes("openAnime(trend)"));
assert(page.includes("placeholder=\"Busque animes, filmes, séries ou usuários...\""));
assert(!page.includes("CONEXÕES</small><h3>Encontre sua comunidade"));
assert(!page.includes("SEU ESPAÇO</small>"));
assert(social.includes('[["foryou","Para você"],["following","Seguindo"]]'));
assert(!social.includes('["saved","Salvos"]'));
assert(css.includes("@media(min-width:768px) and (max-width:1199px)"));
assert(css.includes("@media(max-width:767px)"));
assert(css.includes("scroll-snap-type:x mandatory"));
assert(css.includes("grid-template-columns:minmax(0,1fr) 310px"));
console.log("PASS: home social redesign, real-list continuation, suggestions, trends, actions and responsive breakpoints.");
