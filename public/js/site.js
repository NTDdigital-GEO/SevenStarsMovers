/* Seven Stars Movers — header menu, videos, quote form and tracking. Pages are separate HTML files. */
{
  const zh = document.documentElement.lang !== 'en';

  // Old single-page links such as /#rates or /#zh-rates go to the page's own address now.
  if (location.pathname === '/' && location.hash.length > 1) {
    const routes = ['services', 'rates', 'local-moving', 'piano-moving', 'last-minute-movers', 'about', 'quote'];
    const sections = ['long-distance', 'small-business', 'large-items', 'junk-removal'];
    const h = location.hash.slice(1);
    const cn = h === 'zh' || h.startsWith('zh-');
    const r = h === 'zh' || h === 'home' ? '' : cn ? h.slice(3) : h;
    const base = cn ? '/zh/' : '/';
    const to = r === '' ? base : routes.includes(r) ? base + r + '/' : sections.includes(r) ? base + 'services/#' + r : null;
    if (to && to !== '/') { location.replace(to); }
    else if (h === 'home') { history.replaceState(null, '', '/'); }
  }

  // ---- analytics: GA4 / Google Ads, only when the build adds a measurement ID ----
  const track = (name, params = {}) => {
    if (typeof window.gtag === 'function') window.gtag('event', name, params);
    else (window.dataLayer = window.dataLayer || []).push({ event: name, ...params });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="tel:"]');
    if (a) track('click_to_call', { phone_number: a.getAttribute('href').slice(4), link_text: a.textContent.trim(), page_location: location.href });
  });

  // ---- header: menu, Services dropdown, and fitting the menu between logo and buttons ----
  const head = document.querySelector('header.site');
  const nav = document.getElementById('nav');
  const menu = document.getElementById('menu');
  const lang = document.getElementById('lang');
  const hwrap = head.querySelector('.wrap');
  const hbrand = hwrap.querySelector('.brand');
  const hact = hwrap.querySelector('.hact');
  const dds = [...nav.querySelectorAll('.dd')];

  const closeDd = keep => dds.forEach(d => {
    if (d === keep) return;
    d.classList.remove('open');
    d.querySelector('.ddb').setAttribute('aria-expanded', 'false');
  });
  // the phone menu: the button shows a close icon while it is open, and the page behind is dimmed
  const scrim = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'scrim' }));
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    scrim.classList.toggle('on', open);
  };
  const closeMenu = () => {
    closeDd();
    setMenu(false);
  };
  scrim.addEventListener('click', closeMenu);

  // Show the full menu only while it fits between the logo and the buttons; otherwise drop
  // the phone number, then fall back to the menu button. Measured, so it holds in any language or font.
  // true when anything in the header runs past its right padding
  const over = () => {
    const end = hwrap.getBoundingClientRect().right - parseFloat(getComputedStyle(hwrap).paddingRight);
    return hwrap.scrollWidth > hwrap.clientWidth + 1 || menu.getBoundingClientRect().right > end + 1 || hact.getBoundingClientRect().right > end + 1;
  };
  const fits = () => {
    const items = [...nav.children].filter(e => e.offsetParent !== null);
    if (!items.length) return true;
    const left = items[0].getBoundingClientRect().left;
    const right = items[items.length - 1].getBoundingClientRect().right;
    return left >= hbrand.getBoundingClientRect().right + 12
      && right <= hact.getBoundingClientRect().left - 12
      && !over();
  };
  const phoneWidth = matchMedia('(max-width:640px)');
  const fit = () => {
    head.classList.remove('nophone', 'compact', 'tight', 'tiny');
    // phones always use the menu button; site.css already shows it before this script runs, so nothing jumps
    const phone = phoneWidth.matches;
    if (!phone && !fits()) head.classList.add('nophone');
    if (phone || !fits()) { head.classList.add('compact'); closeDd(); }
    // narrow phones: drop the logo's second line if the buttons still don't fit
    if (head.classList.contains('compact') && over()) head.classList.add('tight');
    // very small phones: the round logo alone
    if (head.classList.contains('tight') && over()) head.classList.add('tiny');
    // wide enough for the full menu again: the phone menu is no longer open
    if (!head.classList.contains('compact')) setMenu(false);
  };
  fit();
  let raf = 0;
  addEventListener('resize', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(fit); });
  if (document.fonts) document.fonts.ready.then(fit);
  // the Chinese font arrives after the page is shown, so measure again when it does
  // (not while the phone menu is open: that would close it)
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (!nav.classList.contains('open')) fit(); });

  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  dds.forEach(d => {
    const b = d.querySelector('.ddb');
    b.addEventListener('click', () => {
      const open = d.classList.toggle('open');
      b.setAttribute('aria-expanded', String(open));
      closeDd(d);
    });
  });
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('click', e => { if (!e.target.closest('.dd')) closeDd(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = dds.find(d => d.classList.contains('open'));
    if (open) { closeDd(); open.querySelector('.ddb').focus(); }
    else if (nav.classList.contains('open')) { closeMenu(); menu.focus(); }
  });

  // The language switch keeps the section you are on, such as /services/#piano
  const keepHash = () => { lang.href = lang.getAttribute('href').split('#')[0] + location.hash; };
  keepHash();
  addEventListener('hashchange', keepHash);

  // ---- phones: the Call / Free quote bar steps aside while the page's own buttons or the quote form are on screen ----
  const mbar = document.querySelector('.mbar');
  const own = [document.querySelector('main .btns'), ...document.querySelectorAll('form.q')].filter(Boolean);
  if (mbar && own.length && 'IntersectionObserver' in window) {
    const seen = new Set();
    const inView = e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    // decided once straight away, so the bar does not flash on pages that open on their own buttons
    own.forEach(e => { if (inView(e)) seen.add(e); });
    mbar.classList.toggle('off', seen.size > 0);
    const io = new IntersectionObserver(list => {
      list.forEach(i => { if (i.isIntersecting) seen.add(i.target); else seen.delete(i.target); });
      mbar.classList.toggle('off', seen.size > 0);
    });
    own.forEach(e => io.observe(e));
  }

  // ---- phones: review and photo-step rows scroll sideways (css/site.css); name them and let the keyboard reach them ----
  document.querySelectorAll('.g3, .pstep').forEach(row => {
    const steps = row.classList.contains('pstep');
    if (!steps && [...row.children].some(c => !c.classList.contains('rev'))) return;
    row.tabIndex = 0;
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', steps ? (zh ? '步驟照片' : 'Step-by-step photos') : (zh ? '客戶評價' : 'Customer reviews'));
  });

  // ---- hero video: phones, data saver and reduced motion get the still image only ----
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const wide = matchMedia('(min-width: 901px)').matches;
  document.querySelectorAll('.hv').forEach(box => {
    const m = box.querySelector('video');
    const pauseBtn = box.querySelector('[data-act=pause]');
    const soundBtn = box.querySelector('[data-act=sound]');
    const set = (b, icon, en, cn) => { b.querySelector('use').setAttribute('href', icon); b.setAttribute('aria-label', zh ? cn : en); };
    const load = () => { if (!m.getAttribute('src') && m.dataset.src) { m.src = m.dataset.src; m.preload = 'auto'; } };
    const play = () => { load(); m.play().catch(() => {}); };
    const showState = () => set(pauseBtn, m.paused ? '#i-play' : '#i-pause', m.paused ? 'Play video' : 'Pause video', m.paused ? '播放影片' : '暫停影片');
    m.addEventListener('play', showState);
    m.addEventListener('pause', showState);
    pauseBtn.addEventListener('click', () => { if (m.paused) play(); else m.pause(); });
    // silent videos have no sound button
    if (soundBtn) soundBtn.addEventListener('click', () => {
      m.muted = !m.muted;
      if (!m.muted && m.paused) play();
      set(soundBtn, m.muted ? '#i-mute' : '#i-sound', m.muted ? 'Turn sound on' : 'Turn sound off', m.muted ? '開啟聲音' : '關閉聲音');
    });
    showState();
    if (wide && !still && !saveData) {
      // start only after the page has finished loading, so the video never delays the page
      if (document.readyState === 'complete') play(); else addEventListener('load', play, { once: true });
    }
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

  // ---- quote form: form-mailer's embed.js checks and sends it, then fires these events.
  // This page shows its own messages; the phone number is always the fallback ----
  document.querySelectorAll('form.q').forEach(f => {
    const ok = f.querySelector('.ok');
    const phone = zh ? '(510) 255-6789' : '(510) 606-6789';
    const say = (msg, err) => {
      ok.textContent = msg;
      ok.classList.toggle('err', err);
      ok.hidden = false;
    };
    // The browser writes its own "fill out this field" messages in its own language, so use the page's language
    f.querySelectorAll('input[required]').forEach(i => {
      i.addEventListener('invalid', () => i.setCustomValidity(i.validity.valueMissing
        ? (zh ? '請填寫這一欄。' : 'Please fill out this field.')
        : (zh ? '請輸入完整的電話號碼。' : 'Please enter a full phone number.')));
      i.addEventListener('input', () => i.setCustomValidity(''));
    });
    // English page: month and day lists. A date input shows its text and calendar in the browser's language.
    const month = f.querySelector('[data-month]'), day = f.querySelector('[data-day]');
    if (month && day) {
      const now = new Date(), date = f.elements['Move date'];
      for (let i = 0; i < 12; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        month.add(new Option(d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`));
      }
      const save = () => {
        date.value = !month.value ? '' : day.value ? `${month.value}-${day.value}` : `${month.selectedOptions[0].text}, any day`;
      };
      const fillDays = () => {
        const keep = day.value;
        day.length = 1;
        day.disabled = !month.value;
        if (month.value) {
          const [y, m] = month.value.split('-').map(Number);
          const first = month.selectedIndex === 1 ? now.getDate() : 1; // this month: from today on
          for (let n = first; n <= new Date(y, m, 0).getDate(); n++) {
            day.add(new Option(new Date(y, m - 1, n).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }), String(n).padStart(2, '0')));
          }
          day.value = keep;
          if (day.selectedIndex < 0) day.selectedIndex = 0;
        }
        save();
      };
      month.addEventListener('change', fillDays);
      day.addEventListener('change', save);
      f.addEventListener('reset', () => setTimeout(fillDays)); // after the browser has cleared the lists
    }
    f.addEventListener('submit', e => {
      e.preventDefault();
      ok.hidden = true;
      // embed.js did not load (blocked or offline), so nothing else would answer
      if (!window.NTDForm) say(failed, true);
    });
    const failed = zh
      ? `抱歉，表單暫時無法送出。請直接撥中文專線 ${phone}，我們馬上為您估價。`
      : `Sorry, the form couldn't be sent just now. Please call ${phone} and we'll quote you right away.`;
    f.addEventListener('ntd-form:success', e => {
      e.preventDefault();
      const name = f.elements.Name.value.trim();
      say(zh
        ? `謝謝${name ? '，' + name : ''}！我們已收到您的資料，會盡快與您聯絡。急著預約請直接撥中文專線 ${phone}。`
        : `Thanks${name ? ', ' + name : ''}! We've got your details and will contact you soon. In a hurry? Call ${phone}.`, false);
      track('generate_lead', { form_id: f.id, language: zh ? 'zh' : 'en', page_location: location.href });
      // The GTM container's form tag (GA4 event form_submit_all) fires on a dataLayer event named "lead"
      (window.dataLayer = window.dataLayer || []).push({ event: 'lead', form_id: f.id, language: zh ? 'zh' : 'en' });
      if (window.SSM && window.SSM.adsLeadSendTo && typeof window.gtag === 'function') window.gtag('event', 'conversion', { send_to: window.SSM.adsLeadSendTo });
    });
    f.addEventListener('ntd-form:error', e => {
      e.preventDefault();
      // things the visitor can fix (check not finished, a field, too fast) get their own message
      say(/^(network|server_error|not_allowed)$/.test(e.detail.code) ? failed : e.detail.message, true);
    });
  });
}
