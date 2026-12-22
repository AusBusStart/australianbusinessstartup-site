import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { handleRequest } from "./redirect.mjs";
import { FORMS, buildSignupPayload, emailDomainDelivers, handleSignup, isDisposableEmail } from "./signup.mjs";
import worker from "./worker.mjs";

const HOST = "https://go.australianbusinessstartup.com.au";

function post(body, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has("content-type")) headers.set("content-type", "application/x-www-form-urlencoded");
  if (!headers.has("accept")) headers.set("accept", "application/json");
  if (!headers.has("origin")) headers.set("origin", "https://australianbusinessstartup.com.au");
  return new Request(HOST + "/signup", { method: "POST", headers, body });
}

test("each form posts to its own Sender form", () => {
  assert.equal(FORMS["scam-watch"].senderFormId, "aM83XG");
  assert.equal(FORMS["scam-watch"].subscribeUrl, "https://stats.sender.net/forms/aM83XG/subscribe");
  assert.equal(FORMS["christmas-checklist"].senderFormId, "erkQzp");
  assert.equal(FORMS["christmas-checklist"].subscribeUrl, "https://stats.sender.net/forms/erkQzp/subscribe");
  assert.equal(FORMS["handbook"].senderFormId, "bk584X");
  assert.equal(FORMS["handbook"].subscribeUrl, "https://stats.sender.net/forms/bk584X/subscribe");
  assert.equal(FORMS["handbook"].requireFirstName, true);
  assert.equal(FORMS["handbook"].state, true);
  assert.notEqual(FORMS["scam-watch"].subscribeUrl, FORMS["christmas-checklist"].subscribeUrl);
  assert.notEqual(FORMS["handbook"].subscribeUrl, FORMS["christmas-checklist"].subscribeUrl);
  assert.notEqual(FORMS["handbook"].subscribeUrl, FORMS["scam-watch"].subscribeUrl);
});

test("Scam Watch payload keeps the state field name Sender expects, and the page URL with UTM params", () => {
  const built = buildSignupPayload(
    "scam-watch",
    { email: "Ada@Example.com ", firstname: " Ada ", state: "QLD" },
    "https://australianbusinessstartup.com.au/?utm_source=facebook&utm_medium=page_post&utm_campaign=scamwatch_fbpage#signup"
  );
  assert.equal(built.error, undefined);
  assert.equal(built.body.email, "ada@example.com");
  assert.equal(built.body.firstname, "Ada");
  assert.equal(built.body["{{state}}"], "QLD");
  assert.equal(built.body["{$state}"], undefined);
  assert.equal(built.body.site_visit, true);
  assert.equal(built.body.url.includes("utm_source=facebook"), true);
  assert.equal(built.body.url.includes("utm_medium=page_post"), true);
  assert.equal(built.body.url.includes("utm_campaign=scamwatch_fbpage"), true);
  assert.equal("state" in built.body, false);
  assert.equal("company_website" in built.body, false);
});

test("the checklist form does not send a state, and a blank first name is allowed", () => {
  const built = buildSignupPayload(
    "christmas-checklist",
    { email: "ada@example.com", firstname: "  ", state: "QLD" },
    "https://australianbusinessstartup.com.au/checklists/christmas-shutdown.html?utm_source=newsletter&utm_medium=email&utm_campaign=christmas_checklist"
  );
  assert.equal(built.error, undefined);
  assert.equal(built.body.firstname, undefined);
  assert.equal(built.body["{{state}}"], undefined);
  assert.equal(built.body.url.includes("utm_campaign=christmas_checklist"), true);
});

test("the handbook form sends a valid state, and a blank first name is rejected", () => {
  const built = buildSignupPayload(
    "handbook",
    { email: "ada@example.com", firstname: "Ada", state: "QLD" },
    "https://australianbusinessstartup.com.au/handbook.html?utm_source=newsletter&utm_medium=email&utm_campaign=handbook-newsletter"
  );
  assert.equal(built.error, undefined);
  assert.equal(built.body.firstname, "Ada");
  assert.equal(built.body["{$state}"], "QLD");
  assert.equal(built.body["{{state}}"], undefined);
  assert.equal("state" in built.body, false);
  assert.equal(built.body.url.includes("utm_campaign=handbook-newsletter"), true);

  const blank = buildSignupPayload(
    "handbook",
    { email: "ada@example.com", firstname: "  ", state: "QLD" },
    "https://australianbusinessstartup.com.au/handbook.html"
  );
  assert.equal(blank.error, "Enter your first name.");
  assert.equal(blank.status, 400);
});

test("the handbook form allows a blank state", () => {
  const built = buildSignupPayload(
    "handbook",
    { email: "ada@example.com", firstname: "Ada", state: "" },
    "https://australianbusinessstartup.com.au/handbook.html"
  );
  assert.equal(built.error, undefined);
  assert.equal(built.body.firstname, "Ada");
  assert.equal(built.body["{$state}"], undefined);
  assert.equal(built.body["{{state}}"], undefined);
});

