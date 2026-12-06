import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { handleRequest } from "./redirect.mjs";
import { FORMS, buildSignupPayload, handleSignup } from "./signup.mjs";

const HOST = "https://go.australianbusinessstartup.com.au";

function post(body, options = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has("content-type")) headers.set("content-type", "application/x-www-form-urlencoded");
  if (!headers.has("accept")) headers.set("accept", "application/json");
  if (!headers.has("origin")) headers.set("origin", "https://australianbusinessstartup.com.au");
  return new Request(HOST + "/signup", { method: "POST", headers, body });
}

test("each form posts to its own Sender form, with double opt-in left to that form", () => {
  assert.equal(FORMS["scam-watch"].senderFormId, "aM83XG");
  assert.equal(FORMS["scam-watch"].subscribeUrl, "https://stats.sender.net/forms/aM83XG/subscribe");
  assert.equal(FORMS["christmas-checklist"].senderFormId, "erkQzp");
  assert.equal(FORMS["christmas-checklist"].subscribeUrl, "https://stats.sender.net/forms/erkQzp/subscribe");
  assert.notEqual(FORMS["scam-watch"].subscribeUrl, FORMS["christmas-checklist"].subscribeUrl);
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
  assert.match(body.message, /Check your inbox/);
});

test("a sign-up is posted to the matching Sender form and the success message is the confirmation", async () => {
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
  assert.match(body.message, /checklist/);
  assert.equal(JSON.stringify(body).includes("hidden"), false);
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

test("without JavaScript the form gets an HTML confirmation page", async () => {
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
  assert.match(html, /Check your inbox/);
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
  for (const html of [home, show, christmas]) {
    assert.equal(html.includes("cdn.sender.net"), false);
    assert.equal(html.includes("data-sender-form-id"), false);
    assert.equal(html.includes("stats.sender.net"), false);
    assert.equal(html.includes("universal.js"), false);
    assert.match(html, /We'll never sell your email/);
    assert.match(html, /See our <a href="[^"]*privacy\.html">privacy policy<\/a> for how we handle your details\./);
    assert.equal(html.includes("name=\"company_website\""), true);
    assert.match(html, /action="https:\/\/go\.australianbusinessstartup\.com\.au\/signup"/);
  }
  assert.match(
    home,
    /receive the Scam Watch guide and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.match(home, /href="privacy\.html"/);
  assert.match(
    show,
    /receive the Scam Watch guide and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.match(show, /href="\/privacy\.html"/);
  assert.match(
    christmas,
    /receive the checklist and our free newsletter from Australian Business Startup \(Enviga Pty Ltd\)/
  );
  assert.equal(christmas.includes("Scam Watch guide"), false);
  assert.equal(home.includes("Sender.net"), false);
  assert.equal(show.includes("Sender.net"), false);
  assert.equal(christmas.includes("Sender.net"), false);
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
});
