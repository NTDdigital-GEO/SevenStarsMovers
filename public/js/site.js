/* Seven Stars Movers — page switching, language, videos, quote form. */
{
  const views = [...document.querySelectorAll('.view')];
  const bands = document.getElementById('bands');
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const lang = document.getElementById('lang');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = still;

  // English route <-> Chinese route
  const other = r => r === 'home' ? 'zh' : r === 'zh' ? 'home' : r.startsWith('zh-') ? r.slice(3) : 'zh-' + r;

  const show = first => {
    const r = location.hash.slice(1) || 'home';
    const v = views.find(x => x.dataset.route === r) || views[0];
    const zh = v.dataset.lang === 'zh';
    views.forEach(x => {
      x.hidden = x !== v;
      if (x !== v) x.querySelectorAll('video').forEach(m => m.pause());
    });
    document.documentElement.lang = zh ? 'zh-Hant' : 'en';
    document.title = v.dataset.title.replace(/&amp;/g, '&');
    (v.querySelector('[data-band]') || v).append(bands);
    lang.href = '#' + other(v.dataset.route);
    document.querySelectorAll('.brand').forEach(b => b.href = zh ? '#zh' : '#home');
    nav.querySelectorAll('a').forEach(a => a.getAttribute('href') === '#' + v.dataset.route ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    nav.classList.remove('open');
    menu.setAttribute('aria-expanded', 'false');
    const hv = v.querySelector('.hv video');
    if (hv && !paused) { hv.preload = 'auto'; hv.play().catch(() => {}); }
    if (!first) window.scrollTo(0, 0);
  };
  addEventListener('hashchange', () => show(false));
  show(true);

  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', String(open));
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