test("the handbook form rejects a state that is not on the list", () => {
  const built = buildSignupPayload(
    "handbook",
    { email: "ada@example.com", firstname: "Ada", state: "California" },
    "https://australianbusinessstartup.com.au/handbook.html"
  );
  assert.equal(built.error, "Choose a state from the list, or leave it blank.");
  assert.equal(built.status, 400);
});

test("form=scam-watch with a valid state sends {{state}} and not {$state}", async () => {
  const seen = [];
  const response = await handleSignup(
    post("form=scam-watch&email=ada@example.com&firstname=Ada&state=QLD"),
    {
      fetch(url, init) {
        seen.push({ url, body: JSON.parse(init.body) });
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    }
  );
  assert.equal(response.status, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://stats.sender.net/forms/aM83XG/subscribe");
  assert.equal(seen[0].body["{{state}}"], "QLD");
  assert.equal(seen[0].body["{$state}"], undefined);
});

test("form=handbook with a valid state sends {$state} and not {{state}}", async () => {
  const seen = [];
  const response = await handleSignup(
    post("form=handbook&email=ada@example.com&firstname=Ada&state=QLD"),
    {
      fetch(url, init) {
        seen.push({ url, body: JSON.parse(init.body) });
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    }
  );
  assert.equal(response.status, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://stats.sender.net/forms/bk584X/subscribe");
  assert.equal(seen[0].body["{$state}"], "QLD");
  assert.equal(seen[0].body["{{state}}"], undefined);
});

test("a URL that is not our website is not forwarded", () => {
  const built = buildSignupPayload(
    "scam-watch",
    { email: "ada@example.com", firstname: "Ada", state: "" },
    "https://evil.example/phish?utm_source=facebook"
  );
  assert.equal(built.body.url, undefined);
  assert.equal(built.body.email, "ada@example.com");
});

test("Scam Watch requires a first name and a real email", () => {
  assert.equal(buildSignupPayload("scam-watch", { email: "ada@example.com", firstname: "" }, "").error, "Enter your first name.");
  assert.equal(buildSignupPayload("scam-watch", { email: "not-an-email", firstname: "Ada" }, "").error, "Enter a valid email address.");
  assert.equal(buildSignupPayload("nope", { email: "ada@example.com", firstname: "Ada" }, "").error, "That form is not available.");
});

test("the handbook form requires a first name", () => {
  assert.equal(buildSignupPayload("handbook", { email: "ada@example.com", firstname: "" }, "").error, "Enter your first name.");
  assert.equal(buildSignupPayload("handbook", { email: "ada@example.com", firstname: "  " }, "").status, 400);
});

test("a honeypot submission is accepted and is not sent to Sender", async () => {
  let called = false;
  const response = await handleSignup(
    post("form=scam-watch&email=ada@example.com&firstname=Ada&company_website=https://spam.example"),
    {
      fetch() {
        called = true;
        throw new Error("Sender should not be called");
      },
    }
  );
  assert.equal(called, false);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.success, true);
  assert.match(body.message, /You're subscribed/);
  assert.match(body.message, /Scam Watch guide/);
  assert.equal(/confirm/i.test(body.message), false);
});

test("success copy is single opt-in", () => {
  assert.equal(FORMS["scam-watch"].success, "You're subscribed! Your Scam Watch guide is on its way to your inbox.");
  assert.equal(
    FORMS["christmas-checklist"].success,
    "You're subscribed! Your Christmas shutdown checklist is on its way to your inbox."
  );
  assert.equal(
    FORMS["handbook"].success,
    "You're subscribed! Your Complete Starter Guides Handbook is on its way to your inbox."
  );
  assert.equal(/confirm/i.test(FORMS["scam-watch"].success), false);
  assert.equal(/confirm/i.test(FORMS["christmas-checklist"].success), false);
  assert.equal(/confirm/i.test(FORMS["handbook"].success), false);
});

test("a sign-up is posted to the matching Sender form and the success message is single opt-in", async () => {
  const seen = [];
  const response = await handleSignup(
    post(
      "form=christmas-checklist&email=ada@example.com&firstname=Ada&page=" +
        encodeURIComponent(
          "https://australianbusinessstartup.com.au/checklists/christmas-shutdown.html?utm_source=facebook&utm_medium=group_post&utm_campaign=christmas_checklist"
        )
    ),
    {
      fetch(url, init) {
        seen.push({ url, body: JSON.parse(init.body), headers: init.headers });
        return new Response(JSON.stringify({ success: true, subscriber_id: "hidden" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    }
  );
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://stats.sender.net/forms/erkQzp/subscribe");
  assert.equal(seen[0].body.email, "ada@example.com");
  assert.equal(seen[0].body.firstname, "Ada");
  assert.equal(seen[0].body.site_visit, true);
  assert.equal(seen[0].body.url.includes("utm_campaign=christmas_checklist"), true);
  assert.equal(seen[0].headers.Authorization, undefined);
  assert.equal("subscriber_id" in seen[0].body, false);
  const body = await response.json();
  assert.equal(body.success, true);
  assert.equal(body.message, "You're subscribed! Your Christmas shutdown checklist is on its way to your inbox.");
  assert.equal(/confirm/i.test(body.message), false);
  assert.equal(JSON.stringify(body).includes("hidden"), false);
});

test("a handbook sign-up is posted to the handbook Sender form", async () => {
  const seen = [];
  const response = await handleSignup(
    post(
      "form=handbook&email=ada@example.com&firstname=Ada&state=NSW&page=" +
        encodeURIComponent(
          "https://australianbusinessstartup.com.au/handbook.html?utm_source=newsletter&utm_medium=email&utm_campaign=handbook-newsletter"
        )
    ),
    {
      fetch(url, init) {
        seen.push({ url, body: JSON.parse(init.body), headers: init.headers });
        return new Response(JSON.stringify({ success: true, subscriber_id: "hidden" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    }
  );
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://stats.sender.net/forms/bk584X/subscribe");
  assert.equal(seen[0].body.email, "ada@example.com");
  assert.equal(seen[0].body.firstname, "Ada");
  assert.equal(seen[0].body.site_visit, true);
  assert.equal(seen[0].body["{$state}"], "NSW");
  assert.equal(seen[0].body["{{state}}"], undefined);
  assert.equal(seen[0].body.url.includes("utm_campaign=handbook-newsletter"), true);
  assert.equal(seen[0].headers.Authorization, undefined);
  const body = await response.json();
  assert.equal(body.success, true);
  assert.equal(body.message, "You're subscribed! Your Complete Starter Guides Handbook is on its way to your inbox.");
  assert.equal(/confirm/i.test(body.message), false);
});

test("a handbook sign-up with a blank state is posted without a state field", async () => {
  const seen = [];
  const response = await handleSignup(
    post("form=handbook&email=ada@example.com&firstname=Ada&state="),
    {
      fetch(url, init) {
        seen.push({ url, body: JSON.parse(init.body) });
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    }
  );
  assert.equal(response.status, 200);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, "https://stats.sender.net/forms/bk584X/subscribe");
  assert.equal(seen[0].body.firstname, "Ada");
  assert.equal(seen[0].body["{$state}"], undefined);
  assert.equal(seen[0].body["{{state}}"], undefined);
});

test("a handbook sign-up with a blank first name is rejected before Sender is called", async () => {
  let called = false;
  const response = await handleSignup(
    post("form=handbook&email=ada@example.com&firstname=&state=QLD"),
    {
      fetch() {
        called = true;
        throw new Error("Sender should not be called");
      },
    }
  );
  assert.equal(called, false);
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.message, "Enter your first name.");
});

test("a handbook sign-up with an invalid state is rejected before Sender is called", async () => {
  let called = false;
  const response = await handleSignup(
    post("form=handbook&email=ada@example.com&firstname=Ada&state=California"),
    {
      fetch() {
        called = true;
        throw new Error("Sender should not be called");
      },
    }
  );
  assert.equal(called, false);
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.message, "Choose a state from the list, or leave it blank.");
});

test("the Sender fetch uses redirect manual, which Workers allow", async () => {
  let redirectMode;
  await handleSignup(post("form=scam-watch&email=ada@example.com&firstname=Ada"), {
    fetch(url, init) {
      redirectMode = init.redirect;
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    },
  });
  assert.equal(redirectMode, "manual");
  assert.notEqual(redirectMode, "error");
});

test("another website cannot use the sign-up address", async () => {
  let called = false;
  const response = await handleSignup(
    post("form=scam-watch&email=ada@example.com&firstname=Ada", {
      headers: { origin: "https://evil.example", accept: "application/json", "content-type": "application/x-www-form-urlencoded" },
    }),
    {
      fetch() {
        called = true;
      },
    }
  );
  assert.equal(called, false);
  assert.equal(response.status, 403);
});

test("the website origin is allowed to read the JSON response", async () => {
  const response = await handleSignup(
    new Request(HOST + "/signup", {
      method: "OPTIONS",
      headers: { origin: "https://www.australianbusinessstartup.com.au", "access-control-request-method": "POST" },
    }),
    {}
  );
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://www.australianbusinessstartup.com.au");
});

test("without JavaScript the form gets an HTML success page", async () => {
  const response = await handleSignup(
    new Request(HOST + "/signup", {
      method: "POST",
      headers: {
        origin: "https://australianbusinessstartup.com.au",
        "content-type": "application/x-www-form-urlencoded",
        accept: "text/html",
        referer: "https://australianbusinessstartup.com.au/?utm_source=facebook&utm_campaign=scamwatch_fbpage",
      },
      body: "form=scam-watch&email=ada@example.com&firstname=Ada&state=NSW",
    }),
    {
      fetch(url, init) {
        const body = JSON.parse(init.body);
        assert.equal(url, "https://stats.sender.net/forms/aM83XG/subscribe");
        assert.equal(body["{{state}}"], "NSW");
        assert.equal(body.url.includes("utm_campaign=scamwatch_fbpage"), true);
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      },
    }
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/html/);
  const html = await response.text();
  assert.match(html, /You're subscribed/);
  assert.equal(/confirm your email/i.test(html), false);
  assert.equal(html.includes("ada@example.com"), false);
});

test("/signup is not a tracked link", async () => {
  const events = [];
  const response = await handleRequest(
    new Request(HOST + "/signup", {
      method: "POST",
      headers: {
        origin: "https://australianbusinessstartup.com.au",
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json",
      },
      body: "form=scam-watch&email=not-an-email&firstname=Ada",
    }),
    {
      async loadLinks() {
        throw new Error("the link list is not needed");
      },
      record(event) {
        events.push(event);
      },
      fetch() {
        throw new Error("invalid email should be rejected first");
      },
    }
  );
  assert.equal(response.status, 400);
  assert.equal(events.length, 0);
  const body = await response.json();
  assert.match(body.message, /valid email/);
});

test("the pages no longer load Sender's embed, and the consent lines are the short ones", () => {
  const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const show = readFileSync(new URL("../show.html", import.meta.url), "utf8");
  const christmas = readFileSync(new URL("../checklists/christmas-shutdown.html", import.meta.url), "utf8");
  const handbook = readFileSync(new URL("../handbook.html", import.meta.url), "utf8");
  for (const html of [home, show, christmas, handbook]) {
    assert.equal(html.includes("cdn.sender.net"), false);
    assert.equal(html.includes("data-sender-form-id"), false);
    assert.equal(html.includes("stats.sender.net"), false);
    assert.equal(html.includes("universal.js"), false);
    assert.match(html, /We'll never sell your email/);
    assert.match(html, /<a href="\/privacy\.html">Privacy policy<\/a>/);
    assert.match(html, /class="cf-turnstile" data-sitekey="0x4AAAAAAGstx1k8kZ0bWl0H" data-theme="light"/);
    assert.match(html, /<script src="https:\/\/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js" async defer><\/script>/);
    assert.equal(html.includes("name=\"company_website\""), true);
    assert.match(html, /action="https:\/\/go\.australianbusinessstartup\.com\.au\/signup"/);
    assert.equal(/confirm your email/i.test(html), false);
    const widget = html.indexOf('class="cf-turnstile"');
    const consent = html.indexOf('class="consent"');
    const button = html.indexOf('type="submit"');
    assert.equal(widget < consent && consent < button, true);
  }
  assert.match(
    home,
    /receive the Scam Watch guide and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.match(
    show,
    /receive the Scam Watch guide and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.match(
    christmas,
    /receive the Christmas checklist and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.match(
    handbook,
    /receive the Complete Starter Guides Handbook and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.match(handbook, /<input type="hidden" name="form" value="handbook">/);
  assert.match(handbook, /<input type="hidden" name="page" value="\/handbook.html">/);
  assert.match(handbook, /Send me the handbook/);
  assert.match(
    handbook,
    /Enter your details and we'll send the PDF straight away. You'll also get our free newsletter \(usually fortnightly, with weekly issues during special series\). Unsubscribe any time with one click./
  );
  assert.equal(handbook.includes("Scam Watch guide"), false);
  assert.match(handbook, /<label for="signup-state">State \(or choose Prefer not to say\)<\/label>/);
  assert.match(handbook, /<select id="signup-state" name="state">/);
  assert.equal(handbook.includes('id="signup-state" name="state" required'), false);
  assert.match(handbook, /<label for="handbook-signup-name">First name<\/label>/);
  assert.equal(handbook.includes("First name (optional)"), false);
  assert.match(handbook, /id="handbook-signup-name"[^>]*required/);
  assert.equal(/\bfree book\b/i.test(handbook), false);
  assert.equal(/\be-?book\b/i.test(handbook), false);
  assert.equal(home.includes("Sender.net"), false);
  assert.equal(show.includes("Sender.net"), false);
  assert.equal(christmas.includes("Sender.net"), false);
  assert.equal(handbook.includes("Sender.net"), false);
});

test("the Complete Starter Guides Handbook PDF path is not linked from public pages or crawl files", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const forbidden = [
    "handbook/9f3c7a2e8b4d1056",
    "ABS-Complete-Starter-Guides-Handbook.pdf",
  ];
  const hits = [];
  function walk(dir) {
    for (const name of readdirSync(dir)) {
      if (name === ".git" || name === "node_modules") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      if (!/\.(html|xml|txt)$/.test(name)) continue;
      const text = readFileSync(path, "utf8");
      for (const needle of forbidden) {
        if (text.includes(needle)) hits.push(path.slice(root.length) + ":" + needle);
      }
    }
  }
  walk(root);
  assert.deepEqual(hits, []);
  const sitemap = readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8");
  const robots = readFileSync(new URL("../robots.txt", import.meta.url), "utf8");
  const llms = readFileSync(new URL("../llms.txt", import.meta.url), "utf8");
  assert.match(sitemap, /https:\/\/australianbusinessstartup\.com\.au\/handbook\.html/);
  assert.equal(sitemap.includes(".pdf"), false);
  assert.equal(robots.includes(".pdf"), false);
  assert.equal(llms.includes(".pdf"), false);
  assert.match(llms, /Complete Starter Guides Handbook/);
  const pdf = readFileSync(new URL("../handbook/9f3c7a2e8b4d1056/ABS-Complete-Starter-Guides-Handbook.pdf", import.meta.url));
  assert.equal(pdf.length, 394882);
  assert.equal(createHash("sha256").update(pdf).digest("hex"), "097a263a5211d54c0461abdf6cc52b1cd18170ac266451dc75735f006233f892");
});

test("the privacy policy still says where subscriber details are stored, and still names the APPs", () => {
  const html = readFileSync(new URL("../privacy.html", import.meta.url), "utf8");
  assert.match(html, /stored by Sender\.net in the European Union/);
  assert.match(html, /Australian Privacy Principles \(APPs\)/);
  assert.match(html, /free Scam Watch guide/);
  assert.match(html, /free guides or checklists/);
  assert.match(html, /our newsletter/);
  assert.match(html, /unsubscribe link/);
  assert.match(html, /admin@australianbusinessstartup\.com\.au/);
  assert.match(html, /Office of the Australian Information Commissioner/);
  assert.match(html, /Cloudflare Turnstile/);
  assert.match(html, /Cloudflare D1/);
  assert.match(html, /Spam Act 2003/);
  assert.match(html, /IP address/);
  assert.match(html, /wording version/);
  assert.match(html, /page URL/);
  assert.match(html, /Last updated: 21 December 2026/);
  assert.match(html, /Cloudflare, Inc\. is based in the United States and may process or store that information outside Australia\./);
  assert.match(html, /Google's public DNS service/);
  assert.match(html, /Cloudflare's DNS service/);
  assert.match(html, /full email address is not sent to Google or to Cloudflare/);
});

test("schema.sql matches the live consent table and indexes signups by IP and time", () => {
  const sql = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS signup_consent \(/);
  assert.match(sql, /id INTEGER PRIMARY KEY AUTOINCREMENT/);
  assert.match(sql, /created_at TEXT NOT NULL/);
  assert.match(sql, /email TEXT NOT NULL/);
  assert.match(sql, /name TEXT/);
  assert.match(sql, /form_key TEXT NOT NULL/);
  assert.match(sql, /form_url TEXT/);
  assert.match(sql, /ip_address TEXT/);
  assert.match(sql, /wording_commit TEXT/);
  assert.match(sql, /sender_status INTEGER/);
  assert.match(sql, /CREATE INDEX IF NOT EXISTS idx_signup_consent_ip_created ON signup_consent \(ip_address, created_at\)/);
});

const WORDING = "2026-12-13-single-opt-in";
const SCAM = "form=scam-watch&email=ada@example.com&firstname=Ada";

function senderOk(seen = []) {
  return (url, init) => {
    seen.push({ url: String(url), body: JSON.parse(init.body), redirect: init.redirect });
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  };
}

function dnsOk(calls = []) {
  return (url, init) => {
    calls.push({ url: String(url), accept: init.headers.Accept || init.headers.accept });
    const type = new URL(String(url)).searchParams.get("type");
    const answers = type === "MX" ? [{ type: 15, data: "10 mx.example.com." }] : [];
    return new Response(JSON.stringify({ Status: 0, Answer: answers }), { status: 200 });
  };
}

function turnstileOk(calls = [], success = true) {
  return (url, init) => {
    calls.push({ url: String(url), body: String(init.body) });
    return new Response(JSON.stringify({ success }), { status: 200 });
  };
}

function consentDb({ count = 0, readError = false, writeError = false, calls = [] } = {}) {
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              calls.push({ sql, args, op: "first" });
              if (readError) throw new Error("read failed for ada@example.com");
              return { n: count };
            },
            async run() {
              calls.push({ sql, args, op: "run" });
              if (writeError) throw new Error("write failed for ada@example.com");
              return { success: true };
            },
          };
        },
      };
    },
  };
}

function withIp(body, extra = {}) {
  const headers = new Headers(extra.headers || {});
  if (!headers.has("CF-Connecting-IP")) headers.set("CF-Connecting-IP", "203.0.113.9");
  return post(body, { ...extra, headers });
}

test("disposable domains are rejected and real domains are kept", () => {
  const blocked = [
    "mailinator.com",
    "guerrillamail.com",
    "tempmail.com",
    "10minutemail.com",
    "yopmail.com",
    "sharklasers.com",
    "trashmail.com",
    "throwaway.email",
    "fakeinbox.com",
    "getnada.com",
    "dispostable.com",
    "maildrop.cc",
  ];
  for (const domain of blocked) {
    assert.equal(isDisposableEmail(`ada@${domain}`), true, domain);
    assert.equal(isDisposableEmail(`ada@inbox.${domain}`), true, domain);
  }
  assert.equal(isDisposableEmail("ada@gmail.com"), false);
  assert.equal(isDisposableEmail("ada@bigpond.com.au"), false);
  assert.equal(isDisposableEmail("ada@example.com"), false);
});

test("a disposable address is rejected before Sender is called", async () => {
  let called = false;
  const response = await handleSignup(post("form=scam-watch&email=Ada@mailinator.com&firstname=Ada"), {
    fetch() {
      called = true;
      throw new Error("Sender should not be called");
    },
  });
  assert.equal(called, false);
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.match(body.message, /real email address/);
});

test("DNS accepts a domain with MX, an A record when there is no MX, and an AAAA record", async () => {
  const mx = await emailDomainDelivers("example.com", (url) => {
    assert.match(String(url), /^https:\/\/cloudflare-dns\.com\/dns-query\?name=example\.com&type=MX$/);
    return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 15, data: "10 mx.example.com." }] }), { status: 200 });
  });
  assert.equal(mx, "ok");

  const types = [];
  const aOnly = await emailDomainDelivers("example.com", (url, init) => {
    assert.equal(init.headers.Accept, "application/dns-json");
    const type = new URL(String(url)).searchParams.get("type");
    types.push(type);
    const answers = type === "A" ? [{ type: 1, data: "93.184.216.34" }] : [];
    return new Response(JSON.stringify({ Status: 0, Answer: answers }), { status: 200 });
  });
  assert.equal(aOnly, "ok");
  assert.deepEqual(types, ["MX", "A"]);

  const aaaaTypes = [];
  const aaaaOnly = await emailDomainDelivers("example.com", (url) => {
    const type = new URL(String(url)).searchParams.get("type");
    aaaaTypes.push(type);
    const answers = type === "AAAA" ? [{ type: 28, data: "2606:2800:220:1:248:1893:25c8:1946" }] : [];
    return new Response(JSON.stringify({ Status: 0, Answer: answers }), { status: 200 });
  });
  assert.equal(aaaaOnly, "ok");
  assert.deepEqual(aaaaTypes, ["MX", "A", "AAAA"]);
});

test("DNS rejects NXDOMAIN, a null MX, and a domain with no MX and no address", async () => {
  const nx = await emailDomainDelivers("missing.test", () => {
    return new Response(JSON.stringify({ Status: 3, Answer: [] }), { status: 200 });
  });
  assert.equal(nx, "nxdomain");

  const nullMx = await emailDomainDelivers("nomail.test", (url) => {
    const type = new URL(String(url)).searchParams.get("type");
    assert.equal(type, "MX");
    return new Response(JSON.stringify({ Status: 0, Answer: [{ type: 15, data: "0 ." }] }), { status: 200 });
  });
  assert.equal(nullMx, "nomail");

  const empty = await emailDomainDelivers("empty.test", () => {
    return new Response(JSON.stringify({ Status: 0, Answer: [] }), { status: 200 });
  });
  assert.equal(empty, "nomail");
});

test("DNS fails open on a network error, a timeout, and a DoH HTTP error", async () => {
  assert.equal(await emailDomainDelivers("example.com", () => { throw new Error("network down"); }), "unknown");
  assert.equal(
    await emailDomainDelivers("example.com", () => new Response("nope", { status: 500 })),
    "unknown"
  );
  const timed = await emailDomainDelivers("example.com", (url, init) => {
    return new Promise((resolve, reject) => {
      if (init.signal) init.signal.addEventListener("abort", () => reject(new Error("aborted")));
    });
  }, 20);
  assert.equal(timed, "unknown");
});

test("a nonexistent email domain is rejected and a DNS failure still signs the person up", async () => {
  let senderCalled = false;
  const rejected = await handleSignup(post(SCAM), {
    fetch() {
      senderCalled = true;
      throw new Error("Sender should not be called");
    },
    dnsFetch() {
      return new Response(JSON.stringify({ Status: 3, Answer: [] }), { status: 200 });
    },
  });
  assert.equal(senderCalled, false);
  assert.equal(rejected.status, 400);
  const rejectedBody = await rejected.json();
  assert.match(rejectedBody.message, /check the spelling/i);

  const seen = [];
  const accepted = await handleSignup(post(SCAM), {
    fetch: senderOk(seen),
    dnsFetch() {
      throw new Error("doh timeout");
    },
  });
  assert.equal(accepted.status, 200);
  assert.equal(seen.length, 1);
  const body = await accepted.json();
  assert.equal(body.message, FORMS["scam-watch"].success);
});

test("Turnstile passes a valid token, and rejects a missing or invalid token", async () => {
  const seen = [];
  const turnstileCalls = [];
  const dnsCalls = [];
  const response = await handleSignup(
    withIp(SCAM + "&cf_turnstile_response=token-ok"),
    {
      fetch: senderOk(seen),
      dnsFetch: dnsOk(dnsCalls),
      turnstileFetch: turnstileOk(turnstileCalls, true),
    },
    { TURNSTILE_SECRET_KEY: "test-secret" }
  );
  assert.equal(response.status, 200);
  assert.equal(turnstileCalls.length, 1);
  assert.match(turnstileCalls[0].url, /challenges\.cloudflare\.com\/turnstile\/v0\/siteverify$/);
  const params = new URLSearchParams(turnstileCalls[0].body);
  assert.equal(params.get("secret"), "test-secret");
  assert.equal(params.get("response"), "token-ok");
  assert.equal(params.get("remoteip"), "203.0.113.9");
  assert.equal(seen.length, 1);
  assert.equal(dnsCalls.length >= 1, true);

  let senderCalled = false;
  const missing = await handleSignup(post(SCAM), {
    fetch() {
      senderCalled = true;
    },
    turnstileFetch() {
      throw new Error("siteverify should not be called without a token");
    },
  }, { TURNSTILE_SECRET_KEY: "test-secret" });
  assert.equal(senderCalled, false);
  assert.equal(missing.status, 400);
  const missingBody = await missing.json();
  assert.match(missingBody.message, /security check/);

  const invalidCalls = [];
  const invalid = await handleSignup(withIp("form=scam-watch&email=ada@example.com&firstname=Ada&cf-turnstile-response=bad-token"), {
    fetch() {
      throw new Error("Sender should not be called");
    },
    turnstileFetch: turnstileOk(invalidCalls, false),
  }, { TURNSTILE_SECRET_KEY: "test-secret" });
  assert.equal(invalid.status, 400);
  assert.equal(invalidCalls.length, 1);
  assert.equal(new URLSearchParams(invalidCalls[0].body).get("response"), "bad-token");
  const invalidBody = await invalid.json();
  assert.match(invalidBody.message, /didn't pass/);
});

test("Turnstile is skipped when the secret is unset, and a siteverify network error does not sign the person up", async () => {
  const seen = [];
  const open = await handleSignup(post(SCAM), { fetch: senderOk(seen) });
  assert.equal(open.status, 200);
  assert.equal(seen.length, 1);

  let senderCalled = false;
  const down = await handleSignup(withIp(SCAM + "&cf_turnstile_response=token-ok"), {
    fetch() {
      senderCalled = true;
    },
    turnstileFetch() {
      throw new Error("siteverify down");
    },
  }, { TURNSTILE_SECRET_KEY: "test-secret" });
  assert.equal(senderCalled, false);
  assert.equal(down.status, 503);
  const body = await down.json();
  assert.match(body.message, /didn't complete/);
});

test("the same IP can sign up five times an hour, and the sixth is told to wait", async () => {
  const allowedCalls = [];
  const allowed = await handleSignup(withIp(SCAM), {
    fetch: senderOk(),
    env: { CONSENT_DB: consentDb({ count: 4, calls: allowedCalls }) },
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowedCalls.some((call) => call.op === "first" && call.args[0] === "203.0.113.9"), true);
  const since = allowedCalls.find((call) => call.op === "first").args[1];
  const age = Date.now() - new Date(since).getTime();
  assert.equal(age > 59 * 60 * 1000 && age < 61 * 60 * 1000, true);

  let senderCalled = false;
  const limited = await handleSignup(withIp(SCAM), {
    fetch() {
      senderCalled = true;
    },
    env: { CONSENT_DB: consentDb({ count: 5 }) },
  });
  assert.equal(senderCalled, false);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "3600");
  const body = await limited.json();
  assert.equal(body.success, false);
  assert.match(body.message, /past hour/);
});

test("a D1 outage fails open for the rate limit and for the consent log", async () => {
  const logs = [];
  const seen = [];
  const response = await handleSignup(withIp(SCAM), {
    fetch: senderOk(seen),
    log(line) { logs.push(line); },
    env: { CONSENT_DB: consentDb({ readError: true, writeError: true }), WORDING_VERSION: WORDING },
  });
  assert.equal(response.status, 200);
  assert.equal(seen.length, 1);
  const joined = logs.join("\n");
  assert.match(joined, /rate-limit-unavailable/);
  assert.match(joined, /consent-log-failed/);
  assert.equal(joined.includes("ada@example.com"), false);
  assert.equal(joined.includes("203.0.113.9"), false);
  const body = await response.json();
  assert.equal(body.message, FORMS["scam-watch"].success);
});

test("an accepted sign-up writes a consent row and does not log the email or IP", async () => {
  const calls = [];
  const logs = [];
  const seen = [];
  const page = "https://www.australianbusinessstartup.com.au/checklists/christmas-shutdown.html?utm_campaign=christmas_checklist";
  const response = await handleSignup(
    withIp(
      "form=christmas-checklist&email=Ada@Example.com&firstname=Ada&page=" +
        encodeURIComponent("https://australianbusinessstartup.com.au/other") +
        "&page_url=" + encodeURIComponent(page) +
        "&cf_turnstile_response=token-ok"
    ),
    {
      fetch: senderOk(seen),
      dnsFetch: dnsOk(),
      turnstileFetch: turnstileOk(),
      log(line) { logs.push(line); },
    },
    {
      TURNSTILE_SECRET_KEY: "test-secret",
      WORDING_VERSION: WORDING,
      CONSENT_DB: consentDb({ calls }),
    }
  );
  assert.equal(response.status, 200);
  assert.equal(seen[0].body.url, page);
  const write = calls.find((call) => call.op === "run");
  assert.equal(write.sql.includes("INSERT INTO signup_consent"), true);
  assert.equal(write.args[1], "ada@example.com");
  assert.equal(write.args[2], "Ada");
  assert.equal(write.args[3], "christmas-checklist");
  assert.equal(write.args[4], page);
  assert.equal(write.args[5], "203.0.113.9");
  assert.equal(write.args[6], WORDING);
  assert.equal(write.args[7], 200);
  assert.equal(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(write.args[0]), true);
  const joined = logs.join("\n");
  assert.match(joined, /"result":"ok"/);
  assert.equal(joined.includes("ada@example.com"), false);
  assert.equal(joined.includes("203.0.113.9"), false);
  assert.equal(joined.includes("Ada"), false);
});

test("a sign-up with no IP address is not rate limited, and the consent row stores a null IP", async () => {
  const calls = [];
  const response = await handleSignup(post(SCAM), {
    fetch: senderOk(),
    env: { CONSENT_DB: consentDb({ count: 9, calls }), WORDING_VERSION: WORDING },
  });
  assert.equal(response.status, 200);
  assert.equal(calls.some((call) => call.op === "first"), false);
  const write = calls.find((call) => call.op === "run");
  assert.equal(write.args[5], null);
  assert.equal(write.args[2], "Ada");
});

test("the page URL falls back to Referer, and an X-Forwarded-For address is not stored", async () => {
  const calls = [];
  const response = await handleSignup(
    post(SCAM, {
      headers: {
        "CF-Connecting-IP": "203.0.113.9",
        "X-Forwarded-For": "198.51.100.2",
        referer: "https://australianbusinessstartup.com.au/?utm_source=facebook&utm_campaign=scamwatch_fbpage",
      },
    }),
    { fetch: senderOk(), env: { CONSENT_DB: consentDb({ calls }), WORDING_VERSION: WORDING } }
  );
  assert.equal(response.status, 200);
  const write = calls.find((call) => call.op === "run");
  assert.match(write.args[4], /utm_campaign=scamwatch_fbpage/);
  assert.equal(write.args[5], "203.0.113.9");
});

test("handleRequest and the Worker both pass env into the sign-up check", async () => {
  const viaRedirect = await handleRequest(post(SCAM), {
    env: { TURNSTILE_SECRET_KEY: "secret" },
    fetch() {
      throw new Error("Sender should not be called");
    },
  });
  assert.equal(viaRedirect.status, 400);

  const viaWorker = await worker.fetch(
    post(SCAM),
    { TURNSTILE_SECRET_KEY: "secret", REPORT_KEY: "" },
    { waitUntil() {} }
  );
  assert.equal(viaWorker.status, 400);
  const body = await viaWorker.json();
  assert.match(body.message, /security check/);
});

test("wrangler binds the consent database and the wording version, and the secret stays out of the file", () => {
  const toml = readFileSync(new URL("./wrangler.toml", import.meta.url), "utf8");
  assert.match(toml, /binding = "CONSENT_DB"/);
  assert.match(toml, /database_name = "abs-signup-consent"/);
  assert.match(toml, /database_id = "4444f186-6d35-4924-b77b-104f5ee35d85"/);
  assert.match(toml, /WORDING_VERSION = "2026-12-13-single-opt-in"/);
  assert.match(toml, /TURNSTILE_SECRET_KEY is a Worker secret/);
  assert.equal(toml.includes("TURNSTILE_SECRET_KEY ="), false);
});

test("the sign-up helper offers a one-click typo fix and posts the Turnstile token and page URL", () => {
  const helper = readFileSync(new URL("../signup-helper.js", import.meta.url), "utf8");
  for (const domain of [
    "gmial.com", "gmal.com", "gamil.com", "gmail.con", "hotmial.com", "hotmal.com",
    "outlok.com", "outllok.com", "yahoo.con", "yaho.com", "icloud.con", "bigpond.con",
  ]) {
    assert.equal(helper.includes("'" + domain + "'"), true, domain);
  }
  assert.match(helper, /gmail\.con\.au/);
  assert.match(helper, /Did you mean/);
  assert.match(helper, /cf_turnstile_response/);
  assert.match(helper, /page_url/);
  assert.match(helper, /turnstile\.reset/);
  assert.equal(helper.includes("confirmation email"), false);
  assert.equal(/confirm your email/i.test(helper), false);
});

test("newsletter and guide pages do not ask anyone to confirm their email", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const hits = [];
  function walk(dir) {
    for (const name of readdirSync(dir)) {
      if (name === ".git" || name === "node_modules") continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) {
        walk(path);
        continue;
      }
      if (!/\.(html|js|mjs)$/.test(name)) continue;
      if (name.endsWith(".test.mjs")) continue;
      if (name === "advertise.html" || name === "advertising-terms.html") continue;
      const text = readFileSync(path, "utf8");
      if (/confirm your email/i.test(text)) hits.push(path.slice(root.length));
    }
  }
  walk(root);
  assert.deepEqual(hits, []);
  const advertise = readFileSync(new URL("../advertise.html", import.meta.url), "utf8");
  assert.equal(advertise.includes("0x4AAAAAAGstx1k8kZ0bWl0H"), false);
  assert.equal(advertise.includes("cf-turnstile"), false);
});
