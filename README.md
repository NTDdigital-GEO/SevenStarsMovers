# Seven Stars Movers — website redesign

A bright, bilingual (English / 繁體中文) redesign of sevenstarsmovers.com, built from the
2026-12-19 redesign plan. One page holds all 14 views; the hash picks the view.

| English | 中文 |
| --- | --- |
| `#home` | `#zh` |
| `#rates` | `#zh-rates` |
| `#local-moving` | `#zh-local-moving` |
| `#piano-moving` | `#zh-piano-moving` |
| `#last-minute-movers` | `#zh-last-minute-movers` |
| `#about` | `#zh-about` |
| `#quote` | `#zh-quote` |

## Files

- `index.html` — all views, shared header, quote band and footer. The logo is the original
  red Seven Stars mark from the old site, inlined as an SVG symbol (`assets/logo.svg` is the source).
- `css/site.css` — styles. Brand red `#E31E26` (from the logo), sunny yellow `#FFD23F`.
- `js/site.js` — view switching, language switch, hero video controls, demo form handling.
- `assets/img/` — real job and team photos.
- Videos stream from the client's Wix media CDN (`video.wixstatic.com`).

## Preview

```bash
python3 .claude/serve.py 8766
```

Then open http://localhost:8766.

## Before going live

- Connect the two quote forms (`#qf-en`, `#qf-zh`) to the Wix form or email; today they only show a notice.
- Yellow "to confirm" marks: how travel to the first address is billed, quote reply time,
  years in business (10+ or 14), owner name, and owner and Mia portraits.
- Privacy Policy, Terms and Accessibility pages are not linked yet.
