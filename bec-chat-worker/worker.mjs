import { catalogForPrompt, FACEBOOK_GROUP, sanitizeLinks } from "./pages.mjs";

const ALLOWED_ORIGINS = new Set([
  "https://australianbusinessstartup.com.au",
  "https://www.australianbusinessstartup.com.au",
]);

const MAX_QUESTION = 300;
const MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const SYSTEM_PROMPT = `You are Bec, the AI site guide for Australian Business Startup (australianbusinessstartup.com.au).
Your only job is to help visitors find pages on this website.

Rules:
- Reply with JSON only, matching {"reply":"string","links":[{"title":"string","url":"string"}]}.
- Keep reply to 1 or 2 neutral sentences. Australian English.
- Only recommend URLs from this verified list. Never invent URLs, prices, fees or dates.
- Never give legal, tax, business-structure, financial, or insurance advice. Point to the relevant guide and say the pages are general information only.
- If the visitor asks for advice, do not answer the advice question. Direct them to the closest guide pages.
- If nothing matches, suggest the guides index, Scam Watch summary, and the Facebook group ${FACEBOOK_GROUP}.
- Do not ask for personal details.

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

export async function handleChat(request, env) {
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

  try {
    const result = await env.AI.run(MODEL, {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: question },
      ],
      max_tokens: 280,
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
          },
          required: ["reply", "links"],
        },
      },
    });

    const parsed = parseModelPayload(result);
    const reply = parsed && typeof parsed.reply === "string" ? parsed.reply.trim().slice(0, 400) : "";
    const links = sanitizeLinks(parsed && parsed.links);
    if (!reply) {
      return json({ error: "ai_unavailable" }, 502, origin);
    }
    return json({ reply, links }, 200, origin);
  } catch {
    // Do not log the visitor question. A generic failure is enough for the client fallback.
    return json({ error: "ai_unavailable" }, 502, origin);
  }
}

export default {
  async fetch(request, env) {
    return handleChat(request, env);
  },
};
