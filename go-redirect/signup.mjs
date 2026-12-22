// Sign-up proxy. The website forms post here. This Worker checks the submission,
// then forwards it to the existing Sender form. That form applies the group and
// the welcome automation.
//
// Sign-up is single opt-in. Sender forms aM83XG (Scam Watch), erkQzp
// (Christmas checklist) and bk584X (Complete Starter Guides Handbook) are
// switched to single opt-in in Sender after this Worker is deployed. This
// route does not call POST /v2/subscribers, does not create an active
// subscriber itself, and does not need SENDER_API_TOKEN.
//
// When TURNSTILE_SECRET_KEY is set, a missing or invalid Turnstile token is
// rejected. Disposable domains are rejected. The email domain is checked with
// Cloudflare DNS over HTTPS (MX, then A, then AAAA). A DNS timeout or network
// error does not block the sign-up. At most 5 accepted sign-ups per IP are
// allowed per rolling hour, counted from CONSENT_DB. If that database cannot
// be read, the sign-up is still accepted. After Sender accepts the person, a
// consent row is written for the Spam Act 2003. Failures there are not logged
// with the email, name or IP address.

export const SIGNUP_URL = "https://go.australianbusinessstartup.com.au/signup";

export const FORMS = {
  "scam-watch": {
    senderFormId: "aM83XG",
    subscribeUrl: "https://stats.sender.net/forms/aM83XG/subscribe",
    requireFirstName: true,
    state: true,
    stateField: "{{state}}",
    success: "You're subscribed! Your Scam Watch guide is on its way to your inbox.",
  },
  "christmas-checklist": {
    senderFormId: "erkQzp",
    subscribeUrl: "https://stats.sender.net/forms/erkQzp/subscribe",
    requireFirstName: false,
    state: false,
    success: "You're subscribed! Your Christmas shutdown checklist is on its way to your inbox.",
  },
  "handbook": {
    senderFormId: "bk584X",
    subscribeUrl: "https://stats.sender.net/forms/bk584X/subscribe",
    requireFirstName: true,
    state: true,
    stateField: "{$state}",
    success: "You're subscribed! Your Complete Starter Guides Handbook is on its way to your inbox.",
  },
};

const STATES = [
  "Prefer not to say",
  "QLD",
  "NSW",
  "VIC",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
  "Outside Australia",
];

const ALLOWED_ORIGINS = new Set([
  "https://australianbusinessstartup.com.au",
  "https://www.australianbusinessstartup.com.au",
]);

const SITE_HOSTS = new Set([
  "australianbusinessstartup.com.au",
  "www.australianbusinessstartup.com.au",
]);

const MAX_BODY = 8000;
const MAX_SIGNUPS_PER_IP_PER_HOUR = 5;
const DNS_TIMEOUT_MS = 2000;
const TURNSTILE_SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const FIELD_KEYS = [
  "form",
  "email",
  "firstname",
  "state",
  "page",
  "page_url",
  "company_website",
  "cf_turnstile_response",
  "cf-turnstile-response",
];

// Common throwaway domains. Subdomains of these are rejected too.
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "mailinator.net",
  "mailinator.org",
  "mailinator2.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "guerrillamail.biz",
  "guerrillamail.de",
  "guerrillamail.info",
  "guerrillamailblock.com",
  "grr.la",
  "sharklasers.com",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "10minutemail.com",
  "10minutemail.net",
  "yopmail.com",
  "yopmail.fr",
  "yopmail.net",
  "yopmail.org",
  "trashmail.com",
  "trashmail.de",
  "trashmail.net",
  "trash-mail.com",
  "throwaway.email",
  "fakeinbox.com",
  "getnada.com",
  "dispostable.com",
  "maildrop.cc",
  "maildrop.gq",
  "mailnesia.com",
  "mintemail.com",
  "tempail.com",
  "tempr.email",
  "discard.email",
  "discardmail.com",
  "mailcatch.com",
  "spamgourmet.com",
  "getairmail.com",
  "emailondeck.com",
  "moakt.com",
  "tmpmail.org",
  "tmpmail.net",
  "pokemail.net",
  "spam4.me",
  "mailnull.com",
  "tempinbox.com",
  "fakemailgenerator.com",
  "mytemp.email",
  "inboxkitten.com",
  "notmailinator.com",
]);

