const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const svg = (name, size = 21) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="' +
  size +
  '" height="' +
  size +
  '" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
  library.iconMap[name] +
  '</svg>';
const view = $('#view');
const nativeReader = location.protocol === 'file:' && location.hash.startsWith('#reader=');
const embedded =
  location.protocol !== 'file:' && window.parent !== window && location.hash.startsWith('#reader=');
const readerView = nativeReader || embedded;
const tabItems = [
  ['home', 'House', 'Home'],
  ['programs', 'CalendarDays', 'Programs'],
  ['explore', 'LayoutGrid', 'Explore'],
  ['visit', 'MapPin', 'Visit'],
];
const groups = [
  [
    'Services',
    'HeartHandshake',
    [
      'services',
      'marriage',
      'divorce',
      'funeral',
      'consultation',
      'rent-a-hall',
      'hall-rental',
      'membership',
      'service-request',
    ],
  ],
  [
    'Education',
    'BookOpen',
    ['education', 'guide-academy', 'saturday-school', 'imam-sadiq-seminary', 'after-school', 'workshops'],
  ],
  [
    'Programs & prayer',
    'CalendarDays',
    [
      'events',
      'calendar',
      'prayer-times',
      'hijri-calendar',
      'seasonal',
      'muharram-2026',
      'ramadan-2026',
      'shahadat-wiladat-2026',
      'sport-activities',
      'sponsorship',
    ],
  ],
  ['Photos & media', 'Images', ['gallery', 'watch-listen', 'live-stream', 'archive', 'channels']],
  [
    'Community resources',
    'Library',
    [
      'business-directory',
      'job-search',
      'shia-organizations',
      'revert-support',
      'online-library',
      'wisdom',
    ],
  ],
  ['Visit & participate', 'Users', ['contact', 'staff', 'donate', 'newsletter', 'mobile-app']],
  [
    'About the Center',
    'Landmark',
    ['about', 'our-scholars', 'app-privacy', 'privacy-policy', 'terms', 'cookie-policy', 'refund-policy'],
  ],
];
const names = {
  forms: 'Forms & requests',
  'service-request': 'Request a service',
  'app-privacy': 'App privacy',
  channels: 'Social channels',
  wisdom: 'Daily wisdom',
  'hall-rental': 'Hall rental form',
  'guide-academy': 'Guide Academy',
  'privacy-policy': 'Website privacy policy',
  gallery: 'Photo gallery',
  contact: 'Contact the Center',
  events: 'Weekly gatherings',
  home: 'Home',
  visit: 'Visit',
  explore: 'Explore',
  programs: 'Programs',
};
const titleOf = (k) => names[k] || library.pages[k]?.title || 'Imam Ali Center';
const link = (key, label, icon) =>
  '<button class="line" data-go="' +
  esc(key) +
  '">' +
  (icon ? svg(icon) : '') +
  '<span>' +
  esc(label || titleOf(key)) +
  '</span>' +
  svg('ChevronRight', 18) +
  '</button>';
const links = (keys) => keys.map((k) => link(k)).join('');
const round = (action, icon, label) =>
  '<button class="round" data-action="' +
  action +
  '" aria-label="' +
  esc(label) +
  '">' +
  svg(icon) +
  '</button>';
const copyButton = (s, label) =>
  '<button class="ref" data-copy="' + esc(s) + '">' + esc(label || s) + '</button>';
const lead = (kicker, title) => '<div class="kicker">' + esc(kicker) + '</div><h1>' + esc(title) + '</h1>';
let stack = [],
  active = 'home',
  current,
  mode = 'phone',
  slide = 0,
  toastTimer;
let month = today(),
  prayerDay = today(),
  lastFocus,
  photoSet,
  photoIndex;
