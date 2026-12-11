// Home page: intro cards, the list (desktop) and the bands (phone), card loops, project overlay,
// skills, and the 3D corridor, loaded only above 900 px with WebGL (three.js is never downloaded by a phone).
import type { CorridorData } from './types';
import { byId, doc, hoverOK, LOOPS, MOB, modified, on, playSafe, reduced, state, zoneEl } from './env';
import { createOverlay } from './overlay';
import { initSky } from './sky';
import type { Corridor } from './corridor';

const data = JSON.parse(byId('cv-data')?.textContent ?? '{}') as CorridorData;
const plist = byId('plist')!;
let corridor: Corridor | null = null;

/* ---------- card loops: lazy, one at a time ---------- */
let loopV: HTMLVideoElement | null = null;
let loopHost: Element | null = null;
function loopStop() {
  if (!loopV) return;
  const v = loopV;
  loopV = null;
  v.classList.remove('on');
  v.pause();
  v.removeAttribute('src');
  v.load();
}
function loopStart(v: HTMLVideoElement) {
  if (loopV === v) return;
  loopStop();
  loopV = v;
  v.src = v.dataset.src ?? '';
  v.onplaying = () => {
    if (loopV === v) v.classList.add('on');
  };
  playSafe(v);
}
// desktop: the loop of the card under the pointer
if (LOOPS && hoverOK) {
  doc.addEventListener('mouseover', (e) => {
    const host = (e.target as Element).closest?.('[data-loop-host]') ?? null;
    if (host === loopHost) return;
    loopHost = host;
    const v = host && !state.pageOpen ? host.querySelector<HTMLVideoElement>('video[data-src]') : null;
    if (v) loopStart(v);
    else loopStop();
  });
}

/* ---------- families ---------- */
function goRoom(i: number, instant = false) {
  if (state.mode === '3d' && corridor) return corridor.goRoom(i, instant);
  zoneEl(i)?.scrollIntoView({ behavior: reduced || instant ? 'instant' : 'smooth', block: 'start' });
}

/* ---------- project pages over the gallery ---------- */
const overlay = createOverlay({
  data,
  rectOf(slug) {
    if (state.mode === '3d' && corridor) return corridor.rectOf(slug);
    const el = plist.querySelector<HTMLElement>((MOB.matches ? '.plist-mob' : '.plist-desk') + ' .pc[data-slug="' + slug + '"]');
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    return el.getBoundingClientRect();
  },
  onOpen: loopStop,
});
const openProject = (slug: string, from: Element | null, act?: string | null) => void overlay.open(slug, { from, act });
plist.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a.pc');
  if (!a || modified(e)) return;
  e.preventDefault();
  openProject(a.dataset.slug!, a);
});
// the page of a card is fetched as soon as the pointer or the finger is on it
doc.addEventListener('pointerover', (e) => {
  const el = (e.target as Element).closest?.<HTMLElement>('[data-slug]');
  if (el?.dataset.slug) overlay.prefetch(el.dataset.slug);
});

/* ---------- intro: one card per family, its loop plays while it is seen ---------- */
const piGrid = byId('pi-grid');
piGrid?.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-zone]');
  if (!a) return;
  e.preventDefault();
  overlay.close({ quick: true });
  goRoom(Number(a.dataset.zone));
});
if (piGrid && LOOPS && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (es) => {
      for (const en of es) {
        const v = en.target.querySelector<HTMLVideoElement>('video[data-src]');
        if (!v) continue;
        if (en.isIntersecting && !state.pageOpen) {
          if (!v.getAttribute('src')) {
            v.src = v.dataset.src!;
            v.onplaying = () => v.classList.add('on');
          }
          playSafe(v);
        } else if (!v.paused) v.pause();
      }
    },
    { threshold: 0.5 },
  );
  piGrid.querySelectorAll('.pi').forEach((c) => io.observe(c));
}

