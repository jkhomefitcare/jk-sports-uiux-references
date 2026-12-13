#!/usr/bin/env node
/**
 * Smoke checks for the trainer platform paths that broke before:
 *  1. Guest POST /api/trainers/apply must NOT 401 (proxy segment bug:
 *     "/api/trainers/apply" matched the "/api/trainer" staff prefix).
 *     A validation error (400) proves the request reached the route.
 *  2. GET /api/trainers returns listed public profiles without phone numbers.
 *  3. GET /api/trainer/state signed-out returns 401 (proxy protection).
 *  4. GET /api/admin/state signed-out returns 401.
 *
 * Usage: node scripts/smoke-trainer-flow.mjs [baseUrl]
 * Default base: http://localhost:3000
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/+$/, "");
let failures = 0;

async function check(name, fn) {
  try {
    const detail = await fn();
    console.log(`PASS ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (e) {
    failures += 1;
    console.log(`FAIL ${name} — ${e instanceof Error ? e.message : e}`);
  }
}

await check("guest apply reaches route (not proxy 401)", async () => {
  const res = await fetch(`${base}/api/trainers/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) throw new Error(`401 from proxy: ${JSON.stringify(body)}`);
  if (res.status !== 400) throw new Error(`expected 400 validation, got ${res.status}: ${JSON.stringify(body)}`);
  return `400 ${body?.error?.message ?? ""}`;
});

await check("public trainers list", async () => {
  const res = await fetch(`${base}/api/trainers`);
  if (!res.ok) throw new Error(`status ${res.status}`);
  const body = await res.json();
  const list = Array.isArray(body) ? body : body.data;
  if (!Array.isArray(list)) throw new Error("not an array");
  if (list.some((t) => "phone" in t)) throw new Error("phone leaked in public payload");
  return `${list.length} trainers`;
});

await check("trainer state signed-out is 401", async () => {
  const res = await fetch(`${base}/api/trainer/state`);
  if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
});

await check("admin state signed-out is 401", async () => {
  const res = await fetch(`${base}/api/admin/state`);
  if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
});

await check("admin exercises signed-out is 401", async () => {
  const res = await fetch(`${base}/api/admin/exercises`);
  if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
});

await check("customer workouts signed-out is 401", async () => {
  const res = await fetch(`${base}/api/customer/workouts`);
  if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
});

await check("trainer claim signed-out is 401", async () => {
  const res = await fetch(`${base}/api/trainer/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bookingId: "nope" }),
  });
  if (res.status !== 401) throw new Error(`expected 401, got ${res.status}`);
});

await check("phone booking lookup returns array (no crash)", async () => {
  const res = await fetch(`${base}/api/bookings?phone=9876543210`);
  if (!res.ok) throw new Error(`status ${res.status}`);
  const body = await res.json();
  const list = Array.isArray(body) ? body : body.data;
  if (!Array.isArray(list)) throw new Error("not an array");
});

console.log(failures ? `\n${failures} check(s) failed` : "\nAll trainer-flow smoke checks passed");
process.exit(failures ? 1 : 0);
