/*
 * Burn-away transition. Fire shader adapted from "Burn Confirm" by Louis Studios
 * (https://studios.lou15.com): no hold button, a realistic fire ramp, and the "paper" is a
 * snapshot of the loader passed in as a texture, so the ragged burn line eats the real frame
 * and the live page underneath shows through the hole.
 */

const VERT = "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }";

const FRAG = `
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_res; uniform vec2 u_org; uniform float u_s; uniform float u_t; uniform float u_r;
uniform float u_heat; uniform float u_fl; uniform float u_seed;
uniform vec3 u_c0; uniform vec3 u_c1; uniform vec3 u_c2; uniform vec3 u_c3; uniform vec3 u_glow;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s / 0.9375; }
float speck(vec2 q, float sc, float sp, float sd, float dens, out float r2){
  vec2 g = q * sc + vec2(sin(u_t * 0.6 + sd) * 0.2, u_t * sp) + sd * 13.7;
  vec2 c = floor(g); vec2 f = fract(g) - 0.5;
  float r = hash(c + sd); r2 = hash(c * 1.7 + sd + 5.3);
  vec2 o = (vec2(hash(c + 1.3), hash(c + 7.9)) - 0.5) * 0.6;
  float sz = mix(0.045, 0.21, r2 * r2);
  float an = r * 6.2832 + u_t * (r2 - 0.5) * 2.0; vec2 v = f - o; v = mat2(cos(an), -sin(an), sin(an), cos(an)) * v;
  float chip = length(v * vec2(1.0, 1.0 + 0.7 * r)) + 0.16 * sz * sin(atan(v.y, v.x) * (2.0 + floor(r2 * 3.0)) + r * 21.0);
  float m = 1.0 - smoothstep(sz * 0.35, sz, chip);
  return m * step(r, dens);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 uv = px / u_res;
  vec2 q = (px - u_org) / u_s;
  vec2 qs = q * vec2(0.86, 1.0);
  float d = length(qs);
  vec2 dir = qs / max(d, 1e-4);
  float pxs = 1.0 / u_s;
  float lob = fbm(dir * 1.7 + u_seed + vec2(u_r * 0.9, -u_r * 0.5));
  float det = fbm(q * 7.0 + u_seed * 1.7 + vec2(0.0, u_t * 0.03));
  float fine = noise(q * 46.0 + 3.1 + u_t * 0.4);
  float grow = smoothstep(0.0, 0.1, u_r);
  float edge = u_r * (1.0 + 0.34 * (lob - 0.47)) + grow * (0.085 * (det - 0.47) + 0.014 * (fine - 0.5));
  float e = d - edge;
  float down = smoothstep(-0.3, 0.65, dir.y);
  vec3 hot = u_c3;
  vec3 mid = mix(u_c1, u_c2, 0.45);
  float up = 1.0 - down;
  float r2; float m;

  if (e < 0.0) {
    /* inside the hole: glowing rim, flames, embers; the page beneath shows through */
    float t = -e;
    float wob = fbm(q * 5.0 + vec2(u_seed, u_t * 0.35));
    float wh = (0.008 + 0.03 * wob) * (0.55 + 1.1 * down) * grow;
    float f = t < wh ? 1.0 : exp(-(t - wh) / (0.014 + 0.02 * lob));
    vec3 rim = mix(u_c0 * 0.3, u_glow, smoothstep(0.08, 0.45, f));
    rim = mix(rim, mid, smoothstep(0.45, 0.8, f));
    rim = mix(rim, mix(u_c2, hot, 0.7), smoothstep(0.88, 0.99, f));
    float cn = fbm(vec2(q.x * 6.2 + u_seed, u_t * 0.45));
    float hF = (0.035 + 0.46 * u_r) * (0.04 + 2.5 * cn * cn);
    float lick = fbm(vec2(q.x * 7.5 + u_seed, q.y * 4.0 + u_t * 1.25));
    float lick2 = fbm(vec2(q.x * 15.0, q.y * 7.0 + u_t * 2.1));
    float fl = (1.0 - t / max(hF, 1e-3)) * 0.95 + (lick - 0.5) * 1.3 + (lick2 - 0.5) * 0.25;
    fl = clamp(fl, 0.0, 1.0) * down * u_fl;
    vec3 flame = mix(u_c0, u_c1, smoothstep(0.06, 0.3, fl));
    flame = mix(flame, u_c2, smoothstep(0.2, 0.42, fl));
    flame = mix(flame, mix(u_c2, hot, 0.55), smoothstep(0.45, 0.75, fl));
    float fa = smoothstep(0.0, 0.16, fl);
    vec3 col = mix(rim, flame, fa);
    /* a thin charred band, then clear */
    float charA = 1.0 - smoothstep(0.0, 0.05, t);
    float a = clamp(max(max(charA * 0.97, smoothstep(0.08, 0.55, f)), fa), 0.0, 1.0);
    float dens = u_fl * exp(-t / 0.06) * (0.1 + 1.2 * up * up);
    m = speck(q, 30.0, 0.22, 1.0, dens * 1.3, r2); col = mix(col, mix(u_c2, hot, r2), m); a = max(a, m);
    m = speck(q, 52.0, 0.34, 2.0, dens, r2); col = mix(col, mix(u_c1, u_c2, r2), m * 0.9); a = max(a, m * 0.9);
    gl_FragColor = vec4(col * a, a);
    return;
  }

  /* outside: the loader frame itself */
  vec3 col = texture2D(u_tex, uv).rgb;
  /* scorch: the surface browns and blackens ahead of the line */
  float sc = grow * smoothstep(0.0, 0.006, e) * exp(-e / (0.045 + 0.04 * lob)) * (0.55 + 0.7 * det);
  sc = clamp(sc, 0.0, 0.95);
  vec3 scc = mix(vec3(0.02, 0.01, 0.005), u_c0 * 0.6, smoothstep(0.0, 0.08, e) * det);
  col = mix(col, scc, sc);
  /* embers glowing inside the scorched surface */
  float emb = grow * smoothstep(0.55, 0.85, fbm(q * 18.0 + u_t * 0.6)) * exp(-e / 0.035);
  col += mix(u_c1, u_c2, fine) * emb * 0.9;
  /* smoke drifting up over what is still standing */
  float sm = fbm(q * 2.2 + vec2(fbm(q * 3.0 + u_t * 0.08) * 1.6, -u_t * 0.12) + u_seed);
  float sa = grow * smoothstep(0.35, 0.8, sm) * 0.4 * exp(-e / 0.35) * up;
  col = mix(col, vec3(0.09, 0.07, 0.065), sa);
  /* heat glow plume above the fire */
  float pl = fbm(vec2(q.x * 3.2 + u_seed, q.y * 2.2 + u_t * 0.55));
  float pla = grow * u_fl * smoothstep(0.4, 0.75, pl) * exp(-e / 0.1) * up * 0.45;
  col = mix(col, mix(u_c1, u_glow, 0.5), pla);
  /* white heat just ahead of the line */
  float bw = 0.01 + 0.01 * det;
  float bl = exp(-e / bw) * grow;
  /* first spark at the origin before the hole opens */
  float ang = atan(q.x, q.y);
  float dp = length(vec2(qs.x + 0.02 * sin(q.y * 26.0 - u_t * 7.0) * u_heat, qs.y * (qs.y < 0.0 ? 0.4 : 1.2)));
  float pw = 0.012 + 0.1 * u_heat * (0.75 + 0.5 * fbm(vec2(q.x * 6.0, q.y * 5.0 + u_t * 1.6)));
  float pre = u_heat * (1.0 - grow) * (1.0 - smoothstep(pw * 0.45, pw, dp));
  float tint = u_heat * (1.0 - grow) * (1.0 - smoothstep(pw * 0.8, pw * 2.2, dp)) * 0.55;
  col = mix(col, mix(u_glow, u_c2, 0.5 + 0.4 * sin(ang * 3.0 + u_t)), tint);
  col = mix(col, mix(u_c2, hot, 0.45), clamp(max(bl * 0.75, pre), 0.0, 1.0));
  /* orange halo and the glowing line */
  float halo = exp(-e / 0.012) * 0.6 * grow;
  col = mix(col, mix(u_glow, u_c2, 0.5 * det), halo);
  float line = (1.0 - smoothstep(0.0, 1.8 * pxs, abs(e - 1.2 * pxs))) * grow * 0.9;
  col = mix(col, mix(u_c2, hot, step(0.5, noise(q * 26.0 + u_seed))), line);
  /* ash and sparks thrown up */
  float dens = clamp(grow * u_fl * exp(-e / (0.03 + 0.06 * u_r)) * up * up * 2.2, 0.0, 0.85);
  m = speck(q, 24.0, 0.3, 4.0, dens, r2); col = mix(col, mix(vec3(0.08, 0.05, 0.03), mix(u_c2, hot, 0.5), r2 * r2), m);
  m = speck(q, 40.0, 0.42, 5.0, dens * 0.9, r2); col = mix(col, mix(vec3(0.06, 0.04, 0.03), u_c2, r2 * r2), m);
  gl_FragColor = vec4(col, 1.0);
}`;

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/* real fire: deep ember, flame orange-red, bright yellow-orange, white-hot core; glow is ember orange */
const FIRE = { c0: "#3d0702", c1: "#c4300a", c2: "#ff8f1f", c3: "#fff1cf", glow: "#e0520f" };

