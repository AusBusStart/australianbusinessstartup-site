import assert from "node:assert/strict";
import test from "node:test";
import { handleChat } from "./worker.mjs";
import { isAllowedUrl, sanitizeLinks } from "./pages.mjs";

const ORIGIN = "https://australianbusinessstartup.com.au";

function req(path, { method = "POST", origin = ORIGIN, body, ip = "203.0.113.10" } = {}) {
  const headers = { "cf-connecting-ip": ip };
  if (origin) headers.Origin = origin;
  if (body !== undefined) headers["content-type"] = "application/json";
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
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/trade-marks-australia.html"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/guides/bookkeeping-basics-australia.html"), true);
  assert.equal(isAllowedUrl("/privacy.html"), true);
  assert.equal(isAllowedUrl("https://www.facebook.com/groups/AusBusStart"), true);
  assert.equal(isAllowedUrl("https://australianbusinessstartup.com.au/made-up.html"), false);
  assert.deepEqual(
    sanitizeLinks([{ title: "Guides", url: "/guides/" }]),
    [{ title: "Guides", url: "https://australianbusinessstartup.com.au/guides/" }],
  );
});