const DISPOSABLE_MESSAGE = "Please use a real email address. Temporary or disposable addresses can't be used for this sign-up.";
const DNS_MESSAGE = "Please check the spelling of your email domain and try again.";
const TURNSTILE_MISSING_MESSAGE = "Please complete the security check and try again.";
const TURNSTILE_INVALID_MESSAGE = "The security check didn't pass. Please try again.";
const TURNSTILE_UNAVAILABLE_MESSAGE = "The security check didn't complete. Please try again in a minute.";
const RATE_LIMIT_MESSAGE = "You've signed up several times in the past hour. Please wait a while and try again.";

export function signupSourceUrl(value) {
  if (typeof value !== "string") return "";
  const raw = value.trim();
  if (!raw || raw.length > 2000 || /\s/.test(raw)) return "";
  let url;
  try {
    url = new URL(raw);
  } catch (err) {
    return "";
  }
  if (url.protocol !== "https:") return "";
  if (url.username || url.password) return "";
  if (!SITE_HOSTS.has(url.hostname.toLowerCase())) return "";
  return url.toString();
}

export function cleanEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (email.length < 3 || email.length > 320) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "";
  return email;
}

export function isDisposableEmail(email) {
  const domain = String(email || "").slice(String(email || "").lastIndexOf("@") + 1).replace(/\.$/, "").toLowerCase();
  if (!domain || !domain.includes(".")) return false;
  const labels = domain.split(".");
  for (let i = 0; i < labels.length - 1; i++) {
    if (DISPOSABLE_DOMAINS.has(labels.slice(i).join("."))) return true;
  }
  return false;
}

// "" means blank. null means present but unusable.
export function cleanName(value) {
  const name = String(value || "").trim().replace(/\s+/g, " ");
  if (!name) return "";
  if (name.length > 255) return null;
  if (/[\u0000-\u001F\u007F]/.test(name)) return null;
  return name;
}

export function buildSignupPayload(formKey, fields, sourceUrl) {
  const form = FORMS[formKey];
  if (!form) return { error: "That form is not available.", status: 400 };
  const email = cleanEmail(fields.email);
  if (!email) return { error: "Enter a valid email address.", status: 400 };
  const name = cleanName(fields.firstname);
  if (name === null) return { error: "That first name is too long.", status: 400 };
  if (form.requireFirstName && !name) return { error: "Enter your first name.", status: 400 };
  const body = { email, site_visit: true };
  if (name) body.firstname = name;
  if (form.state) {
    const state = String(fields.state || "").trim();
    if (state) {
      if (!STATES.includes(state)) {
        return { error: "Choose a state from the list, or leave it blank.", status: 400 };
      }
      body[form.stateField || "{{state}}"] = state;
    }
  }
  const url = signupSourceUrl(sourceUrl);
  if (url) body.url = url;
  return { form, body };
}

function asString(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

export function fieldsFromText(text, contentType) {
  const type = String(contentType || "").toLowerCase();
  const trimmed = String(text || "").trim();
  const asJson = type.includes("application/json") || trimmed.startsWith("{");
  if (asJson) {
    let data;
    try {
      data = JSON.parse(trimmed || "null");
    } catch (err) {
      return { error: "That form could not be read." };
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: "That form could not be read." };
    }
    const fields = {};
    for (const key of FIELD_KEYS) fields[key] = asString(data[key]);
    return { fields };
  }
  const params = new URLSearchParams(trimmed);
  const fields = {};
  for (const key of FIELD_KEYS) fields[key] = params.get(key) || "";
  if (params.getAll("company_website").some((value) => String(value).trim() !== "")) {
    fields.company_website = "filled";
  }
  return { fields };
}

