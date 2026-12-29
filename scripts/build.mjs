// Builds the static site: one HTML file per URL in public/, plus sitemap.xml, robots.txt and llms.txt.
// Edit src/ (pages, partials, site.json), then run `npm run build`. Never edit the generated HTML in public/.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = (...p) => join(root, "src", ...p);
const out = (...p) => join(root, "public", ...p);
const read = (p) => readFileSync(p, "utf8");
const site = JSON.parse(read(src("site.json")));
const O = site.origin;
const B = site.business;
const LANGS = ["en", "zh"];
const HTML_LANG = { en: "en", zh: "zh-Hant" };
const OG_LOCALE = { en: "en_US", zh: "zh_TW" };
const today = new Date().toISOString().slice(0, 10);
const problems = [];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const decode = (s) => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const text = (h) => decode(h.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
// {{YEAR}} in a partial is the year of the build (the footer's copyright line)
const partial = (lang, name) => read(src("partials", lang, `${name}.html`)).trimEnd().replaceAll("{{YEAR}}", new Date().getFullYear());
const sprite = read(src("partials", "sprite.svg")).trimEnd();
const ogImage = (p) => `/assets/img/og/og-${p.ogKey || p.key}.jpg`;
// <!--if:gtm-->…<!--/if:gtm-->, <!--if:meta-->…, <!--if:ga4-->…, <!--if:ads-->…, <!--if:!tracking-->…: kept only when site.json analytics match
const flags = { gtm: !!(site.analytics && site.analytics.gtm), meta: !!(site.analytics && site.analytics.gtm && site.analytics.metaPixel), tracking: !!(site.analytics && (site.analytics.gtm || site.analytics.ga4)), ga4: !!(site.analytics && site.analytics.ga4), ads: !!(site.analytics && site.analytics.ga4 && site.analytics.adsLeadSendTo) };
const conditionals = (h) => h.replace(/<!--if:(!?)(\w+)-->\n?([\s\S]*?)<!--\/if:\1\2-->\n?/g, (m, not, k, body) => (!!flags[k] !== !!not ? body : ""));

function write(path, body) {
  const file = out(path.replace(/^\//, ""), path.endsWith("/") ? "index.html" : "");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, body);
}

// ---------- structured data ----------
// Cities are named entities, so search engines do not mix up Newark, CA with Newark, NJ
const wiki = (c) => `https://en.wikipedia.org/wiki/${c.replace(/ /g, "_")}${c === "San Francisco" ? "" : ",_California"}`;
const cities = B.areaServed.map((c) => ({ "@type": "City", name: c, sameAs: wiki(c) }));
const business = {
  "@type": "MovingCompany",
  "@id": `${O}/#business`,
  name: B.name,
  alternateName: B.alternateName,
  description: B.description,
  url: `${O}/`,
  logo: `${O}/icon-512.png`,
  image: `${O}/assets/img/hero-video-poster.jpg`,
  telephone: B.telephone,
  email: B.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: B.streetAddress,
    addressLocality: B.addressLocality,
    addressRegion: B.addressRegion,
    postalCode: B.postalCode,
    addressCountry: "US",
  },
  geo: { "@type": "GeoCoordinates", ...B.geo },
  hasMap: B.hasMap,
  areaServed: cities,
  priceRange: B.priceRange,
  paymentAccepted: B.paymentAccepted,
  knowsLanguage: ["en", "zh-Hant"],
  contactPoint: [
    { "@type": "ContactPoint", telephone: B.telephone, contactType: "customer service", availableLanguage: ["English"] },
    { "@type": "ContactPoint", telephone: B.telephoneZh, contactType: "customer service", availableLanguage: ["Chinese"] },
  ],
  identifier: { "@type": "PropertyValue", propertyID: "California BHGS household goods permit", value: B.permit },
  sameAs: B.sameAs,
};

function faq(content) {
  const items = [...content.matchAll(/<details><summary>(.*?)<\/summary>(.*?)<\/details>/gs)];
  if (!items.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: items.map(([, q, a]) => ({
      "@type": "Question",
      name: text(q),
      acceptedAnswer: { "@type": "Answer", text: text(a) },
    })),
  };
}

function rateService(lang, url) {
  const zh = lang === "zh";
  const offer = (name, price) => ({
    "@type": "Offer",
    name,
    price: String(price),
    priceCurrency: "USD",
    priceSpecification: { "@type": "UnitPriceSpecification", price, priceCurrency: "USD", unitCode: "HUR", unitText: zh ? "小時" : "hour" },
  });
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    name: zh ? "灣區搬家服務" : "Bay Area moving service",
    serviceType: zh ? "搬家" : "Moving",
    provider: { "@id": business["@id"] },
    areaServed: cities,
    offers: [
      offer(zh ? "經濟方案：2 位師傅＋26 呎卡車" : "Economy: 2 movers + a 26-ft truck", 100),
      offer(zh ? "標準方案：3 位師傅" : "Standard: 3 movers", 135),
    ],
  };
}

// The service(s) each page describes: [English name, Chinese name, anchor on the page]
const SERVICES = {
  services: [
    ["Long-distance moving", "長途搬運", "long-distance"],
    ["Local moving", "本地搬家", "local"],
    ["Small business moving", "小商家搬遷", "small-business"],
    ["Piano moving", "鋼琴搬運", "piano"],
    ["Large and valuable item moving", "大型與貴重物品搬運", "large-items"],
    ["Junk removal and disposal", "廢舊物品清運", "junk-removal"],
  ],
  "local-moving": [["Local and California moving", "灣區本地與加州境內搬家"]],
  "piano-moving": [["Piano moving", "鋼琴搬運"]],
  "last-minute-movers": [["Last-minute moving", "臨時搬家"]],
};
const services = (page, lang, url) =>
  (SERVICES[page.key] || []).map(([en, zh, anchor]) => ({
    "@type": "Service",
    "@id": anchor ? `${url}#${anchor}` : `${url}#service`,
    name: lang === "zh" ? zh : en,
    serviceType: lang === "zh" ? zh : en,
    url: anchor ? `${url}#${anchor}` : url,
    provider: { "@id": business["@id"] },
    ...(anchor === "long-distance" ? {} : { areaServed: cities }),
  }));

function jsonld(page, lang, content) {
  const p = page[lang];
  const url = O + p.path;
  const home = site.pages[0][lang];
  const graph = [
    business,
    { "@type": page.key === "about" ? "AboutPage" : "WebPage", "@id": `${url}#webpage`, url, name: p.title, isPartOf: { "@id": `${O}/#website` }, inLanguage: HTML_LANG[lang], about: { "@id": business["@id"] } },
  ];
  if (page.key === "home") {
    graph.push({ "@type": "WebSite", "@id": `${O}/#website`, url: `${O}/`, name: B.name, alternateName: B.alternateName, inLanguage: ["en", "zh-Hant"], publisher: { "@id": business["@id"] } });
  } else {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: home.nav, item: O + home.path },
        { "@type": "ListItem", position: 2, name: p.nav, item: url },
      ],
    });
  }
  const f = faq(content);
  if (f) graph.push(f);
  if (page.key === "rates") graph.push(rateService(lang, url));
  graph.push(...services(page, lang, url));
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 1).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

