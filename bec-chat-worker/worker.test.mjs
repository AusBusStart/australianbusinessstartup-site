import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  brisbaneDate,
  brisbaneDateDaysAgo,
  handleChat,
  matchedSlugsFromLinks,
  purgeTopicNotes,
  recordTopicNote,
  sanitiseTopicNote,
  scheduled,
} from "./worker.mjs";
import worker from "./worker.mjs";
import { isAllowedUrl, sanitizeLinks } from "./pages.mjs";

const ORIGIN = "https://australianbusinessstartup.com.au";

function req(path, { method = "POST", origin = ORIGIN, body, ip = "203.0.113.10", userAgent } = {}) {
  const headers = { "cf-connecting-ip": ip };
  if (origin) headers.Origin = origin;
  if (body !== undefined) headers["content-type"] = "application/json";
  if (userAgent) headers["user-agent"] = userAgent;
  return new Request(`https://chat.australianbusinessstartup.com.au${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

test("OPTIONS from the site origin is allowed", async () => {
  const res = await handleChat(req("/api/chat", { method: "OPTIONS" }), {});
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), ORIGIN);
});

test("OPTIONS from another origin is refused", async () => {
  const res = await handleChat(req("/api/chat", { method: "OPTIONS", origin: "https://evil.example" }), {});
  assert.equal(res.status, 403);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), null);
});

test("POST from another origin is refused", async () => {
  const res = await handleChat(req("/api/chat", { origin: "https://evil.example", body: { question: "ABN" } }), {});
  assert.equal(res.status, 403);
});

test("rejects a missing question", async () => {
  const res = await handleChat(req("/api/chat", { body: {} }), {});
  assert.equal(res.status, 400);
});

test("rejects a question longer than 300 characters", async () => {
  const res = await handleChat(req("/api/chat", { body: { question: "a".repeat(301) } }), {});
  assert.equal(res.status, 400);
});

test("returns 429 when the rate limiter denies the request", async () => {
  const env = {
    CHAT_RATE_LIMITER: {
      async limit() {
        return { success: false };
      },
    },
    AI: {
      async run() {
        throw new Error("AI should not run");
      },
    },
  };
  const res = await handleChat(req("/api/chat", { body: { question: "How do I get an ABN?" } }), env);
  assert.equal(res.status, 429);
});

test("returns sanitised AI links and never invents URLs", async () => {
  const env = {
    CHAT_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
    AI: {
      async run() {
        return {
          response: JSON.stringify({
            reply: "The ABN guide explains how to apply for free.",
            links: [
              { title: "How to apply for an ABN", url: "https://australianbusinessstartup.com.au/guides/how-to-apply-for-an-abn.html" },
              { title: "Made up", url: "https://australianbusinessstartup.com.au/not-a-real-page.html" },
              { title: "Off site", url: "https://example.com/" },
            ],
          }),
        };
      },
    },
  };
  const res = await handleChat(req("/api/chat", { body: { question: "How do I get an ABN?" }, ip: "203.0.113.20" }), env);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.reply, "The ABN guide explains how to apply for free.");
  assert.deepEqual(data.links, [
    {
      title: "How to apply for an ABN",
      url: "https://australianbusinessstartup.com.au/guides/how-to-apply-for-an-abn.html",
    },
  ]);
});

test("AI failure returns 502 so the browser can fall back", async () => {
  const env = {
    CHAT_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
    AI: {
      async run() {
        throw new Error("quota");
      },
    },
  };
  const res = await handleChat(req("/api/chat", { body: { question: "GST" }, ip: "203.0.113.30" }), env);
  assert.equal(res.status, 502);
});

test("allowlist accepts every verified site path and the Facebook group", () => {
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/is-my-business-idea-viable.html"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/trade-marks-australia.html"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/bookkeeping-basics-australia.html"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/business-licences-and-permits-australia.html"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/business-insurance-australia.html"), true);
  assert.equal(isAllowedUrl("/privacy.html"), true);
  assert.equal(isAllowedUrl("https://www.facebook.com/groups/AusBusStart"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/made-up.html"), false);
  assert.deepEqual(
    sanitizeLinks([{ title: "Guides", url: "/guides/" }]),
    [{ title: "Guides", url: "https://australianbusinessstartup.com.au/guides/" }],
  );
});

function topicDb({ calls = [], writeError = false } = {}) {
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async run() {
              calls.push({ sql, args });
              if (writeError) throw new Error("d1 write failed");
              return { success: true };
            },
          };
        },
      };
    },
  };
}

function waitCtx() {
  const pending = [];
  return {
    pending,
    waitUntil(promise) {
      pending.push(promise);
    },
    async flush() {
      await Promise.all(pending);
    },
  };
}

test("sanitiser keeps a generic 5–10 word topic note", () => {
  assert.equal(
    sanitiseTopicNote('  "registering a food business in Queensland"  '),
    "registering a food business in Queensland",
  );
  assert.equal(sanitiseTopicNote("setting up a Pty Ltd company"), "setting up a Pty Ltd company");
  assert.equal(sanitiseTopicNote("trademarking a business name"), "trademarking a business name");
});

test("sanitiser strips quotes, control characters and extra whitespace", () => {
  assert.equal(
    sanitiseTopicNote("  registering\u0000 a   food\nbusiness in Queensland  "),
    "registering a food business in Queensland",
  );
});

test("sanitiser rejects email, URL, phone, ABN and length problems", () => {
  assert.equal(sanitiseTopicNote("email me at founder@example.com about GST"), null);
  assert.equal(sanitiseTopicNote("see https://example.com for ABN help"), null);
  assert.equal(sanitiseTopicNote("visit www.example.com for grants"), null);
  assert.equal(sanitiseTopicNote("call 0412 345 678 about an ABN"), null);
  assert.equal(sanitiseTopicNote("my ABN is 51824753556 please"), null);
  assert.equal(sanitiseTopicNote("TFN 123456782 question"), null);
  assert.equal(sanitiseTopicNote("hello"), null);
  assert.equal(sanitiseTopicNote("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen"), null);
  assert.equal(sanitiseTopicNote("a".repeat(101) + " topic"), null);
  assert.equal(sanitiseTopicNote(null), null);
  assert.equal(sanitiseTopicNote("null"), null);
});

test("Brisbane date formatting uses Australia/Brisbane calendar days", () => {
  assert.equal(brisbaneDate(new Date("2026-12-20T13:30:00.000Z")), "2026-12-20");
  assert.equal(brisbaneDate(new Date("2026-12-20T14:30:00.000Z")), "2026-12-21");
  assert.equal(brisbaneDateDaysAgo(90, new Date("2026-12-21T02:00:00.000Z")), "2026-09-22");
});

test("matched slugs are comma-separated, or unmatched when nothing matched", () => {
  assert.equal(matchedSlugsFromLinks([]), "unmatched");
  assert.equal(
    matchedSlugsFromLinks([
      { title: "ABN", url: "https://australianbusinessstartup.com.au/guides/how-to-apply-for-an-abn.html" },
      { title: "Guides", url: "https://australianbusinessstartup.com.au/guides/" },
    ]),
    "guides/how-to-apply-for-an-abn,guides",
  );
});

test("D1 insert stores date, sanitised note and slugs, then purges notes older than 90 days", async () => {
  const calls = [];
  const env = { TOPIC_NOTES_DB: topicDb({ calls }) };
  const now = new Date("2026-12-21T02:00:00.000Z");
  const result = await recordTopicNote(env, {
    topicNote: "registering a food business in Queensland",
    links: [{ title: "Start", url: "https://australianbusinessstartup.com.au/guides/how-to-start-a-business-in-australia.html" }],
    now,
  });
  assert.equal(result.stored, true);
  assert.equal(calls.length, 2);
  assert.match(calls[0].sql, /INSERT INTO topic_notes/);
  assert.deepEqual(calls[0].args, [
    "2026-12-21",
    "registering a food business in Queensland",
    "guides/how-to-start-a-business-in-australia",
  ]);
  assert.equal(calls[0].args.join(" ").includes("203.0.113"), false);
  assert.match(calls[1].sql, /DELETE FROM topic_notes WHERE asked_date < \?/);
  assert.deepEqual(calls[1].args, ["2026-09-22"]);
});

test("unsafe topic notes are not inserted, but the 90-day purge still runs", async () => {
  const calls = [];
  const env = { TOPIC_NOTES_DB: topicDb({ calls }) };
  const result = await recordTopicNote(env, {
    topicNote: "email founder@example.com about GST",
    links: [],
    now: new Date("2026-12-21T02:00:00.000Z"),
  });
  assert.equal(result.stored, false);
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /DELETE FROM topic_notes/);
});

test("scheduled handler purges notes older than 90 days", async () => {
  const calls = [];
  const ctx = waitCtx();
  await scheduled({}, { TOPIC_NOTES_DB: topicDb({ calls }) }, ctx);
  await ctx.flush();
  assert.equal(calls.length, 1);
  assert.match(calls[0].sql, /DELETE FROM topic_notes WHERE asked_date < \?/);
  assert.match(calls[0].args[0], /^\d{4}-\d{2}-\d{2}$/);
});

test("missing TOPIC_NOTES_DB is a no-op for recording, purge and scheduled", async () => {
  assert.deepEqual(await recordTopicNote({}, { topicNote: "setting up a Pty Ltd company", links: [] }), { skipped: true });
  assert.deepEqual(await purgeTopicNotes({}), { skipped: true });
  const ctx = waitCtx();
  await scheduled({}, {}, ctx);
  await ctx.flush();
  assert.equal(ctx.pending.length, 1);
});

test("chat stores a topic note in waitUntil and still returns the reply if D1 fails", async () => {
  const calls = [];
  const ctx = waitCtx();
  const env = {
    CHAT_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
    AI: {
      async run() {
        return {
          response: JSON.stringify({
            reply: "The ABN guide explains how to apply for free.",
            links: [
              { title: "How to apply for an ABN", url: "https://australianbusinessstartup.com.au/guides/how-to-apply-for-an-abn.html" },
            ],
            topic_note: "applying for an Australian Business Number",
          }),
        };
      },
    },
    TOPIC_NOTES_DB: topicDb({ calls, writeError: true }),
  };
  const res = await handleChat(
    req("/api/chat", { body: { question: "How do I get an ABN?" }, ip: "203.0.113.40" }),
    env,
    ctx,
  );
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.reply, "The ABN guide explains how to apply for free.");
  assert.equal("topic_note" in data, false);
  await ctx.flush();
  assert.equal(calls.length >= 1, true);
  assert.equal(JSON.stringify(calls).includes("203.0.113.40"), false);
});

test("chat records a sanitised topic note without IP, user-agent or session data", async () => {
  const calls = [];
  const ctx = waitCtx();
  const env = {
    CHAT_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
    AI: {
      async run(_model, payload) {
        assert.equal(payload.response_format.json_schema.properties.topic_note.type.includes("string"), true);
        return {
          response: JSON.stringify({
            reply: "The business name guide covers when ASIC says you need a name.",
            links: [
              { title: "Register a business name", url: "https://australianbusinessstartup.com.au/guides/register-a-business-name.html" },
            ],
            topic_note: "registering a business name with ASIC",
          }),
        };
      },
    },
    TOPIC_NOTES_DB: topicDb({ calls }),
  };
  const request = req("/api/chat", {
    body: { question: "Do I need a business name?" },
    ip: "203.0.113.50",
    userAgent: "TestBrowser/1.0",
  });
  const res = await handleChat(request, env, ctx);
  assert.equal(res.status, 200);
  await ctx.flush();
  const insert = calls.find((call) => call.sql.includes("INSERT INTO topic_notes"));
  assert.ok(insert);
  assert.equal(insert.args[1], "registering a business name with ASIC");
  assert.equal(insert.args[2], "guides/register-a-business-name");
  const stored = JSON.stringify(insert.args);
  assert.equal(stored.includes("203.0.113.50"), false);
  assert.equal(stored.includes("TestBrowser"), false);
  assert.equal(stored.includes("Do I need a business name?"), false);
});

test("chat without TOPIC_NOTES_DB still answers and does not schedule D1 work", async () => {
  const ctx = waitCtx();
  const env = {
    CHAT_RATE_LIMITER: {
      async limit() {
        return { success: true };
      },
    },
    AI: {
      async run() {
        return {
          response: JSON.stringify({
            reply: "The GST guide covers the registration threshold.",
            links: [{ title: "GST registration basics", url: "https://australianbusinessstartup.com.au/guides/gst-registration-basics.html" }],
            topic_note: "GST registration threshold basics",
          }),
        };
      },
    },
  };
  const res = await handleChat(req("/api/chat", { body: { question: "GST threshold?" }, ip: "203.0.113.60" }), env, ctx);
  assert.equal(res.status, 200);
  assert.equal(ctx.pending.length, 0);
});

test("schema, wrangler config and default export cover D1, cron and scheduled purge", () => {
  const schema = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
  assert.match(schema, /CREATE TABLE IF NOT EXISTS topic_notes/);
  assert.match(schema, /asked_date TEXT NOT NULL/);
  assert.match(schema, /topic_note TEXT NOT NULL/);
  assert.match(schema, /matched_slugs TEXT NOT NULL DEFAULT ''/);
  const toml = readFileSync(new URL("./wrangler.toml", import.meta.url), "utf8");
  assert.match(toml, /\[observability\]\nenabled = false/);
  assert.match(toml, /crons = \["0 17 \* \* \*"\]/);
  assert.match(toml, /# binding = "TOPIC_NOTES_DB"/);
  assert.equal(typeof worker.scheduled, "function");
});
