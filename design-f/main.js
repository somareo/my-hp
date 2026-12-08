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
      <h3 class="feature__title">${esc(f.title)}</h3>
      <p class="feature__body">${esc(f.body)}</p>
    </li>`);
  list($('[data-price]'), X.price.items, (p) => `
    <div class="price__row"><dt>${esc(p.label)}</dt><dd>${yen(p.price)}<small>円</small></dd></div>`);
  // フェイシャル：料金が決まるまでは料金表を出さず、案内文とLINEボタンだけ
  const facialPrice = $('[data-facial-price]');
  if (X.facial.items.length) {
    list(facialPrice, X.facial.items, (p) => `
      <div class="price__row"><dt>${esc(p.label)}</dt><dd>${yen(p.price)}<small>円</small></dd></div>`);
  } else facialPrice.remove();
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
      // 何もしていないときは揺らさない（引っ張ったとき・抜けたときだけ動く）
      p.x += vx;
      p.y += vy + g;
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

  // 金色の光の素材（一度だけ用意）
  const hairSvg = hairPath.ownerSVGElement;
  (function addDefs() {
    const defs = document.createElementNS(NS, 'defs');
    defs.innerHTML =
      '<radialGradient id="xvGlow"><stop offset="0" stop-color="#FFF8EC" stop-opacity="1"/>' +
      '<stop offset=".35" stop-color="#F3DDB4" stop-opacity=".75"/><stop offset="1" stop-color="#E2C193" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="xvGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6E7C8"/>' +
      '<stop offset=".5" stop-color="#C9A36A"/><stop offset="1" stop-color="#F1DDB5"/></linearGradient>';
    hairSvg.prepend(defs);
  })();
  const GOLD = ['#F6E7C8', '#E9D3A6', '#D9BC8E', '#C9A36A', '#FFFFFF'];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const star = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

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

    // ふわっと灯る、シャンパンゴールドの光
    const glow = document.createElementNS(NS, 'circle');
    glow.setAttribute('cx', a.x); glow.setAttribute('cy', a.y); glow.style.fill = 'url(#xvGlow)'; glow.style.stroke = 'none';
    rings.appendChild(glow);
    gsap.fromTo(glow, { attr: { r: 4 }, opacity: 1 }, { attr: { r: reduced ? 40 : 110 }, opacity: 0, duration: 2, ease: 'expo.out', onComplete: () => glow.remove() });

    // 細い金の輪が、ゆっくり2重に広がる
    for (let i = 0; i < 2; i++) {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', a.x); c.setAttribute('cy', a.y); c.style.stroke = 'url(#xvGold)'; c.style.fill = 'none';
      rings.appendChild(c);
      gsap.fromTo(c, { attr: { r: 3 }, opacity: 0.95, strokeWidth: 1.2 },
        { attr: { r: 70 + i * 60 }, opacity: 0, strokeWidth: 0.25, duration: 1.8, delay: i * 0.18, ease: 'expo.out', onComplete: () => c.remove() });
    }

    if (!reduced) {
      // 金の粉：はじけて、ゆっくり舞い上がりながら瞬いて消える
      for (let i = 0; i < 46; i++) {
        const d = document.createElementNS(NS, 'circle');
        const ang = rnd(0, Math.PI * 2), dist = rnd(24, 120);
        d.setAttribute('cx', a.x); d.setAttribute('cy', a.y);
        d.setAttribute('r', rnd(0.8, 2.4).toFixed(2));
        d.style.fill = GOLD[i % GOLD.length]; d.style.stroke = 'none';
        rings.appendChild(d);
        const dur = rnd(1.6, 2.6);
        gsap.fromTo(d, { x: 0, y: 0, opacity: 1 }, {
          x: Math.cos(ang) * dist, y: Math.sin(ang) * dist * 0.7 - rnd(20, 70),
          duration: dur, ease: 'power3.out', onComplete: () => d.remove()
        });
        gsap.to(d, { opacity: 0, duration: dur * 0.45, delay: dur * 0.55, ease: 'power1.in' });
        gsap.to(d, { attr: { r: 0.3 }, duration: 0.18, repeat: 5, yoyo: true, delay: rnd(0.2, 0.9), ease: 'sine.inOut' });
      }
      // ところどころに、きらっと光る十字の星
      for (let i = 0; i < 6; i++) {
        const st = document.createElementNS(NS, 'path');
        const x = a.x + rnd(-70, 70), y = a.y + rnd(-60, 30), r = rnd(4, 8);
        st.setAttribute('d', star(x, y, r)); st.setAttribute('fill', i % 2 ? '#F6E7C8' : '#FFFFFF');
        st.style.transformOrigin = `${x}px ${y}px`;
        rings.appendChild(st);
        gsap.fromTo(st, { scale: 0, rotate: -45, opacity: 0 }, {
          scale: 1, rotate: 45, opacity: 1, duration: 0.45, delay: 0.15 + i * 0.12, ease: 'back.out(2)',
          onComplete: () => gsap.to(st, { scale: 0, opacity: 0, duration: 0.5, ease: 'power2.in', onComplete: () => st.remove() })
        });
      }
    }
    gsap.delayedCall(reduced ? 0.4 : 1.5, showCard);
  }

  const cardParts = () => card.querySelectorAll('.secret__en, .secret__lead, .secret__body, .secret__close, .secret__note, .secret__btn');
  function showCard() {
    secret.hidden = false;
    card.classList.remove('is-shown');
    if (reduced) {
      gsap.fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.3 });
    } else {
      gsap.fromTo(secret, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power1.out' });
      gsap.fromTo(card, { y: 28, scale: 0.97, opacity: 0, filter: 'blur(8px)' },
        { y: 0, scale: 1, opacity: 1, filter: 'blur(0px)', duration: 1.3, ease: 'expo.out', onComplete: () => card.classList.add('is-shown') });
      gsap.fromTo('.secret__seal', { scale: 0.3, rotate: -40, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1, delay: 0.3, ease: 'back.out(1.8)' });
      gsap.fromTo(cardParts(), { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, delay: 0.45, stagger: 0.09, ease: 'power3.out' });
    }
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
