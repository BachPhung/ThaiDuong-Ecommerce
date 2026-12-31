# Thái Dương — product showcase website

A **product showcase** website for Thái Dương, a building-materials shop in
Vietnam ([thaiduong.pages.dev](https://thaiduong.pages.dev)). Customers browse
products online and **buy in person at the shop**, so the site has **no** cart
and no online checkout. The interface is in Vietnamese.

## Architecture

![Architecture diagram](./docs/architecture.drawio.png)

One Next.js app runs on Cloudflare Pages and reads its catalogue from Wix
Headless. Visitors only read; the admin area writes back to Wix with a
server-only API key. The request flows and the reasoning behind them are in
[`docs/architecture.md`](./docs/architecture.md).

## Tech stack

- **Next.js 14** (App Router) + **TypeScript** + **Tailwind CSS**
- Product and category data from the **Wix SDK** (`@wix/stores`, `@wix/ecom`,
  `@wix/data`, `@wix/categories`)
- **Zod** validation at every boundary; external data is never trusted as
  already typed
- Deployed on **Cloudflare Pages**. Some routes use `runtime = "edge"`, and
  images go through a custom loader for the Wix CDN (see
  `src/lib/wixImageLoader.ts`)

## Project structure

```
src/
  app/
    (public)/        # Visitor pages: home, product list, product detail, policies…
    admin/           # Admin area (protected by a login session)
    api/             # Route handlers (e.g. search-index)
  components/        # Feature components
    ui/              # Reusable primitives (Button, Price, Badge…)
    admin/           # Admin area components
  lib/               # Domain logic, data access (repositories), utilities
  middleware.ts      # Protects /admin/* and canonicalises product URLs
scripts/crawl/       # One-off scripts that import and tidy catalogue data in Wix
docs/                # Architecture diagram and notes
```

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the values (see the table below)
npm run dev                  # http://localhost:3000
```

Scripts: `npm run dev` · `npm run build` · `npm start` · `npm run lint` ·
`npm test`.

`npm test` runs the unit tests with Node's built-in test runner and needs
Node 22.18 or later.

## Environment variables

Set these in `.env.local` for local work and in Cloudflare Pages for both the
Preview and Production environments. Never commit real values; `.env` and
`.env.local` are ignored by git. In Cloudflare, store the sensitive ones as
type **Secret**.

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_WIX_CLIENT_ID` | ✅ | Wix client id (public) for reading storefront data |
| `WIX_API_KEY` | ✅ | Wix API key (server-only) for writing products and categories |
| `WIX_SITE_ID` | ✅ | Wix site id |
| `ADMIN_PASSWORD` | ✅ | Password for signing in to `/admin`; use a long random value |
| `ADMIN_COOKIE_SECRET` | ✅ | Random secret of at least 16 characters that signs the admin session cookie (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_BASE_URL` | ✅ (production) | Public site URL (e.g. `https://thaiduong.pages.dev`) for canonical links, the sitemap and robots |
| `CF_ANALYTICS_API_TOKEN` | for the analytics page | Read-only Cloudflare token with *Account · Account Analytics · Read* |
| `CF_ACCOUNT_TAG` | for the analytics page | Cloudflare account tag (not a secret) |
| `CF_RUM_SITE_TAG` | for the analytics page | Site tag of Cloudflare Web Analytics (not a secret) |

`NEXT_PUBLIC_*` values are fixed at build time, so changing one in Cloudflare
takes effect only after the next deployment.

## Admin area (`/admin`)

Protected by a login session: an HMAC-signed cookie that `middleware.ts`
checks on every `/admin/*` request. Sign-in is rate limited: five wrong
passwords from one client within 15 minutes lock that client out until the
window ends. The counter lives in worker memory, so it slows guessing down but
is not a hard guarantee; a strong `ADMIN_PASSWORD` is the real protection.

Pages:

- **Homepage** — configures the product rails shown on the home page
- **Products** — manages products and categories (through Wix)
- **Promotions** — flash-sale campaigns
- **Analytics** — visits by real people (see below)

## Visitor analytics — `/admin/analytics`

Counts **visits by real people**, not requests, fetches or bots.

- Data source: **Cloudflare Web Analytics (RUM)**. The JavaScript beacon only
  runs in a real browser, so bots that do not run JavaScript never appear. The
  query also filters on `bot: 0` to drop bots that do.
- The page is a **Server Component** that reads the Cloudflare GraphQL
  Analytics API. The token stays on the server. Errors are caught and shown as
  a friendly message, so the page never crashes.
- The metrics are honest: *visits* (`visits`) and *page views* (`count`). RUM
  does not provide unique visitors, so the site does **not** show that number.
- The data layer is three files: `src/lib/analytics/{range,types,cloudflareRum}.ts`.

> The number of real people is usually **much smaller** than the raw request
> count, because most traffic is crawlers and bots. A small number here is
> accurate, not a bug.

## Quality

Both commands must be clean before work is reported as done:

```bash
npx tsc --noEmit
npx next lint
```

Principles: reusable components instead of copied JSX; only the design tokens
in `tailwind.config.ts` (no hardcoded hex colours); accessibility by default.
Details are in [`CLAUDE.md`](./CLAUDE.md) (in Vietnamese).

## Branching and deployment

```
feature/* ──PR──▶ staging ──PR──▶ main (production)
```

- Feature branches open a pull request into `staging` and are tested on the
  staging deployment.
- Once that passes, a pull request from `staging` into `main` releases to
  production.
- Cloudflare Pages builds and deploys each branch automatically. Make sure the
  environment variables are set for the right environment: Preview for
  `staging`, Production for `main`.
