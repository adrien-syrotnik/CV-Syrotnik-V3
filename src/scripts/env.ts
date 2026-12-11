// Shared state of the page scripts: media queries, a tiny event bus, helpers.

export const doc = document;
export const html = document.documentElement;

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A phone gets its own layout: no 3D corridor, no constellation, light aurora. */
export const MOB = matchMedia('(max-width: 900px)');
export const hoverOK = matchMedia('(hover: hover)').matches;
const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
/** Card loops play only without reduced motion and without data saving. */
export const LOOPS = !reduced && !conn?.saveData;

export type Mode = 'list' | '3d';
export const state = {
  mode: 'list' as Mode,
  /** family in front of the visitor (0 to 3) */
  fam: 0,
  /** a project page is open over the home page, or this is a project page */
  pageOpen: false,
  pageFam: null as string | null,
};

export type CvEvent = 'page' | 'mode' | 'room' | 'theme';
const listeners = new Set<(e: CvEvent) => void>();
export const on = (fn: (e: CvEvent) => void): void => void listeners.add(fn);
export const emit = (e: CvEvent): void => listeners.forEach((fn) => fn(e));

export function playSafe(v: HTMLVideoElement): void {
  const p = v.play();
  if (p) p.catch(() => {});
}

/** Section of a family in the list: the desktop list and the phone bands have their own. */
export const zoneEl = (i: number): HTMLElement | null => byId((MOB.matches ? 'mzone-' : 'zone-') + (i + 1));

/** A click that should open a new tab or window keeps its default behaviour. */
export const modified = (e: MouseEvent): boolean => e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

/** Slug of a project URL (/projets/<slug>/ or /en/projects/<slug>/), or null. */
export function slugOfPath(path: string): string | null {
  const m = /^\/(?:projets|en\/projects)\/([a-z0-9-]+)\/?$/.exec(path);
  return m ? m[1] : null;
}
