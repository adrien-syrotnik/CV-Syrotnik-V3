/*
 * Aurora background (emerald and gold on night blue): the look of the sinortica.fr shader, built to be cheap.
 *   - renders at 1/2, 1/3 or 1/4 of CSS pixels (never times devicePixelRatio), CSS scales it up
 *   - fewer layers and noise octaves per layer (quality presets), capped frame rate (30, 24 or 20 fps)
 *   - paused off screen, in a hidden tab, when the GL context is lost, and on demand (pause/resume)
 *   - one still frame with prefers-reduced-motion; CSS gradient fallback without WebGL
 *   - a software renderer (no GPU: SwiftShader, llvmpipe...) gets a still picture of the aurora instead of the
 *     shader, and a GPU too slow for the animation stops it on its last frame
 * Ported from maquettes-v5/shared/aurora.js.
 */
import stillUrl from '../assets/aurora-still.webp?url';

export type AuroraQuality = 'high' | 'medium' | 'low';
export interface AuroraOptions {
  quality?: AuroraQuality;
  seed?: number;
  /** gold bloom near the cursor (default: true on desktop) */
  mouse?: boolean;
  reducedMotion?: boolean;
  timeOffset?: number;
}
export interface Aurora {
  pause(): void;
  resume(): void;
  destroy(): void;
  fallback?: boolean;
}

// layers: samples along the view ray (original 25). octaves: noise octaves per layer (original 3).
const PRESETS: Record<AuroraQuality, { layers: number; octaves: number; scale: number; fps: number }> = {
  high: { layers: 16, octaves: 3, scale: 0.5, fps: 30 },
  medium: { layers: 12, octaves: 2, scale: 0.34, fps: 24 },
  low: { layers: 7, octaves: 2, scale: 0.25, fps: 20 },
};

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

function fragment(layers: number, octaves: number): string {
  const step = (25 / layers).toFixed(4);
  return [
    'precision highp float;',
    'uniform float iTime;uniform vec2 iResolution;uniform float iSeed;uniform vec2 iMouse;uniform float iMouseSpeed;uniform float iMobile;',
    '#define T iTime',
    '#define LAYERS ' + layers,
    '#define OCT ' + octaves,
    '#define STEP ' + step,
    'mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}',
    'const mat2 octRot=mat2(0.9239,0.3827,-0.3827,0.9239);',
    'float wave(float x){return clamp(abs(sin(x*3.14159))*0.5,0.01,0.49);}',
    'vec2 wave2(vec2 p){return vec2(wave(p.x)+wave(p.y),wave(p.y+wave(p.x)));}',
    'float bandNoise(vec2 p,float spd){',
    '  float z=1.7,z2=2.3,rz=0.;',
    '  p*=r2(p.x*0.07);',
    '  vec2 bp=p;',
    '  float rt=T*spd;mat2 rot=r2(rt);',
    '  for(int i=0;i<OCT;i++){',
    '    vec2 dg=wave2(bp*1.7)*0.8;',
    '    dg*=rot;',
    '    p-=dg/z2;bp*=1.25;z2*=0.47;z*=0.44;',
    '    p*=1.18+(rz-1.)*0.025;',
    '    rz+=wave(p.x+wave(p.y))*z;',
    '    p*=-octRot;',
    '  }',
    // two octaves carry less energy than three: compensate a little so the bands keep their brightness
    '  return clamp(1./pow(rz*' + (octaves < 3 ? '27.' : '25.') + ',1.4),0.,0.55);',
    '}',
    'float hash2(vec2 n){return fract(sin(dot(n,vec2(41.17,73.43)))*23947.73);}',
    'vec4 aurora(vec3 ro,vec3 rd){',
    '  vec4 col=vec4(0.),avg=vec4(0.);',
    '  float inv=1./(rd.y*2.+0.35);',
    '  float h=hash2(gl_FragCoord.xy*0.91);',
    '  for(int k=0;k<LAYERS;k++){',
    '    float i=(float(k)+0.2+h*0.6)*STEP;',
    '    float pt=((0.75+pow(i,1.3)*0.003)-ro.y)*inv;',
    '    vec3 bpos=ro+pt*rd;',
    '    bpos.zx+=iSeed*50.;',
    '    float rzt=bandNoise(bpos.zx,0.055);',
    '    vec4 c2=vec4(0.,0.,0.,rzt);',
    '    c2.rgb=(sin(1.-vec3(1.8,-0.3,1.5)+i*0.04)*0.5+0.5)*rzt;',
    '    avg=mix(avg,c2,0.55);',
    '    col+=avg*exp2(-i*0.065-2.4)*smoothstep(0.,6.,i)*STEP;',
    '  }',
    '  col*=clamp(rd.y*15.+0.4,0.,1.);',
    '  return col*1.9;',
    '}',
    'void main(){',
    '  vec2 q=gl_FragCoord.xy/iResolution.xy;',
    '  vec2 p=q-0.5;p.x*=iResolution.x/iResolution.y;',
    '  vec3 ro=vec3(0.,0.,-6.7);',
    '  vec3 rd=normalize(vec3(p,1.3));',
    '  rd.yz*=r2(0.35);',
    '  rd.xz*=r2(sin(T*0.04+iSeed*6.28)*0.15+iSeed*0.8);',
    '  float up=rd.y*0.5+0.5;',
    '  vec3 col=mix(vec3(0.04,0.06,0.14),vec3(0.02,0.03,0.08),smoothstep(0.,0.6,up));',
    '  if(rd.y>-0.027){',
    '    vec4 aur=smoothstep(0.,1.5,aurora(ro,rd));',
    '    col=col*(1.-aur.a)+aur.rgb;',
    '  }',
    '  if(iMobile<0.5){',
    '    vec2 m=q-iMouse;m.x*=iResolution.x/iResolution.y;',
    '    float n1=wave(q.x*12.+T*0.4)*wave(q.y*9.-T*0.25);',
    '    float n2=wave(q.y*7.+T*0.15)*wave(q.x*11.+T*0.35);',
    '    m+=vec2(n1-0.25,n2-0.25)*0.25;',
    '    float radius=0.25+iMouseSpeed*0.3;',
    '    float prox=smoothstep(radius,0.05,length(m));',
    '    float br=dot(col,vec3(0.299,0.587,0.114));',
    '    float mask=smoothstep(0.02,0.08,br);',
    '    col=mix(col,vec3(0.55,0.42,0.15)*br*(4.5+iMouseSpeed*3.),prox*mask);',
    '  }',
    '  gl_FragColor=vec4(col,1.);',
    '}',
  ].join('\n');
}

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