type Opts = {
  paper: HTMLCanvasElement;
  ox: number;
  oy: number;
  ms?: number;
  heatMs?: number;
  onShown?: () => void;
  onOpen?: () => void;
  onEnd?: () => void;
};

type GL = { canvas: HTMLCanvasElement; gl: WebGLRenderingContext; pr: WebGLProgram };
let warm: GL | null = null;

/* build the canvas, compile and link the shader, and draw one frame so the GPU has it ready */
function build(w: number, h: number): GL | null {
  const canvas = document.createElement("canvas");
  Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", zIndex: "160", pointerEvents: "none" });
  canvas.width = w;
  canvas.height = h;
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const mk = (t: number, src: string) => {
    const sh = gl.createShader(t)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    return sh;
  };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, mk(gl.VERTEX_SHADER, VERT));
  gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  /* a 1px placeholder texture and one draw force the driver to finish compiling now */
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
  gl.viewport(0, 0, w, h);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.finish();
  return { canvas, gl, pr };
}

/** Get the fire ready ahead of time (call during loading) so it can start on the very next frame. */
export function warmBurn(w: number, h: number) {
  if (typeof window === "undefined") return;
  if (warm && warm.canvas.width === w && warm.canvas.height === h) return;
  warm = build(w, h);
}

export function burnAway(o: Opts) {
  const ms = o.ms ?? 3600;
  const heatMs = o.heatMs ?? 650;
  const W = innerWidth;
  const H = innerHeight;
  const dpr = o.paper.width / W;
  const ready = warm && warm.canvas.width === o.paper.width && warm.canvas.height === o.paper.height ? warm : build(o.paper.width, o.paper.height);
  warm = null;

  let dead = false;
  const finish = () => {
    if (dead) return;
    dead = true;
    ready?.canvas.remove();
    o.onEnd?.();
  };
  if (!ready) {
    o.onShown?.();
    o.onOpen?.();
    setTimeout(finish, 300);
    return finish;
  }
  const { canvas, gl, pr } = ready;
  document.body.appendChild(canvas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.paper);

  const U = (n: string) => gl.getUniformLocation(pr, n);
  const v3 = (n: string, c: string) => {
    const [r, g, b] = hex(c);
    gl.uniform3f(U(n), r, g, b);
  };
  gl.uniform1i(U("u_tex"), 0);
  v3("u_c0", FIRE.c0);
  v3("u_c1", FIRE.c1);
  v3("u_c2", FIRE.c2);
  v3("u_c3", FIRE.c3);
  v3("u_glow", FIRE.glow);
  gl.uniform1f(U("u_seed"), 3.7);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const S = Math.min(W, H);
  const ox = o.ox * W;
  const oy = o.oy * H;
  let far = 0;
  for (const [cx, cy] of [
    [0, 0],
    [W, 0],
    [0, H],
    [W, H],
  ])
    far = Math.max(far, Math.hypot(((cx - ox) / S) * 0.86, (cy - oy) / S));
  /* the edge wobbles down to ~0.84x the radius, so overshoot enough to clear every corner */
  const rmax = (far + 0.1) / 0.8;

  const t0 = performance.now();
  let opened = false;
  let shown = false;
  const frame = (now: number) => {
    if (dead) return;
    const el = Math.max(0, now - t0);
    const heat = Math.min(1, el / heatMs);
    const p = Math.max(0, Math.min(1, (el - heatMs) / ms));
    const R = el < heatMs ? 0 : rmax * (0.1 * (1 - Math.pow(1 - Math.min(1, p / 0.06), 2)) + 0.62 * p + 0.3 * Math.pow(p, 6));
    const fl = 1 - Math.min(1, Math.max(0, (p - 0.88) / 0.12));
    gl.uniform2f(U("u_res"), canvas.width, canvas.height);
    gl.uniform2f(U("u_org"), ox * dpr, oy * dpr);
    gl.uniform1f(U("u_s"), S * dpr);
    gl.uniform1f(U("u_t"), el / 1000 + 4);
    gl.uniform1f(U("u_r"), R);
    gl.uniform1f(U("u_heat"), heat * heat);
    gl.uniform1f(U("u_fl"), fl);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (!shown) {
      shown = true;
      o.onShown?.();
    }
    if (!opened && el >= heatMs) {
      opened = true;
      o.onOpen?.();
    }
    if (p < 1) requestAnimationFrame(frame);
    else finish();
  };
  frame(t0);
  return finish;
}
