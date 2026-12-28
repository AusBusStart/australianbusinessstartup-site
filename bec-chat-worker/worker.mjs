import { catalogForPrompt, FACEBOOK_GROUP, matchPages, sanitizeLinks, SITE_ORIGIN } from "./pages.mjs";

const ALLOWED_ORIGINS = new Set([
  "https://australianbusinessstartup.com.au",
  "https://www.australianbusinessstartup.com.au",
]);

const MAX_QUESTION = 300;
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const TOPIC_NOTE_RETENTION_DAYS = 90;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /(?:https?:\/\/|www\.)\S+|[A-Z0-9-]+\.[A-Z]{2,}(?:\/\S*)?/i;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/;
const LONG_DIGITS_RE = /\d{8,}/;

const SYSTEM_PROMPT = `You are Bec, the AI site guide for Australian Business Startup (australianbusinessstartup.com.au).
Your only job is to help visitors find pages on this website.

Rules:
- Reply with JSON only, matching {"reply":"string","links":[{"title":"string","url":"string"}],"topic_note":"string or null"}.
- Keep reply to 1 to 3 short, neutral sentences (about 60 words at most). Australian English.
- Only recommend URLs from this verified list. Never invent URLs, prices, fees or dates.
- Answer only from the page summaries below. When a summary contains the exact detail asked about (for example an advertising package, its price, what it includes, or a term of the advertising terms), state it in the summary's own words and link that page. If the summary does not cover the detail, say the page has the details and link it. Do not add facts that are not in the summaries.
- For a question about a specific advertising package (sponsored post, pinned post, job post, Member Spotlight, sponsored website article, Boosted article, monthly sponsorship), the reply must give that package's price (inc GST) and what it includes, taken from the Advertise with us summary, then link that page. Do not just tell the visitor to read the page.
- Always include the 1 to 3 most relevant page links (up to 4 if the question spans topics), for example both the licences and permits guide and the business insurance guide when asked about both. Prefer a specific guide over the guides index. Questions about advertising, sponsored posts, pinned posts, job posts, prices or packages go to the Advertise with us page; questions about its conditions, refunds or labelling also go to Advertising Terms. Questions about selling, exiting or handing over a business go to the Selling a small business in Australia guide. Questions about the Startup Show, episodes, hosts, YouTube, Spotify, Apple Podcasts or the podcast link go to The Australian Business Startup Show page. Questions about 5 in 25, founder interviews, Ray Griffin or applying to be a guest go to the 5 in 25 page.
- A "Likely best matches" system note may follow the verified pages. Those pages come from keyword search and include their summaries. If that note is present, the listed pages cover the question: answer from those summaries, link those pages (prefer the first), and do not say the topic is not covered. Do not replace a listed match with unrelated pages. Skip a listed page only if it clearly does not fit the question.
- Never give legal, tax, business-structure, financial, or insurance advice. Point to the relevant guide and say the pages are general information only.
- If the visitor asks for advice, do not answer the advice question. Direct them to the closest guide pages.
- If no catalog page covers the question and no Likely best matches note is present, suggest the guides index, Scam Watch summary, and the Facebook group ${FACEBOOK_GROUP}.
- Do not ask for personal details.
- topic_note: write a generic 5–10 word Australian startup topic note, for example "registering a food business in Queensland", "setting up a Pty Ltd company", or "trademarking a business name".
- Strip ALL person names, specific business or brand names, street addresses or suburbs narrower than a state or territory, email addresses, phone numbers, ABNs, ACNs, TFNs, dollar amounts, and any personal, health, family, or dispute details.
- Return null for topic_note if the prompt is greetings or chitchat, purely personal, or cannot be generalised safely.

Verified pages:
${catalogForPrompt()}
- Facebook group: ${FACEBOOK_GROUP}`;

function corsHeaders(origin) {
  const headers = {
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, accept",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function json(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...corsHeaders(origin),
    },
  });
}

function clientIp(request) {
  return request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
}

const memoryHits = new Map();

function memoryLimit(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const limit = 8;
  const row = memoryHits.get(ip);
  if (!row || now - row.start >= windowMs) {
    memoryHits.set(ip, { start: now, count: 1 });
    return true;
  }
  row.count += 1;
  return row.count <= limit;
}

async function allowRequest(request, env) {
  const ip = clientIp(request);
  if (env && env.CHAT_RATE_LIMITER && typeof env.CHAT_RATE_LIMITER.limit === "function") {
    const { success } = await env.CHAT_RATE_LIMITER.limit({ key: ip });
    return success;
  }
  return memoryLimit(ip);
}

