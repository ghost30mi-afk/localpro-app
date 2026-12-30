# LocalPro — Local Services Marketplace

A standalone, English-only local services marketplace for an international
audience, built as a **single Cloudflare Worker** (`cloudflare/worker.js`)
that serves both the web UI and a JSON API. No build step, no dependencies,
no secrets in code.

## Features

- Hero search by service + city (New York, London, Toronto, Sydney, Berlin, Dubai)
- 10 service categories with filter chips, sorting, same-day filter
- **Smart match**: describe a problem ("my kitchen sink is leaking") and get matched pros
- 12 demo pro listings, clearly labelled **Demo**, with ratings, reviews,
  verified/same-day badges and transparent USD packages
- Favorites (❤️), booking flow with confirmation code, urgent same-day option,
  My Bookings with cancellation
- Messaging with clearly labelled demo auto-replies for demo listings
- **Become a Pro** signup that publishes a real listing instantly
- Earnings calculator + Free/Pro/Featured plans (15%/10%/8% commission)
- Support section linking to the owner's crypto donation page
- SEO: meta description, Open Graph/Twitter tags, `/sitemap.xml`, `/robots.txt`
- Per-visitor data scoping via a browser token (people only see their own
  bookings, favorites and messages)

## Storage

Bookings, messages, listings and favorites persist in **Cloudflare KV**
when the `LOCALPRO_KV` binding exists. Without the binding the Worker falls
back to in-memory storage, which resets on cold start — fine for a demo,
but bind KV for production.

## Deploy to Cloudflare Workers

Prerequisites: a free Cloudflare account and Node.js.

```bash
cd localpro-app
npm install -g wrangler        # or use npx wrangler …
npx wrangler login

# (Recommended) create KV storage and bind it:
npx wrangler kv namespace create LOCALPRO_KV
# → copy the returned id into wrangler.toml and uncomment [[kv_namespaces]]

npx wrangler deploy
```

Your site goes live at `https://localpro.<your-subdomain>.workers.dev`.
Attach a custom domain later in the Cloudflare dashboard
(Workers & Pages → localpro → Settings → Domains & Routes).

### Alternative: deploy from GitHub (Workers Builds)

1. Push this folder to a GitHub repository.
2. Cloudflare dashboard → Workers & Pages → Create → Import a repository.
3. Build command: *(none)* · Deploy command: `npx wrangler deploy`.
4. Add the `LOCALPRO_KV` binding under Settings → Bindings if you created KV.

## Local development

```bash
npx wrangler dev
# open http://localhost:8787
```

## API

| Route | Method | Purpose |
|---|---|---|
| `/api/health` | GET | Health + whether KV is bound |
| `/api/marketplace` | GET | Categories, cities, plans, pros |
| `/api/bookings?token=…` | GET | Visitor's bookings |
| `/api/bookings` | POST | Create booking → confirmation code |
| `/api/bookings/:code?token=…` | DELETE | Cancel a booking |
| `/api/favorites` | GET/POST | List / toggle favorites |
| `/api/messages` | GET/POST | List / send messages (demo auto-reply) |
| `/api/listings` | POST | Become a Pro — publish a listing |
| `/sitemap.xml`, `/robots.txt` | GET | SEO files |

## Notes

- Demo pros are samples; bookings/messages on them are demonstrations and
  no payment is taken. Real payment collection (e.g. NOWPayments/Stripe)
  and pro identity verification are the next step before taking real money.
- After deploying, submit `https://<your-domain>/sitemap.xml` in
  Google Search Console to help indexing. Ranking is never guaranteed;
  it depends on content, backlinks and usage over time.
