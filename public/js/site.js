/* Seven Stars Movers — page switching, language, videos, quote form. */
{
  const views = [...document.querySelectorAll('.view')];
  const bands = document.getElementById('bands');
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const lang = document.getElementById('lang');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = still;

  const head = document.querySelector('header.site');
  const hwrap = head.querySelector('.wrap');
  const hbrand = hwrap.querySelector('.brand');
  const hact = hwrap.querySelector('.hact');
  const dds = [...nav.querySelectorAll('.dd')];

  // English route <-> Chinese route (section ids such as long-distance <-> zh-long-distance follow the same rule)
  const other = r => r === 'home' ? 'zh' : r === 'zh' ? 'home' : r.startsWith('zh-') ? r.slice(3) : 'zh-' + r;

  const closeDd = keep => dds.forEach(d => {
    if (d === keep) return;
    d.classList.remove('open');
    d.querySelector('.ddb').setAttribute('aria-expanded', 'false');
  });
  const closeMenu = () => {
    closeDd();
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
  };

  // Show the full menu only while it fits between the logo and the buttons; otherwise drop
  // the phone number, then fall back to the menu button. Measured, so it holds in any language or font.
  const fits = () => {
    const items = [...nav.children].filter(e => e.offsetParent !== null);
    if (!items.length) return true;
    const left = items[0].getBoundingClientRect().left;
    const right = items[items.length - 1].getBoundingClientRect().right;
    return left >= hbrand.getBoundingClientRect().right + 12
      && right <= hact.getBoundingClientRect().left - 12
      && hwrap.scrollWidth <= hwrap.clientWidth + 1;
  };
  const fit = () => {
    head.classList.remove('nophone', 'compact', 'tight');
    if (!fits()) head.classList.add('nophone');
    if (!fits()) { head.classList.add('compact'); closeDd(); }
    // narrow phones: drop the logo's second line if the buttons still don't fit
    if (head.classList.contains('compact') && hwrap.scrollWidth > hwrap.clientWidth + 1) head.classList.add('tight');
  };

  const show = first => {
    const r = location.hash.slice(1) || 'home';
    let v = views.find(x => x.dataset.route === r);
    let target = null;
    if (!v) { // a section inside a page, such as #long-distance on the services page
      const el = document.getElementById(r);
      const owner = el && el.closest('.view');
      if (owner) { v = owner; target = el; }
    }
    v = v || views[0];
    const zh = v.dataset.lang === 'zh';
    const here = target ? r : v.dataset.route;
    views.forEach(x => {
      x.hidden = x !== v;
      if (x !== v) x.querySelectorAll('video').forEach(m => m.pause());
    });
    document.documentElement.lang = zh ? 'zh-Hant' : 'en';
    document.title = v.dataset.title.replace(/&amp;/g, '&');
    (v.querySelector('[data-band]') || v).append(bands);
    lang.href = '#' + other(here);
    document.querySelectorAll('.brand').forEach(b => b.href = zh ? '#zh' : '#home');
    nav.querySelectorAll('a').forEach(a => a.getAttribute('href') === '#' + here || a.getAttribute('href') === '#' + v.dataset.route ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const topCurrent = [...nav.children].some(e => e.matches('a[aria-current]'));
    dds.forEach(d => d.classList.toggle('cur', !topCurrent && !!d.querySelector('[aria-current]')));
    closeMenu();
    fit();
    const hv = v.querySelector('.hv video');
    if (hv && !paused) { hv.preload = 'auto'; hv.play().catch(() => {}); }
    if (target) target.scrollIntoView();
    else if (!first) window.scrollTo(0, 0);
  };
  addEventListener('hashchange', () => show(false));
  show(true);

  let raf = 0;
  addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });
  if (document.fonts) document.fonts.ready.then(fit);

  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
  });

  // Services dropdown: click or tap to open; on desktop it also opens on hover (CSS)
  dds.forEach(d => {
    const b = d.querySelector('.ddb');
    b.addEventListener('click', () => {
      const open = d.classList.toggle('open');
      b.setAttribute('aria-expanded', String(open));
      closeDd(d);
    });
  });
  nav.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.getAttribute('href') === location.hash) show(false); // same link again: still close and jump
    else closeMenu();
  });
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDd(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = dds.find(d => d.classList.contains('open'));
    if (open) { closeDd(); open.querySelector('.ddb').focus(); }
  });

  // hero background video: pause and sound buttons
  document.querySelectorAll('.hv').forEach(box => {
    const m = box.querySelector('video');
    const zh = () => document.documentElement.lang !== 'en';
    const set = (b, icon, en, cn) => { b.querySelector('use').setAttribute('href', icon); b.setAttribute('aria-label', zh() ? cn : en); };
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.act === 'pause') {
        if (m.paused) { paused = false; m.play().catch(() => {}); } else { paused = true; m.pause(); }
        set(b, m.paused ? '#i-play' : '#i-pause', m.paused ? 'Play video' : 'Pause video', m.paused ? '播放影片' : '暫停影片');
      } else {
        m.muted = !m.muted;
        if (!m.muted && m.paused) { paused = false; m.play().catch(() => {}); }
        set(b, m.muted ? '#i-mute' : '#i-sound', m.muted ? 'Turn sound on' : 'Turn sound off', m.muted ? '開啟聲音' : '關閉聲音');
      }
    }));
    if (still) set(box.querySelector('[data-act=pause]'), '#i-play', 'Play video', '播放影片');
  });

  // click-to-play videos
  document.querySelectorAll('.pv').forEach(box => {
    const m = box.querySelector('video');
    box.querySelector('.play').addEventListener('click', () => {
      box.classList.add('on');
      m.controls = true;
      m.play().catch(() => {});
      m.focus();
    });
    m.addEventListener('play', () => { box.classList.add('on'); m.controls = true; });
  });

  // quote forms: this design preview has nowhere to send, so it says so plainly
  document.querySelectorAll('form.q').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const ok = f.querySelector('.ok');
    const name = f.elements.name.value.trim();
    ok.textContent = f.dataset.lang === 'zh'
      ? `謝謝${name ? '，' + name : ''}！這是網站設計預覽，表單尚未連線送出。現在預約請撥中文專線 (510) 255-6789。`
      : `Thanks${name ? ', ' + name : ''}. This is a design preview, so the form doesn't send yet. To book now, call (510) 606-6789.`;
    ok.hidden = false;
    f.reset();
  }));
}
