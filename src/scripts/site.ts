// Every page: theme switch, the dock (active section, folding, phone sheet), header depth, reveal on scroll, aurora.
import { byId, doc, emit, hoverOK, html, MOB, on, reduced, state } from './env';
import type { Aurora } from './aurora';

const isHome = !!byId('projets');
if (!isHome) {
  // a project page reached by its URL: the dock shows the gallery (or the games) as the current place
  state.pageOpen = !!byId('page');
  state.pageFam = /\bfam-(\w+)/.exec(byId('page')?.className ?? '')?.[1] ?? null;
}
const SECTIONS = ['apropos', 'parcours', 'projets', 'competences', 'certificats', 'contact'];

/* ---------- theme ---------- */
byId('theme')?.addEventListener('click', () => {
  html.setAttribute('data-theme', html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  emit('theme');
});

/* ---------- dock: active section, and the direct way to the games ---------- */
const rail = byId('rail');
const links = Array.from(doc.querySelectorAll<HTMLAnchorElement>('.rail nav a'));
function markActive() {
  let id = 'apropos';
  let games = false;
  if (isHome && !state.pageOpen) {
    const mid = window.scrollY + Math.min(window.innerHeight, 900) * 0.4;
    for (const s of SECTIONS) {
      const el = byId(s);
      if (el && el.getBoundingClientRect().top + window.scrollY <= mid) id = s;
    }
    if (id === 'projets' && state.mode !== '3d') {
      state.fam = 0;
      for (let i = 0; i < 4; i++) {
        const sec = byId((MOB.matches ? 'mzone-' : 'zone-') + (i + 1));
        if (sec && sec.getBoundingClientRect().top + window.scrollY <= mid) state.fam = i;
      }
    }
    games = state.fam === 2;
  } else if (!state.pageOpen) {
    id = ''; // another page (404): no section is current
  } else {
    // a project page belongs to the gallery, whatever the scroll position behind it
    id = 'projets';
    games = state.pageFam === 'jeux';
  }
  for (const a of links) {
    let active = a.dataset.sec === id;
    if (id === 'projets') active = active && (a.dataset.key === 'jeux') === games;
    a.classList.toggle('on', active);
  }
}
const more = byId('rail-more');
function sheet(open: boolean) {
  rail?.classList.toggle('open', open);
  more?.setAttribute('aria-expanded', open ? 'true' : 'false');
}
more?.addEventListener('click', (e) => {
  e.stopPropagation();
  sheet(!rail?.classList.contains('open'));
});
links.forEach((a) => a.addEventListener('click', () => sheet(false)));
doc.addEventListener('click', (e) => {
  if (rail?.classList.contains('open') && !rail.contains(e.target as Node)) sheet(false);
});
doc.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && rail?.classList.contains('open')) sheet(false);
});
// once the visitor has left the top, the dock folds (language and theme come back on hover)
const tuck = () => rail?.classList.toggle('tuck', window.scrollY > 520 || !isHome);

/* ---------- light 3D depth on the header (mouse parallax) ---------- */
const tilts = Array.from(doc.querySelectorAll<HTMLElement>('[data-tilt]'));
if (tilts.length && !reduced && hoverOK) {
  window.addEventListener(
    'mousemove',
    (e) => {
      if (window.scrollY > 900) return;
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      for (const el of tilts) {
        const amp = Number(el.dataset.tilt);
        el.style.setProperty('--rx', (nx * amp * 2).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (-ny * amp * 1.4).toFixed(2) + 'deg');
      }
    },
    { passive: true },
  );
}

/* ---------- reveal on scroll ---------- */
if (!reduced && 'IntersectionObserver' in window) {
  html.classList.add('anim');
  const io = new IntersectionObserver(
    (es) => {
      for (const en of es)
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  doc.querySelectorAll('.rv').forEach((el) => io.observe(el));
}

/* ---------- aurora (home page): loaded after the first paint, paused whenever nobody can see it ---------- */
const auroraCanvas = byId<HTMLCanvasElement>('aurora');
const auroraWrap = auroraCanvas?.parentElement ?? null;
let aurora: Aurora | null = null;
let auroraOff = false;
function auroraSync() {
  if (!auroraWrap) return;
  auroraWrap.style.opacity = String(1 - Math.min(window.scrollY / 700, 1) * 0.56);
  if (!aurora) return;
  // fixed canvas: paused in the light theme, under a project page, or when the 3D stage covers the window
  const st = byId('stage')?.getBoundingClientRect();
  const covered = state.mode === '3d' && !!st && st.top <= 1 && st.bottom >= window.innerHeight - 1;
  const off = html.getAttribute('data-theme') === 'light' || state.pageOpen || covered;
  if (off !== auroraOff) {
    auroraOff = off;
    if (off) aurora.pause();
    else aurora.resume();
  }
}
if (auroraCanvas) {
  const start = () =>
    import('./aurora').then(({ initAurora }) => {
      aurora = initAurora(auroraCanvas, { quality: MOB.matches ? 'low' : 'medium' });
      auroraOff = false;
      auroraSync();
    });
  // after the load event and an idle moment: the shader never competes with the first render
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
  const later = () => (idle ? idle(start, { timeout: 1200 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') later();
  else window.addEventListener('load', later, { once: true });
}

window.addEventListener(
  'scroll',
  () => {
    markActive();
    auroraSync();
    tuck();
  },
  { passive: true },
);
on((e) => {
  if (e === 'page' || e === 'mode' || e === 'theme') auroraSync();
  if (e === 'room' || e === 'mode' || e === 'page') markActive();
});
tuck();
markActive();
auroraSync();
