// Seven Stars Movers Worker. Pages, images and videos are static assets served before this code runs;
// the Worker only handles /api/* (see runWorkerFirst in cloudflare.config.ts).
//
// POST /api/quote: the quote form. It emails the lead through the EMAIL binding (Cloudflare Email Service).
// Until that binding is set up it answers 503, and the page tells the visitor to call instead.

const TO = "info@sevenstarsmovers.com";
const FROM = { email: "quotes@sevenstarsmovers.com", name: "Seven Stars Movers website" };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/quote") return quote(request, env);
    return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  },
};

async function quote(request, env) {
  const asJson = (request.headers.get("content-type") || "").includes("application/json");
  const reply = (ok, status = 200, lang = "en") =>
    asJson
      ? new Response(JSON.stringify({ ok }), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } })
      : page(ok, status, lang);

  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });

  let d;
  try {
    d = asJson ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return reply(false, 400);
  }
  const clean = (v, n = 200) => String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, n);
  const lead = {
    name: clean(d.name, 100),
    phone: clean(d.phone, 40),
    date: clean(d.date, 20),
    from: clean(d.from),
    to: clean(d.to),
    lang: d.lang === "zh" ? "zh" : "en",
    page: clean(d.page, 100),
  };
  if (!asJson) {
    const ref = request.headers.get("referer") || "";
    lead.lang = /\/zh\//.test(ref) ? "zh" : "en";
    lead.page = clean(ref.replace(/^https?:\/\/[^/]+/, ""), 100);
  }

  // Spam: the hidden "company" field is only filled in by bots, and people take more than 2.5s to fill the form.
  if (clean(d.company) || (asJson && Number(d.elapsed) < 2500)) return reply(true, 200, lead.lang);
  if (!lead.name || lead.phone.replace(/\D/g, "").length < 7) return reply(false, 400, lead.lang);
  if (!env.EMAIL) return reply(false, 503, lead.lang);

  const lines = [
    `New quote request from the ${lead.lang === "zh" ? "Chinese" : "English"} website`,
    "",
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Move date: ${lead.date || "-"}`,
    `Moving from: ${lead.from || "-"}`,
    `Moving to: ${lead.to || "-"}`,
    `Page: ${lead.page || "-"}`,
    `Received: ${new Date().toISOString()}`,
  ];
  try {
    await env.EMAIL.send({
      to: TO,
      from: FROM,
      subject: `${lead.lang === "zh" ? "[中文] " : ""}Quote request: ${lead.name}${lead.date ? ", " + lead.date : ""}`,
      text: lines.join("\n"),
    });
  } catch (e) {
    console.error("quote email failed", e && e.code, e && e.message);
    return reply(false, 502, lead.lang);
  }
  return reply(true, 200, lead.lang);
}

// For browsers without JavaScript, which post the form directly.
function page(ok, status, lang) {
  const zh = lang === "zh";
  const phone = zh ? "(510) 255-6789" : "(510) 606-6789";
  const tel = zh ? "+15102556789" : "+15106066789";
  const title = ok ? (zh ? "已收到您的資料" : "Thanks, we've got your details") : zh ? "表單暫時無法送出" : "The form couldn't be sent";
  const msg = ok
    ? zh ? "我們會盡快與您聯絡。" : "We'll contact you soon."
    : zh ? "請直接來電，我們馬上為您估價。" : "Please call us and we'll quote you right away.";
  const html = `<!DOCTYPE html><html lang="${zh ? "zh-Hant" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><link rel="stylesheet" href="/css/site.css"></head>
<body><main><section class="hero"><div class="wrap"><div class="head"><h1>${title}</h1><p class="lead">${msg}</p>
<div class="btns"><a class="btn" href="tel:${tel}">${zh ? "撥打" : "Call"} ${phone}</a><a class="btn line" href="${zh ? "/zh/" : "/"}">${zh ? "回首頁" : "Home page"}</a></div></div></div></section></main></body></html>`;
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