// ---------- page assembly ----------
// Google Tag Manager: Google's standard snippet, in two parts (high in <head>, and right after <body>)
function gtmId() {
  const id = (site.analytics || {}).gtm || "";
  if (id && !/^GTM-[A-Z0-9]+$/.test(id)) throw new Error(`site.json analytics.gtm is not a container ID: ${id}`);
  return id;
}
const gtmHead = () => gtmId() ? `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId()}');</script>
<!-- End Google Tag Manager -->
` : "";
const gtmBody = () => gtmId() ? `<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${gtmId()}" height="0" width="0" style="display:none;visibility:hidden" title="Google Tag Manager"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
` : "";

function analytics() {
  const a = site.analytics || {};
  if (!a.ga4) return "";
  const cfg = JSON.stringify({ ga4: a.ga4, adsLeadSendTo: a.adsLeadSendTo || "" });
  return `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(a.ga4)}"></script>
<script>window.SSM=${cfg};window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${JSON.stringify(a.ga4)});${a.adsLeadSendTo ? `gtag('config',${JSON.stringify(a.adsLeadSendTo.split("/")[0])});` : ""}</script>`;
}

// The Chinese font, on Chinese pages only. Its stylesheet is large, so it loads without holding up the page:
// text shows at once in the device's own Chinese font, then switches.
const ZH_FONT = "https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap";
const zhFont = `<link rel="stylesheet" href="${ZH_FONT}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${ZH_FONT}"></noscript>
`;

