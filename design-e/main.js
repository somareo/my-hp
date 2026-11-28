(function () {
  const { X, esc, nl, yen, list, reduced } = window.XUI;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const body = document.body;
  const mqMobile = window.matchMedia('(max-width: 767px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 共通データの描画 ---------- */
  const ICONS = [
    '<path d="M5 6h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-4 3v-3H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" /><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />',
    '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M17.7 6.3l-2.5 2.5M8.8 15.2l-2.5 2.5" />',
    '<path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.6 12 20 12 20z" />'
  ];
  list($('[data-owner-body]'), X.owner.body, (p) => `<p>${nl(p)}</p>`);
  list($('[data-features]'), X.features, (f, i) => `
    <li class="feature" data-reveal>
      <span class="feature__icon" aria-hidden="true"><svg viewBox="0 0 24 24">${ICONS[i % ICONS.length]}</svg></span>
      <span class="feature__no" aria-hidden="true">${esc(f.no)}</span>
      <h3 class="feature__title">${esc(f.title)}</h3>
      <p class="feature__body">${esc(f.body)}</p>
    </li>`);
  list($('[data-price]'), X.price.items, (p) => `
    <div class="price__row"><dt>${esc(p.label)}</dt><dd>${yen(p.price)}<small>円</small></dd></div>`);
  list($('[data-flow]'), X.flow, (f) => `
    <li class="flow__item" data-reveal>
      <span class="flow__no" aria-hidden="true">${Number(f.no)}</span>
      <h3 class="flow__title"><span class="sr-only">STEP ${esc(f.no)}　</span>${esc(f.title)}</h3>
      <p class="flow__body">${esc(f.body)}</p>
    </li>`);
  window.XUI.chat($('[data-faq]'));
  window.XUI.faqMore($('[data-faq]'));
  window.XUI.carousel($('[data-rv]'));

  // 文字を1文字ずつの span に分ける（<br> はそのまま残す）
  function split(el, cls = 'ch') {
    const out = [];
    let i = 0;
    Array.from(el.childNodes).forEach((n) => {
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      for (const c of n.textContent) {
        const s = document.createElement('span');
        s.className = cls + (c === ' ' ? ' ' + cls + '--sp' : '');
        s.textContent = c === ' ' ? ' ' : c;
        s.style.setProperty('--i', i);
        s.style.setProperty('--r', (i % 2 ? -1 : 1) * (6 + (i % 3) * 4) + 'deg');
        frag.appendChild(s);
        out.push(s);
        i++;
      }
      n.replaceWith(frag);
    });
    return out;
  }

  /* ---------- HERO：見出しが1文字ずつ現れる ---------- */
  split($('[data-split]'));

  /* ---------- 料金表：ポインターに合わせてわずかに傾く（マウスのみ） ---------- */
  const menuCard = $('[data-tilt]');
  if (menuCard && finePointer && !reduced) {
    menuCard.addEventListener('pointermove', (e) => {
      const r = menuCard.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      menuCard.classList.add('is-tilting');
      menuCard.style.rotate = `${(px * 2.4).toFixed(2)}deg`;
    });
    menuCard.addEventListener('pointerleave', () => {
      menuCard.classList.remove('is-tilting');
      menuCard.style.rotate = '';
    });
  }

  /* ---------- スクロール連動（写真のパララックス・ステップの線） ---------- */
  const header = $('.header');
  const heroImg = $('[data-parallax]');
  const drifts = $$('[data-drift]');
  const flowWrap = $('[data-flow-wrap]');
  const flowLine = $('[data-flow-line]');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    header.classList.toggle('is-scrolled', y > 20);
    if (reduced) { flowLine.style.setProperty('--draw', 1); return; }
    if (y < vh * 1.2) heroImg.style.transform = `translateY(${(y * 0.12).toFixed(1)}px)`;
    drifts.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      el.style.transform = `translateY(${((r.top + r.height / 2 - vh / 2) * -0.06).toFixed(1)}px)`;
    });
    const fr = flowWrap.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh * 0.75 - fr.top) / fr.height));
    flowLine.style.setProperty('--draw', p.toFixed(3));
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* =====================================================================
   * 隠しギミック：フッターのサロン名「X」から生えた一本の毛
   * 引っ張ると文字がつられて動き、限界まで引くと「ぷつっ」と抜ける
   * ===================================================================== */
  const sign = $('[data-sign]');
  const logoChars = split($('[data-logo]'));
  const xChar = logoChars.find((s) => s.textContent === 'X');
  const hairPath = $('.hair__path');
  const rings = $('.hair__rings');
  const hit = $('.hair__hit');
  const NS = 'http://www.w3.org/2000/svg';
  const N = 16;
  const H = {
    state: 'idle', // idle | drag | auto | falling | gone
    pts: [], prev: [], ptr: null, hover: null,
    grow: 1, alpha: 1, tension: 0, smooth: 0, keyboard: false, dir: { x: 0, y: 1 }
  };
  const restLen = () => (mqMobile.matches ? 46 : 64);
  const pullMax = () => (mqMobile.matches ? 110 : 150);
  let box = sign.getBoundingClientRect();

  // 「X」の交差点（字面の中央）から毛が生えている
  function anchor() {
    const r = xChar.getBoundingClientRect();
    return { x: r.left - box.left + r.width * 0.5, y: r.top - box.top + r.height * 0.5 };
  }

  function seed() {
    const a = anchor();
    const seg = (restLen() * H.grow) / (N - 1);
    H.pts = [];
    H.prev = [];
    for (let i = 0; i < N; i++) {
      const p = { x: a.x + Math.sin(i * 0.4) * i * 0.5, y: a.y + i * seg };
      H.pts.push(p);
      H.prev.push({ ...p });
    }
  }

  const local = (e) => ({ x: e.clientX - box.left, y: e.clientY - box.top });
  sign.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') H.hover = local(e); });
  sign.addEventListener('pointerleave', () => (H.hover = null));

  hit.addEventListener('pointerdown', (e) => {
    if (H.state !== 'idle') return;
    e.preventDefault();
    hit.setPointerCapture(e.pointerId);
    H.state = 'drag';
    H.keyboard = false;
    H.ptr = local(e);
    body.classList.add('is-pulling');
  });
  hit.addEventListener('pointermove', (e) => { if (H.state === 'drag') H.ptr = local(e); });
  const endDrag = () => {
    if (H.state === 'drag') H.state = 'idle'; // 途中で離すと、バネで元に戻る
    body.classList.remove('is-pulling');
  };
  hit.addEventListener('pointerup', endDrag);
  hit.addEventListener('pointercancel', endDrag);
  hit.addEventListener('click', (e) => e.preventDefault());

  // キーボード：Enter / Space で、ゆっくり引き抜く
  hit.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && H.state === 'idle') {
      e.preventDefault();
      H.keyboard = true;
      H.state = 'auto';
      const a = anchor();
      const tip = { ...H.pts[N - 1] };
      const L = restLen() + pullMax() * 1.5;
      const to = { x: a.x + L * 0.35, y: a.y + L * 0.94 };
      H.ptr = { ...tip };
      const k = { v: 0 };
      gsap.to(k, {
        v: 1, duration: reduced ? 0.6 : 1.6, ease: 'power1.in',
        onUpdate: () => (H.ptr = { x: tip.x + (to.x - tip.x) * k.v, y: tip.y + (to.y - tip.y) * k.v })
      });
    }
  });

  function simulate(t) {
    const a = anchor();
    const pinned = H.state !== 'falling';
    const dragging = H.state === 'drag' || H.state === 'auto';
    const L = restLen() * H.grow;
    let seg = L / (N - 1);
    let dist = 0;
    if (dragging) {
      dist = Math.hypot(H.ptr.x - a.x, H.ptr.y - a.y);
      if (dist > L) seg = dist / (N - 1); // 引っ張るほど、まっすぐ張る
    }
    const g = H.state === 'falling' ? 0.5 : 0.14;
    for (let i = 1; i < N; i++) {
      const p = H.pts[i], q = H.prev[i];
      const vx = (p.x - q.x) * 0.95, vy = (p.y - q.y) * 0.95;
      q.x = p.x; q.y = p.y;
      const sway = reduced ? 0 : Math.sin(t * 1.2 + i * 0.3) * 0.012 * i;
      p.x += vx + 0.02 + sway;
      p.y += vy + g;
      // カーソルが近づくと、ほんの少しだけ持ち上がる
      if (H.state === 'idle' && H.hover) {
        const d = Math.hypot(H.hover.x - p.x, H.hover.y - p.y);
        if (d < 60) {
          const k = (1 - d / 60) * (i / N);
          p.x += (H.hover.x - p.x) * 0.004 * k;
          p.y -= 0.12 * k;
        }
      }
    }
    if (pinned) { H.pts[0].x = a.x; H.pts[0].y = a.y; }
    if (dragging) { H.pts[N - 1].x = H.ptr.x; H.pts[N - 1].y = H.ptr.y; }

    for (let it = 0; it < 14; it++) {
      for (let i = 0; i < N - 1; i++) {
        const p = H.pts[i], q = H.pts[i + 1];
        const dx = q.x - p.x, dy = q.y - p.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - seg) / d;
        const fixP = i === 0 && pinned;
        const fixQ = i + 1 === N - 1 && dragging;
        const wp = fixP ? 0 : fixQ ? 1 : 0.5;
        const wq = fixQ ? 0 : fixP ? 1 : 0.5;
        p.x += dx * diff * wp; p.y += dy * diff * wp;
        q.x -= dx * diff * wq; q.y -= dy * diff * wq;
      }
      // 毛のしなり（2つ先の点との距離を保つ）
      if (!dragging) {
        for (let i = 0; i < N - 2; i++) {
          const p = H.pts[i], q = H.pts[i + 2];
          const dx = q.x - p.x, dy = q.y - p.y;
          const d = Math.hypot(dx, dy) || 0.0001;
          const diff = ((d - seg * 1.85) / d) * 0.12;
          if (!(i === 0 && pinned)) { p.x += dx * diff; p.y += dy * diff; }
          q.x -= dx * diff; q.y -= dy * diff;
        }
      }
    }

    if (dragging) {
      H.tension = Math.min(1, Math.max(0, dist - L) / pullMax());
      const tip = H.pts[N - 1];
      const l = Math.hypot(tip.x - a.x, tip.y - a.y) || 1;
      H.dir = { x: (tip.x - a.x) / l, y: (tip.y - a.y) / l };
    } else {
      H.tension = 0;
    }
    H.smooth += (H.tension - H.smooth) * 0.3;
    return a;
  }

  function draw() {
    const P = H.pts;
    let d = `M${P[0].x.toFixed(1)} ${P[0].y.toFixed(1)}`;
    for (let i = 1; i < N - 1; i++) {
      const mx = (P[i].x + P[i + 1].x) / 2, my = (P[i].y + P[i + 1].y) / 2;
      d += ` Q${P[i].x.toFixed(1)} ${P[i].y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    d += ` L${P[N - 1].x.toFixed(1)} ${P[N - 1].y.toFixed(1)}`;
    hairPath.setAttribute('d', d);
    hairPath.style.opacity = (H.alpha * (H.state === 'idle' ? 0.7 : 0.95)).toFixed(2);
    hairPath.style.strokeWidth = (1.15 - H.smooth * 0.35).toFixed(2);
    const tip = H.state === 'drag' ? H.ptr : P[N - 1];
    hit.style.transform = `translate(${tip.x.toFixed(1)}px, ${tip.y.toFixed(1)}px)`;
  }

  /* ---------- 連鎖反応：毛の張力で、サロン名の文字がつられて動く ---------- */
  const mk = () => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0 });
  const springs = logoChars.map(mk);
  const xi = logoChars.indexOf(xChar);
  let settled = true;
  function step(s, tx, ty, tr, k, d) {
    s.vx = (s.vx + (tx - s.x) * k) * d;
    s.vy = (s.vy + (ty - s.y) * k) * d;
    s.vr = (s.vr + (tr - s.r) * k) * d;
    s.x += s.vx; s.y += s.vy; s.r += s.vr;
    return Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.r) + Math.abs(s.vx) + Math.abs(s.vy) > 0.02;
  }
  function chain() {
    const t = H.smooth, u = H.dir;
    let moving = t > 0.001;
    logoChars.forEach((s, i) => {
      const w = Math.exp(-Math.abs(i - xi) / 1.8); // 「X」に近い文字ほど大きく動く
      if (step(springs[i], u.x * t * 16 * w, u.y * t * 22 * w, (u.x * 10 + (i - xi) * 2) * t * w, 0.14, 0.74)) moving = true;
      s.style.translate = `${springs[i].x.toFixed(2)}px ${springs[i].y.toFixed(2)}px`;
      s.style.rotate = `${springs[i].r.toFixed(2)}deg`;
    });
    settled = !moving;
  }

  /* ---------- 抜けた瞬間 ---------- */
  const secret = $('.secret');
  const card = $('.secret__card');
  const closeBtn = $('.secret__btn');

  function pluck(a) {
    H.state = 'falling';
    sign.classList.add('is-plucked');
    body.classList.remove('is-pulling');
    // 文字は反動で一度だけ跳ねる
    springs.forEach((sp, i) => {
      const w = Math.exp(-Math.abs(i - xi) / 2.4);
      sp.vx -= H.dir.x * 5 * w; sp.vy -= H.dir.y * 7 * w; sp.vr += (i % 2 ? 1 : -1) * 4 * w;
    });
    gsap.to(H, { alpha: 0, duration: 1.1, ease: 'power1.in', onComplete: () => { H.state = 'gone'; hairPath.setAttribute('d', ''); } });
    for (let i = 0; i < 3; i++) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', a.x);
      c.setAttribute('cy', a.y);
      rings.appendChild(c);
      gsap.fromTo(c, { attr: { r: 2 }, opacity: 1, strokeWidth: 1.6 },
        { attr: { r: 50 + i * 34 }, opacity: 0, strokeWidth: 0.3, duration: 1.2, delay: i * 0.12, ease: 'expo.out', onComplete: () => c.remove() });
    }
    gsap.delayedCall(reduced ? 0.4 : 1.3, showCard);
  }

  function showCard() {
    secret.hidden = false;
    if (reduced) gsap.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    else gsap.fromTo(card, { y: 30, opacity: 0, filter: 'blur(6px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out' });
    closeBtn.focus({ preventScroll: true });
  }

  function closeSecret() {
    if (secret.hidden) return;
    gsap.to(card, {
      y: 16, opacity: 0, duration: reduced ? 0.2 : 0.4, ease: 'power2.in',
      onComplete: () => { secret.hidden = true; regrow(); }
    });
  }

  // 毛はまた生えてくる（何度でも体験できる。状態は保存しない）
  function regrow() {
    box = sign.getBoundingClientRect();
    H.grow = 0.05;
    H.alpha = 1;
    H.hover = null;
    seed();
    H.state = 'idle';
    sign.classList.remove('is-plucked');
    gsap.to(H, { grow: 1, duration: reduced ? 0.3 : 1.8, ease: 'power2.out' });
    if (H.keyboard) hit.focus({ preventScroll: true });
  }

  closeBtn.addEventListener('click', closeSecret);
  secret.addEventListener('click', (e) => e.target === secret && closeSecret());
  document.addEventListener('keydown', (e) => {
    if (secret.hidden) return;
    if (e.key === 'Escape') closeSecret();
    if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); }
  });

  /* ---------- ループ（フッターが見えている間だけ動かす） ---------- */
  let visible = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => (visible = es[0].isIntersecting), { rootMargin: '100px 0px' }).observe(sign);
  } else visible = true;
  const start = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    box = sign.getBoundingClientRect();
    if (H.state === 'gone') { if (!settled) chain(); return; }
    const a = simulate((now - start) / 1000);
    draw();
    if (H.state !== 'idle' || !settled) chain();
    if ((H.state === 'drag' || H.state === 'auto') && H.tension >= 1) pluck(a);
  }

  function init() {
    box = sign.getBoundingClientRect();
    seed();
    requestAnimationFrame(loop);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(init);
  else window.addEventListener('load', init);

  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { box = sign.getBoundingClientRect(); if (H.state === 'idle') seed(); }, 150);
  });
})();
