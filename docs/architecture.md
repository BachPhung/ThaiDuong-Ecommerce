# Thái Dương storefront — system architecture

![Architecture diagram](./architecture.drawio.png)

The diagram source is [`architecture.drawio`](./architecture.drawio). The PNG
has the diagram XML embedded, so either file opens in
[draw.io](https://www.drawio.com/) for editing. Re-export after changes with:

```bash
/Applications/draw.io.app/Contents/MacOS/draw.io -x -f png -e -b 10 \
  -o docs/architecture.drawio.png docs/architecture.drawio
```

The project uses no AWS services. The diagram is drawn with draw.io's generic
icons; the two boxes are the two platforms the site depends on.

## Request flows

**Shopper**

1. The browser requests a page over HTTPS from Cloudflare Pages.
2. The Next.js app renders it at the edge. Middleware redirects legacy
   product URLs with Vietnamese diacritics to their ASCII slug.
3. The app reads products, categories, the homepage configuration and flash
   sales from Wix Headless with a visitor OAuth token
   (`NEXT_PUBLIC_WIX_CLIENT_ID`). Nothing is written on this path.
4. The browser loads product images straight from the Wix media CDN. The
   custom image loader (`src/lib/wixImageLoader.ts`) asks the CDN for the right
   size, because the default Next.js image optimizer is not available on
   Cloudflare Pages.
5. The Cloudflare Web Analytics beacon reports the visit from the browser.

**Store admin**

1. The admin signs in at `/admin/login`. Wrong passwords are counted per
   client IP; five failures in 15 minutes lock that client out until the
   window ends.
2. A successful login sets an HMAC-signed session cookie. Middleware checks it
   on every `/admin/*` request.
3. Server actions write products, categories, the homepage configuration and
   flash sales to Wix with an API key (`WIX_API_KEY`, server-only).
4. The analytics page queries the Cloudflare GraphQL Analytics API for the
   Web Analytics (RUM) dataset with a read-only token.

**Deployment**

1. A developer pushes a branch and opens a pull request.
2. Cloudflare Pages builds the app with `@cloudflare/next-on-pages` and
   deploys it: `staging` to the Preview environment, `main` to Production.

## Services

| Service | Used for |
|---|---|
| Cloudflare Pages | Hosts the Next.js 14 app; pages and server actions run on the edge runtime |
| Cloudflare Web Analytics (RUM) | Counts visits by real browsers |
| Cloudflare GraphQL Analytics API | Read access to the RUM dataset for `/admin/analytics` |
| Wix Stores | Product catalogue and inventory |
| Wix Categories | Category tree and product membership |
| Wix Data | Two small collections: the homepage configuration and flash-sale campaigns |
| Wix media CDN | Product images, resized on request |
| GitHub | Source repository; triggers Cloudflare Pages builds |

## Design decisions

- **No cart or checkout.** Customers buy in the shop, so the site only reads
  the catalogue for visitors.
- **Wix is the only data store.** The app keeps no database of its own; admin
  settings live in Wix Data collections.
- **Two Wix clients with different rights.** Visitor pages use an OAuth client
  that can only read. The API key that can write is used only in admin server
  actions and never reaches the browser.
- **Secrets stay in the environment.** Keys and the admin password are set per
  environment in Cloudflare Pages and in `.env.local` for local work.
- **Analytics count people, not requests.** Only browsers that run the beacon
  are counted, and the query also excludes traffic Cloudflare flags as bots.
