// Media of a project page: the stage (image, video, playable demo) and its foot (thumbnails, controls).
// The same functions render the first state on the server and every change in the browser,
// so both always produce the same markup.
import { UI } from './ui-icons';

export type MediaTab = 'media' | 'play';

export interface MediaShot {
  img: string;
  vid?: string;
  poster?: string;
  th: string;
  alt: string;
  portrait: boolean;
}

export interface MediaData {
  title: string;
  fit: 'cover' | 'contain';
  bg: string;
  fake: boolean;
  hasVideo: boolean;
  lang: 'fr' | 'en';
  play?: { kind: 'unity' | 'minesweeper' | 'tanks'; src: string; keysHtml: string };
  shots: MediaShot[];
  labels: { prev: string; next: string; clickPlay: string; full: string; stop: string; fake: string };
}

export interface MediaState {
  tab: MediaTab;
  playing: boolean;
  shot: number;
}

export const esc = (s: string): string =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The real footage first; the playable demo next to it (first when there is no video). */
export function tabsOf(d: MediaData): MediaTab[] {
  if (!d.play) return ['media'];
  return d.hasVideo ? ['media', 'play'] : ['play', 'media'];
}

export function initialState(d: MediaData, act?: string | null): MediaState {
  const tabs = tabsOf(d);
  const tab: MediaTab = act === 'play' && tabs.includes('play') ? 'play' : act === 'video' ? 'media' : tabs[0];
  return { tab, playing: act === 'play' && tab === 'play', shot: 0 };
}

export function stageClass(d: MediaData, s: MediaState): string {
  const c = d.shots[s.shot];
  return 'm-stage' + (s.tab === 'media' && (d.fit === 'contain' || c.portrait) ? ' contain' : '');
}

export const stageBg = (d: MediaData, s: MediaState): string => (s.tab === 'media' && !d.shots[s.shot].vid ? d.bg : '');

function demoSrc(d: MediaData): string {
  if (!d.play) return '';
  return d.play.kind === 'tanks' ? d.play.src + '?lang=' + d.lang : d.play.src;
}

export function stageHtml(d: MediaData, s: MediaState): string {
  if (s.tab === 'play' && d.play) {
    if (s.playing) {
      // the tanks demo is a page of this site with no need of its origin: it runs in a stricter sandbox
      const sandbox = d.play.kind === 'tanks' ? 'allow-scripts' : 'allow-scripts allow-same-origin';
      return '<iframe class="demo" title="' + esc(d.title) + '" sandbox="' + sandbox + '" src="' + esc(demoSrc(d)) + '"></iframe>';
    }
    return '<img class="m-blur" src="' + esc(d.shots[0].img) + '" alt="">' +
      '<button class="m-poster" type="button" data-start="play"><span><span class="big">' + UI.play + '</span><b>' + esc(d.labels.clickPlay) + '</b></span></button>';
  }
  const c = d.shots[s.shot];
  let h = c.vid
    ? '<video class="vid" src="' + esc(c.vid) + '"' + (c.poster ? ' poster="' + esc(c.poster) + '"' : '') + ' autoplay muted loop playsinline controls preload="metadata" aria-label="' + esc(c.alt) + '"></video>'
    : '<img src="' + esc(c.img) + '" alt="' + esc(c.alt) + '">';
  if (d.fake) h += '<span class="m-note">' + esc(d.labels.fake) + '</span>';
  if (d.shots.length > 1)
    h += '<button class="m-arrow l" type="button" data-shot="-1" aria-label="' + esc(d.labels.prev) + '">' + UI.chevronLeft + '</button>' +
      '<button class="m-arrow r" type="button" data-shot="1" aria-label="' + esc(d.labels.next) + '">' + UI.chevronRight + '</button>';
  return h;
}

export function footHtml(d: MediaData, s: MediaState): string {
  if (s.tab === 'play') {
    if (!s.playing || !d.play) return '';
    return '<span>' + d.play.keysHtml + '</span><span class="acts"><button class="bt" type="button" data-full>' + UI.maximize + esc(d.labels.full) +
      '</button><button class="bt" type="button" data-stop>' + UI.stop + esc(d.labels.stop) + '</button></span>';
  }
  if (d.shots.length < 2) return '';
  return '<span class="thumbs">' + d.shots.map((g, i) =>
    '<button type="button" data-goto="' + i + '" class="' + (i === s.shot ? 'on' : '') + (g.vid ? ' v' : '') + '" aria-label="' + esc(g.alt) + '"><img src="' + esc(g.th) + '" alt="" loading="lazy">' + (g.vid ? UI.play : '') + '</button>',
  ).join('') + '</span><span>' + (s.shot + 1) + ' / ' + d.shots.length + '</span>';
}