/** WebGL drawn by the CPU: the shader would cost the main thread about 100 ms a frame. */
function softwareRenderer(): boolean {
  try {
    const c = document.createElement('canvas');
    const g = c.getContext('webgl');
    if (!g) return false;
    // Firefox and Safari give a real (sanitised) renderer name; Chrome gives it only through the extension
    let name = String(g.getParameter(g.RENDERER) ?? '');
    if (/^webkit webgl$/i.test(name)) {
      const ext = g.getExtension('WEBGL_debug_renderer_info');
      if (ext) name = String(g.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
    }
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}

/** The aurora as a still picture (rendered once from this shader, seed 0.42, time 21), faded in like the canvas. */
function still(canvas: HTMLCanvasElement): Aurora {
  canvas.style.background = 'url(' + stillUrl + ') center / cover no-repeat';
  const img = new Image();
  img.onload = img.onerror = () => canvas.classList.add('on');
  img.src = stillUrl;
  return { pause() {}, resume() {}, destroy() {}, fallback: true };
}

function fallback(canvas: HTMLCanvasElement): Aurora {
  const host = canvas.parentElement;
  if (host) {
    host.classList.add('aurora-fallback');
    host.style.background =
      'radial-gradient(ellipse at 70% 30%,rgba(16,120,90,.55),transparent 60%),radial-gradient(ellipse at 25% 55%,rgba(20,90,80,.4),transparent 55%),linear-gradient(180deg,#0a0f24,#050814)';
  }
  canvas.style.display = 'none';
  return { pause() {}, resume() {}, destroy() {}, fallback: true };
}

export function initAurora(canvas: HTMLCanvasElement, opts: AuroraOptions = {}): Aurora {
  const isTouch = 'ontouchstart' in window || window.innerWidth < 768;
  const Q = PRESETS[opts.quality ?? 'medium'];
  const reduced = opts.reducedMotion ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const useMouse = opts.mouse ?? !isTouch;
  if (softwareRenderer()) return still(canvas);

  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  } catch {
    gl = null;
  }
  if (!gl) return fallback(canvas);
  const g = gl;

  const vs = compile(g, g.VERTEX_SHADER, VERTEX);
  const fs = compile(g, g.FRAGMENT_SHADER, fragment(Q.layers, Q.octaves));
  const prog = g.createProgram();
  if (!vs || !fs || !prog) return fallback(canvas);
  g.attachShader(prog, vs);
  g.attachShader(prog, fs);
  g.linkProgram(prog);
  if (!g.getProgramParameter(prog, g.LINK_STATUS)) return fallback(canvas);
  g.useProgram(prog);
  g.disable(g.DEPTH_TEST);
  g.disable(g.BLEND);
  g.disable(g.DITHER);
  const buf = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(prog, 'p');
  g.enableVertexAttribArray(loc);
  g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  const U = Object.fromEntries(
    ['iTime', 'iResolution', 'iSeed', 'iMouse', 'iMouseSpeed', 'iMobile'].map((n) => [n, g.getUniformLocation(prog, n)]),
  ) as Record<string, WebGLUniformLocation | null>;
  g.uniform1f(U.iSeed, opts.seed ?? Math.random());
  g.uniform1f(U.iMobile, useMouse ? 0 : 1);

  const mouse = { x: 0.86, y: 0.27 };
  const smooth = { x: 0.86, y: 0.27 };
  let speed = 0;
  const onMove = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = 1 - (e.clientY - r.top) / r.height;
  };
  if (useMouse) window.addEventListener('mousemove', onMove, { passive: true });

  function resize() {
    // CSS pixels times scale: devicePixelRatio is deliberately ignored, the canvas is scaled up by CSS
    const w = Math.max(2, Math.round((canvas.clientWidth || window.innerWidth) * Q.scale));
    const h = Math.max(2, Math.round((canvas.clientHeight || window.innerHeight) * Q.scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    g.viewport(0, 0, w, h);
    g.uniform2f(U.iResolution, w, h);
  }
  resize();
  const onResize = () => {
    resize();
    draw(clock());
  };
  window.addEventListener('resize', onResize);

  const t0 = performance.now();
  const fixedT = reduced ? 21 : null; // the still frame uses a time where the bands look good
  const clock = () => (performance.now() - t0) * 0.001 + (opts.timeOffset ?? 0);

  let first = true;
  function draw(t: number) {
    g.uniform1f(U.iTime, fixedT ?? t);
    g.uniform2f(U.iMouse, smooth.x, smooth.y);
    g.uniform1f(U.iMouseSpeed, speed);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    if (first) {
      first = false;
      canvas.classList.add('on');
    }
  }

  let raf = 0;
  let last = 0;
  let inView = !('IntersectionObserver' in window);
  let tabVisible = !document.hidden;
  let userPaused = false;
  let destroyed = false;
  const frameMs = 1000 / Q.fps - 1; // small margin: rAF ticks are not exactly regular
  // a GPU too slow for the animation: frames measured after the first second; when most of 40 frames come
  // at less than half the target rate, the aurora stays on its last frame
  let tRun = 0;
  let prevDraw = 0;
  let seen = 0;
  let slowN = 0;
  let frozen = false;
  function frame(now: number) {
    raf = 0;
    if (!running()) return;
    raf = requestAnimationFrame(frame);
    if (!tRun) tRun = now;
    const px = smooth.x;
    const py = smooth.y;
    smooth.x += (mouse.x - smooth.x) * 0.03;
    smooth.y += (mouse.y - smooth.y) * 0.03;
    const dx = smooth.x - px;
    const dy = smooth.y - py;
    speed += (Math.min(Math.sqrt(dx * dx + dy * dy) * 60, 1) - speed) * 0.1;
    if (now - last < frameMs) return;
    last = now;
    if (prevDraw && now - tRun > 1000 && seen < 40) {
      seen++;
      if (now - prevDraw > frameMs * 2.2) slowN++;
      if (seen === 40 && slowN >= 28) {
        frozen = true;
        sync();
        return;
      }
    }
    prevDraw = now;
    draw(clock());
  }
  const running = () => !destroyed && !userPaused && !frozen && inView && tabVisible && !reduced;
  function sync() {
    if (running() && !raf) raf = requestAnimationFrame(frame);
    else if (!running() && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    // a pause is not a slow frame
    if (!running()) prevDraw = 0;
  }

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((es) => {
      inView = es[es.length - 1].isIntersecting;
      sync();
    });
    io.observe(canvas);
  }
  const onVis = () => {
    tabVisible = !document.hidden;
    sync();
  };
  document.addEventListener('visibilitychange', onVis);
  const onLost = (e: Event) => {
    e.preventDefault();
    userPaused = true;
    sync();
  };
  canvas.addEventListener('webglcontextlost', onLost);

  draw(clock());
  sync();

  function cleanup() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    io?.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('mousemove', onMove);
    document.removeEventListener('visibilitychange', onVis);
    canvas.removeEventListener('webglcontextlost', onLost);
  }
  return {
    pause() {
      userPaused = true;
      sync();
    },
    resume() {
      userPaused = false;
      sync();
    },
    destroy() {
      destroyed = true;
      cleanup();
      g.deleteBuffer(buf);
      g.deleteProgram(prog);
      g.deleteShader(vs);
      g.deleteShader(fs);
      g.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
