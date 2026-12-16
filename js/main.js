document.documentElement.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WA_NUMBER = '972524263616';

// Split headings into words so they can rise in one by one (inline tags like <em> stay whole)
document.querySelectorAll('.split').forEach((el) => {
  el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
  const words = [];
  el.childNodes.forEach((n) => {
    if (n.nodeType === 3) n.textContent.split(/\s+/).filter(Boolean).forEach((w) => words.push(w));
    else if (n.nodeName === 'BR') words.push(null);
    else words.push(n.outerHTML);
  });
  let i = 0;
  el.innerHTML = words.map((w) => (w === null ? '<br>' : `<span class="w" aria-hidden="true"><span style="--i:${i++}">${w}</span></span>`)).join(' ');
});

// Reveal on scroll
const revealables = document.querySelectorAll('.reveal, .split');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  revealables.forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) requestAnimationFrame(() => el.classList.add('in'));
    else io.observe(el);
  });
  const revealPassed = () => revealables.forEach((el) => { if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight) { el.classList.add('in'); io.unobserve(el); } });
  addEventListener('load', revealPassed);
  addEventListener('scroll', revealPassed, { passive: true });
  addEventListener('pageshow', revealPassed);
} else {
  revealables.forEach((el) => el.classList.add('in'));
}

// Section tags land like stickers once their title reaches the top third of the screen
const stickers = [...document.querySelectorAll('.head-tag')];
function updateStickers() {
  stickers.forEach((tagEl) => {
    const title = tagEl.parentElement.querySelector('h1, h2') || tagEl.parentElement;
    const top = title.getBoundingClientRect().top;
    if (reduce || top < innerHeight / 2.4) tagEl.classList.add('in');
    else if (top > innerHeight * .6) tagEl.classList.remove('in');
  });
}
addEventListener('scroll', () => requestAnimationFrame(updateStickers), { passive: true });
addEventListener('resize', updateStickers);
updateStickers();

// ---------- Hover: tilt + cursor tag ----------
// A tilted button moves its edges, so we keep the box from before the tilt and
// treat the button as hovered until the mouse really leaves that box.
const HOVER = '.pill, .tabs a, .btn, .talk, .back, [data-cursor]';
const tag = document.createElement('div');
tag.className = 'cursor-tag';
tag.setAttribute('aria-hidden', 'true');
document.body.appendChild(tag);
let hot = null, hotBox = null, mx = -100, my = -100, mouseSeen = false;

function inBox(b, x, y) { return b && x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2; }
function label(el) { return el && (el.dataset.cursorNow || el.dataset.cursor); }
function showTag() {
  const text = label(hot);
  if (text) tag.textContent = text;
  tag.classList.toggle('on', !!text);
}
function setHot(el) {
  if (el === hot) return;
  if (hot) hot.classList.remove('is-hover');
  hot = el;
  hotBox = el ? el.getBoundingClientRect() : null;
  if (el) el.classList.add('is-hover');
  showTag();
}
function track(x, y, target) {
  if (hot && inBox(hotBox, x, y)) return;
  const el = target && target.closest ? target.closest(HOVER) : null;
  setHot(el);
}
addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  mouseSeen = true; mx = e.clientX; my = e.clientY;
  // The tag sits to the left of the cursor (reading side in Hebrew), and flips near the edge
  const w = tag.offsetWidth || 80;
  const x = mx - w - 14 < 8 ? mx + 16 : mx - w - 14;
  tag.style.translate = `${x}px ${my + 18}px`;
  track(mx, my, e.target);
}, { passive: true });
document.addEventListener('pointerleave', () => setHot(null));
function recheck() {
  if (!mouseSeen) return;
  if (hot) { hot.classList.remove('is-hover'); hotBox = hot.getBoundingClientRect(); hot.classList.add('is-hover'); }
  track(mx, my, document.elementFromPoint(mx, my));
}
addEventListener('scroll', recheck, { passive: true });
addEventListener('click', () => setTimeout(recheck, 60));

// ---------- Copy email ----------
document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const text = btn.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch { const r = document.createRange(); r.selectNodeContents(btn); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    btn.dataset.cursorNow = 'הועתק ✓';
    if (hot === btn) showTag();
    const note = document.getElementById(btn.dataset.note || '') || btn.querySelector('.copied');
    if (note) note.textContent = 'הכתובת הועתקה ✓';
    setTimeout(() => {
      delete btn.dataset.cursorNow;
      if (hot === btn) showTag();
      if (note) note.textContent = '';
    }, 1800);
  });
});

