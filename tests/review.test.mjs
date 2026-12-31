import test from "node:test";
import assert from "node:assert/strict";
import { creditCycle } from "../lib/review/credit-cycle.ts";
import { readJson } from "../lib/security/request.ts";
import { isGoogleReviewUrl, isWebsiteUrl } from "../lib/validation/urls.ts";
import { generateGemini } from "../lib/review/gemini.ts";

const start = new Date("2027-01-01T10:00:00+05:30");
const end = new Date("2028-01-01T10:00:00+05:30");
const at = (value) => creditCycle(start, end, new Date(value));

test("50 credits unlock immediately; day 2 includes unused day 1 credits", () => {
  const day1 = at("2027-01-01T23:59:59+05:30");
  const day2 = at("2027-01-02T00:00:00+05:30");
  assert.equal(day1.unlocked, 50);
  assert.equal(day2.unlocked - 25, 75);
  assert.equal(day1.key, day2.key);
});
test("cycle resets after day 30 and caps annual unlocks", () => {
  const last = at("2027-01-30T23:59:59+05:30");
  const next = at("2027-01-31T00:00:00+05:30");
  assert.equal(last.unlocked, 1500);
  assert.equal(next.unlocked, 50);
  assert.notEqual(last.key, next.key);
  assert.equal(at("2027-12-31T23:59:59+05:30").cycle, 12);
  assert.equal(at("2027-12-31T23:59:59+05:30").unlocked, 1500);
});
test("inactive, not-yet-active, expired and invalid dates return null", () => {
  assert.equal(creditCycle(null, end), null);
  assert.equal(at("2027-01-01T09:59:59+05:30"), null);
  assert.equal(at(end), null);
  assert.equal(creditCycle(new Date(NaN), end, start), null);
});
test("only supported HTTPS Google review destinations are allowed", () => {
  for (const url of ["https://g.page/r/abc/review", "https://g.page/abc/review", "https://search.google.com/local/writereview?placeid=abc"]) assert.equal(isGoogleReviewUrl(url), true);
  for (const url of ["https://g.page.evil.com/r/abc/review", "javascript:alert(1)", "http://g.page/r/abc/review", "https://user@g.page/r/abc/review", "https://g.page:444/r/abc/review", "https://search.google.com/local/writereview"]) assert.equal(isGoogleReviewUrl(url), false);
  assert.equal(isWebsiteUrl("javascript:alert(1)"), false);
});
const request = (body, headers = {"content-type":"application/json"}) => new Request("http://localhost", { method:"POST", body, headers });
test("bounded JSON parser accepts valid JSON and rejects invalid, oversize, wrong content type", async () => {
  assert.deepEqual(await readJson(request('{"rating":5}')), { rating: 5 });
  assert.equal(await readJson(request("{")), null);
  assert.equal(await readJson(request('{"rating":5}'), 4), null);
  assert.equal(await readJson(request("{}", {"content-type":"text/plain"})), null);
});
test("Gemini success returns only draft text and reports billed tokens", async (t) => {
  let calls = 0, usage;
  t.mock.method(globalThis, "fetch", async (_url, options) => {
    calls++;
    assert.equal(options.headers["x-goog-api-key"], "test-only");
    return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ thought: true, text: "internal" }, { text: "Friendly staff." }] } }], usageMetadata: { promptTokenCount: 100, totalTokenCount: 130 } });
  });
  const result = await generateGemini("test-only", "system", "customer", async (input, output) => { usage = [input, output]; });
  assert.deepEqual(result, { kind: "ok", review: "Friendly staff." });
  assert.deepEqual(usage, [100, 30]);
  assert.equal(calls, 1);
});
test("only transient HTTP errors and transport errors allow Groq fallback", async (t) => {
  const noUsage = async () => {};
  let status = 429;
  const mocked = t.mock.method(globalThis, "fetch", async () => new Response(null, { status }));
  for (const s of [408, 429, 500, 503]) {
    status = s;
    assert.equal((await generateGemini("test-only", "s", "u", noUsage)).kind, "transient");
  }
  for (const s of [400, 401, 403, 404]) {
    status = s;
    assert.equal((await generateGemini("test-only", "s", "u", noUsage)).kind, "invalid");
  }
  mocked.mock.mockImplementation(async () => { throw new Error("offline"); });
  assert.equal((await generateGemini("test-only", "s", "u", noUsage)).kind, "transient");
});
test("safety blocks and unusable output never trigger fallback", async (t) => {
  let body = { promptFeedback: { blockReason: "SAFETY" } };
  t.mock.method(globalThis, "fetch", async () => Response.json(body));
  const run = () => generateGemini("test-only", "s", "u", async () => {});
  assert.equal((await run()).kind, "rejected");
  body = { candidates: [{ finishReason: "SAFETY" }] };
  assert.equal((await run()).kind, "rejected");
  body = { candidates: [{ finishReason: "MAX_TOKENS" }] };
  assert.equal((await run()).kind, "invalid");
  body = {};
  assert.equal((await run()).kind, "invalid");
});