function corsHeaders(origin) {
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
  };
}

function wantsJson(request) {
  const accept = request.headers.get("accept") || "";
  const type = request.headers.get("content-type") || "";
  return accept.includes("application/json") || type.includes("application/json");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  }[char]));
}

function logSignup(form, result, log) {
  const line = JSON.stringify({ event: "signup", form: form || "", result });
  if (typeof log === "function") log(line);
  else console.log(line);
}

function respond(request, status, message, extraHeaders) {
  const origin = request.headers.get("origin") || "";
  const headers = {
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex",
    ...corsHeaders(origin),
    ...extraHeaders,
  };
  if (wantsJson(request)) {
    headers["Content-Type"] = "application/json; charset=utf-8";
    return new Response(JSON.stringify({ success: status === 200, message }), { status, headers });
  }
  const back = signupSourceUrl(request.headers.get("referer") || "") || "https://australianbusinessstartup.com.au/";
  const html = `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(status === 200 ? "You're subscribed" : "Sign-up")} | Australian Business Startup</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1d2731;max-width:640px;margin:40px auto;padding:0 18px;line-height:1.5">
<h1>${escapeHtml(status === 200 ? "You're subscribed" : "We couldn't sign you up")}</h1>
<p>${escapeHtml(message)}</p>
<p><a href="${escapeHtml(back)}">Back to the website</a></p>
</body>
</html>`;
  headers["Content-Type"] = "text/html; charset=utf-8";
  headers["Referrer-Policy"] = "no-referrer";
  return new Response(html, { status, headers });
}

async function readLimited(request) {
  const declared = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(declared) && declared > MAX_BODY) return { error: "too-large" };
  if (!request.body) return { text: "" };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY) {
      try {
        await reader.cancel();
      } catch (err) {
        // The extra bytes are discarded either way.
      }
      return { error: "too-large" };
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { text: new TextDecoder().decode(bytes) };
}

function alreadySubscribed(body) {
  const message = String((body && body.message) || "").toLowerCase();
  const errors = JSON.stringify((body && body.errors) || "").toLowerCase();
  return /already|exist/.test(`${message} ${errors}`);
}

function clientIp(request) {
  return String(request.headers.get("CF-Connecting-IP") || "").trim();
}

function turnstileToken(fields) {
  return String(fields.cf_turnstile_response || fields["cf-turnstile-response"] || "").trim();
}

function senderFetchOf(deps) {
  return typeof deps.fetch === "function" ? deps.fetch : globalThis.fetch;
}

function turnstileFetchOf(deps) {
  if (typeof deps.turnstileFetch === "function") return deps.turnstileFetch;
  if (typeof deps.fetch === "function") return deps.fetch;
  return globalThis.fetch;
}

// Unit tests stub Sender with deps.fetch and do not call the live DNS service
// unless they pass deps.dnsFetch. Production does not stub fetch, so the
// check runs.
function dnsFetchOf(deps) {
  if (typeof deps.dnsFetch === "function") return deps.dnsFetch;
  if (typeof deps.fetch === "function") return null;
  return globalThis.fetch;
}

function bindingsOf(deps, env) {
  const provided = env === undefined || env === null ? deps.env : env;
  return provided || {};
}

async function verifyTurnstile(secret, token, ip, doFetch) {
  const body = new URLSearchParams();
  body.set("secret", secret);
  body.set("response", token);
  if (ip) body.set("remoteip", ip);
  const res = await doFetch(TURNSTILE_SITEVERIFY, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: body.toString(),
    cache: "no-store",
  });
  if (!res.ok) return { ok: false, reason: "unreachable" };
  let data;
  try {
    data = await res.json();
  } catch (err) {
    return { ok: false, reason: "unreachable" };
  }
  return { ok: data && data.success === true, reason: data && data.success === true ? "" : "invalid" };
}