/* ---------- phone: family tabs, bands of cards to swipe, one loop at a time (the card nearest the middle) ---------- */
plist.querySelectorAll<HTMLElement>('.mrow').forEach((row) => {
  const b = row.parentElement?.querySelector('.mcount b');
  row.addEventListener(
    'scroll',
    () => {
      const c = row.firstElementChild as HTMLElement | null;
      if (!c || !b) return;
      const n = row.children.length;
      let i = Math.round(row.scrollLeft / (c.offsetWidth + 12));
      if (row.scrollLeft + row.clientWidth >= row.scrollWidth - 4) i = n - 1;
      b.textContent = String(Math.min(n, i + 1));
    },
    { passive: true },
  );
});
plist.querySelector('.mtabs')?.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLElement>('[data-zone]');
  if (!a) return;
  e.preventDefault();
  goRoom(Number(a.dataset.zone));
});
const seen = new Map<Element, number>();
function mPick() {
  if (!MOB.matches || state.pageOpen) return;
  let best: Element | null = null;
  let bd = 1e9;
  const mid = window.innerHeight / 2;
  seen.forEach((ratio, el) => {
    if (ratio < 0.7) return;
    const r = el.getBoundingClientRect();
    const dd = Math.abs(r.top + r.height / 2 - mid);
    if (dd < bd) {
      bd = dd;
      best = el;
    }
  });
  const v = best ? (best as Element).querySelector<HTMLVideoElement>('video[data-src]') : null;
  if (v) loopStart(v);
  else if (MOB.matches) loopStop();
}
if (LOOPS && 'IntersectionObserver' in window) {
  const mIO = new IntersectionObserver(
    (es) => {
      for (const en of es) seen.set(en.target, en.isIntersecting ? en.intersectionRatio : 0);
      mPick();
    },
    { threshold: [0, 0.7, 1] },
  );
  plist.querySelectorAll('.mc').forEach((c) => {
    if (c.querySelector('video')) mIO.observe(c);
  });
}
const mTabs = () => {
  if (!MOB.matches) return;
  plist.querySelectorAll<HTMLElement>('.mtabs a').forEach((b) => b.classList.toggle('on', Number(b.dataset.zone) === state.fam));
};
window.addEventListener('scroll', mTabs, { passive: true });
MOB.addEventListener('change', () => {
  loopStop();
  void boot();
});
on((e) => {
  if (e === 'page' && !state.pageOpen) setTimeout(mPick, 700);
});

/* ---------- dock: the games link goes to the games room ---------- */
doc.querySelectorAll<HTMLAnchorElement>('.rail nav a').forEach((a) => {
  a.addEventListener('click', (e) => {
    // a section link leaves an open project page first
    overlay.close({ quick: true });
    if (a.dataset.room === undefined) return;
    e.preventDefault();
    goRoom(Number(a.dataset.room));
  });
});

/* ---------- skills ---------- */
initSky((slug, from) => openProject(slug, from));

/* ---------- the corridor (desktop) ---------- */
function webglOK() {
  try {
    const c = doc.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
/** The corridor cards, rendered by the server in their own file (/c3/<locale>/), put in the page once. */
async function cardsTemplate(): Promise<void> {
  const host = byId('projets');
  if (byId('c3-tpl') || !host?.dataset.c3) return;
  const res = await fetch(host.dataset.c3);
  if (!res.ok) return;
  const tpl = new DOMParser().parseFromString(await res.text(), 'text/html').getElementById('c3-tpl');
  if (tpl) host.append(doc.importNode(tpl, true));
}
let booting = false;
async function boot() {
  if (corridor || booting || MOB.matches || !webglOK()) return;
  booting = true;
  try {
    // the script and the cards come in parallel; without the cards the list stays (initCorridor returns null)
    const [{ initCorridor }] = await Promise.all([import('./corridor'), cardsTemplate().catch(() => {})]);
    corridor = initCorridor({ data, openProject });
  } finally {
    booting = false;
  }
  zoneFromHash(true);
}
// #zone-3: the page opens in front of a family (link "Back to the gallery" of a project page)
function zoneFromHash(instant: boolean) {
  const m = /^#m?zone-([1-4])$/.exec(location.hash);
  if (m) goRoom(Number(m[1]) - 1, instant);
}
void boot();
if (MOB.matches) zoneFromHash(true);
mTabs();
