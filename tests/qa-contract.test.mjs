import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const proxy = readFileSync(new URL("../api/[...path].js", import.meta.url), "utf8");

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
