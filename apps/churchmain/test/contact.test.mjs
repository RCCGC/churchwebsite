import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import contact from "../api/contact.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

const submission = {
  topic: "Planning a visit",
  fullname: "Jane Doe",
  email: "jane@example.com",
  phone: "(306) 555-0123",
  message: "Is there parking?\nWe are a family of four.",
};

/** Posts to the form handler with fetch stubbed, so no real email is ever sent. */
async function post(body, { key = "nm_test_key", status = 202, method = "POST", headers = {}, fail } = {}) {
  const realFetch = globalThis.fetch;
  const saved = { ...process.env };
  const sent = [];
  for (const name of ["CHURCH_MAIN_FROM_EMAIL", "CHURCH_MAIN_TO_EMAIL", "NIGHTMAIL_API_KEY"]) delete process.env[name];
  if (key) process.env.NIGHTMAIL_API_KEY = key;
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), headers: init.headers, body: JSON.parse(init.body) });
    if (fail) throw fail;
    return new Response("{}", { status });
  };
  try {
    const response = await contact.fetch(
      new Request("https://www.rccgcornerstonesk.ca/api/contact", {
        method,
        headers: { "Content-Type": "application/json", host: "www.rccgcornerstonesk.ca", ...headers },
        body: method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
      }),
    );
    return { status: response.status, headers: response.headers, data: await response.json(), sent };
  } finally {
    globalThis.fetch = realFetch;
    process.env = saved;
  }
}

test("a message goes to the church inbox through Nightmail, with replies going to the sender", async () => {
  const { status, data, sent } = await post(submission);
  assert.equal(status, 200);
  assert.equal(data.ok, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://nightmail.dev/v1/emails/send");
  assert.equal(sent[0].headers.Authorization, "Bearer nm_test_key");
  assert.equal(sent[0].body.from, "RCCG Cornerstone Assembly <alerts@rccgcornerstonesk.ca>");
  assert.equal(sent[0].body.to, "connect@rccgcornerstonesk.ca");
  assert.deepEqual(sent[0].body.replyTo, ["jane@example.com"]);
  assert.equal(sent[0].body.subject, "[Church website] Planning a visit — Jane Doe");
  assert.match(sent[0].body.text, /^New message from the Church website\n/);
  assert.match(sent[0].body.text, /\(306\) 555-0123/);
  assert.match(sent[0].body.text, /Is there parking\?\nWe are a family of four\./);
});

test("phone and topic are optional, and an unknown topic is not passed on", async () => {
  const plain = await post({ fullname: "Jane", email: "jane@example.com", message: "Hello" });
  assert.equal(plain.status, 200);
  assert.match(plain.sent[0].body.text, /^Topic: General enquiry$/m);
  assert.doesNotMatch(plain.sent[0].body.text, /Phone:/);

  const madeUp = await post({ ...submission, topic: "Buy now" });
  assert.doesNotMatch(JSON.stringify(madeUp.sent[0].body), /Buy now/);
});

test("missing, invalid or overlong details are refused before anything is sent", async () => {
  for (const [change, expected] of [
    [{ fullname: "  " }, /your name/],
    [{ email: "" }, /valid email/],
    [{ email: "jane@example" }, /valid email/],
    [{ email: "jane@example.com, other@example.com" }, /valid email/],
    [{ message: " \n " }, /your message/],
    [{ message: "a".repeat(4001) }, /too long/],
  ]) {
    const { status, data, sent } = await post({ ...submission, ...change });
    assert.equal(status, 400, JSON.stringify(change).slice(0, 80));
    assert.match(data.error, expected);
    assert.equal(sent.length, 0);
  }
  assert.equal((await post("not json")).status, 400);
});

test("typed text cannot add HTML or extra email headers", async () => {
  const { sent } = await post({
    ...submission,
    fullname: "Jane\r\nBcc: other@example.com",
    message: "<script>alert(1)</script>",
  });
  assert.doesNotMatch(sent[0].body.subject, /[\r\n]/);
  assert.ok(!sent[0].body.html.includes("<script>"));
  assert.ok(sent[0].body.html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
});

test("spam that fills the hidden field looks accepted but is never sent", async () => {
  const { status, sent } = await post({ ...submission, website: "https://spam.example" });
  assert.equal(status, 200);
  assert.equal(sent.length, 0);
});

test("only POST requests from our own website are accepted", async () => {
  const get = await post(null, { method: "GET" });
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("allow"), "POST");

  const elsewhere = await post(submission, { headers: { origin: "https://example.com" } });
  assert.equal(elsewhere.status, 403);
  assert.equal(elsewhere.sent.length, 0);

  const ours = await post(submission, { headers: { origin: "https://www.rccgcornerstonesk.ca" } });
  assert.equal(ours.status, 200);
});

test("one visitor cannot flood the inbox", async () => {
  const headers = { "x-real-ip": "203.0.113.7" };
  for (let i = 0; i < 30; i += 1) assert.equal((await post(submission, { headers })).status, 200);
  const blocked = await post(submission, { headers });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.sent.length, 0);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
});

test("a message is never reported as sent when delivery fails", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const noKey = await post(submission, { key: "" });
  assert.equal(noKey.status, 503);
  assert.equal(noKey.data.code, "NOT_CONFIGURED");
  assert.match(noKey.data.error, /connect@rccgcornerstonesk\.ca/);
  assert.equal(noKey.sent.length, 0);

  const refused = await post(submission, { status: 422 });
  assert.equal(refused.status, 502);
  assert.equal(refused.data.ok, false);

  const offline = await post(submission, { fail: new Error("Bearer nm_test_key") });
  assert.equal(offline.status, 502);
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map((call) => call.arguments)), /nm_test_key/);
});

test("the form and the API agree on topics and length limits", async () => {
  const form = await read("../src/components/contact/enquiry-form.astro");
  const api = await read("../api/contact.js");
  const offered = [...form.matchAll(/\{ value: "([^"]+)", about:/g)].map((m) => m[1]);
  const accepted = [...api.match(/ALLOWED_TOPICS = new Set\(\[([^\]]+)\]/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(offered.length > 0);
  assert.deepEqual(offered, accepted);

  const limits = [...form.matchAll(/maxlength="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(limits, [140, 254, 40, 4000]);
});

test("links that promise a certain form or topic open it", async () => {
  const hub = await read("../src/components/contact/prayer-request.astro");
  const form = await read("../src/components/contact/enquiry-form.astro");
  for (const page of ["../src/layouts/layout.astro", "../src/components/home/story-bento.astro"]) {
    assert.match(await read(page), /\/contact\?form=prayer#contact-forms/);
  }
  for (const page of ["detail-page", "directory-page"]) {
    assert.match(await read(`../src/components/organizations/${page}.astro`), /\/contact\?about=joining#contact-forms/);
  }
  assert.match(hub, /id: "prayer"/);
  assert.match(hub, /id="contact-forms"/);
  assert.match(form, /about: "joining"/);
});
