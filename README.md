# Seven Stars Movers — website

A bright, bilingual (English / 繁體中文) website for Seven Stars Movers (七星搬運), Fremont, CA.
Every page has its own address, and each English page has a Chinese twin under `/zh/`:

| Page | English | 中文 |
| --- | --- | --- |
| Home | `/` | `/zh/` |
| All services | `/services/` | `/zh/services/` |
| Rates | `/rates/` | `/zh/rates/` |
| Local & California moves | `/local-moving/` | `/zh/local-moving/` |
| Piano moving | `/piano-moving/` | `/zh/piano-moving/` |
| Last-minute movers | `/last-minute-movers/` | `/zh/last-minute-movers/` |
| About | `/about/` | `/zh/about/` |
| Free quote | `/quote/` | `/zh/quote/` |
| Privacy Policy | `/privacy-policy/` | `/zh/privacy-policy/` |
| Terms of Service | `/terms-of-service/` | `/zh/terms-of-service/` |
| Accessibility | `/accessibility/` | `/zh/accessibility/` |

Sections of the services page have their own anchors: `#long-distance`, `#local`, `#small-business`,
`#piano`, `#large-items`, `#junk-removal`. Old one-page links such as `/#rates` or `/#zh-about` are
forwarded to the new addresses by `public/js/site.js`.

## Editing: change `src/`, then build

The pages in `public/` are **generated**. Edit the source in `src/`, then run:

```bash
npm run build
```

- `src/site.json` — the site's facts and every page's title, description and menu name. Also the
  Google Analytics settings (see below). The domain used for links and search data is `origin`.
- `src/pages/en/*.html`, `src/pages/zh/*.html` — the body of each page. One `<h1>` each.
  `<div data-band></div>` marks where the red quote section goes. On the quote page it opens the page
  instead: `<div data-band data-h1="…"></div>` puts the section first, with that text as the page's `<h1>`.
  In Chinese headings the build wraps each word so a line never breaks inside one; to choose the
  breaks yourself, wrap the phrases in `<span class="nw">`.
- `src/partials/{en,zh}/` — header, quote section (`band.html`), footer and phone bar, shared by all pages.
  `src/partials/sprite.svg` holds the icons and the logo.
- `scripts/build.mjs` — puts each page together with its search tags (title, description, canonical,
  hreflang, Open Graph), structured data (MovingCompany, FAQPage from the page's own questions,
  BreadcrumbList, the rates as Service offers), and writes `404.html`, `zh/404.html` (shown for missing
  pages under `/zh/`), `sitemap.xml`, `robots.txt` and `llms.txt`. `{{YEAR}}` in a partial becomes the year of the build. It stops with a list of problems if a page has no or two `<h1>`, an image has no size,
  a link points to a missing file or anchor, or an internal "to confirm" note is left on a page.

Edited directly (not generated): `public/css/site.css`, `public/js/site.js`, `public/_headers`,
and the images and videos in `public/assets/`.

- `public/assets/img/og/` — 1200×630 images for link previews, one per page.
- `public/assets/video/` — the four videos, hosted with the site. `piano-hero.mp4` is a silent montage of the signed-Steinway move, cut so the family is not shown. `hero.mp4` is compressed to 1.8 MB.
  Phones, data saver and reduced-motion visitors only get the still image; on desktop the video starts
  after the page has loaded. Requests for `/assets/video/*` go through `src/worker.js`, because Safari only
  plays a video it can ask for in parts (Range requests) and static files alone always send the whole file.
- The header measures itself (`fit()` in `site.js`): when the menu would touch the logo or buttons it
  hides the phone number, then switches to the menu button, then shortens the logo on small phones.

## Quote form

Both forms are sent by the shared **form-mailer** Worker in the **NTD Digital** Cloudflare account
(site id `sevenstarsmovers`). Its `embed.js`, loaded by every page, adds the Turnstile check, sends the
form, and form-mailer saves the lead and emails info@sevenstarsmovers.com. `public/js/site.js` shows the
page's own messages: on success it thanks the visitor and sends `generate_lead` and `lead`; if sending fails
it asks them to call. Every `tel:` click sends `click_to_call`.

- A field's `name` is the label shown in the email. form-mailer requires `Name` and `Phone`.
- A new address for this site (such as the real domain) must be added in two places in NTD Digital:
  the Turnstile widget and form-mailer's allowed hosts. Otherwise the form cannot be sent from it.