// ---------- "Let's talk" panel (one panel, opened from either bar) ----------
const panel = document.getElementById('talk-panel');
let openedBy = null;
function placePanel() {
  if (!openedBy || !panel) return;
  const r = openedBy.getBoundingClientRect();
  panel.style.top = `${r.bottom + 12}px`;
  // RTL: the button sits at the left end of the bar, so the panel hangs from its left edge
  panel.style.left = `${Math.max(12, Math.min(r.left, innerWidth - panel.offsetWidth - 12))}px`;
}
function setPanel(open, trigger) {
  if (!panel) return;
  if (open) { openedBy = trigger; placePanel(); }
  document.querySelectorAll('.talk').forEach((t) => t.setAttribute('aria-expanded', String(open && t === openedBy)));
  panel.classList.toggle('open', open);
  if (open) panel.querySelector('a, button').focus({ preventScroll: true });
}
document.querySelectorAll('.talk').forEach((t) => t.addEventListener('click', (e) => {
  e.stopPropagation();
  setPanel(!(panel.classList.contains('open') && openedBy === t), t);
}));
document.addEventListener('click', (e) => { if (panel && !panel.contains(e.target)) setPanel(false); });

// ---------- Accessibility menu: text size, contrast, links, motion, font (saved for the next visit) ----------
const a11y = document.getElementById('a11y-panel');
if (a11y) {
  const KEY = 'ud-a11y', SIZES = [1, 1.15, 1.3, 1.5], root = document.documentElement;
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { st = {}; }
  const out = a11y.querySelector('output');
  const apply = () => {
    ['contrast', 'links', 'still', 'font'].forEach((k) => root.classList.toggle('a11y-' + k, !!st[k]));
    root.style.setProperty('--a11y-zoom', SIZES[st.size || 0]);
    out.textContent = Math.round(SIZES[st.size || 0] * 100) + '%';
    a11y.querySelectorAll('.a11y-opt').forEach((b) => b.setAttribute('aria-pressed', String(!!st[b.dataset.a11y])));
    a11y.querySelector('[data-step="-1"]').disabled = !st.size;
    a11y.querySelector('[data-step="1"]').disabled = (st.size || 0) >= SIZES.length - 1;
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
    dispatchEvent(new Event('resize')); // the dots re-measure what they draw around
  };
  a11y.querySelectorAll('.a11y-opt').forEach((b) => b.addEventListener('click', () => { st[b.dataset.a11y] = !st[b.dataset.a11y]; apply(); }));
  a11y.querySelectorAll('.a11y-step').forEach((b) => b.addEventListener('click', () => {
    st.size = Math.max(0, Math.min(SIZES.length - 1, (st.size || 0) + parseInt(b.dataset.step, 10))); apply();
  }));
  a11y.querySelector('.a11y-reset').addEventListener('click', () => { st = {}; apply(); });
  apply();

  let a11yBy = null;
  const placeA11y = () => {
    if (!a11yBy) return;
    const r = a11yBy.getBoundingClientRect();
    a11y.style.top = `${r.bottom + 12}px`;
    a11y.style.left = `${Math.max(12, Math.min(r.left, innerWidth - a11y.offsetWidth - 12))}px`;
  };
  const setA11y = (open, trigger) => {
    if (open) { a11yBy = trigger; setPanel(false); placeA11y(); }
    document.querySelectorAll('.a11y-btn').forEach((t) => t.setAttribute('aria-expanded', String(open && t === a11yBy)));
    a11y.classList.toggle('open', open);
    if (open) a11y.querySelector('button').focus({ preventScroll: true });
  };
  document.querySelectorAll('.a11y-btn').forEach((t) => t.addEventListener('click', (e) => {
    e.stopPropagation();
    setA11y(!(a11y.classList.contains('open') && a11yBy === t), t);
  }));
  document.querySelectorAll('.talk').forEach((t) => t.addEventListener('click', () => setA11y(false)));
  document.addEventListener('click', (e) => { if (!a11y.contains(e.target)) setA11y(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && a11y.classList.contains('open')) { setA11y(false); if (a11yBy) a11yBy.focus(); }
  });
  addEventListener('resize', placeA11y);
  addEventListener('scroll', () => { if (a11y.classList.contains('open')) placeA11y(); }, { passive: true });
  // the floating bar comes and goes: close the menu when its button disappears
  addEventListener('scroll', () => { if (a11yBy && a11y.classList.contains('open') && !a11yBy.getClientRects().length) setA11y(false); }, { passive: true });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panel && panel.classList.contains('open')) { setPanel(false); if (openedBy) openedBy.focus(); }
});
addEventListener('resize', placePanel);