function sizePreview(next = mode) {
  mode = next;
  const free = readerView || innerWidth < 600 || mode === 'full';
  document.body.className = readerView
    ? embedded
      ? 'reader embeddedApp'
      : 'reader'
    : free
      ? 'free'
      : mode;
  const w = mode === 'tablet' ? 834 : 402,
    h = mode === 'tablet' ? 1112 : 874;
  const z = Math.min(1, (innerWidth - 54) / (w + 22), (innerHeight - 88) / (h + 22));
  const style = document.body.style;
  style.setProperty('--w', w + 'px');
  style.setProperty('--h', h + 'px');
  style.setProperty('--scale', Math.max(0.24, z));
  $$('#sizes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.size === mode)));
}
function notify(message) {
  const n = $('#toast');
  n.textContent = message;
  n.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (n.hidden = true), 2800);
}
async function copyText(value) {
  try {
    if (nativeReader) window.webkit.messageHandlers.copyText.postMessage(value);
    else await navigator.clipboard.writeText(value);
    notify('Copied to clipboard');
  } catch {
    const area = document.createElement('textarea');
    area.value = value;
    area.readOnly = true;
    area.className = 'copy-manual';
    view.prepend(area);
    area.select();
    if (document.execCommand('copy')) {
      area.remove();
      notify('Copied to clipboard');
    } else {
      area.scrollIntoView();
      notify('Select and copy the text above');
    }
  }
}
function resolvePath(value) {
  const url = new URL(value, 'https://imamalicenter.org/');
  let key = url.pathname.split('/').filter(Boolean)[0],
    anchor = url.hash.slice(1);
  if (!key) {
    key = anchor || 'home';
    anchor = '';
  }
  if (key === 'media') key = 'watch-listen';
  if (key === 'contact' && !anchor && !readerView) key = 'visit';
  return { key, anchor, params: url.searchParams };
}
function jump(anchor) {
  if (!anchor) return;
  const el = document.getElementById(anchor);
  if (el) el.scrollIntoView({ block: 'start' });
}
function tabs() {
  $('#tabs').innerHTML = tabItems
    .map(
      ([key, icon, label]) =>
        '<button data-tab="' +
        key +
        '" ' +
        (active === key ? 'aria-current="page"' : '') +
        '>' +
        svg(icon, 24) +
        label +
        '</button>',
    )
    .join('');
}
const tabState = new Map();

function capturePage() {
  return {
    route: current,
    y: view.scrollTop,
    content: view.firstElementChild,
    focus: document.activeElement,
    month,
    prayerDay,
  };
}

function restorePage(previous, restoreFocus = false) {
  current = previous.route;
  month = previous.month;
  prayerDay = previous.prayerDay;
  document.body.dataset.page = current.key;
  view.replaceChildren(previous.content);
  view.scrollTop = previous.y;
  if (restoreFocus && previous.content.contains(previous.focus)) {
    previous.focus.focus({ preventScroll: true });
  }
  refreshClock();
}

function route(path, reset = false) {
  const next = resolvePath(path);
  if (!reset && current?.key === next.key && !next.params.size && next.anchor) {
    jump(next.anchor);
    return;
  }
  const isTab = !readerView && tabItems.some((t) => t[0] === next.key);
  if (isTab && current && next.key !== active) {
    stopVideo();
    tabState.set(active, { page: capturePage(), history: stack });
    active = next.key;
    const saved = tabState.get(active);
    if (saved) {
      stack = saved.history;
      restorePage(saved.page);
      tabs();
      $('#tabs button[aria-current]').focus({ preventScroll: true });
      return;
    }
    stack = [];
  } else if (isTab || reset) {
    stack = [];
    active = next.key;
  } else if (current) {
    stopVideo();
    stack.push(capturePage());
    if (stack.length > 15) stack.shift();
  }
  current = next;
  document.body.dataset.page = next.key;
  const key = current.key;
  let content;
  if (key === 'home') content = homePage();
  else if (key === 'explore') content = explorePage();
  else if (key === 'programs') content = programsPage();
  else if (key === 'visit') content = visitPage();
  else content = detailPage(key);
  const back = stack.length
    ? '<div class="back"><button data-action="back">' +
      svg('ChevronLeft') +
      'Back</button><strong>' +
      esc(titleOf(key)) +
      '</strong></div>'
    : '';
  view.innerHTML = '<div class="wrap">' + back + '<div class="pad">' + content + '</div></div>';
  view.scrollTop = 0;
  if (embedded && stack.length) window.frameElement?.scrollIntoView({ block: 'start' });
  if (!embedded || stack.length) view.focus({ preventScroll: true });
  tabs();
  enhancePage(key, next.params);
  jump(next.anchor);
}
function back() {
  if (!stack.length) return;
  const old = stack.pop();
  restorePage(old, true);
}
function showPhoto(items, i) {
  const modal = $('#overlay');
  if (modal.hidden) {
    lastFocus = document.activeElement;
    view.inert = true;
    $('#tabs').inert = true;
  }
  photoSet = items;
  photoIndex = (i + items.length) % items.length;
  const p = items[photoIndex];
  modal.hidden = false;
  modal.innerHTML =
    '<div class="photo-top">' +
    (photoIndex + 1) +
    ' of ' +
    items.length +
    round('close', 'X', 'Close photo') +
    '</div><img src="' +
    esc(p.src || p.image) +
    '" alt="' +
    esc(p.alt) +
    '"><div class="photo-bottom">' +
    round('previous', 'ChevronLeft', 'Previous photo') +
    '<span>' +
    esc(p.alt) +
    '</span>' +
    round('next', 'ChevronRight', 'Next photo') +
    '</div>';
  $('button', modal).focus();
}
function hidePhoto() {
  $('#overlay').hidden = true;
  view.inert = false;
  $('#tabs').inert = false;
  lastFocus?.focus({ preventScroll: true });
}
function refreshClock() {
  $('#status b').textContent = new Date()
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    .split(' ')[0];
  if ($('#next-prayer')) $('#next-prayer').innerHTML = nextPrayerText();
  if ($('#prayers')) $('#prayers').innerHTML = prayerRows();
}

