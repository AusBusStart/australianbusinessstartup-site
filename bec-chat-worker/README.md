# Ask Bec chat Worker

This folder is the Cloudflare Worker for the **Ask Bec** site-guide widget on australianbusinessstartup.com.au.

The website widget works without this Worker. If the Worker is missing, times out, or is rate-limited, the browser falls back to a client-side site index.

**Do not deploy this Worker until James gives separate Cloudflare approval.** Merging the website pull request does not publish `chat.australianbusinessstartup.com.au`.

## What it does

- Accepts `POST /api/chat` with `{ "question": "..." }` (maximum 300 characters).
- Calls Cloudflare Workers AI (`[ai]` binding `AI`) with model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
- Restricts answers to verified pages on `australianbusinessstartup.com.au` (plus the Facebook group as a last resort).
- Allows CORS only from `https://australianbusinessstartup.com.au` and `https://www.australianbusinessstartup.com.au`.
- Rate-limits by IP (8 requests per 60 seconds, per Cloudflare location).
- Never writes the visitor's question to `console.log` or Workers Logs. Invocation logs do not include request bodies.

The original brief named `@cf/meta/llama-3.1-8b-instruct-fast` and `@cf/meta/llama-3.1-8b-instruct`. Those model IDs are no longer in the Workers AI catalog (checked 20 December 2026). This Worker uses the current Meta instruct model above, which supports JSON mode.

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

That does not call Cloudflare or Workers AI. It checks CORS, validation, rate limiting, and that invented URLs are stripped.