function head({ lang, title, description, canonical, alternates, og, robots, preload, ld }) {
  const alt = alternates
    ? `<link rel="alternate" hreflang="en" href="${alternates.en}">
<link rel="alternate" hreflang="zh-Hant" href="${alternates.zh}">
<link rel="alternate" hreflang="x-default" href="${alternates.en}">
`
    : "";
  return `<!DOCTYPE html>
<!-- Generated by scripts/build.mjs from src/. Edit the files in src/, then run npm run build. -->
<html lang="${HTML_LANG[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${gtmHead()}<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ""}${canonical === O + "/" && site.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(site.googleSiteVerification)}">\n` : ""}${canonical ? `<link rel="canonical" href="${canonical}">\n` : ""}${alt}<meta property="og:type" content="website">
<meta property="og:site_name" content="Seven Stars Movers">
<meta property="og:locale" content="${OG_LOCALE[lang]}">
<meta property="og:locale:alternate" content="${OG_LOCALE[lang === "en" ? "zh" : "en"]}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${canonical}">\n` : ""}<meta property="og:image" content="${O}${og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#A3282D">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
${lang === "zh" ? zhFont : ""}<link rel="stylesheet" href="/css/site.css">
${preload ? `<link rel="preload" as="image" href="${preload}" fetchpriority="high">\n` : ""}${ld ? ld + "\n" : ""}${analytics()}</head>`;
}

function header(lang, path, altHref) {
  let h = partial(lang, "header").replace("{{ALT}}", altHref);
  h = h.replace(/(<nav[\s\S]*?<\/nav>)/, (nav) => {
    nav = nav.replace(new RegExp(`<a href="${path}">`, "g"), `<a href="${path}" aria-current="page">`);
    // light up "Services" when its dropdown holds the page you are on
    // (unless the page also has its own top-level link, like Piano moving)
    const top = nav.replace(/<div class="dd">[\s\S]*?<\/div>\s*<\/div>/, "");
    if (!top.includes('aria-current="page"')) {
      nav = nav.replace(/<div class="dd">([\s\S]*?<\/div>\s*<\/div>)/, (dd, inner) => (inner.includes('aria-current="page"') ? `<div class="dd cur">${inner}` : dd));
    }
    return nav;
  });
  return h;
}

