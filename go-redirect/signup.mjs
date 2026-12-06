// Sign-up proxy. The website forms post here. This Worker forwards them to the
// existing Sender form, which is what applies that form's group, double opt-in
// and welcome automation.
//
// Sender's public form settings (cdn.sender.net/accounts_resources/base/0cab174b9d5859.json)
// set double_opt_in: true on both forms. They do not publish the group id.
// Posting to the form's own subscribe URL is how the embed adds the person to
// that form's group today.
//
// POST https://api.sender.net/v2/subscribers is not used. That call creates an
// active subscriber, has no double opt-in switch, and would need a group id
// plus SENDER_API_TOKEN. No API token is required for this route.

export const SIGNUP_URL = "https://go.australianbusinessstartup.com.au/signup";

export const FORMS = {
  "scam-watch": {
    senderFormId: "aM83XG",
    subscribeUrl: "https://stats.sender.net/forms/aM83XG/subscribe",
    requireFirstName: true,
    state: true,
    success:
      "Check your inbox to confirm your email and get the Scam Watch guide. Can't see it? Check your Updates, Promotions or Spam folder.",
  },
  "christmas-checklist": {
    senderFormId: "erkQzp",
    subscribeUrl: "https://stats.sender.net/forms/erkQzp/subscribe",
    requireFirstName: false,
    state: false,
    success: "Check your inbox to confirm your email and we'll send the checklist straight away.",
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
const FIELD_KEYS = ["form", "email", "firstname", "state", "page", "company_website"];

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
      body["{{state}}"] = state;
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

function logSignup(form, result) {
  console.log(JSON.stringify({ event: "signup", form: form || "", result }));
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
<title>${escapeHtml(status === 200 ? "Check your inbox" : "Sign-up")} | Australian Business Startup</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1d2731;max-width:640px;margin:40px auto;padding:0 18px;line-height:1.5">
<h1>${escapeHtml(status === 200 ? "Check your inbox" : "We couldn't sign you up")}</h1>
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

export async function handleSignup(request, deps) {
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
    logSignup("", "forbidden");
    return respond(request, 403, "This form can only be sent from the Australian Business Startup website.");
  }

  const read = await readLimited(request);
  if (read.error) {
    logSignup("", "too-large");
    return respond(request, 413, "That form is too large.");
  }
  const parsed = fieldsFromText(read.text, request.headers.get("content-type"));
  if (parsed.error) {
    logSignup("", "invalid");
    return respond(request, 400, parsed.error);
  }
  const fields = parsed.fields;
  if (String(fields.company_website || "").trim()) {
    const form = FORMS[fields.form];
    logSignup(fields.form, "honeypot");
    return respond(request, 200, form ? form.success : "Check your inbox to confirm.");
  }

  const source = signupSourceUrl(fields.page) || signupSourceUrl(request.headers.get("referer") || "");
  const built = buildSignupPayload(fields.form, fields, source);
  if (built.error) {
    logSignup(fields.form, "invalid");
    return respond(request, built.status || 400, built.error);
  }

  const doFetch = typeof deps.fetch === "function" ? deps.fetch : globalThis.fetch;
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
    logSignup(fields.form, "sender-error");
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
  if (sender.ok && payload.success !== false) {
    logSignup(fields.form, "ok");
    return respond(request, 200, built.form.success);
  }
  if (alreadySubscribed(payload)) {
    logSignup(fields.form, "ok");
    return respond(request, 200, built.form.success);
  }
  const errors = payload.errors || {};
  if (errors.email) {
    logSignup(fields.form, "invalid");
    return respond(request, 400, "Enter a valid email address.");
  }
  if (errors.firstname) {
    logSignup(fields.form, "invalid");
    return respond(request, 400, "Enter your first name.");
  }
  logSignup(fields.form, "sender-error");
  return respond(
    request,
    502,
    "Something went wrong. Please try again in a minute, or email admin@australianbusinessstartup.com.au."
  );
}
