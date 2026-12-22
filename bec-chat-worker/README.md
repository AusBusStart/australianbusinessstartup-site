# Ask Bec chat Worker

This folder is the Cloudflare Worker for the **Ask Bec** site-guide widget on australianbusinessstartup.com.au.

The website widget works without this Worker. If the Worker is missing, times out, or is rate-limited, the browser falls back to a client-side site index.

**Do not deploy this Worker until James gives separate Cloudflare approval.** Merging the website pull request does not publish `chat.australianbusinessstartup.com.au`. Do not deploy from this change until that approval is given.

## What it does

- Accepts `POST /api/chat` with `{ "question": "..." }` (maximum 300 characters).
- Calls Cloudflare Workers AI (`[ai]` binding `AI`) with model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Restricts answers to verified pages on `australianbusinessstartup.com.au` (plus the Facebook group as a last resort).
- Allows CORS only from `https://australianbusinessstartup.com.au` and `https://www.australianbusinessstartup.com.au`.
- Rate-limits by IP (8 requests per 60 seconds, per Cloudflare location). The IP is used only for that in-memory or rate-limit check. It is not written to D1.
- Never writes the visitor's question to `console.log` or Workers Logs.
- After a successful AI reply, summarises the question in the same Workers AI call into an optional generic 5–10 word `topic_note`. A defensive sanitiser drops notes that still look like emails, URLs, phone numbers, ABNs/ACNs/TFNs, or that are too short or too long.
- If `TOPIC_NOTES_DB` is bound, stores the sanitised note with a Brisbane date (`YYYY-MM-DD`) and comma-separated matched page slugs, or `unmatched` when no page matched. The row stores no IP address, user-agent, session or cookie identifier, or raw question text.
- Deletes topic notes older than 90 days after each stored chat, and again on a daily cron at 3:00 AM Brisbane time (`0 17 * * *` UTC).
- If `TOPIC_NOTES_DB` is not bound, recording is a no-op and chat still works.

The original brief named `@cf/meta/llama-3.1-8b-instruct-fast` and `@cf/meta/llama-3.1-8b-instruct`. Those model IDs are no longer in the Workers AI catalog (checked 20 December 2026). This Worker uses the current Meta instruct model above, which supports JSON mode.

`[observability] enabled = false` matches live production: request logging stays off.

## Topic notes and APP 4

Topic notes exist so James can see which startup topics visitors ask about and plan future guides and episodes. They are meant to be generic, for example `registering a food business in Queensland`.

**APP 4 human-review rule:** if any identifying detail ever slips through into `topic_notes`, delete that row immediately and never quote it verbatim. Do not copy a slipped note into email, a document, or a public page.

To review recent notes after D1 is set up:

```
npx --yes wrangler@4 d1 execute abs-bec-topic-notes --remote --command "SELECT asked_date, topic_note, matched_slugs FROM topic_notes ORDER BY asked_date DESC, id DESC LIMIT 100"
```

## D1 setup (after approval, before relying on topic notes)

Existing Worker deploys keep working while the D1 binding in `wrangler.toml` stays commented. Chat replies do not need D1.

1. Create the database:

```
cd bec-chat-worker
npx --yes wrangler@4 d1 create abs-bec-topic-notes
```

2. Copy the printed `database_id` into `wrangler.toml`, then uncomment the `[[d1_databases]]` block so `binding = "TOPIC_NOTES_DB"`.

3. Apply the schema:

```
npx --yes wrangler@4 d1 execute abs-bec-topic-notes --remote --file=./schema.sql
```

4. Deploy only after James approves. The daily cron is already in `wrangler.toml`.

Until the binding is live, the Worker ignores topic-note storage.

## Deploy (after approval)

The Cloudflare zone `australianbusinessstartup.com.au` must already be active, as it is for `go.australianbusinessstartup.com.au`.

```
cd bec-chat-worker
npx --yes wrangler@4 login
npx --yes wrangler@4 deploy
```

Deploy attaches `chat.australianbusinessstartup.com.au` and creates its DNS record and certificate. Certificate setup can take a few minutes.

Then check:

```
curl -i -X OPTIONS https://chat.australianbusinessstartup.com.au/api/chat \
  -H "Origin: https://australianbusinessstartup.com.au" \
  -H "Access-Control-Request-Method: POST"
```

A browser on the live site should then get AI replies. Until that hostname exists, visitors still get the client-side navigator.

## Check the request handling on a computer

From `bec-chat-worker`:

```
node --test
```

That does not call Cloudflare or Workers AI. It checks CORS, validation, rate limiting, invented URLs, the 27-entry page catalog (every live sitemap URL plus `/#signup`), `matchPages` keyword matching, the topic-note sanitiser, Brisbane dates, D1 insert and 90-day purge, the scheduled purge, and the unbound-D1 no-op.
