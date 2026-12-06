/*
 * 全案共通の小さなヘルパー（data.js の後に読み込む）
 * - [data-text="owner.title"] に data.js の値を流し込む
 * - [data-link="line"] に正しいURLを設定する
 * - [data-map] に Google マップを埋め込む
 * - ハンバーガーメニュー、スクロール表示、構造化データ、モック用の戻るボタン
 */
(function () {
  const X = window.XAVIL;
  const root = document.documentElement.dataset.root || '';
  // <html data-live> のページは公開用：制作メモと比較ページへのボタンを出さない
  if (document.documentElement.hasAttribute('data-live')) X.mock = { showProposalNav: false, showDraftNotes: false };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const nl = (s) => esc(s).replace(/\n/g, '<br>');
  const yen = (n) => n.toLocaleString('ja-JP');
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), X);

  function bind(scope) {
    const s = scope || document;
    s.querySelectorAll('[data-text]').forEach((el) => {
      const v = get(el.dataset.text);
      if (v != null) el.innerHTML = nl(v);
    });
    s.querySelectorAll('[data-link]').forEach((el) => {
      const key = el.dataset.link;
      const href = key === 'privacy' ? root + X.links.privacy : X.links[key];
      el.href = href;
      if (/^https?:/.test(href)) {
        el.target = '_blank';
        el.rel = 'noopener';
      }
    });
    s.querySelectorAll('[data-map]').forEach((el) => {
      el.innerHTML =
        '<iframe src="' + X.links.mapEmbed + '" title="Salon Xavil 周辺の地図" loading="lazy" ' +
        'referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>';
    });
    s.querySelectorAll('[data-draft]').forEach((el) => {
      el.hidden = !X.mock.showDraftNotes;
    });
    // 公開用のときだけ出すもの（「写真はイメージです」など）
    s.querySelectorAll('[data-live-only]').forEach((el) => {
      el.hidden = X.mock.showDraftNotes;
    });
  }

  // 一覧を描画：XUI.list(el, items, item => html)
  function list(el, items, tpl) {
    if (el) el.innerHTML = items.map(tpl).join('');
  }

  function menu() {
    const btn = document.querySelector('[data-menu-toggle]');
    if (!btn) return;
    const set = (open) => {
      document.body.classList.toggle('menu-open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
    document.querySelectorAll('[data-menu] a').forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && set(false));
  }

  function reveal() {
    const els = document.querySelectorAll('[data-reveal]');
    if (reduced || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -10% 0px' }
    );
    els.forEach((el) => io.observe(el));
  }

  function jsonLd() {
    const a = X.address;
    const data = {
      '@context': 'https://schema.org',
      '@type': 'BeautySalon',
      name: X.name,
      alternateName: X.nameKana,
      description: X.description,
      url: location.href.split('#')[0],
      sameAs: [X.links.instagram],
      priceRange: '¥' + yen(Math.min(...X.price.items.map((p) => p.price))) + '〜',
      openingHours: 'Mo-Su ' + X.hours.text.match(/\d{1,2}:\d{2}/g).join('-'),
      address: {
        '@type': 'PostalAddress',
        postalCode: a.postal,
        addressRegion: a.region,
        addressLocality: a.locality,
        streetAddress: a.street + ' ' + a.building,
        addressCountry: 'JP'
      }
    };
    const og = document.querySelector('meta[property="og:image"]');
    if (og) data.image = og.content;
    const s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  function mockNav() {
    if (!X.mock.showProposalNav || document.body.dataset.page === 'proposals' || window.self !== window.top) return;
    const a = document.createElement('a');
    a.className = 'x-mock-back';
    a.href = root + 'index.html';
    a.innerHTML = '<span aria-hidden="true">←</span> 比較ページへ';
    document.body.appendChild(a);
  }

  // スマホ下の固定予約ボタン：ヒーローや予約セクションのLINEボタンが見えている間は隠す（二重表示を防ぐ）
  function fixedCta() {
    if (!document.querySelector('.fixed-cta')) return;
    const targets = Array.from(document.querySelectorAll('.hero__btns, #reservation, [data-cta-hide]'));
    const body = document.body;
    if (!targets.length || !('IntersectionObserver' in window)) { body.classList.add('cta-on'); return; }
    const visible = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      body.classList.toggle('cta-on', visible.size === 0);
    });
    targets.forEach((t) => io.observe(t));
  }

  // よくあるご質問：途中までグラデーションで見せて「続きを読む」で開く（見た目は各案の .faq__more / .faq__toggle）
  function faqMore(chatEl) {
    if (!chatEl) return;
    const box = document.createElement('div');
    box.className = 'faq__more';
    chatEl.parentNode.insertBefore(box, chatEl);
    box.appendChild(chatEl);
    chatEl.id = chatEl.id || 'faq-chat';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'faq__toggle';
    btn.setAttribute('aria-controls', chatEl.id);
    box.appendChild(btn);

    const peek = () => parseFloat(getComputedStyle(box).getPropertyValue('--faq-peek')) || 760;
    const label = (open) => {
      btn.setAttribute('aria-expanded', String(open));
      btn.innerHTML = `${open ? '閉じる' : '続きを読む'}<span class="faq__toggle-icon" aria-hidden="true"></span>`;
    };
    const setOpen = (open, { scroll = false } = {}) => {
      if (open) {
        chatEl.style.maxHeight = peek() + 'px';
        box.classList.add('is-animating');
        box.classList.remove('is-collapsed');
        requestAnimationFrame(() => { chatEl.style.maxHeight = chatEl.scrollHeight + 'px'; });
        const done = () => { chatEl.style.maxHeight = ''; box.classList.remove('is-animating'); chatEl.removeEventListener('transitionend', done); };
        if (reduced) done(); else chatEl.addEventListener('transitionend', done);
      } else {
        chatEl.style.maxHeight = '';
        box.classList.add('is-collapsed');
        if (scroll) (chatEl.closest('section') || chatEl).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      }
      label(open);
    };

    // 全部が収まる長さなら折りたたまない
    if (chatEl.scrollHeight <= peek() + 120) { btn.remove(); return; }
    setOpen(false);
    btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true', { scroll: true }));
    // カテゴリーのボタンで隠れた部分に飛ぶときは先に開く
    chatEl.addEventListener('click', (e) => {
      if (e.target.closest('.chat-nav__chip') && box.classList.contains('is-collapsed')) setOpen(true);
    });
  }

  // よくあるご質問：チャットの会話形式で描画
  // お客様の質問は右、サロンの回答は左の吹き出し。カテゴリーは会話の区切りとして表示
  function chat(el) {
    if (!el) return;
    const draft = X.mock.showDraftNotes;
    const groups = X.faq
      .map((g) => ({ ...g, items: g.items.filter((it) => it.a || draft) }))
      .filter((g) => g.items.length);
    const nav = groups.map((g) => `<a class="chat-nav__chip" href="#faq-${esc(g.id)}">${esc(g.label)}</a>`).join('');
    const body = groups.map((g) => `
      <div class="chat__group" id="faq-${esc(g.id)}">
        <h3 class="chat__day"><span>${esc(g.label)}</span></h3>
        <dl class="chat__list">${g.items.map((it) => `
          <div class="chat__pair">
            <dt class="chat__q"><span class="sr-only">質問：</span><span class="chat__bubble">${esc(it.q)}</span></dt>
            <dd class="chat__a">
              <span class="chat__avatar" aria-hidden="true">X</span>
              <span class="chat__who"><span class="chat__name">Salon Xavil</span>
                <span class="sr-only">回答：</span>${it.a
                  ? `<span class="chat__bubble">${nl(it.a)}</span>${it.todo && draft ? `<span class="chat__todo" data-draft>MEMO　${esc(it.todo)}</span>` : ''}`
                  : `<span class="chat__bubble chat__bubble--pending">${esc(X.faqPending)}</span>`}
              </span>
            </dd>
          </div>`).join('')}
        </dl>
      </div>`).join('');
    el.innerHTML = `<nav class="chat-nav" aria-label="質問のカテゴリー">${nav}</nav><div class="chat">${body}</div>`;

    // 会話が順番に届くように表示（動きを減らす設定では即表示）
    const pairs = el.querySelectorAll('.chat__pair');
    if (reduced || !('IntersectionObserver' in window)) {
      pairs.forEach((p) => p.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    pairs.forEach((p) => io.observe(p));
  }

  // 口コミのカルーセル（[data-rv] の中に track / now / total / progress / pause / prev / next を用意しておく）
  // スワイプ・前後ボタン・矢印キー・6秒ごとの自動送り（一時停止ボタン、ホバー・フォーカス・タッチ中と動きを減らす設定では停止）
  function carousel(root) {
    if (!root) return;
        const track = root.querySelector('[data-rv-track]');
    const now = root.querySelector('[data-rv-now]');
    const bar = root.querySelector('[data-rv-progress]');
    const pauseBtn = root.querySelector('[data-rv-pause]');
    const n = X.reviews.length;
    const DELAY = 6000;
    root.querySelector('[data-rv-total]').textContent = n;
    list(track, X.reviews, (r, i) => `
      <figure class="rv__slide" role="group" aria-roledescription="スライド" aria-label="${i + 1} / ${n}">
        <span class="rv__mark" aria-hidden="true">“</span>
        <p class="rv__tag">${esc(r.tag)}</p>
        <p class="rv__stars" aria-label="5段階中5">★★★★★</p>
        <blockquote class="rv__quote${r.text.length > 90 ? ' rv__quote--long' : ''}">${esc(r.text).replace(/\n/g, '<br>')}</blockquote>
        <button type="button" class="rv__more" aria-expanded="false" hidden>続きを読む</button>
        <figcaption class="rv__cap">${esc(X.reviewsNote)}</figcaption>
      </figure>`);
    // 長い口コミは数行で折りたたみ、「続きを読む」で全文を出す
    Array.from(track.querySelectorAll('.rv__slide')).forEach((sl) => {
      const q = sl.querySelector('.rv__quote');
      const btn = sl.querySelector('.rv__more');
      if (q.scrollHeight > q.clientHeight + 4) {
        btn.hidden = false;
        btn.addEventListener('click', () => {
          const open = sl.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', String(open));
          btn.textContent = open ? '閉じる' : '続きを読む';
          if (open) { userPaused = true; root.classList.add('is-paused'); pauseBtn.setAttribute('aria-pressed', 'true'); pauseBtn.setAttribute('aria-label', '自動再生を再開'); schedule(); }
        });
      } else {
        q.classList.add('is-short');
      }
    });
    const slides = Array.from(track.children);
    let idx = 0;
    let userPaused = reduced; // 動きを減らす設定では自動再生しない
    let hold = false; // ホバー・フォーカス・タッチ中
    let visibleNow = false;
    let timer = null;

    const offset = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
    function go(i) {
      i = (i + n) % n;
      track.scrollTo({ left: offset(i), behavior: reduced ? 'auto' : 'smooth' });
      setActive(i);
    }
    function setActive(i) {
      if (i === idx && slides[i].classList.contains('is-active')) return;
      idx = i;
      now.textContent = i + 1;
      slides.forEach((s, k) => s.classList.toggle('is-active', k === i));
      restart();
    }
    function restart() {
      bar.style.animation = 'none';
      void bar.offsetWidth;
      bar.style.animation = '';
      schedule();
    }
    function running() { return !userPaused && !hold && visibleNow; }
    function schedule() {
      clearTimeout(timer);
      root.classList.toggle('is-running', running());
      const wait = Math.max(DELAY, Math.min(12000, X.reviews[idx].text.length * 70));
      bar.style.animationDuration = wait + 'ms';
      if (running()) timer = setTimeout(() => go(idx + 1), wait);
    }
    // スワイプ後は、いちばん近いスライドを「現在」にする
    let st;
    track.addEventListener('scroll', () => {
      clearTimeout(st);
      st = setTimeout(() => {
        let best = 0, d = Infinity;
        slides.forEach((s, k) => { const v = Math.abs(offset(k) - track.scrollLeft); if (v < d) { d = v; best = k; } });
        setActive(best);
      }, 90);
    }, { passive: true });
    root.querySelector('[data-rv-prev]').addEventListener('click', () => go(idx - 1));
    root.querySelector('[data-rv-next]').addEventListener('click', () => go(idx + 1));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx - 1); }
    });
    pauseBtn.addEventListener('click', () => {
      userPaused = !userPaused;
      pauseBtn.setAttribute('aria-pressed', String(userPaused));
      pauseBtn.setAttribute('aria-label', userPaused ? '自動再生を再開' : '自動再生を一時停止');
      root.classList.toggle('is-paused', userPaused);
      restart();
    });
    const holdOn = () => { hold = true; schedule(); };
    const holdOff = () => { hold = false; restart(); };
    root.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && holdOn());
    root.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && holdOff());
    root.addEventListener('focusin', holdOn);
    root.addEventListener('focusout', (e) => !root.contains(e.relatedTarget) && holdOff());
    track.addEventListener('touchstart', holdOn, { passive: true });
    track.addEventListener('touchend', () => setTimeout(holdOff, 2500), { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { visibleNow = es[0].isIntersecting; schedule(); }, { threshold: 0.4 }).observe(root);
    }
    root.classList.toggle('is-paused', userPaused);
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    if (userPaused) pauseBtn.setAttribute('aria-label', '自動再生を再開');
    setActive(0);
    slides[0].classList.add('is-active');
  }

  // 文の最後の行が「い。」「ル」のように1〜2文字だけにならないよう、文末の言葉を折り返さない <span> でつなぐ
  // （本文は普通の折り返しのまま。iPhone でも同じように効く）
  function keepLastWords(scope) {
    const SEL = 'p, li, dd, h1, h2, h3, blockquote, figcaption, .chat__bubble';
    const SKIP = '[data-split], [data-logo], .menu__name, .sr-only, [aria-hidden="true"]';
    const PUNCT = /[。、．，.,！？!?」』）)…〜：:]/;
    const JP = /[぀-ヿ一-鿿]/;
    const kind = (c) => (/[゠-ヿ]/.test(c) ? 'kana' : /[A-Za-z0-9'’]/.test(c) ? 'latin' : '');
    const tail = (chars) => {
      let i = chars.length;
      while (i > 0 && PUNCT.test(chars[i - 1])) i--;
      if (!chars.slice(0, i).some((c) => JP.test(c))) {
        let words = 0;
        while (i > 0) { if (/\s/.test(chars[i - 1]) && ++words === 2) break; i--; }
        return i;
      }
      let core = 0;
      while (i > 0 && core < 4) { i--; if (!PUNCT.test(chars[i]) && !/\s/.test(chars[i])) core++; }
      const k = kind(chars[i]);
      if (k) while (i > 0 && kind(chars[i - 1]) === k) i--;
      return i;
    };
    (scope || document).querySelectorAll(SEL).forEach((el) => {
      if (el.closest(SKIP) || el.querySelector('.nobr, p, li, dd, h1, h2, h3, blockquote')) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let last = null, n;
      while ((n = walker.nextNode())) if (n.textContent.trim() && !n.parentElement.closest('.sr-only')) last = n;
      if (!last) return;
      const text = last.textContent;
      const end = text.replace(/\s+$/, '');
      const chars = Array.from(end);
      if (chars.length < 3) return;
      const i = tail(chars);
      if (chars.length - i > 12 || chars.length - i < 2) return; // 長すぎると狭い画面ではみ出す
      const span = document.createElement('span');
      span.className = 'nobr';
      span.style.whiteSpace = 'nowrap';
      span.textContent = chars.slice(i).join('') + text.slice(end.length);
      last.textContent = chars.slice(0, i).join('');
      last.after(span);
    });
  }

  window.XUI = { X, esc, nl, yen, bind, list, chat, faqMore, carousel, keepLastWords, reduced };

  document.addEventListener('DOMContentLoaded', () => {
    bind();
    keepLastWords();
    menu();
    reveal();
    jsonLd();
    mockNav();
    fixedCta();
  });
})();
