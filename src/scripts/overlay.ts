// Project pages opened from the home page: the real page (/projets/<slug>/) is fetched and shown full screen
// over the gallery, growing out of the card that was clicked. The address bar shows the real URL; Back closes it.
// The fetched HTML is this site's own static output (same origin, built from the typed content).
import type { CorridorData } from './types';
import { byId, doc, emit, html, modified, reduced, slugOfPath, state } from './env';
import { initProjectPage, type ProjectPageController } from './project-page';

export interface Overlay {
  open(slug: string, o?: { from?: Element | null; act?: string | null; pop?: boolean; instant?: boolean }): Promise<void>;
  close(o?: { pop?: boolean; quick?: boolean }): void;
  prefetch(slug: string): void;
  readonly current: string | null;
}

interface Opts {
  data: CorridorData;
  /** On-screen rectangle of the card of a project, to shrink the page back into it */
  rectOf(slug: string): DOMRect | null;
  onOpen?(): void;
}

export function createOverlay({ data, rectOf, onOpen }: Opts): Overlay {
  const page = byId('page')!;
  const pageIn = byId('page-in')!;
  const meta = new Map(data.projects.map((p) => [p.slug, p]));
  const cache = new Map<string, Promise<Document>>();
  const homeTitle = doc.title;
  const homePath = location.pathname;
  let current: string | null = null;
  let ctrl: ProjectPageController | null = null;
  let lastFocus: HTMLElement | null = null;
  let closeTimer = 0;
  let seq = 0;

  function load(url: string): Promise<Document> {
    let p = cache.get(url);
    if (!p) {
      p = fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.text();
        })
        .then((t) => new DOMParser().parseFromString(t, 'text/html'));
      p.catch(() => cache.delete(url));
      cache.set(url, p);
    }
    return p;
  }

  const insetOf = (r: DOMRect) => {
    const b = page.getBoundingClientRect();
    const m = Math.max;
    return 'inset(' + [m(0, r.top - b.top), m(0, b.right - r.right), m(0, b.bottom - r.bottom), m(0, r.left - b.left)].map((v) => v.toFixed(1) + 'px').join(' ') + ' round 16px)';
  };
  const usable = (r: DOMRect | null): r is DOMRect =>
    !!r && r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;

  function fill(src: Document, fam: string, act?: string | null) {
    ctrl?.destroy();
    page.className = page.className.replace(/\bfam-\w+/g, '').trim() + ' fam-' + fam;
    pageIn.innerHTML = src.getElementById('page-in')?.innerHTML ?? '';
    ctrl = initProjectPage(pageIn, { act, scrollRoot: page });
    doc.title = src.title;
  }

  async function open(slug: string, o: { from?: Element | null; act?: string | null; pop?: boolean; instant?: boolean } = {}) {
    const p = meta.get(slug);
    if (!p) return;
    const token = ++seq;
    const rect = !o.instant && !reduced && o.from ? o.from.getBoundingClientRect() : null;
    let src: Document;
    try {
      src = await load(p.url);
    } catch {
      location.href = p.url; // offline or an error: the real page still works
      return;
    }
    if (token !== seq) return;
    const was = current;
    clearTimeout(closeTimer);
    if (!was) lastFocus = doc.activeElement as HTMLElement | null;
    current = slug;
    state.pageOpen = true;
    state.pageFam = p.fam;
    if (was) {
      // from one project to another: short cross-fade, the page stays open
      page.classList.add('swap');
      setTimeout(() => {
        if (current !== slug) return;
        fill(src, p.fam, o.act);
        page.scrollTop = 0;
        page.classList.remove('swap');
      }, o.instant ? 0 : 150);
    } else {
      fill(src, p.fam, o.act);
      page.scrollTop = 0;
      doc.body.style.overflow = 'hidden';
      page.classList.remove('anim');
      if (usable(rect)) {
        // the page grows out of the card that was clicked
        page.style.clipPath = insetOf(rect);
        page.classList.add('open', 'pre');
        void page.offsetWidth;
        page.classList.add('anim');
        page.style.clipPath = 'inset(0px 0px 0px 0px round 0px)';
        page.classList.remove('pre');
      } else {
        page.style.clipPath = '';
        page.classList.add('open');
      }
      page.setAttribute('aria-hidden', 'false');
    }
    if (!o.pop) {
      if (was || history.state?.cvProject) history.replaceState({ cvProject: slug }, '', p.url);
      else history.pushState({ cvProject: slug }, '', p.url);
    }
    html.classList.add('pg-open');
    if (!o.instant) setTimeout(() => current && page.querySelector<HTMLElement>('[data-close]')?.focus({ preventScroll: true }), 60);
    emit('page');
    onOpen?.();
  }

  function close(o: { pop?: boolean; quick?: boolean } = {}) {
    if (!current) return;
    const slug = current;
    seq++;
    current = null;
    state.pageOpen = false;
    state.pageFam = null;
    ctrl?.destroy();
    ctrl = null;
    doc.body.style.overflow = '';
    doc.title = homeTitle;
    page.setAttribute('aria-hidden', 'true');
    html.classList.remove('pg-open');
    emit('page');
    // back to the card: in 3D the gallery brings it in front of the camera first
    const r = reduced || o.quick ? null : rectOf(slug);
    const done = () => {
      if (current) return;
      page.classList.remove('open', 'anim', 'pre');
      page.style.clipPath = '';
      pageIn.innerHTML = '';
    };
    if (usable(r)) {
      page.classList.add('anim', 'pre');
      page.style.clipPath = insetOf(r);
      closeTimer = window.setTimeout(done, 640);
    } else done();
    if (!o.pop) {
      if (history.state?.cvProject && !o.quick) history.back();
      else history.replaceState(null, '', homePath + location.hash);
    }
    lastFocus?.focus({ preventScroll: true });
  }

  page.addEventListener('click', (e) => {
    const t = e.target as Element;
    const a = t.closest<HTMLAnchorElement>('a[data-close], a[data-step], a[data-open]');
    if (!a || modified(e)) return;
    e.preventDefault();
    if (a.hasAttribute('data-close')) return close();
    const slug = slugOfPath(new URL(a.href).pathname);
    if (slug) void open(slug);
  });
  doc.addEventListener('keydown', (e) => {
    if (current && e.key === 'Escape' && !doc.fullscreenElement) close();
  });
  window.addEventListener('popstate', () => {
    const slug = slugOfPath(location.pathname);
    if (slug && meta.has(slug)) void open(slug, { pop: true, instant: true });
    else if (current) close({ pop: true });
  });

  return {
    open,
    close,
    prefetch(slug) {
      const p = meta.get(slug);
      if (p) load(p.url).catch(() => {});
    },
    get current() {
      return current;
    },
  };
}
