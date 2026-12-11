// One corridor, four rooms (desktop only, loaded on demand). The cards, the gates and the year signs are real
// HTML (CSS3DRenderer), so the text stays sharp and clickable; the floor, the rails and the particles are WebGL,
// drawn with the same camera. Page scroll moves the camera along the corridor.
import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import type { CorridorData, CorridorProject } from './types';
import { byId, doc, emit, html, MOB, reduced, state } from './env';

export interface Corridor {
  goRoom(i: number, instant?: boolean): void;
  /** Rectangle of a card on screen; the camera goes to the card first when it is out of sight */
  rectOf(slug: string): DOMRect | null;
}

interface Ctx {
  data: CorridorData;
  openProject(slug: string, from: Element | null, act?: string | null): void;
}

const X = 332, LEAD = 880, FLOOR = -255, PXZ = 0.36, GATE = 560, YEAR_GAP = 150, ROOM_GAP = 330;
// a card closer than FRONT swings out and fades; VIEW: camera distance of the card in front after a jump
const FRONT = 540, VIEW = 700;
const COLOR: Record<string, number> = { clients: 0x2dd4bf, soft: 0xe2b968, jeux: 0xba8cff, autres: 0x93b8de };
interface Place { x: number; y: number; tilt: number; roll: number; scale: number; bob?: number }
// each room places its cards in its own way
const ROOM: Record<string, { dz: number; place: (k: number) => Place }> = {
  clients: { dz: 290, place: (k) => ({ x: X, y: [-34, 34, 40, -40][k % 4], tilt: 0.3, roll: 0, scale: 1 }) },
  soft: { dz: 290, place: (k) => ({ x: 322, y: [14, -22, -10, 26][k % 4], tilt: 0.2, roll: 0, scale: 1, bob: 1 }) },
  jeux: { dz: 290, place: (k) => ({ x: 340, y: [-46, 44, 50, -42][k % 4], tilt: 0.36, roll: (k % 2 ? -1 : 1) * 0.05, scale: 1 }) },
  autres: { dz: 205, place: (k) => ({ x: 296, y: Math.floor(k / 2) % 2 ? -100 : 150, tilt: 0.28, roll: 0, scale: 0.74 }) },
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
// a narrow window keeps the corridor, lighter: one card at a time in front, fewer cards in sight
const narrow = () => window.innerWidth < 760;
const DPR = window.devicePixelRatio || 1;
// sharpness: a card near the camera is laid out larger and scaled down in 3D, so the browser rasterises it
// with enough pixels; levels are capped so a card never rasterises above 3x.
const ZOOMS = [1, 1.5, 2].filter((z) => z === 1 || z * DPR <= 3.01);

interface Card {
  p: CorridorProject;
  el: HTMLElement;
  obj: CSS3DObject;
  z: number; f: number; o: number; zoom: number; big: boolean | null; sc: number;
  side: number; k: number; x0: number; y0: number; tilt: number; roll: number; bob: number; room: number; h: number;
}
interface Mark { obj: CSS3DObject; el: HTMLElement; year: number; z: number; zCard: number; room: number; btn?: HTMLElement }
interface Room {
  fi: number; F: CorridorData['fams'][number]; zGate: number; marks: Mark[]; cards: Card[];
  zFirst: number; zLast: number; zEnd: number; seg?: HTMLElement; x0: number; w: number;
}

export function initCorridor({ data, openProject }: Ctx): Corridor | null {
  const view = byId('g-view'), stage = byId('stage'), runway = byId('runway'), mm = byId('mm');
  const whereEl = byId('where'), modeBtn = byId('mode'), modeLabel = byId('mode-label');
  const tpl = byId<HTMLTemplateElement>('c3-tpl');
  if (!view || !stage || !runway || !mm || !whereEl || !modeBtn || !modeLabel || !tpl) return null;
  const inFam = (id: string) => data.projects.filter((p) => p.fam === id);

  const camera = new THREE.PerspectiveCamera(50, 1, 10, 7000);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x08101f, 600, 3300);
  const gl = new THREE.WebGLRenderer({ antialias: !narrow() || DPR < 2, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(DPR, narrow() ? 1.5 : 2));
  gl.setClearColor(0x000000, 0);
  const css = new CSS3DRenderer();
  view.appendChild(gl.domElement);
  view.appendChild(css.domElement);
  css.domElement.addEventListener('scroll', () => {
    css.domElement.scrollTop = 0;
    css.domElement.scrollLeft = 0;
  });

  // one HTML card per project, cloned once from the server-rendered template
  const cards = new Map<string, Card>();
  for (const p of data.projects) {
    const src = tpl.content.querySelector('.c3[data-slug="' + p.slug + '"]');
    if (!src) continue;
    const el = doc.importNode(src, true) as HTMLElement;
    const obj = new CSS3DObject(el);
    obj.visible = false;
    scene.add(obj);
    const c: Card = { p, el, obj, z: 0, f: -1, o: -1, zoom: 1, big: false, sc: 1, side: 1, k: 0, x0: 0, y0: 0, tilt: 0, roll: 0, bob: 0, room: 0, h: 0 };
    cards.set(p.slug, c);
  }
  // image of a card: 640 px while it is far, the full one (1280 px) once it comes near; the swap waits for the decode
  function setRes(c: Card, big: boolean) {
    if (c.big === big || !c.p.imgSm) return;
    c.big = big;
    const want = big ? c.p.img : c.p.imgSm;
    const apply = () => {
      if (c.big !== big) return;
      c.el.querySelectorAll('img').forEach((im) => {
        if (im.getAttribute('src') !== want) im.setAttribute('src', want);
      });
      c.el.querySelectorAll('video[poster]').forEach((v) => v.setAttribute('poster', want));
    };
    if (!big) return apply();
    const pre = new Image();
    pre.src = want;
    pre.decode().then(apply, apply);
  }
  function setZoom(c: Card, z: number) {
    if (c.zoom === z) return;
    c.zoom = z;
    c.el.classList.toggle('hd', z > 1);
    c.el.style.setProperty('--z', String(z));
    c.obj.scale.setScalar(c.sc / z);
  }
  // one luminous gate per family
  const gates = data.fams.map((F) => {
    const el = doc.createElement('div');
    el.className = 'portal fam-' + F.id;
    const sign = doc.createElement('div');
    sign.className = 'sign';
    const small = doc.createElement('small');
    small.textContent = F.n;
    const b = doc.createElement('b');
    b.textContent = F.title;
    sign.append(small, b);
    el.append(sign);
    const obj = new CSS3DObject(el);
    obj.visible = false;
    scene.add(obj);
    return { F, el, obj, z: 0 };
  });

  // soft round sprite for the particles (drawn here, so no image file is needed)
  const dot = doc.createElement('canvas');
  dot.width = dot.height = 64;
  const dc = dot.getContext('2d')!;
  const grad = dc.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.55)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  dc.fillStyle = grad;
  dc.fillRect(0, 0, 64, 64);
  const dotTex = new THREE.CanvasTexture(dot);

  let items: Card[] = [], rooms: Room[] = [], marks: Mark[] = [], decor: THREE.Group | null = null, solids: THREE.Object3D[] = [];
  let anchors: { z: number; x: number }[] = [];
  let active = false, userList = false, manual = 0, zA = 0, zB = -1, camZ = LEAD, onScreen = true, curRoom = -1, curMark = -1, isN = narrow(), fpx = 900, FAR = 3500;
  const mouse = { x: 0, y: 0 }, eye = { x: 0, y: 0 };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const lines = (points: THREE.Vector3[], color: number, opacity: number) =>
    new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };

  function layout() {
    marks.forEach((m) => scene.remove(m.obj));
    marks = [];
    items = [];
    rooms = [];
    solids = [];
    seed = 7;
    isN = narrow();
    FAR = isN ? 2300 : 3500;
    cards.forEach((c) => (c.obj.visible = false));
    if (decor) {
      decor.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose?.();
      });
      scene.remove(decor);
    }
    decor = new THREE.Group();
    scene.add(decor);

    let z = 0;
    data.fams.forEach((F, fi) => {
      const cfg = ROOM[F.id], list = inFam(F.id), gate = gates[fi];
      const room: Room = { fi, F, zGate: z, marks: [], cards: [], zFirst: 0, zLast: 0, zEnd: 0, x0: 0, w: 0 };
      gate.z = z;
      gate.obj.position.set(0, FLOOR + 372, z);
      z -= GATE;
      let year: number | null = null;
      list.forEach((p, k) => {
        const c = cards.get(p.slug);
        if (!c) return;
        if (p.year !== year) {
          if (year !== null) z -= YEAR_GAP;
          year = p.year;
          const el = doc.createElement('div');
          el.className = 'y3 fam-' + F.id;
          const b = doc.createElement('b');
          b.textContent = String(year);
          el.append(b);
          const obj = new CSS3DObject(el);
          obj.position.set(0, FLOOR + 64, z + 190);
          scene.add(obj);
          const m: Mark = { obj, el, year, z: z + 190, zCard: z, room: fi };
          marks.push(m);
          room.marks.push(m);
        }
        const pw = cfg.place(k), side = k % 2 === 0 ? -1 : 1;
        // narrow: the cards come one behind the other, a little to each side
        const pl: Place = isN ? { x: 26, y: [-16, 20, 12, -20][k % 4], tilt: 0.12, roll: 0, scale: F.id === 'autres' ? 0.8 : 0.86, bob: pw.bob } : pw;
        Object.assign(c, { z, side, k, x0: pl.x, y0: pl.y, tilt: pl.tilt, roll: pl.roll, bob: pl.bob ?? 0, room: fi, h: 188 * pl.scale, sc: pl.scale });
        c.obj.position.set(side * pl.x, pl.y, z);
        c.obj.rotation.set(0, -side * pl.tilt, side * pl.roll);
        c.obj.scale.setScalar(pl.scale / c.zoom);
        c.el.classList.toggle('L', side < 0);
        c.el.classList.toggle('R', side > 0);
        items.push(c);
        room.cards.push(c);
        z -= cfg.dz;
      });
      room.zFirst = room.cards[0].z;
      room.zLast = room.cards[room.cards.length - 1].z;
      z -= ROOM_GAP - cfg.dz;
      room.zEnd = z;
      rooms.push(room);
      dress(room, COLOR[F.id]);
    });
    zA = rooms[0].zGate + 200;
    zB = rooms[rooms.length - 1].zLast;
    buildMap();
  }

  // the set of one room: same rails everywhere, a floor and volumes of its own
  function dress(room: Room, color: number) {
    const id = room.F.id, z0 = room.zGate, z1 = room.zEnd, dz = ROOM[id].dz;
    decor!.add(lines([V(-580, FLOOR, z0), V(580, FLOOR, z0)], color, 0.95));
    const w = 554, top = FLOOR + 554, gz = z0 - 44;
    decor!.add(lines([V(-w, FLOOR, gz), V(-w, top, gz), V(-w, top, gz), V(w, top, gz), V(w, top, gz), V(w, FLOOR, gz)], color, 0.4));
    // rails with ticks
    const start = room.fi === 0 ? LEAD + 700 : z0;
    decor!.add(lines([V(-96, FLOOR, start), V(-96, FLOOR, z1), V(96, FLOOR, start), V(96, FLOOR, z1)], color, 0.6));
    const ticks: THREE.Vector3[] = [];
    for (let t = start; t > z1; t -= dz / 2) ticks.push(V(-96, FLOOR, t), V(96, FLOOR, t));
    decor!.add(lines(ticks, color, 0.2));

    const extra: THREE.Vector3[] = [];
    for (const c of room.cards) {
      const x = c.side * c.x0, foot = c.y0 - c.h;
      if (id === 'clients') {
        // blueprint: a stem, a cross on the floor and a dimension line to the rail
        extra.push(V(x, foot, c.z), V(x, FLOOR, c.z), V(x - 26, FLOOR, c.z), V(x + 26, FLOOR, c.z), V(x, FLOOR, c.z - 26), V(x, FLOOR, c.z + 26), V(c.side * 96, FLOOR, c.z), V(x, FLOOR, c.z));
      } else if (id === 'soft') {
        // showroom: each software stands on a hexagonal pad
        for (let r = 0; r < 2; r++) {
          const rad = r ? 84 : 132;
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3, b = ((i + 1) * Math.PI) / 3;
            extra.push(V(x + Math.cos(a) * rad, FLOOR, c.z + Math.sin(a) * rad), V(x + Math.cos(b) * rad, FLOOR, c.z + Math.sin(b) * rad));
          }
        }
        extra.push(V(x, foot, c.z), V(x, FLOOR, c.z));
      } else if (id === 'autres') {
        // archive: the prints hang on two shelves
        extra.push(V(x - 150, foot, c.z), V(x + 150, foot, c.z), V(x - c.side * 150, foot, c.z), V(x - c.side * 150, FLOOR, c.z));
      }
    }
    if (id === 'jeux') {
      // arcade: a full neon grid on the floor
      for (let gx = -1210; gx <= 1210; gx += 110) if (Math.abs(gx) > 100) extra.push(V(gx, FLOOR, z0 - 40), V(gx, FLOOR, z1));
      for (let t = z0 - 40; t > z1; t -= 145) extra.push(V(-1210, FLOOR, t), V(-96, FLOOR, t), V(96, FLOOR, t), V(1210, FLOOR, t));
      for (const c of room.cards) {
        const x = c.side * c.x0;
        extra.push(V(x, c.y0 - c.h, c.z), V(x, FLOOR, c.z));
      }
    }
    decor!.add(lines(extra, color, id === 'jeux' ? 0.3 : 0.36));

    // volumes far from the path, one kind per room
    const shapes: Record<string, () => THREE.BufferGeometry> = {
      clients: () => new THREE.BoxGeometry(150 + rnd() * 170, 220 + rnd() * 420, 150 + rnd() * 170),
      soft: () => (rnd() > 0.5 ? new THREE.OctahedronGeometry(110 + rnd() * 50, 0) : new THREE.TorusGeometry(100, 34, 6, 6)),
      jeux: () => (rnd() > 0.5 ? new THREE.IcosahedronGeometry(120 + rnd() * 60, 0) : new THREE.TetrahedronGeometry(150, 0)),
      autres: () => new THREE.DodecahedronGeometry(100 + rnd() * 40, 0),
    };
    let s = 0;
    for (let t = z0 - 420; t > z1 - 200; t -= id === 'clients' ? 520 : 760) {
      const side = s % 2 === 0 ? 1 : -1, geo = shapes[id]();
      const mesh = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: s % 3 === 1 && id !== 'jeux' ? 0xc5a86a : color, transparent: true, opacity: id === 'autres' ? 0.32 : 0.5 }),
      );
      if (id === 'clients') {
        // massing models standing on the ground, like the volumes of an architect
        geo.computeBoundingBox();
        mesh.position.set(side * (860 + rnd() * 320), FLOOR + (geo.boundingBox?.max.y ?? 0), t);
        mesh.rotation.y = rnd() * 0.6;
      } else {
        mesh.position.set(side * (960 + rnd() * 280), 100 + rnd() * 280, t);
        mesh.rotation.set(rnd() * 3, rnd() * 3, 0);
        solids.push(mesh);
      }
      geo.dispose();
      decor!.add(mesh);
      s++;
    }

    // particles in the colour of the room
    const n = Math.round((180 + room.cards.length * 50) * (isN ? 0.45 : 1)), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const palette = [new THREE.Color(color), new THREE.Color(color), new THREE.Color(0xdfe8f2), new THREE.Color(id === 'jeux' ? 0xf472b6 : 0xc5a86a)];
    const zs = room.fi === 0 ? LEAD + 900 : z0;
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rnd() - 0.5) * 3400;
      pos[i * 3 + 1] = FLOOR - 120 + rnd() * 1100;
      pos[i * 3 + 2] = zs + (z1 - zs) * rnd();
      const c = palette[Math.floor(rnd() * palette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    decor!.add(
      new THREE.Points(pg, new THREE.PointsMaterial({ size: id === 'jeux' ? 11 : 9, map: dotTex, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })),
    );
  }

  // mini-map: one segment per room (as wide as the room is long), the years under it
  function buildMap() {
    mm!.replaceChildren();
    const cur = doc.createElement('i');
    cur.className = 'mm-cur';
    mm!.append(cur);
    rooms.forEach((r, i) => {
      const seg = doc.createElement('div');
      seg.className = 'mm-f fam-' + r.F.id;
      seg.style.flex = Math.round(r.zGate - r.zEnd) + ' 1 0';
      const name = doc.createElement('button');
      name.type = 'button';
      name.className = 'mm-name';
      name.dataset.room = String(i);
      const nb = doc.createElement('b');
      nb.textContent = r.F.n;
      name.append(nb, r.F.title);
      const barEl = doc.createElement('span');
      barEl.className = 'mm-bar';
      barEl.append(doc.createElement('i'));
      const years = doc.createElement('div');
      years.className = 'mm-years';
      r.marks.forEach((m, j) => {
        const b = doc.createElement('button');
        b.type = 'button';
        b.dataset.room = String(i);
        b.dataset.mark = String(j);
        b.textContent = String(m.year);
        years.append(b);
      });
      seg.append(name, barEl, years);
      mm!.append(seg);
    });
    mapAnchors();
  }
  // anchors: depth in the corridor -> x on the mini-map (gate = start of the segment, year = middle of its label)
  function mapAnchors() {
    anchors = [];
    const segs = mm!.querySelectorAll<HTMLElement>('.mm-f');
    rooms.forEach((r, i) => {
      const seg = segs[i];
      if (!seg) return;
      r.seg = seg;
      r.x0 = seg.offsetLeft;
      r.w = seg.offsetWidth;
      anchors.push({ z: i === 0 ? r.zGate + 200 : rooms[i - 1].zLast - 0.002, x: r.x0 });
      const btns = seg.querySelectorAll<HTMLElement>('.mm-years button');
      r.marks.forEach((m, j) => {
        m.btn = btns[j];
        anchors.push({ z: m.zCard, x: Math.max(r.x0 + 4, r.x0 + btns[j].offsetLeft + btns[j].offsetWidth / 2) });
      });
      anchors.push({ z: r.zLast - 0.001, x: r.x0 + r.w });
    });
  }
  function mapX(z: number) {
    for (let i = 0; i + 1 < anchors.length; i++) {
      const a = anchors[i], b = anchors[i + 1];
      if (z <= a.z && z >= b.z) return a.x + (b.x - a.x) * (a.z === b.z ? 0 : (a.z - z) / (a.z - b.z));
    }
    return z > anchors[0].z ? anchors[0].x : anchors[anchors.length - 1].x;
  }

  // first card (from the camera) that is at least FRONT away: the card in front of the visitor
  function frontCard(probe: number) {
    for (const c of items) if (c.z <= probe) return c;
    return items[items.length - 1];
  }
  const zFor = (zCard: number) => zCard + VIEW - LEAD;
  const scrollLen = () => runway!.offsetHeight - stage!.offsetHeight;
  function progress() {
    const len = scrollLen();
    if (len < 4) return manual;
    return clamp(-runway!.getBoundingClientRect().top / len, 0, 1);
  }
  const pOf = (z: number) => clamp((zA - z) / (zA - zB), 0, 1);
  function goTo(p: number, instant = false) {
    const len = scrollLen();
    if (len < 4) {
      manual = p;
      return;
    }
    const top = runway!.getBoundingClientRect().top + window.scrollY + p * len;
    window.scrollTo({ top, behavior: instant || reduced ? 'instant' : 'smooth' });
  }

  function measure() {
    if (!active) return;
    runway!.style.height = Math.round(stage!.offsetHeight + (zA - zB) * PXZ) + 'px';
    const w = view!.clientWidth, h = view!.clientHeight;
    if (!w || !h) return;
    // focal length in pixels: set by the height, capped by the width so two cards always fit side by side
    const f = isN
      ? Math.min((0.66 * w * LEAD) / (400 * 0.86), (0.5 * h) / Math.tan((Math.PI * 22) / 180))
      : Math.min((0.5 * h) / Math.tan((Math.PI * 25) / 180), w * 0.62);
    fpx = f;
    gl.setPixelRatio(Math.min(DPR, isN ? 1.5 : 2));
    camera.fov = (2 * Math.atan((0.5 * h) / f) * 180) / Math.PI;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    gl.setSize(w, h);
    css.setSize(w, h);
    mapAnchors();
  }

  function setRoom(i: number) {
    if (i === curRoom) return;
    curRoom = i;
    const r = rooms[i];
    stage!.className = 'stage fam-' + r.F.id;
    const dotEl = doc.createElement('i');
    const sm = doc.createElement('small');
    sm.textContent = r.F.n;
    const b = doc.createElement('b');
    b.textContent = r.F.title;
    whereEl!.replaceChildren(dotEl, sm, b);
    mm!.querySelectorAll('.mm-f').forEach((s, k) => s.classList.toggle('on', k === i));
    state.fam = i;
    emit('room');
  }

  function render(time: number | null) {
    const p = progress();
    const target = LEAD + zA + (zB - zA) * p;
    camZ += (target - camZ) * (time === null ? 1 : 0.11);
    eye.x += (mouse.x - eye.x) * 0.06;
    eye.y += (mouse.y - eye.y) * 0.06;
    const t = (time ?? 0) * 0.001;
    camera.position.set(eye.x * (isN ? 30 : 90), 18 - eye.y * (isN ? 16 : 46) + Math.sin(t * 0.5) * 5, camZ);
    camera.rotation.set(eye.y * 0.035, -eye.x * 0.07, 0);

    for (const c of items) {
      const d = camZ - c.z, vis = d > 440 && d < FAR;
      c.obj.visible = vis;
      if (!vis) continue;
      // how much the card is enlarged on screen: choose the zoom level (with some hysteresis) and the image size
      const mag = (fpx * c.sc) / d;
      let z = ZOOMS[ZOOMS.length - 1];
      for (const lv of ZOOMS)
        if (lv >= mag * 1.04) {
          z = lv;
          break;
        }
      if (z < c.zoom && mag > z * 0.85) z = c.zoom;
      setZoom(c, z);
      setRes(c, mag * DPR > 1.3);
      // a card that is passed swings out of the way like a door, and fades
      const k = 1 - clamp((d - 440) / 220, 0, 1);
      c.obj.position.x = c.side * (c.x0 + k * k * 560);
      c.obj.position.y = c.y0 + (c.bob && time ? Math.sin(t * 0.9 + c.k * 1.7) * 7 : 0);
      c.obj.rotation.y = -c.side * (c.tilt + k * 0.9);
      const o = (1 - clamp((k - 0.55) / 0.45, 0, 1)) * (1 - clamp((d - (FAR - 800)) / 700, 0, 1));
      const far = clamp((d - 1000) / 1900, 0, 1);
      // opacity and brightness go on the two faces: on the card itself they would flatten the 3D flip
      const oq = Math.round(o * 50), fq = Math.round(far * 40);
      if (oq !== c.o || fq !== c.f) {
        c.o = oq;
        c.f = fq;
        const fl = fq ? 'brightness(' + (1 - (fq / 40) * 0.78).toFixed(3) + ')' : '';
        const op = oq >= 50 ? '' : (oq / 50).toFixed(2);
        const faces = (c.el.firstElementChild?.children ?? []) as HTMLCollectionOf<HTMLElement>;
        for (const face of Array.from(faces)) {
          face.style.filter = fl;
          face.style.opacity = op;
        }
        c.el.style.pointerEvents = o > 0.5 && far < 0.75 ? 'auto' : 'none';
      }
    }
    for (const g of gates) {
      const d = camZ - g.z, vis = d > 30 && d < 4300;
      g.obj.visible = vis;
      if (vis) g.el.style.opacity = (clamp((d - 40) / 230, 0, 1) * (1 - clamp((d - 2500) / 1800, 0, 1) * 0.9)).toFixed(3);
    }
    // the zone shown is the zone of the card in front: the nearest card still fully visible
    const probe = camZ - FRONT, front = frontCard(probe), room = front.room;
    let mark = -1;
    marks.forEach((m, i) => {
      const d = camZ - m.z, vis = d > 620 && d < 3200;
      m.obj.visible = vis;
      if (vis) m.el.style.opacity = (clamp((d - 640) / 380, 0, 1) * (1 - clamp((d - 1500) / 1700, 0, 1))).toFixed(3);
      if (m.room === room && m.zCard >= front.z) mark = i;
    });
    solids.forEach((m, i) => {
      m.rotation.y = t * 0.12 * (i % 2 ? -1 : 1) + i;
      m.rotation.x = t * 0.07 + i * 0.7;
    });

    gl.render(scene, camera);
    css.render(scene, camera);

    setRoom(room);
    if (mark !== curMark) {
      curMark = mark;
      marks.forEach((m, i) => m.btn?.classList.toggle('on', i === mark));
    }
    const x = mapX(probe);
    mm!.style.setProperty('--x', x.toFixed(1) + 'px');
    for (const r of rooms) r.seg?.style.setProperty('--p', clamp((x - r.x0) / r.w, 0, 1).toFixed(4));
  }

  function frame(time: number) {
    requestAnimationFrame(frame);
    if (active && onScreen && !state.pageOpen) render(time);
  }

  function enable() {
    active = true;
    state.mode = '3d';
    html.classList.add('g3d');
    modeLabel!.textContent = data.labels.list;
    curRoom = -1;
    curMark = -1;
    layout();
    measure();
    render(null);
    emit('mode');
  }
  function disable() {
    active = false;
    state.mode = 'list';
    html.classList.remove('g3d');
    stage!.className = 'stage';
    runway!.style.height = '';
    modeLabel!.textContent = data.labels.g3d;
    emit('mode');
  }
  function sync() {
    html.classList.add('can3d');
    if (MOB.matches) {
      if (active) disable(); // a phone keeps the flat layout
      return;
    }
    if (!reduced && !userList) {
      if (!active) enable();
      else if (narrow() !== isN) {
        curRoom = -1;
        curMark = -1;
        layout();
        measure();
        render(null);
      } else measure();
    }
  }

  modeBtn.addEventListener('click', () => {
    const top = runway.getBoundingClientRect().top + window.scrollY;
    if (active) {
      userList = true;
      disable();
    } else {
      userList = false;
      enable();
    }
    window.scrollTo({ top, behavior: 'instant' });
  });
  mm.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    const r = rooms[Number(b.dataset.room)];
    const j = b.dataset.mark;
    goTo(pOf(j === undefined ? (r.fi === 0 ? r.zGate + 200 : zFor(r.zFirst)) : zFor(r.marks[Number(j)].zCard)));
  });

  // drag to move forward or back; a drag never opens a card
  let drag: { x: number; y: number; top: number; p: number; touch: boolean } | null = null;
  let moved = false;
  view.addEventListener('pointerdown', (e) => {
    if ((e.button === 0 && e.pointerType === 'mouse') || e.pointerType === 'touch' || e.pointerType === 'pen') {
      drag = { x: e.clientX, y: e.clientY, top: window.scrollY, p: manual, touch: e.pointerType !== 'mouse' };
      moved = false;
    }
  });
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        const r = view.getBoundingClientRect();
        mouse.x = clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5) * 2;
        mouse.y = clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 2;
      }
      if (!drag) return;
      if (drag.touch) {
        // a vertical swipe scrolls the page (and so moves along the corridor); a sideways one moves faster
        const dx = drag.x - e.clientX, dy = drag.y - e.clientY;
        if (!moved && Math.abs(dx) < 10) return;
        if (!moved && Math.abs(dy) > Math.abs(dx)) {
          drag = null;
          return;
        }
        moved = true;
        if (scrollLen() < 4) manual = clamp(drag.p + (dx / ((zA - zB) * PXZ)) * 2, 0, 1);
        else window.scrollTo({ top: drag.top + dx * 2.4, behavior: 'instant' });
        return;
      }
      const d = drag.x - e.clientX + (drag.y - e.clientY);
      if (Math.abs(d) > 6) {
        moved = true;
        view.classList.add('drag');
      }
      if (!moved) return;
      if (scrollLen() < 4) manual = clamp(drag.p + d / ((zA - zB) * PXZ), 0, 1);
      else window.scrollTo({ top: drag.top + d * 1.7, behavior: 'instant' });
    },
    { passive: true },
  );
  const release = () => {
    drag = null;
    view.classList.remove('drag');
    setTimeout(() => (moved = false), 0);
  };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  // one click opens the project page; the buttons on the back choose what starts there (play, video)
  view.addEventListener(
    'click',
    (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const c = (e.target as Element).closest<HTMLElement>('.c3');
      if (!c) return;
      if ((e.target as Element).closest('a') && (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)) return;
      e.preventDefault();
      const b = (e.target as Element).closest<HTMLElement>('[data-act]');
      openProject(c.dataset.slug!, c.firstElementChild, b ? b.dataset.act : null);
    },
    true,
  );
  view.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        window.scrollBy({ top: e.deltaX, behavior: 'instant' });
      }
    },
    { passive: false },
  );
  // keyboard: a focused card comes to the front
  view.addEventListener('focusin', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('.c3');
    if (!el || !(e.target as Element).matches(':focus-visible')) return;
    const c = cards.get(el.dataset.slug!);
    if (c && Math.abs(camZ - LEAD - c.z) > 200) goTo(pOf(c.z));
  });

  if ('IntersectionObserver' in window)
    new IntersectionObserver((es) => {
      onScreen = es[0].isIntersecting;
    }).observe(stage);
  window.addEventListener('resize', sync);
  sync();
  requestAnimationFrame(frame);

  return {
    goRoom(i, instant) {
      if (active && rooms[i]) goTo(pOf(i === 0 ? rooms[i].zGate + 200 : zFor(rooms[i].zFirst)), instant);
      else document.getElementById('zone-' + (i + 1))?.scrollIntoView({ behavior: instant || reduced ? 'instant' : 'smooth', block: 'start' });
    },
    rectOf(slug) {
      const c = cards.get(slug);
      if (!active || !c) return null;
      const d = camZ - c.z;
      if (d < 620 || d > 1500 || !c.obj.visible) goTo(pOf(zFor(c.z)), true);
      render(null);
      return (c.el.firstElementChild as HTMLElement).getBoundingClientRect();
    },
  };
}