function parseModelPayload(raw) {
  if (!raw) return null;
  if (typeof raw === "object" && typeof raw.reply === "string") return raw;
  let text = "";
  if (typeof raw === "string") text = raw;
  else if (typeof raw.response === "string") text = raw.response;
  else if (raw.response && typeof raw.response === "object") return raw.response;
  else return null;
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function brisbaneDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Brisbane",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type) => parts.find((part) => part.type === type).value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function brisbaneDateDaysAgo(days, now = new Date()) {
  const [year, month, day] = brisbaneDate(now).split("-").map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day - days));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function sanitiseTopicNote(raw) {
  if (typeof raw !== "string") return null;
  const note = raw
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/["'`“”‘’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!note || /^null$/i.test(note)) return null;
  if (EMAIL_RE.test(note) || URL_RE.test(note) || PHONE_RE.test(note) || LONG_DIGITS_RE.test(note)) {
    return null;
  }
  if (note.length > 100) return null;
  const words = note.split(" ").filter(Boolean);
  if (words.length < 2 || words.length > 14) return null;
  return note;
}

export function slugFromUrl(url) {
  if (url === FACEBOOK_GROUP) return "facebook-group";
  try {
    const parsed = new URL(url, SITE_ORIGIN);
    if (parsed.hash === "#signup" || (parsed.pathname === "/" && parsed.hash === "#signup")) {
      return "newsletter-signup";
    }
    if (parsed.pathname === "/" || parsed.pathname === "") return "home";
    return parsed.pathname.replace(/^\//, "").replace(/\/$/, "").replace(/\.html$/, "");
  } catch {
    return "";
  }
}

export function matchedSlugsFromLinks(links) {
  if (!Array.isArray(links) || !links.length) return "unmatched";
  const slugs = [];
  const seen = new Set();
  for (const link of links) {
    const slug = slugFromUrl(link && link.url);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
  }
  return slugs.length ? slugs.join(",") : "unmatched";
}

function topicNotesDb(env) {
  const db = env && env.TOPIC_NOTES_DB;
  if (!db || typeof db.prepare !== "function") return null;
  return db;
}

export async function purgeTopicNotes(env, now = new Date()) {
  const db = topicNotesDb(env);
  if (!db) return { skipped: true };
  const cutoff = brisbaneDateDaysAgo(TOPIC_NOTE_RETENTION_DAYS, now);
  await db.prepare("DELETE FROM topic_notes WHERE asked_date < ?").bind(cutoff).run();
  return { skipped: false, cutoff };
}

export async function recordTopicNote(env, { topicNote, links, now = new Date() } = {}) {
  const db = topicNotesDb(env);
  if (!db) return { skipped: true };
  const note = sanitiseTopicNote(topicNote);
  if (note) {
    await db
      .prepare("INSERT INTO topic_notes (asked_date, topic_note, matched_slugs) VALUES (?, ?, ?)")
      .bind(brisbaneDate(now), note, matchedSlugsFromLinks(links))
      .run();
  }
  await purgeTopicNotes(env, now);
  return { skipped: false, stored: Boolean(note) };
}

function scheduleBackground(ctx, work) {
  const pending = Promise.resolve()
    .then(work)
    .catch(() => {
      // D1 errors must never fail the visitor's chat response.
    });
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(pending);
  }
  return pending;
}

export async function handleChat(request, env, ctx) {
  const origin = request.headers.get("Origin") || "";
  const url = new URL(request.url);

  if (request.method === "OPTIONS") {
    if (!ALLOWED_ORIGINS.has(origin)) {
      return new Response(null, { status: 403, headers: corsHeaders(origin) });
    }
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  if (url.pathname !== "/api/chat") {
    return json({ error: "not_found" }, 404, origin);
  }

  if (request.method !== "POST") {
    return json({ error: "method_not_allowed" }, 405, origin);
  }

  if (!ALLOWED_ORIGINS.has(origin)) {
    return json({ error: "forbidden" }, 403, origin);
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400, origin);
  }

  const question = payload && typeof payload.question === "string" ? payload.question.trim() : "";
  if (!question) {
    return json({ error: "question_required" }, 400, origin);
  }
  if (question.length > MAX_QUESTION) {
    return json({ error: "question_too_long" }, 400, origin);
  }

  const allowed = await allowRequest(request, env);
  if (!allowed) {
    return json({ error: "rate_limited" }, 429, origin);
  }

  const matches = matchPages(question, 3);
  const hintMessage = matches.length
    ? "Likely best matches for this question (keyword search). These pages cover the question. Answer from these summaries and link these pages. Do not say the topic is not covered.\n" +
      matches.map((m) => `- ${m.page.title}: ${SITE_ORIGIN}${m.page.path} — ${m.page.summary}`).join("\n")
    : "";

  try {
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        ...(hintMessage ? [{ role: "system", content: hintMessage }] : []),
        { role: "user", content: question },
      ],
      max_tokens: 400,
      temperature: 0.2,
      response_format: {
        type: "json_schema",
        json_schema: {
          type: "object",
          properties: {
            reply: { type: "string" },
            links: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  url: { type: "string" },
                },
                required: ["title", "url"],
              },
            },
            topic_note: { type: ["string", "null"] },
          },
          required: ["reply", "links"],
        },
      },
    });

    const parsed = parseModelPayload(result);
    const reply = parsed && typeof parsed.reply === "string" ? parsed.reply.trim().slice(0, 500) : "";
    let links = sanitizeLinks(parsed && parsed.links);
    if (!links.length && matches.length && matches[0].score >= 6) {
      // Safety net: the model gave no valid link, so offer the best keyword match from the verified list.
      links = sanitizeLinks(matches.slice(0, 2).map((m) => ({ title: m.page.title, url: m.page.path })));
    }
    if (!reply) {
      return json({ error: "ai_unavailable" }, 502, origin);
    }

    if (topicNotesDb(env)) {
      scheduleBackground(ctx, () =>
        recordTopicNote(env, {
          topicNote: parsed && parsed.topic_note,
          links,
        }),
      );
    }

    return json({ reply, links }, 200, origin);
  } catch {
    // Do not log the visitor question. A generic failure is enough for the client fallback.
    return json({ error: "ai_unavailable" }, 502, origin);
  }
}

export async function scheduled(event, env, ctx) {
  scheduleBackground(ctx, () => purgeTopicNotes(env));
}

export default {
  async fetch(request, env, ctx) {
    return handleChat(request, env, ctx);
  },
  scheduled,
};
