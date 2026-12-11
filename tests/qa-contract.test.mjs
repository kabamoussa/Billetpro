import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const proxy = readFileSync(new URL("../api/[...path].js", import.meta.url), "utf8");
const nestedApiPrefixes = ["auth", "organizer", "tickets", "wallet", "webhooks"];
const nestedProxies = Object.fromEntries(nestedApiPrefixes.map(prefix => [prefix, readFileSync(new URL("../api/" + prefix + "/[...path].js", import.meta.url), "utf8")]));

test("mobile viewport permits user zoom", () => {
  assert.match(html, /name="viewport"[^>]*initial-scale=1/);
  assert.doesNotMatch(html, /user-scalable\s*=\s*no|maximum-scale\s*=\s*1/i);
});

test("keyboard focus indicators are present", () => {
  assert.match(html, /:focus-visible/);
});

test("reduced-motion preference is respected", () => {
  assert.match(html, /prefers-reduced-motion\s*:\s*reduce/);
});

test("authentication controls and recovery actions exist", () => {
  for (const id of ["authDialog", "authForm", "authSubmit", "authForgotPassword", "authBack", "authResendCode", "authVerificationCode", "authResetCode", "authNewPassword"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  for (const route of ["/api/auth/login", "/api/auth/register", "/api/auth/verify-email", "/api/auth/forgot-password", "/api/auth/reset-password", "/api/auth/resend-verification"]) {
    assert.ok(html.includes(route), "Missing auth route: " + route);
  }
});

test("login accepts existing passwords while registration enforces backend minimum", () => {
  assert.ok(html.includes("$('authPassword').minLength=reg?8:0"));
  assert.ok(html.includes("visibleField('authPassword',reg||mode==='login')"));
});

test("same-origin proxy forwards the admin bootstrap header", () => {
  assert.match(proxy, /x-admin-bootstrap-token/);
  assert.match(proxy, /authorization/);
});

test("frontend API calls use the same-origin Vercel proxy on previews and production", () => {
  assert.match(html, /window\.BILLETPRO_API_URL\s*=\s*""/);
  assert.match(html, /window\.BILLETPRO_API_URL\s*\?\?/);
  assert.match(proxy, /fetch\(BACKEND\s*\+\s*path/);
  assert.match(proxy, /headers\.origin\s*=\s*"https:\/\/billetpro\.vercel\.app"/);
  for (const prefix of nestedApiPrefixes) {
    assert.match(nestedProxies[prefix], new RegExp("fetch\\(BACKEND \\+ path"));
    assert.match(nestedProxies[prefix], new RegExp('path\\.startsWith\\("/api/' + prefix + '/"\\)'));
  }
  for (const file of [
    "../api/events/[id]/index.js", "../api/events/[id]/image.js", "../api/orders/[id]/status.js",
    "../api/collections/[id]/index.js", "../api/votes/[id]/index.js",
    "../api/collections/[id]/contributions.js", "../api/collections/[id]/close.js",
    "../api/votes/[id]/purchases.js", "../api/votes/[id]/price.js",
    "../api/votes/[id]/close.js", "../api/votes/[id]/ballots.js",
    "../api/admin/wallet/[...path].js", "../api/admin/events/[...path].js"
  ]) assert.match(readFileSync(new URL(file, import.meta.url), "utf8"), /fetch\\(BACKEND\\+path/);
});

test("authentication has one submit controller and opens the account after server confirmation", () => {
  assert.equal((html.match(/id="billetpro-independent-auth-controller"/g) || []).length, 0);
  assert.match(html, /function authSubmit\(e\)/);
  assert.match(html, /await openAccount\('orders'\)/);
  assert.match(html, /localStorage\.setItem\('bp_token',state\.token\)/);
});

test("candidate photos expose useful alternative text", () => {
  assert.match(html, /Photo du candidat/);
});

test("offline scanner asset is present and referenced", () => {
  assert.match(html, /offline-scanner\.js/);
  readFileSync(new URL("../offline-scanner.js", import.meta.url), "utf8");
});

test("no obvious private key or provider secret is hard-coded in the public page", () => {
  assert.doesNotMatch(html, /sk_live_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/);
});

test("authentication API errors are normalized into readable messages", () => {
  assert.ok(html.includes("function humanMessage(value,fallback)"));
  assert.ok(html.includes("humanMessage(data.message,'')"));
  assert.ok(html.includes("humanMessage(data.error,'')"));
  assert.doesNotMatch(html, /say\(err\s*\)/);
});

test("mobile fallback event catalog formats ISO dates for readers", () => {
  assert.ok(html.includes("friendlyDate(e.eventDate||e.event_date||e.date)"));
  assert.ok(html.includes("new Intl.DateTimeFormat('fr-FR'"));
  assert.doesNotMatch(html, /esc\(e\.eventDate\|\|e\.date\|\|'Date à confirmer'\)/);
});

const pages = readFileSync(new URL("../public-pages.js", import.meta.url), "utf8");
const pageStyles = readFileSync(new URL("../public-pages.css", import.meta.url), "utf8");
const vercel = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));

test("public page router is valid JavaScript and exposes a useful 404", () => {
  assert.doesNotThrow(() => new vm.Script(pages));
  assert.match(pages, /Cette page est introuvable/);
  assert.match(pages, /window\.addEventListener\('popstate'/);
});

test("public routes include catalog, search, contact, help, organizers and legal pages", () => {
  for (const route of ["/evenements", "/recherche", "/contact", "/aide", "/organisateurs", "/conditions", "/confidentialite", "/mentions-legales"]) {
    assert.ok(pages.includes("'" + route + "'") || pages.includes('"' + route + '"'), "Missing route: " + route);
  }
  assert.ok(vercel.rewrites.some(rule => rule.source === "/evenements/:eventId"));
  assert.ok(vercel.rewrites.some(rule => rule.source === "/reservation/:eventId"));
  assert.ok(["/evenements", "/recherche", "/contact", "/aide", "/organisateurs", "/conditions", "/confidentialite", "/mentions-legales"].every(path => vercel.rewrites.some(rule => rule.source === path)));
  assert.ok(vercel.rewrites.every(rule => !rule.source.includes(":path*")), "A global SPA rewrite must not swallow /api/* routes.");
});

test("malformed deep links are handled without decoding the pathname twice", () => {
  assert.match(pages, /const pathNow=\(\)=>location\.pathname\.replace/);
  assert.ok(pages.includes("try{eventId=decodeURIComponent(path.split('/').pop()||'');}"));
  assert.ok(pages.includes("catch(_error){routePage.innerHTML=notFoundPage();return;}"));
  assert.match(pages, /if\(!eventId\)\{routePage\.innerHTML=notFoundPage\(\);return;\}/);
});

test("routed event search prevents the browser native form reload", () => {
  assert.match(pages, /if\(event\.target&&event\.target\.id==='searchForm'\)\{\s*event\.preventDefault\(\)/);
});

test("contact and newsletter forms only show success after successful server responses", () => {
  assert.match(pages, /postPublicForm\('\/api\/contact'/);
  assert.match(pages, /postPublicForm\('\/api\/newsletter'/);
  assert.match(pages, /!response\.ok\|\|data\.success!==true/);
});

test("mobile logout is hidden until a valid session exists and profile action opens profile data", () => {
  assert.match(html, /id="mobileLogout" hidden/);
  assert.match(html, /openAccount\('profile'\)/);
  assert.match(html, /data-tab="profile"/);
});

test("public page styles preserve keyboard focus and responsive layouts", () => {
  assert.match(pageStyles, /:focus-visible/);
  assert.match(pageStyles, /@media\(max-width:720px\)/);
  assert.match(pageStyles, /prefers-reduced-motion:reduce/);
});

test("new public pages do not embed provider credentials", () => {
  assert.doesNotMatch(pages + html, /sk_live_[A-Za-z0-9]{12,}|xkeysib-[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/);
});
