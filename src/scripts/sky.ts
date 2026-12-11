// Skills: a 3D constellation of logos (desktop and phone), the icon grid as the other view (desktop).
// The logos are server-rendered buttons; this script places them, draws the links and shows the details.
import type { SkyData, SkyNodeData } from './types';
import { byId, html, MOB, on, reduced, state } from './env';
import { esc } from '../lib/project-media';

export function initSky(openProject: (slug: string, from: Element) => void): void {
  const sky = byId('sky');
  const cv = byId<HTMLCanvasElement>('sky-lines');
  const info = byId('sk-info');
  const bar = byId('sk-bar');
  const dataEl = byId('sky-data');
  if (!sky || !cv || !info || !bar || !dataEl) return;
  const D = JSON.parse(dataEl.textContent ?? '{}') as SkyData;
  type N = SkyNodeData & { el: HTMLElement; px: number; py: number };
  const nodes: N[] = D.nodes.map((n, i) => ({ ...n, el: sky.querySelector<HTMLElement>('.sn[data-i="' + i + '"]')!, px: 0, py: 0 }));

  let wanted = true;
  let skyOn = false;
  let visible = true;
  // nothing is drawn before the sky comes near the window: no layout read and no style write at page load
  let near = !('IntersectionObserver' in window);
  // until then the logos are hidden: all stacked in the middle, they would cover one another
  sky.classList.toggle('wait', !near);
  let grp = 'all';
  let hoverN: N | null = null;
  let lockN: N | null = null;
  const rot = { a: 0.07, b: -0.03 };
  const aim = { a: 0.07, b: -0.03 };
  let pointerIn = false;
  let raf = 0;

  function infoHTML(): string {
    const n = hoverN ?? lockN;
    if (!n) {
      if (grp === 'all') return '';
      const g = D.groups.find((x) => x.id === grp);
      return g ? '<b>' + esc(g.label) + '</b><span>' + esc(g.members.join(', ')) + '</span>' : '';
    }
    let h = '<b>' + esc(n.label) + '</b><span>' + esc(n.group) + (n.note ? ' · ' + esc(n.note) : '') + '</span>';
    if (n.projects.length) {
      const L = D.labels;
      h += '<span class="who">' + esc(L.usedIn) + ' ' + n.projects.length + ' ' + esc(n.projects.length > 1 ? L.projects : L.project) + (html.lang === 'fr' ? ' :' : ':');
      for (const p of n.projects.slice(0, 6)) h += '<a href="' + esc(p.url) + '" data-open="' + esc(p.slug) + '">' + esc(p.title) + '</a>';
      if (n.projects.length > 6) h += '<span>+' + (n.projects.length - 6) + '</span>';
      h += '</span>';
    }
    return h;
  }
  function refresh() {
    info!.innerHTML = infoHTML();
    sky!.classList.toggle('has-hl', grp !== 'all' || !!lockN);
    for (const n of nodes) {
      n.el.classList.toggle('hl', grp !== 'all' && n.g === grp);
      n.el.classList.toggle('on', n === lockN);
    }
    bar!.querySelectorAll<HTMLElement>('[data-g]').forEach((b) => b.classList.toggle('on', b.dataset.g === grp));
    draw();
  }

  // projection by hand, so the lines of the canvas follow the logos exactly
  function draw() {
    if (!skyOn || !near) return;
    sky!.classList.remove('wait');
    const w = sky!.clientWidth;
    const h = sky!.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cv!.width !== Math.round(w * dpr) || cv!.height !== Math.round(h * dpr)) {
      cv!.width = Math.round(w * dpr);
      cv!.height = Math.round(h * dpr);
    }
    // a narrow screen gets the same sky turned a quarter: the wide layout becomes a tall one
    const port = w < 760;
    const sx = port ? (w / 2 - 54) / 265 : Math.min(1.1, (w - 170) / 1180);
    const sy = port ? (h / 2 - 64) / 545 : 1;
    // on a phone the logos keep a size a finger can hit: no extra shrink (the CSS sets their size)
    const zoom = port ? 1 : Math.max(0.8, Math.min(1, sx));
    const ca = Math.cos(rot.a), sa = Math.sin(rot.a), cb = Math.cos(rot.b), sb = Math.sin(rot.b), P = 1300;
    for (const n of nodes) {
      // n.x and n.y: place of the logo when the sky is at rest; the depth only shows when it turns
      const Z = n.z * (port ? 150 : 210);
      const s0 = P / (P - Z);
      const X = (port ? n.y * sx : n.x * sx) / s0;
      const Y = (port ? n.x * sy : n.y) / s0;
      const x1 = X * ca + Z * sa, z1 = -X * sa + Z * ca, y1 = Y * cb - z1 * sb, z2 = Y * sb + z1 * cb, s = P / (P - z2);
      n.px = x1 * s;
      n.py = y1 * s - 14;
      n.el.style.transform = 'translate(' + n.px.toFixed(1) + 'px,' + n.py.toFixed(1) + 'px) scale(' + (s * zoom).toFixed(3) + ')';
      n.el.style.zIndex = String(Math.round(600 + z2));
      n.el.style.opacity = n.main ? '1' : Math.max(0.45, Math.min(1, 0.78 + z2 / 620)).toFixed(2);
    }
    const c = cv!.getContext('2d');
    if (!c) return;
    const cx = w / 2, cy = h / 2;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const light = html.getAttribute('data-theme') === 'light';
    const focus = hoverN ?? lockN;
    for (const e of D.edges) {
      const a = nodes[e[0]], b = nodes[e[1]], cross = !!e[2];
      const hot = cross ? false : (grp !== 'all' && a.g === grp) || (!!focus && a.g === focus.g);
      c.beginPath();
      c.moveTo(cx + a.px, cy + a.py);
      c.lineTo(cx + b.px, cy + b.py);
      c.setLineDash(cross ? [3, 7] : []);
      c.lineWidth = hot ? 1.6 : 1;
      c.strokeStyle = cross
        ? light ? 'rgba(163,130,60,.4)' : 'rgba(197,168,106,.3)'
        : hot ? (light ? 'rgba(13,148,136,.9)' : 'rgba(94,234,212,.85)') : light ? 'rgba(13,148,136,.28)' : 'rgba(94,234,212,.2)';
      c.stroke();
    }
  }
  function frame(now: number) {
    raf = 0;
    if (!skyOn || !visible || state.pageOpen) return;
    if (!pointerIn) {
      aim.a = Math.sin(now * 0.00022) * 0.15;
      aim.b = Math.cos(now * 0.00017) * 0.05;
    }
    const da = aim.a - rot.a, db = aim.b - rot.b;
    if (Math.abs(da) + Math.abs(db) > 0.0004) {
      rot.a += da * 0.06;
      rot.b += db * 0.06;
      draw();
    }
    raf = requestAnimationFrame(frame);
  }
  const kick = () => {
    if (!raf && skyOn && visible && !reduced) raf = requestAnimationFrame(frame);
  };
  function sync() {
    html.classList.add('sky-ok');
    // the phone keeps the constellation too (the grid is a desktop option)
    skyOn = wanted || MOB.matches;
    html.classList.toggle('sky-on', skyOn);
    const b = byId('sk-mode');
    if (b) b.innerHTML = skyOn ? D.labels.grid : D.labels.sky;
    draw();
    kick();
  }

  for (const n of nodes) {
    // hover only for a real mouse: a tap on a touch screen locks the logo instead (click)
    n.el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hoverN = n;
      refresh();
    });
    n.el.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'mouse' || hoverN !== n) return;
      hoverN = null;
      refresh();
    });
    n.el.addEventListener('focus', () => {
      if (!n.el.matches(':focus-visible')) return;
      hoverN = n;
      refresh();
    });
    n.el.addEventListener('blur', () => {
      if (hoverN !== n) return;
      hoverN = null;
      refresh();
    });
    n.el.addEventListener('click', () => {
      lockN = lockN === n ? null : n;
      refresh();
    });
  }
  sky.addEventListener('mousemove', (e) => {
    pointerIn = true;
    if (hoverN) return; // the sky holds still while a logo is under the pointer
    const r = sky.getBoundingClientRect();
    aim.a = ((e.clientX - r.left) / r.width - 0.5) * 0.44;
    aim.b = -((e.clientY - r.top) / r.height - 0.5) * 0.2;
  });
  sky.addEventListener('mouseleave', () => {
    pointerIn = false;
  });
  // touch: a sideways drag turns the sky (a vertical one still scrolls the page)
  let touch: { x: number; a: number } | null = null;
  sky.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') touch = { x: e.clientX, a: aim.a };
  });
  sky.addEventListener('pointermove', (e) => {
    if (!touch || e.pointerType === 'mouse') return;
    const dx = e.clientX - touch.x;
    if (Math.abs(dx) < 6) return;
    pointerIn = true;
    aim.a = Math.max(-0.6, Math.min(0.6, touch.a + (dx / sky.clientWidth) * 1.1));
    aim.b = 0;
    kick();
  });
  const touchEnd = () => {
    if (!touch) return;
    touch = null;
    setTimeout(() => {
      pointerIn = false;
      kick();
    }, 1600);
  };
  sky.addEventListener('pointerup', touchEnd);
  sky.addEventListener('pointercancel', touchEnd);
  bar.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.id === 'sk-mode') {
      wanted = !skyOn;
      sync();
      return;
    }
    grp = b.dataset.g ?? 'all';
    lockN = null;
    refresh();
  });
  info.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-open]');
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openProject(a.dataset.open!, a);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      kick();
    }).observe(sky);
    const nearIO = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        nearIO.disconnect();
        near = true;
        draw();
      },
      { rootMargin: '100% 0px' },
    );
    nearIO.observe(sky);
  }
  window.addEventListener('resize', sync);
  on((e) => {
    if (e === 'theme') draw();
    if (e === 'page') kick();
  });
  refresh();
  sync();
}