async function dnsQuery(doFetch, name, type, timeoutMs) {
  const url = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await doFetch(url, {
      method: "GET",
      headers: { Accept: "application/dns-json" },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return { error: true };
    let data;
    try {
      data = await res.json();
    } catch (err) {
      return { error: true };
    }
    return {
      error: false,
      status: data && data.Status,
      answers: data && Array.isArray(data.Answer) ? data.Answer : [],
    };
  } finally {
    clearTimeout(timer);
  }
}

function recordsOfType(answers, type) {
  return (answers || []).filter((record) => record && record.type === type);
}

// "ok" delivers. "nxdomain" and "nomail" do not. "unknown" means the lookup
// failed and the caller must fail open.
export async function emailDomainDelivers(domain, doFetch, timeoutMs = DNS_TIMEOUT_MS) {
  const name = String(domain || "").replace(/\.$/, "").toLowerCase();
  if (!name) return "nomail";
  let mx;
  try {
    mx = await dnsQuery(doFetch, name, "MX", timeoutMs);
  } catch (err) {
    return "unknown";
  }
  if (!mx || mx.error) return "unknown";
  if (mx.status === 3) return "nxdomain";
  if (mx.status !== 0) return "unknown";
  const mxRecords = recordsOfType(mx.answers, 15);
  if (mxRecords.length) {
    const nullMx = mxRecords.every((record) => /^0\s+\.?$/.test(String(record.data || "").trim()));
    return nullMx ? "nomail" : "ok";
  }
  for (const fallback of [{ type: "A", code: 1 }, { type: "AAAA", code: 28 }]) {
    let rec;
    try {
      rec = await dnsQuery(doFetch, name, fallback.type, timeoutMs);
    } catch (err) {
      return "unknown";
    }
    if (!rec || rec.error) return "unknown";
    if (rec.status === 3) return "nxdomain";
    if (rec.status !== 0) return "unknown";
    if (recordsOfType(rec.answers, fallback.code).length) return "ok";
  }
  return "nomail";
}

async function recentSignups(db, ip) {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const row = await db.prepare(
    "SELECT COUNT(*) AS n FROM signup_consent WHERE ip_address = ? AND created_at >= ?"
  ).bind(ip, since).first();
  if (!row) return 0;
  const raw = row.n !== undefined ? row.n : row["COUNT(*)"];
  const count = Number(raw);
  return Number.isFinite(count) ? count : 0;
}

async function insertConsent(db, record) {
  await db.prepare(
    `INSERT INTO signup_consent (created_at, email, name, form_key, form_url, ip_address, wording_commit, sender_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    record.created_at,
    record.email,
    record.name,
    record.form_key,
    record.form_url,
    record.ip_address,
    record.wording_commit,
    record.sender_status
  ).run();
}

export async function handleSignup(request, deps = {}, env) {
  const bindings = bindingsOf(deps, env);
  const note = (form, result) => logSignup(form, result, deps.log);
  const method = request.method.toUpperCase();
  const origin = request.headers.get("origin") || "";
  if (method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) {
      return respond(request, 403, "This form can only be sent from the Australian Business Startup website.");
    }
    return new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
        ...corsHeaders(origin),
      },
    });
  }
  if (method !== "POST") {
    return respond(request, 405, "This address only accepts the sign-up form.", { Allow: "POST, OPTIONS" });
  }
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    note("", "forbidden");
    return respond(request, 403, "This form can only be sent from the Australian Business Startup website.");
  }

  const read = await readLimited(request);
  if (read.error) {
    note("", "too-large");
    return respond(request, 413, "That form is too large.");
  }
  const parsed = fieldsFromText(read.text, request.headers.get("content-type"));
  if (parsed.error) {
    note("", "invalid");
    return respond(request, 400, parsed.error);
  }
  const fields = parsed.fields;
  if (String(fields.company_website || "").trim()) {
    const form = FORMS[fields.form];
    note(fields.form, "honeypot");
    return respond(request, 200, form ? form.success : "You're subscribed.");
  }

  const source = signupSourceUrl(fields.page_url) || signupSourceUrl(fields.page) || signupSourceUrl(request.headers.get("referer") || "");
  const built = buildSignupPayload(fields.form, fields, source);
  if (built.error) {
    note(fields.form, "invalid");
    return respond(request, built.status || 400, built.error);
  }

  const ip = clientIp(request);
  const secret = String(bindings.TURNSTILE_SECRET_KEY || "").trim();
  if (secret) {
    const token = turnstileToken(fields);
    if (!token) {
      note(fields.form, "turnstile");
      return respond(request, 400, TURNSTILE_MISSING_MESSAGE);
    }
    let verdict;
    try {
      verdict = await verifyTurnstile(secret, token, ip, turnstileFetchOf(deps));
    } catch (err) {
      note(fields.form, "turnstile");
      return respond(request, 503, TURNSTILE_UNAVAILABLE_MESSAGE);
    }
    if (!verdict.ok) {
      note(fields.form, "turnstile");
      const unavailable = verdict.reason === "unreachable";
      return respond(
        request,
        unavailable ? 503 : 400,
        unavailable ? TURNSTILE_UNAVAILABLE_MESSAGE : TURNSTILE_INVALID_MESSAGE
      );
    }
  }

  if (isDisposableEmail(built.body.email)) {
    note(fields.form, "disposable");
    return respond(request, 400, DISPOSABLE_MESSAGE);
  }

  const dnsFetch = dnsFetchOf(deps);
  if (dnsFetch) {
    const domain = built.body.email.slice(built.body.email.lastIndexOf("@") + 1);
    const timeoutMs = Number(deps.dnsTimeoutMs) > 0 ? Number(deps.dnsTimeoutMs) : DNS_TIMEOUT_MS;
    const delivers = await emailDomainDelivers(domain, dnsFetch, timeoutMs);
    if (delivers === "nxdomain" || delivers === "nomail") {
      note(fields.form, "dns-reject");
      return respond(request, 400, DNS_MESSAGE);
    }
  }

  const db = bindings.CONSENT_DB;
  if (ip && db && typeof db.prepare === "function") {
    try {
      const count = await recentSignups(db, ip);
      if (count >= MAX_SIGNUPS_PER_IP_PER_HOUR) {
        note(fields.form, "rate-limited");
        return respond(request, 429, RATE_LIMIT_MESSAGE, { "Retry-After": "3600" });
      }
    } catch (err) {
      note(fields.form, "rate-limit-unavailable");
    }
  }

  const doFetch = senderFetchOf(deps);
  let sender;
  try {
    sender = await doFetch(built.form.subscribeUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(built.body),
      redirect: "manual",
      cache: "no-store",
    });
  } catch (err) {
    note(fields.form, "sender-error");
    return respond(
      request,
      502,
      "Something went wrong. Please try again in a minute, or email admin@australianbusinessstartup.com.au."
    );
  }

  let payload = {};
  try {
    payload = await sender.json();
  } catch (err) {
    payload = {};
  }
  const accepted = (sender.ok && payload.success !== false) || alreadySubscribed(payload);
  if (accepted) {
    if (db && typeof db.prepare === "function") {
      try {
        await insertConsent(db, {
          created_at: new Date().toISOString(),
          email: built.body.email,
          name: built.body.firstname || null,
          form_key: fields.form,
          form_url: source || null,
          ip_address: ip || null,
          wording_commit: bindings.WORDING_VERSION || null,
          sender_status: sender.status,
        });
      } catch (err) {
        note(fields.form, "consent-log-failed");
      }
    }
    note(fields.form, "ok");
    return respond(request, 200, built.form.success);
  }
  const errors = payload.errors || {};
  if (errors.email) {
    note(fields.form, "invalid");
    return respond(request, 400, "Enter a valid email address.");
  }
  if (errors.firstname) {
    note(fields.form, "invalid");
    return respond(request, 400, "Enter your first name.");
  }
  note(fields.form, "sender-error");
  return respond(
    request,
    502,
    "Something went wrong. Please try again in a minute, or email admin@australianbusinessstartup.com.au."
  );
}
