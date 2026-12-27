import { test } from "node:test";
import assert from "node:assert/strict";
import { BanoraClient, BanoraApiError } from "../dist/index.js";

const fakeFetch = (handler) => async (url, init) => {
  const { status, body } = handler(url, init);
  return { ok: status < 300, status, json: async () => body };
};

test("lookup sends bearer key and returns parsed result", async () => {
  let seen;
  const client = new BanoraClient({
    apiKey: "bna_test",
    baseUrl: "http://banora.test/",
    fetchImpl: fakeFetch((url, init) => { seen = { url, init }; return { status: 200, body: { banned: true, blacklisted: false, bans: [], blacklists: [], identity: {} } }; }),
  });
  const r = await client.lookup("minecraft", "uuid-1");
  assert.equal(r.banned, true);
  assert.match(seen.url, /banora\.test\/v1\/integrations\/lookup\?platform=minecraft&identifier=uuid-1/);
  assert.equal(seen.init.headers.Authorization, "Bearer bna_test");
});

test("lookup maps 404 to null and isSanctioned follows", async () => {
  const client = new BanoraClient({ apiKey: "k", fetchImpl: fakeFetch(() => ({ status: 404, body: { error: { code: "NOT_FOUND", message: "nope" } } })) });
  assert.equal(await client.lookup("discord", "123"), null);
  assert.equal(await client.isSanctioned("discord", "123"), false);
});

test("403 surfaces as BanoraApiError with code", async () => {
  const client = new BanoraClient({ apiKey: "k", fetchImpl: fakeFetch(() => ({ status: 403, body: { error: { code: "FORBIDDEN", message: "lacks scope" } } })) });
  await assert.rejects(() => client.lookup("minecraft", "x"), (e) => e instanceof BanoraApiError && e.status === 403 && e.code === "FORBIDDEN");
});

test("submitReport posts JSON report", async () => {
  let seenBody;
  const client = new BanoraClient({ apiKey: "k", fetchImpl: fakeFetch((_u, init) => { seenBody = JSON.parse(init.body); return { status: 201, body: { report: { id: "r1", status: "pending_local_review" } } }; }) });
  const r = await client.submitReport({ source: "minecraft", platform: "minecraft", platformUserId: "u1", category: "cheating", summary: "fly" });
  assert.equal(r.report.status, "pending_local_review");
  assert.equal(seenBody.category, "cheating");
});
