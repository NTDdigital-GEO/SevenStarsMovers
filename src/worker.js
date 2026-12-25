// Seven Stars Movers Worker. Pages and images are static assets served before this code runs;
// the Worker only handles /api/* and /assets/video/* (see runWorkerFirst in cloudflare.config.ts).
//
// The quote form is sent by the shared form-mailer Worker (NTD Digital account) through its embed.js.
// POST /api/quote is only reached by browsers without JavaScript. They cannot pass the spam check,
// so the page asks them to call.

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/assets/video/")) return video(request, env);
    if (url.pathname !== "/api/quote") return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
    return callUs(/\/zh\//.test(request.headers.get("referer") || ""));
  },
};

// Static assets answer a Range request with the whole file (200), and Safari will not play a video
// served that way. So videos come through here: the file is read from the assets and only the bytes
// that were asked for are sent back (206).
const sizes = new Map(); // ETag → file size in bytes

async function video(request, env) {
  if (request.method !== "GET" && request.method !== "HEAD") return env.ASSETS.fetch(request);

  const ask = new Headers(request.headers);
  const range = ask.get("Range");
  const ifRange = ask.get("If-Range");
  ask.delete("Range");
  ask.delete("If-Range");
  // If-None-Match with a Range means "the part, unless I already have it": answer the Range.
  if (range) { ask.delete("If-None-Match"); ask.delete("If-Modified-Since"); }

  const res = await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers: ask }));
  const headers = new Headers(res.headers);
  if (res.status !== 200) return new Response(res.body, { status: res.status, headers });
  headers.set("Accept-Ranges", "bytes");

  const etag = res.headers.get("ETag");
  const whole = () => new Response(res.body, { status: 200, headers });
  if (!range || request.method === "HEAD") return whole();
  // The file changed since the browser got its first part: send it all again.
  if (ifRange && ifRange !== etag) return whole();
  // One range only: "bytes=0-1", "bytes=500-", "bytes=-500". Anything else gets the whole file.
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (!m[1] && !m[2])) return whole();

  // The assets do not say how long the file is, and Content-Range needs it. So the first request for
  // a file reads all of it to measure it; later ones (same ETag) skip through the stream instead.
  let size = Number(res.headers.get("Content-Length")) || sizes.get(etag) || 0;
  let all = null;
  if (!size) {
    all = await res.arrayBuffer();
    size = all.byteLength;
    if (etag) sizes.set(etag, size);
  }

  let start, end;
  if (m[1]) {
    start = Number(m[1]);
    end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  } else {
    start = Math.max(size - Number(m[2]), 0);
    end = size - 1;
  }
  if (start >= size || start > end || (!m[1] && Number(m[2]) === 0)) {
    if (!all) res.body?.cancel();
    headers.set("Content-Range", `bytes */${size}`);
    headers.delete("Content-Length");
    return new Response(null, { status: 416, headers });
  }

  const length = end - start + 1;
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(length));
  return new Response(all ? all.slice(start, end + 1) : slice(res.body, start, length), { status: 206, headers });
}

// Bytes start … start+length-1 of a stream. FixedLengthStream lets the response carry a Content-Length.
function slice(body, start, length) {
  const { readable, writable } = new FixedLengthStream(length);
  const reader = body.getReader();
  const writer = writable.getWriter();
  (async () => {
    let skip = start, left = length;
    try {
      while (left > 0) {
        const { done, value } = await reader.read();
        if (done) break;
        let chunk = value;
        if (skip >= chunk.byteLength) { skip -= chunk.byteLength; continue; }
        if (skip) { chunk = chunk.subarray(skip); skip = 0; }
        if (chunk.byteLength > left) chunk = chunk.subarray(0, left);
        left -= chunk.byteLength;
        await writer.write(chunk);
      }
      await writer.close();
    } catch (e) {
      await writer.abort(e).catch(() => {}); // the browser stopped the download (it seeks by cancelling)
    } finally {
      reader.cancel().catch(() => {});
    }
  })();
  return readable;
}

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
