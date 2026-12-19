# Seven Stars Movers — website redesign

A bright, bilingual (English / 繁體中文) redesign of sevenstarsmovers.com, built from the
2026-12-19 redesign plan. One page holds all 14 views; the hash picks the view.

| English | 中文 |
| --- | --- |
| `#home` | `#zh` |
| `#services` | `#zh-services` |
| `#rates` | `#zh-rates` |
| `#local-moving` | `#zh-local-moving` |
| `#piano-moving` | `#zh-piano-moving` |
| `#last-minute-movers` | `#zh-last-minute-movers` |
| `#about` | `#zh-about` |
| `#quote` | `#zh-quote` |

A hash can also name a section inside a page, which opens that page and scrolls to it:
`#long-distance`, `#small-business`, `#large-items`, `#junk-removal` on the services page
(`#zh-…` for Chinese). The six services follow the client's content brief (Lucy, website-content-byLucy.md).

## Files

Everything in `public/` is the website, and only `public/` is deployed.

- `public/index.html` — all views, shared header, quote band and footer. The logo is the original
  red Seven Stars mark from the old site, inlined as an SVG symbol (`public/assets/logo.svg` is the source).
- `public/css/site.css` — styles. Brand red `#E31E26` (from the logo), sunny yellow `#FFD23F`.
- `public/js/site.js` — view switching, language switch, hero video controls, demo form handling.
- `public/assets/img/` — real job and team photos. `job-*.jpg` with descriptive names are the client's own
  photos from their Google Drive folder, resized to 1280px with location and camera data removed.
- The header measures itself (`fit()` in `site.js`): if the menu would touch the logo or buttons, it hides
  the phone number, then switches to the menu button, so no language or font can make them overlap.
- `public/_headers` — response headers for the live site (currently `noindex`, see below).
- Videos stream from the client's Wix media CDN (`video.wixstatic.com`).
- `cloudflare.config.ts`, `package.json` — Cloudflare deploy setup.

## Preview

```bash
npm run preview
```

Then open http://localhost:8766.

## Deploy to Cloudflare

Live at https://sevenstarsmovers.ntd-digital-geo.workers.dev. It runs as the `sevenstarsmovers` Worker,
static files only, in the **NTD Digital GEO** Cloudflare account. Deploys use Cloudflare's `cf` CLI
(Node.js 22.19 or later).

Once per computer:

```bash
npm install
```

```bash
npx cf auth login
```

`cf auth login` opens the browser to sign in to Cloudflare. `cf` keeps its own login and does not
reuse a Wrangler one. `npx cf auth whoami` shows who is signed in.

Then, after each change:

```bash
npm run deploy
```

This uploads `public/` and switches all traffic to the new version. To check what would be
uploaded without changing anything, run `npx cf deploy ./public --dry-run`. Settings (Worker name,
account, workers.dev URL) live in `cloudflare.config.ts`. For CI, set `CLOUDFLARE_API_TOKEN`; the
account ID is already in the config.

Search engines are told not to index the site (`X-Robots-Tag: noindex` in `public/_headers`),
so this preview does not compete with sevenstarsmovers.com. Delete those lines when it goes live.

## Before going live

- Connect the two quote forms (`#qf-en`, `#qf-zh`) to the Wix form or email; today they only show a notice.
- Yellow "to confirm" marks: how travel to the first address is billed, quote reply time,
  years in business (10+ or 14), owner name, and owner and Mia portraits.
- Privacy Policy, Terms and Accessibility pages are not linked yet.
- Remove the `noindex` rule in `public/_headers`, and add the client's domain to the Worker.