- Without JavaScript the form posts to `/api/quote`, where `src/worker.js` asks the visitor to call.

## Google Search Console

`googleSiteVerification` in `src/site.json` puts the ownership tag on the home page. Keep it: Search Console
loses access to the site if the tag is removed.

## Analytics

Fill in `src/site.json` → `analytics` and rebuild:

- `gtm`: the Google Tag Manager container (`GTM-…`), on every page. Add GA4 and Google Ads tags inside
  Tag Manager; no site change is needed. The site sends these dataLayer events to use as triggers:
  `generate_lead` and `lead` (quote sent; `lead` is the name the container's form tag listens for) and
  `click_to_call` (phone link tapped).
- `metaPixel`: the Meta Pixel ID that the Tag Manager container loads. It only turns on the Meta paragraphs in the
  Privacy Policy; clear it if the Pixel is removed from Tag Manager. The policy says Meta may receive hashed contact
  details from the quote form, because the Pixel has automatic advanced matching on: edit that if it is turned off.
- `ga4`: only if you are not using Tag Manager for GA4, or visits are counted twice. The GA4 measurement ID (`G-…`).
- `adsLeadSendTo`: the Google Ads lead conversion (`AW-…/…`). Fired when a quote is sent.

Mark `generate_lead` and `click_to_call` as key events in GA4.

## Preview

```bash
npm run preview
```

Then open http://localhost:8766. This serves the pages only; to try the Worker as well, run `npm run dev`
(http://localhost:5173). To test what a deploy will really serve (the headers in `public/_headers`, the
videos' Range answers), run `npx cf build` and then `npx vite preview` (http://localhost:4173).

## Deploy to Cloudflare

Live at https://sevenstarsmovers.ntd-digital-geo.workers.dev as the `sevenstarsmovers` Worker in the
**NTD Digital GEO** Cloudflare account. A push to `main` on GitHub deploys automatically
(Workers Builds runs `npm run deploy`). Deploys use Cloudflare's `cf` CLI (Node.js 22.19 or later).

By hand, once per computer:

```bash
npm install
```

```bash
npx cf auth login
```

Then:

```bash
npm run deploy
```

This builds the pages, bundles the Worker and uploads `public/` as static files. Settings live in
`cloudflare.config.ts`. For CI, set `CLOUDFLARE_API_TOKEN`.

Pushes to any other branch build a preview (preview command `npm run build && npx cf previews deploy`)
with its own workers.dev address, shown under the Worker's **Previews** in the dashboard. Preview
addresses are public but marked noindex; `previewUrls` in `cloudflare.config.ts` turns them on or off.

### Search engines

`public/_headers` sends `X-Robots-Tag: noindex` everywhere except `www.sevenstarsmovers.com` and
`sevenstarsmovers.com`, so the workers.dev test address stays out of Google while the real domain
can be indexed. The canonical address is `https://www.sevenstarsmovers.com`; when the domain is moved
here, redirect `sevenstarsmovers.com` to `www`.

`public/_headers` also sets the security headers for every page and lets browsers keep the files in
`/assets/` for a day. Pages, CSS and JS are checked on every visit, so a deploy shows at once.

`public/_redirects` sends the old Wix addresses (`/home-1`, `/plans-pricing`, …) to the matching new pages.
Edit it by hand; the build does not touch it.

## Before going live

- Confirm with the client: the founder's name, years in business, how travel to the first address is
  billed, and quote reply time (these were removed from the pages until confirmed).
- Add sevenstarsmovers.com and www.sevenstarsmovers.com to Turnstile and form-mailer (above), send a test quote, and add the GA4 / Google Ads IDs.
- Have the client review the Privacy Policy, Terms of Service and Accessibility pages. The Privacy Policy's
  Google Analytics and Google Ads paragraphs appear by themselves once those IDs are in `src/site.json`
  (the `<!--if:gtm-->`, `<!--if:meta-->`, `<!--if:ga4-->` and `<!--if:ads-->` blocks in the page source). The Terms cover the website only;
  the real moving terms are in the client's written estimate and moving agreement.
- Add captions to the videos (the Accessibility page lists their absence as a known limitation).
- After launch: submit `sitemap.xml` in Google Search Console, run PageSpeed Insights on the home and
  rates pages, and review Cloudflare's AI crawler settings so AI search can read the site.
