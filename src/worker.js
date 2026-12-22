// Seven Stars Movers Worker. Pages, images and videos are static assets served before this code runs;
// the Worker only handles /api/* (see runWorkerFirst in cloudflare.config.ts).
//
// The quote form is sent by the shared form-mailer Worker (NTD Digital account) through its embed.js.
// POST /api/quote is only reached by browsers without JavaScript. They cannot pass the spam check,
// so the page asks them to call.

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/quote") return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
    return callUs(/\/zh\//.test(request.headers.get("referer") || ""));
  },
};

function callUs(zh) {
  const phone = zh ? "(510) 255-6789" : "(510) 606-6789";
  const tel = zh ? "+15102556789" : "+15106066789";
  const title = zh ? "表單暫時無法送出" : "The form couldn't be sent";
  const msg = zh ? "請直接來電，我們馬上為您估價。" : "Please call us and we'll quote you right away.";
  const html = `<!DOCTYPE html><html lang="${zh ? "zh-Hant" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><link rel="stylesheet" href="/css/site.css"></head>
<body><main><section class="hero"><div class="wrap"><div class="head"><h1>${title}</h1><p class="lead">${msg}</p>
<div class="btns"><a class="btn" href="tel:${tel}">${zh ? "撥打" : "Call"} ${phone}</a><a class="btn line" href="${zh ? "/zh/" : "/"}">${zh ? "回首頁" : "Home page"}</a></div></div></div></section></main></body></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