function init() {
  if (!embedded) {
    const systemAppearance = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => {
      document.documentElement.dataset.theme = systemAppearance.matches ? 'dark' : 'light';
    };
    sync();
    systemAppearance.addEventListener('change', sync);
  }
  if (embedded) {
    const sync = () =>
      (document.documentElement.dataset.theme =
        window.parent.document.documentElement.dataset.theme || 'light');
    sync();
    new MutationObserver(sync).observe(window.parent.document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }
  $('#status span').innerHTML = svg('Signal', 17) + svg('Wifi', 16) + svg('BatteryFull', 22);
  $('#sizes').innerHTML = [
    ['phone', 'Smartphone', 'iPhone'],
    ['tablet', 'Tablet', 'iPad'],
    ['full', 'Maximize2', 'Full size'],
  ]
    .map(([key, icon, label]) => '<button data-size="' + key + '">' + svg(icon, 17) + label + '</button>')
    .join('');
  sizePreview();
  addEventListener('resize', () => sizePreview());
  if (embedded) {
    const frame = window.frameElement;
    function resizeFrame() {
      if (frame) frame.style.height = Math.ceil(view.getBoundingClientRect().height + 2) + 'px';
    }
    new ResizeObserver(resizeFrame).observe(view);
  }
  route(readerView ? decodeURIComponent(location.hash.slice(8)) : 'home', true);
  refreshClock();
  setInterval(refreshClock, 30000);
  document.addEventListener('keydown', (e) => {
    if (!$('#overlay').hidden) {
      if (e.key === 'Escape') hidePhoto();
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft')
        showPhoto(photoSet, photoIndex + (e.key === 'ArrowRight' ? 1 : -1));
      if (e.key === 'Tab') {
        e.preventDefault();
        const b = $$('#overlay button');
        b[(b.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
      }
    } else if (e.key === 'Escape') back();
  });
  let touch;
  document.addEventListener(
    'touchstart',
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    (e) => {
      if (!touch) return;
      const end = e.changedTouches[0],
        dx = end.clientX - touch.clientX;
      if (Math.abs(dx) < 55 || Math.abs(end.clientY - touch.clientY) > 38) return;
      if (!$('#overlay').hidden) showPhoto(photoSet, photoIndex + (dx < 0 ? 1 : -1));
      else if (e.target.closest('#cover')) changeSlide(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.go) return route(d.go);
    if (d.tab) return route(d.tab, true);
    if (d.size) return sizePreview(d.size);
    if (d.copy) return copyText(d.copy);
    if (d.photo !== undefined) return showPhoto(library.gallery, +d.photo);
    if (d.play) return playVideo(d.play, b);
    if (d.action) action(d.action, b);
  });
}
