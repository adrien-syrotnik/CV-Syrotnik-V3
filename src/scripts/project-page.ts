// Behaviour of a project page: media tabs (video / play), images and videos one by one, the playable demo,
// full screen, swipe on a phone. Works on the real page and inside the overlay of the home page.
import { footHtml, initialState, stageBg, stageClass, stageHtml, type MediaData } from '../lib/project-media';
import { MOB, playSafe, reduced } from './env';

export interface ProjectPageController {
  destroy(): void;
}

export function initProjectPage(root: HTMLElement, opts: { act?: string | null; scrollRoot?: HTMLElement | null } = {}): ProjectPageController | null {
  const dataEl = root.querySelector('.m-data');
  const stage = root.querySelector<HTMLElement>('.m-stage');
  const foot = root.querySelector<HTMLElement>('.m-foot');
  if (!dataEl || !stage || !foot) return null;
  const d = JSON.parse(dataEl.textContent ?? '{}') as MediaData;
  const s = initialState(d, opts.act);

  // the video of the page pauses out of sight on a phone, and starts again when it comes back
  const vIO =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (es) => {
            for (const en of es) {
              const v = en.target as HTMLVideoElement;
              if (!en.isIntersecting) {
                if (!v.paused) {
                  v.dataset.wait = '';
                  v.pause();
                }
              } else if ('wait' in v.dataset) {
                delete v.dataset.wait;
                playSafe(v);
              }
            }
          },
          { root: opts.scrollRoot ?? null, threshold: 0.25 },
        )
      : null;

  function watchVideo() {
    vIO?.disconnect();
    const v = stage!.querySelector('video');
    if (v && MOB.matches) vIO?.observe(v);
  }

  function render() {
    stage!.className = stageClass(d, s);
    stage!.style.background = stageBg(d, s);
    stage!.innerHTML = stageHtml(d, s);
    foot!.innerHTML = footHtml(d, s);
    root.querySelectorAll<HTMLElement>('.m-tabs button').forEach((b) => {
      const isOn = b.dataset.tab === s.tab;
      b.classList.toggle('on', isOn);
      b.setAttribute('aria-selected', isOn ? 'true' : 'false');
    });
    const f = stage!.querySelector('iframe');
    if (f) f.addEventListener('load', () => f.focus());
    watchVideo();
  }

  function onClick(e: MouseEvent) {
    const t = e.target as Element;
    let b = t.closest<HTMLElement>('[data-tab]');
    if (b) {
      s.tab = b.dataset.tab === 'play' ? 'play' : 'media';
      s.playing = b.hasAttribute('data-go');
      render();
      if (s.playing) stage!.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
      return;
    }
    if (t.closest('[data-start]')) {
      s.playing = true;
      return render();
    }
    if (t.closest('[data-stop]')) {
      s.playing = false;
      return render();
    }
    if (t.closest('[data-full]')) {
      stage!.requestFullscreen?.();
      stage!.querySelector('iframe')?.focus();
      return;
    }
    b = t.closest<HTMLElement>('[data-shot]');
    if (b) {
      const n = d.shots.length;
      s.shot = (s.shot + Number(b.dataset.shot) + n) % n;
      return render();
    }
    b = t.closest<HTMLElement>('[data-goto]');
    if (b) {
      s.shot = Number(b.dataset.goto);
      return render();
    }
  }
  root.addEventListener('click', onClick);

  // the playable demo runs in a sandboxed frame: it asks to be stopped with a message
  function onMessage(e: MessageEvent) {
    if (e.data === 'demo-quit' && s.playing) {
      s.playing = false;
      render();
    }
  }
  window.addEventListener('message', onMessage);

  // a swipe on the media shows the next or previous image
  let sw: { x: number; y: number } | null = null;
  function onTouchStart(e: TouchEvent) {
    sw = MOB.matches && e.touches.length === 1 && (e.target as Element).closest('.m-stage') ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }
  function onTouchEnd(e: TouchEvent) {
    if (!sw) return;
    const tt = e.changedTouches[0];
    const dx = tt.clientX - sw.x;
    const dy = tt.clientY - sw.y;
    sw = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    stage!.querySelector<HTMLElement>('.m-arrow.' + (dx < 0 ? 'r' : 'l'))?.click();
  }
  root.addEventListener('touchstart', onTouchStart, { passive: true });
  root.addEventListener('touchend', onTouchEnd, { passive: true });

  // the server rendered the default state; another starting point (play, video) needs a new render
  if (opts.act) render();
  else watchVideo();

  return {
    destroy() {
      root.removeEventListener('click', onClick);
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('message', onMessage);
      vIO?.disconnect();
      stage.querySelectorAll('iframe,video').forEach((m) => m.remove());
      if (document.fullscreenElement) void document.exitFullscreen();
    },
  };
}