// ---------- Floating nav: appears once the top bar has scrolled away ----------
const floatNav = document.querySelector('.float-nav');
const topBar = document.querySelector('.site-header');
function updateFloat() {
  if (!floatNav || !topBar) return;
  const show = topBar.getBoundingClientRect().bottom < 0;
  if (show === floatNav.classList.contains('show')) return;
  floatNav.classList.toggle('show', show);
  floatNav.inert = !show;
  if (panel && panel.classList.contains('open')) setPanel(false);
}

// Active section marker in the tabs
const tabSets = [...document.querySelectorAll('.tabs')];
const sections = ['services', 'work', 'process', 'about', 'contact'].map((id) => document.getElementById(id)).filter(Boolean);
function markActive() {
  let current = null;
  sections.forEach((s) => { if (s.getBoundingClientRect().top < innerHeight * .45) current = s.id; });
  tabSets.forEach((set) => {
    const ind = set.querySelector('.tab-ind');
    let target = null;
    set.querySelectorAll('a').forEach((a) => {
      const on = !!current && a.getAttribute('href').endsWith('#' + current);
      a.classList.toggle('active', on);
      if (on) target = a;
    });
    if (!ind) return;
    if (target) {
      ind.style.width = `${target.offsetWidth}px`;
      ind.style.transform = `translateX(${target.offsetLeft}px)`;
      ind.classList.add('on');
    } else ind.classList.remove('on');
  });
}
function onScroll() {
  updateFloat();
  markActive();
  if (panel && panel.classList.contains('open')) placePanel();
}
addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
addEventListener('resize', markActive);

// Hero badge turns slowly, and faster while you scroll
const badge = document.querySelector('.badge-ring');
if (badge && !reduce) {
  let spin = 0, lastY = scrollY, speed = 0;
  (function spinLoop() {
    const y = scrollY;
    speed = speed * .9 + Math.abs(y - lastY) * .1;
    lastY = y;
    if (!document.documentElement.classList.contains('a11y-still')) spin = (spin - .12 - speed * .25) % 360;
    badge.style.transform = `rotate(${spin.toFixed(2)}deg)`;
    requestAnimationFrame(spinLoop);
  })();
}

