/*
 * 日本語 / English の切り替え
 * - 日本語は HTML に書いてあるものをそのまま使い、英語だけをここに持つ
 * - 訳したい要素に data-i18n="key"（中身）/ data-i18n-alt / data-i18n-aria / data-i18n-title を付ける
 * - 選んだ言語は保存。初めての人は、日本語以外のブラウザなら英語で表示
 * - ?lang=en / ?lang=ja でも指定できる
 */
(function () {
  const EN = {
    /* <head> */
    'meta.title.index': 'WACK DA. VINCI | A Hidden Cocktail Bar in Akita-machi, Tokushima — Open till 4 a.m.',
    'meta.desc.index': 'WACK DA. VINCI is a hidden bar in the Akita-machi area of Tokushima, Japan. A Prohibition-era speakeasy mood, Japanese × Western signature cocktails and food. Open 8 p.m. – 4 a.m. (closed Wednesdays).',
    'meta.title.drink': 'Drinks Menu | WACK DA. VINCI',
    'meta.desc.drink': 'Drink menu',

    /* 共通 */
    'aria.header': 'Page navigation',
    'aria.toTop': 'Back to top',
    'aria.sectionNav': 'Section navigation',
    'aria.menuOpen': 'Open menu',
    'aria.menuClose': 'Close menu',
    'aria.lang': 'Language',

    /* トップ */
    'aria.hero': 'Hero',
    'hero.tag': 'A hidden bar in Akita-machi / open till 4 a.m.',
    'aria.intro': 'Intro',
    'intro.kicker': 'Flip the switch on your night in Akita-machi.',
    'intro.headline': 'A hidden bar in Akita-machi, Tokushima — pouring late into the night.',
    'intro.lead': 'In 1860, a delegation of samurai crossed the Pacific to America — right in the golden age of the cocktail.<br>Inspired by that voyage, WACK DA. VINCI is a cocktail bar that blends Japanese and Western flavors.<br>Quiet nights or long conversations in Akita-machi — we’re open from 8 p.m. to 4 a.m.',
    'story1.alt': 'Inside our hidden bar near Akita-machi',
    'story1.h': 'A speakeasy hideaway made for Akita-machi nights.',
    'story1.p': 'Inspired by the speakeasies — the unlicensed bars of 1920–1933 America — we opened a quiet little place tucked out of sight in December 2022. From an after-work drink to your second or third stop of the night, we make your evening in Akita-machi a little more refined.',
    'story2.alt': 'The second floor, with roomy leather sofas',
    'story2.h': 'Downstairs, easygoing. Upstairs, deep and unhurried.',
    'story2.p': 'At the entrance: light-catching black walls against raw steel plate. Sit at the counter downstairs for a casual drink, or sink into the leather sofas upstairs for conversation and a long finish. A calm place to spend the late hours in Akita-machi.',
    'story3.alt': 'Cocktails and food — pasta, pizza and sweets',
    'story3.h': 'Not just cocktails. The food steals the night, too.',
    'story3.p': 'Fresh-fruit cocktails, playful showpiece drinks and alcohol-free mocktails — plus pasta, pizza and desserts. A bar where you can eat late in Akita-machi, from a light bite to the last plate of the night.',
    'aria.drinks': 'Drinks',
    'drinks.more.aria': 'See the full drink menu',
    'drinks.more': 'View Menu',
    'drinks.sub': 'Signature cocktails and seasonal pours at a hidden bar in Akita-machi.',
    'card1.alt': 'Signature cocktail (Japanese × Western)',
    'card2.alt': 'Seasonal fruit cocktail',
    'card3.alt': 'Showpiece cocktail',
    'card4.alt': 'Mocktail (alcohol-free)',
    'aria.prev': 'Previous',
    'aria.next': 'Next',
    'aria.dots': 'Slide position',
    'aria.info': 'Information',
    'info.sub': 'Access / Hours (Akita-machi, open late)',
    'info.map': 'Map to WACK DA. VINCI (Akita-machi, Tokushima)',
    'info.address': '11-2 Ryogokubashi, Tokushima City, Tokushima, Japan (Akita-machi area)',
    'info.hours': '8:00 p.m. – 4:00 a.m. (closed Wednesdays)',
    'info.note': 'A hidden bar in Akita-machi, open late. Perfect for your second — or third — stop.',
    'info.ig': 'Instagram',
    'aria.footer': 'Footer',

    /* ドリンク */
    'aria.pageNav': 'Page navigation',
    'aria.filter': 'Filter by category',
    'aria.category': 'Category',
    'aria.menuList': 'Drink menu',
    'drink.back': 'Back to Top',
    'drink.all': 'All',
    'drink.status': 'Showing {n} items / Category: {g}',
    'drink.updated': ' / Updated: {d}',

    /* 隠れ機能（shake.js） */
    'shk.close': 'Close',
    'shk.over': 'The password is…',
    'shk.lead': 'Shake your phone<br>like a cocktail shaker',
    'shk.hint': 'This one only works on a phone.<br>Open this page on your smartphone.',
    'shk.nosensor': 'Couldn’t read any motion.<br>Turn on “Motion & Orientation” in your browser settings,<br>then reload the page.',
    'shk.denied': 'Motion access wasn’t allowed.<br>Turn it on in Settings to play.',
    'shk.cheers': 'Here’s to you.',
    'shk.note': 'Show this screen to our staff',
    'shk.memo': '* Amount and terms (once per guest, with an order, etc.) to be set by the bar'
  };

  const KEY = 'wack-lang';
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* 保存できなくても動く */ } }
  };
  const fromQuery = new URLSearchParams(location.search).get('lang');
  let lang = fromQuery === 'en' || fromQuery === 'ja' ? fromQuery
    : store.get() || ((navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en');

  // 日本語は最初の HTML から覚えておく
  const ATTRS = [['i18n', null], ['i18nAlt', 'alt'], ['i18nAria', 'aria-label'], ['i18nTitle', 'title']];
  const JA = new Map();
  function remember(el, prop, attr) {
    const k = el.dataset[prop];
    if (!JA.has(prop + ':' + k)) JA.set(prop + ':' + k, attr ? el.getAttribute(attr) : el.innerHTML);
  }

  function t(key, ja) { return lang === 'en' && EN[key] != null ? EN[key] : ja; }

  function apply() {
    document.documentElement.lang = lang;
    ATTRS.forEach(([prop, attr]) => {
      document.querySelectorAll(`[data-${prop.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}]`).forEach((el) => {
        remember(el, prop, attr);
        const k = el.dataset[prop];
        const v = lang === 'en' && EN[k] != null ? EN[k] : JA.get(prop + ':' + k);
        if (attr) el.setAttribute(attr, v); else el.innerHTML = v;
      });
    });
    // <title> と description
    const page = document.body.dataset.page || 'index';
    if (!JA.has('title')) JA.set('title', document.title);
    const desc = document.querySelector('meta[name="description"]');
    if (desc && !JA.has('desc')) JA.set('desc', desc.content);
    document.title = t('meta.title.' + page, JA.get('title'));
    if (desc) desc.content = t('meta.desc.' + page, JA.get('desc'));
    // 切り替えボタン
    document.querySelectorAll('[data-lang-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.langBtn === lang)));
    document.dispatchEvent(new CustomEvent('wack:lang', { detail: lang }));
  }

  function set(next) {
    if (next === lang) return;
    lang = next;
    store.set(lang);
    apply();
  }

  // 切り替えボタン（JA | EN）をヘッダーに置く
  function mountSwitch() {
    const header = document.querySelector('.sticky-header');
    if (!header || header.querySelector('.lang')) return;
    const box = document.createElement('div');
    box.className = 'lang';
    box.setAttribute('role', 'group');
    box.dataset.i18nAria = 'aria.lang';
    box.setAttribute('aria-label', '言語');
    box.innerHTML = '<button type="button" data-lang-btn="ja" lang="ja">JA</button><span aria-hidden="true">/</span><button type="button" data-lang-btn="en" lang="en">EN</button>';
    const before = header.querySelector('.nav-toggle') || header.querySelector('.sticky-nav');
    header.insertBefore(box, before);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lang-btn]');
      if (b) set(b.dataset.langBtn);
    });
  }

  window.wackI18n = { t, get lang() { return lang; }, set, refresh: apply };

  mountSwitch();
  apply();
})();