// Chinese headings: each word is wrapped in <span class="w"> (no line break inside it), so a heading
// never breaks in the middle of a word such as 怎麼 or 步驟. Headings that already use .nw are left alone.
const words = new Intl.Segmenter("zh-Hant", { granularity: "word" });
const OPENERS = /^[「『（《〈“‘(\[$#＃]+$/u;
const ENDS_CLAUSE = /[，。、？！：；,.?!:;）」』》]$/u;
function keepWords(chunk) {
  // 1. words, with punctuation joined to the word it belongs to
  const toks = [];
  let lead = "";
  for (const { segment, isWordLike } of words.segment(chunk)) {
    if (/^\s+$/.test(segment)) { toks.push({ t: segment, space: true }); continue; }
    if (isWordLike) { toks.push({ t: lead + segment, one: !lead && [...segment].length === 1 && /\p{Script=Han}/u.test(segment) }); lead = ""; continue; }
    if (OPENERS.test(segment)) { lead += segment; continue; }
    const last = toks[toks.length - 1];
    if (last && !last.space) { last.t += segment; last.closed = true; } else { toks.push({ t: lead + segment }); lead = ""; }
  }
  if (lead) toks.push({ t: lead });
  // 2. single characters (的, 灣+區, 搬+完) join their neighbours: a run of them becomes one word,
  //    a lone one joins the word before it, or the word after it at the start of a clause
  const out = [];
  for (let i = 0; i < toks.length; i++) {
    if (!toks[i].one) { out.push(toks[i]); continue; }
    let j = i;
    let t = "";
    let closed = false;
    while (j < toks.length && toks[j].one && !closed) { t += toks[j].t; closed = !!toks[j].closed; j++; }
    const prev = out[out.length - 1];
    const next = toks[j];
    if (j - i === 1 && prev && !prev.space && !ENDS_CLAUSE.test(prev.t)) prev.t += t;
    else if (j - i === 1 && !closed && next && !next.space) next.t = t + next.t;
    else out.push({ t });
    i = j - 1;
  }
  // 3. <wbr> marks where a line may break
  let html = "";
  out.forEach((k, i) => {
    if (k.space) { html += k.t; return; }
    if (i && !out[i - 1].space) html += "<wbr>";
    html += [...k.t].length > 1 ? `<span class="w">${k.t}</span>` : k.t;
  });
  return html;
}
const zhHeadings = (content) =>
  content.replace(/<(h[123])\b([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, attrs, inner) =>
    inner.includes('class="nw"') || inner.includes("&") ? m : `<${tag}${attrs}>${inner.replace(/[^<>]+(?=<|$)/g, keepWords)}</${tag}>`);

// The quote section, or with <div data-band data-h1="…"></div> the same section opening the page under that heading.
const BAND = /<div data-band(?: data-h1="([^"]*)")?><\/div>/;
const band = (lang, content) =>
  content.replace(BAND, (m, h1) => (h1 ? partial(lang, "band").replace(/<h2>[\s\S]*?<\/h2>/, `<h1>${h1}</h1>`) : partial(lang, "band")));

// The first screen's images load first; everything below stays lazy.
function firstScreen(content) {
  return content.replace(/^([\s\S]*?<\/section>)/, (first) => {
    let done = false;
    return first.replace(/<img\b[^>]*>/g, (img) => {
      img = img.replace(' loading="lazy"', "");
      if (!done) { done = true; img = img.replace("<img ", '<img fetchpriority="high" '); }
      return img;
    });
  });
}

function body(lang, path, key, altHref, content) {
  const skip = lang === "zh" ? "跳到主要內容" : "Skip to main content";
  return `<body>
${gtmBody()}<a class="skip" href="#main">${skip}</a>
${sprite}
${partial(lang, "top")}
${header(lang, path, altHref)}
<main id="main">
${content.trimEnd()}
</main>
${partial(lang, "footer")}
${partial(lang, "mbar")}
<script src="/js/site.js" defer></script>
<script src="https://form-mailer.ntd-digital.workers.dev/embed.js" defer></script>
</body>
</html>
`;
}

function check(where, html) {
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) problems.push(`${where}: ${h1} <h1> elements`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/ width="\d+"/.test(m[0]) || !/ height="\d+"/.test(m[0])) problems.push(`${where}: image without width/height: ${m[0].slice(0, 90)}`);
  for (const m of html.matchAll(/href="#([^"]*)"/g)) {
    const id = m[1];
    if (!id || (!id.startsWith("i-") && id !== "logo" && !new RegExp(` id="${id}"`).test(html))) problems.push(`${where}: link to missing #${id}`);
  }
  for (const m of html.matchAll(/(?:src|href|poster|data-src)="(\/(?:assets|css|js)\/[^"#?]+)"/g)) if (!existsSync(out(m[1].slice(1)))) problems.push(`${where}: missing file ${m[1]}`);
  if (/class="tbd"|To confirm with client|需向客戶確認|<!--\/?if:/.test(html)) problems.push(`${where}: internal note or unprocessed if-block left on the page`);
}

for (const page of site.pages) {
  for (const lang of LANGS) {
    const other = lang === "en" ? "zh" : "en";
    const p = page[lang];
    let content = conditionals(read(src("pages", lang, `${page.key}.html`)));
    if (page.band !== false && !BAND.test(content)) problems.push(`${lang}/${page.key}: no <div data-band></div>`);
    content = firstScreen(band(lang, content));
    if (lang === "zh") content = zhHeadings(content);
    const canonical = O + p.path;
    const html =
      head({
        lang,
        title: p.title,
        description: p.description,
        canonical,
        alternates: { en: O + page.en.path, zh: O + page.zh.path },
        og: ogImage(page),
        preload: page.key === "home" ? "/assets/img/hero-video-poster.jpg" : "",
        ld: jsonld(page, lang, content),
      }) +
      "\n" +
      body(lang, p.path, page.key, page[other].path, content);
    check(`${lang}${p.path}`, html);
    const n = [...p.description].length;
    if (lang === "en" && (n < 120 || n > 165)) problems.push(`${p.path}: description is ${n} characters`);
    write(p.path, html);
  }
}

// ---------- redirects ----------
// Each address without its last slash needs a 301 in public/_redirects (Cloudflare's own redirect is a temporary 307)
{
  const lines = new Set(read(out("_redirects")).split("\n").map((l) => l.trim()));
  for (const path of site.pages.flatMap((p) => LANGS.map((l) => p[l].path))) if (path !== "/" && !lines.has(`${path.slice(0, -1)} ${path} 301`)) problems.push(`_redirects: no "${path.slice(0, -1)} ${path} 301"`);
}

// ---------- 404 ----------
// Cloudflare serves the nearest 404.html: /zh/404.html for missing pages under /zh/, /404.html for the rest.
{
  const page = (h1, h1Other, lines, buttons) => ` <section class="hero">
  <div class="wrap">
   <div class="head" style="max-width:760px">
    <h1>${h1} ${h1Other}</h1>
${lines.map((l) => `    ${l}`).join("\n")}
    <div class="btns">${buttons}</div>
   </div>
  </div>
 </section>`;
  const small = 'style="display:block;font-size:.6em;margin-top:10px"';
  const en = page(
    "Page not found",
    `<span lang="zh-Hant" ${small}>找不到這個頁面</span>`,
    ['<p class="lead">The page may have moved. Start from the home page, or call us at (510) 606-6789.</p>', '<p class="lead" lang="zh-Hant">頁面可能已經搬家了。請回到首頁，或撥中文專線 (510) 255-6789。</p>'],
    '<a class="btn" href="/">Home page</a><a class="btn line" href="/zh/">中文首頁</a>',
  );
  const zh = page(
    "找不到這個頁面",
    `<span lang="en" ${small}>Page not found</span>`,
    ['<p class="lead">頁面可能已經搬家了。請回到首頁，或撥中文專線 (510) 255-6789。</p>', '<p class="lead" lang="en">The page may have moved. Start from the home page, or call us at (510) 606-6789.</p>'],
    '<a class="btn" href="/zh/">回首頁</a><a class="btn line" href="/">English home page</a>',
  );
  const og = ogImage(site.pages[0]);
  writeFileSync(
    out("404.html"),
    head({ lang: "en", title: "Page not found — Seven Stars Movers", description: "This page could not be found.", robots: "noindex", og }) + "\n" + body("en", "/404", null, "/zh/", en),
  );
  writeFileSync(
    out("zh", "404.html"),
    head({ lang: "zh", title: "找不到這個頁面｜七星搬運", description: "找不到這個頁面。", robots: "noindex", og }) + "\n" + body("zh", "/zh/404", null, "/", zh),
  );
}

// ---------- sitemap, robots, llms ----------
{
  const urls = site.pages.flatMap((page) =>
    LANGS.map((lang) => `  <url>
    <loc>${O}${page[lang].path}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="${O}${page.en.path}"/>
    <xhtml:link rel="alternate" hreflang="zh-Hant" href="${O}${page.zh.path}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${O}${page.en.path}"/>
  </url>`),
  );
  writeFileSync(
    out("sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`,
  );
  writeFileSync(out("robots.txt"), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${O}/sitemap.xml\n`);

  const list = (lang) => site.pages.map((p) => `- [${p[lang].nav}](${O}${p[lang].path}): ${p[lang].description}`).join("\n");
  writeFileSync(
    out("llms.txt"),
    `# Seven Stars Movers (七星搬運)

> Licensed moving company based in Fremont, California, serving the San Francisco Bay Area, moves within California, and long-distance moves to more than 40 states. The website is in English and Traditional Chinese.

## Key facts

- Rates: Economy $100 an hour for 2 movers and a 26-ft truck; Standard $135 an hour for 3 movers plus a one-time fuel fee based on distance. 2-hour minimum.
- Included: free packing materials, free furniture disassembly and reassembly, basic moving insurance.
- License: California BHGS household goods permit #200885.
- Service area: ${B.areaServed.join(", ")}; moves within California; long-distance moves to more than 40 states.
- Services: local moves, long-distance moves, small business moves, piano moving, large and valuable items, junk removal and disposal, last-minute moves.
- Phone: (510) 606-6789 (English), (510) 255-6789 (Chinese).
- Email: ${B.email}
- Address: ${B.streetAddress}, ${B.addressLocality}, ${B.addressRegion} ${B.postalCode}
- Reviews: 5.0 on Yelp (44 reviews), 4.9 on Google (50 reviews).
- Payment: cash, check or Zelle.

## Pages in English

${list("en")}

## 中文頁面

${list("zh")}
`,
  );
}

if (problems.length) {
  console.error("Build finished with problems:\n- " + problems.join("\n- "));
  process.exitCode = 1;
} else {
  console.log(`Built ${site.pages.length * LANGS.length} pages, 404.html, zh/404.html, sitemap.xml, robots.txt and llms.txt.`);
}