// ---------- Project popup: split on desktop, a sheet from below on mobile ----------
{
  const dataEl = document.getElementById('work-data');
  const projects = dataEl ? JSON.parse(dataEl.textContent) : [];
  const X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mobile = matchMedia('(max-width: 760px)');
  const root = dataEl ? dataEl.dataset.root || 'assets/' : 'assets/';
  let opener = null;

  function openPeek(id, from) {
    const p = projects.find((x) => x.id === id);
    if (!p) return;
    opener = from;
    const sheet = mobile.matches;
    const d = document.createElement('dialog');
    d.className = 'peek ' + (sheet ? 'peek-sheet' : 'peek-split');
    d.setAttribute('aria-label', p.title);
    const title = p.ltr ? `<span dir="ltr">${esc(p.title)}</span>` : esc(p.title);
    const info = `<span class="peek-tag">${esc(p.domain)}</span><h2 class="peek-title">${title}</h2><p class="peek-role">${esc(p.role)}</p>`;
    const points = `<ul class="peek-points">${(p.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` +
      (p.links || []).map((l) => `<a class="pill peek-live" href="${l.href}" target="_blank" rel="noopener" data-cursor="לאתר החי">${esc(l.label)} <span aria-hidden="true">↗</span></a>`).join('');
    const shots = p.images.map((f, i) => `<img class="peek-shot" src="${root}${f}" alt="${esc(p.title)}, תמונה ${i + 1} מתוך ${p.images.length}" loading="${i < 2 ? 'eager' : 'lazy'}">`).join('');
    const close = `<button class="peek-close" type="button" aria-label="סגירה" data-cursor="חזרה לעבודות">${X}</button>`;
    if (sheet) {
      d.innerHTML = `<div class="peek-scroll"><div class="peek-grip"><i></i>${close}</div>
        <div class="peek-body"><div class="peek-intro">${info}${points}</div>
        <div class="peek-shots">${shots}</div></div></div>`;
    } else {
      d.innerHTML = `${close}<div class="peek-cols">
        <div class="peek-side">${info}${points}
          <div class="peek-count" aria-hidden="true"><span>1</span> <small>/ ${p.images.length}</small></div>
          <div class="peek-thumbs">${p.images.map((f, i) => `<button type="button" aria-label="תמונה ${i + 1}"${i === 0 ? ' class="on"' : ''}><img src="${root}${f}" alt="" loading="lazy"></button>`).join('')}</div>
        </div>
        <div class="peek-main">${shots}</div></div>`;
    }
    document.body.appendChild(d);
    d.showModal();
    document.documentElement.classList.add('sheet-open');
    requestAnimationFrame(() => d.classList.add('open'));

    const shut = () => {
      d.classList.remove('open');
      document.documentElement.classList.remove('sheet-open');
      setTimeout(() => { d.remove(); if (opener) opener.focus({ preventScroll: true }); }, reduce ? 0 : 500);
    };
    d.querySelector('.peek-close').addEventListener('click', shut);
    d.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
    d.addEventListener('click', (e) => { if (e.target === d) shut(); });

    if (!sheet) {
      const main = d.querySelector('.peek-main'), n = d.querySelector('.peek-count span');
      const thumbs = [...d.querySelectorAll('.peek-thumbs button')], imgs = [...main.querySelectorAll('.peek-shot')];
      const mark = () => {
        const top = main.getBoundingClientRect().top + 80;
        let cur = 0; imgs.forEach((im, i) => { if (im.getBoundingClientRect().top <= top) cur = i; });
        if (main.scrollTop + main.clientHeight >= main.scrollHeight - 4) cur = imgs.length - 1;
        n.textContent = cur + 1; thumbs.forEach((b, i) => b.classList.toggle('on', i === cur));
      };
      main.addEventListener('scroll', mark, { passive: true });
      thumbs.forEach((b, i) => b.addEventListener('click', () => main.scrollTo({ top: imgs[i].offsetTop - 32, behavior: reduce ? 'auto' : 'smooth' })));
    }
  }

  document.addEventListener('click', (e) => {
    const item = e.target.closest('[data-project]');
    if (item) openPeek(item.dataset.project, item);
  });
}

// ---------- Contact form: builds a WhatsApp message (no server, nothing stored) ----------
const brief = document.getElementById('brief');
if (brief) {
  const nameEl = brief.querySelector('#f-name'), nameErr = brief.querySelector('#f-name-err');
  brief.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameEl.value.trim();
    if (!name) {
      nameEl.setAttribute('aria-invalid', 'true');
      nameErr.textContent = 'איך לפנות אליכם? כתבו שם, ואפשר גם רק שם פרטי.';
      nameEl.focus();
      return;
    }
    nameEl.removeAttribute('aria-invalid'); nameErr.textContent = '';
    const biz = brief.querySelector('#f-biz').value.trim();
    const needs = [...brief.querySelectorAll('input[name="need"]:checked')].map((c) => c.value);
    const msg = brief.querySelector('#f-msg').value.trim();
    const lines = [`היי אילת, הגעתי מהאתר של Urban Donkey.`, `שמי ${name}.`, ...(biz ? [`העסק שלי: ${biz}`] : [])];
    if (needs.length) lines.push(`אני מחפש/ת: ${needs.join(', ')}.`);
    if (msg) lines.push('', msg);
    const url = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
    // ('noopener' would make window.open return null, so clear the opener by hand)
    const w = window.open(url, '_blank');
    if (w) w.opener = null; else location.href = url;
  });
  nameEl.addEventListener('input', () => { if (nameEl.value.trim()) { nameEl.removeAttribute('aria-invalid'); nameErr.textContent = ''; } });
}

onScroll();
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
