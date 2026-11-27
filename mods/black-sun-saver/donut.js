// The screensaver's donut: a torus tumbling around a diagonal axis, drawn in characters with a
// z-buffer and one light, its color running around the ring. Pure, with tests; main.js draws it.

const RAMP = ".,:;-~=+*#%@";
export const HUES = 14, LEVELS = 4;

// Around Y by ay, then around X by ax (row-major 3x3).
function rot(ax, ay) {
  const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay);
  return [cb, 0, sb, sa * sb, ca, -sa * cb, -ca * sb, sa, ca * cb];
}
function axisRot(x, y, z, a) {
  const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
const mul = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
// Light from the upper left, in front (the camera looks along +z).
const LX = -0.5, LY = 0.66, LZ = -0.56;

// One frame, W x H cells, each `aspect` as wide as it is tall, at time t (seconds).
// Rows of runs: [{ skip, text, color }], color = hue step * LEVELS + brightness level;
// `skip` is how many empty cells come before the run.
export function frame(W, H, aspect, t) {
  const n = W * H, lum = new Float32Array(n), hue = new Float32Array(n), zb = new Float32Array(n);
  const K2 = 4, K1 = K2 * (H / 2) * 0.6, res = K1 / K2;
  const m = mul(axisRot(1, 1, 0.35, t * 0.8), rot(1.15, 0)), R1 = 0.36, R2 = 0.82;
  const steps = (len) => Math.max(8, Math.ceil(len * res / aspect * 2.4));
  const np = steps(2 * Math.PI * (R1 + R2)), nt = steps(2 * Math.PI * R1) + 4;
  for (let i = 0; i < np; i++) {
    const ph = (i / np) * Math.PI * 2, cp = Math.cos(ph), sp = Math.sin(ph);
    const h = 0.5 + 0.5 * Math.sin(ph + t * 0.6);
    for (let j = 0; j < nt; j++) {
      const th = (j / nt) * Math.PI * 2, ct = Math.cos(th), st = Math.sin(th);
      const c = R2 + R1 * ct, x = c * cp, y = R1 * st, z = c * sp, nx = ct * cp, ny = st, nz = ct * sp;
      const X = m[0] * x + m[1] * y + m[2] * z, Y = m[3] * x + m[4] * y + m[5] * z, Z = m[6] * x + m[7] * y + m[8] * z;
      const ooz = 1 / (Z + K2), fx = W / 2 + K1 * X * ooz / aspect, fy = H / 2 - K1 * Y * ooz;
      if (fx < 0 || fy < 0 || fx >= W || fy >= H) continue;
      const k = (fy | 0) * W + (fx | 0);
      if (ooz <= zb[k]) continue;
      const d = (m[0] * nx + m[1] * ny + m[2] * nz) * LX + (m[3] * nx + m[4] * ny + m[5] * nz) * LY + (m[6] * nx + m[7] * ny + m[8] * nz) * LZ;
      zb[k] = ooz; lum[k] = 0.1 + 0.9 * (d > 0 ? d : 0); hue[k] = h;
    }
  }
  const rows = [];
  for (let y = 0; y < H; y++) {
    const runs = [];
    let skip = 0, cur = null;
    for (let x = 0; x < W; x++) {
      const l = lum[y * W + x];
      if (l <= 0) { skip++; cur = null; continue; }
      const color = Math.min(HUES - 1, Math.round(hue[y * W + x] * (HUES - 1))) * LEVELS + Math.min(LEVELS - 1, Math.floor(l * LEVELS));
      const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(l * RAMP.length))];
      if (cur && cur.color === color) cur.text += ch;
      else { cur = { skip, text: ch, color }; runs.push(cur); }
      skip = 0;
    }
    rows.push(runs);
  }
  return rows;
}

// The colors: the brand's gradient (cyan, violet, pink, orange), each at LEVELS brightnesses
// from near the background to full.
const STOPS = ["#5fd4e0", "#7064ce", "#a35bd8", "#ea4c8c", "#f5a15c"];
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function colors(background) {
  const bg = /^#[0-9a-f]{6}/i.test(background ?? "") ? rgb(background) : [19, 21, 24], stops = STOPS.map(rgb), out = [];
  for (let h = 0; h < HUES; h++) {
    const f = (h / (HUES - 1)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), u = f - i;
    const c = stops[i].map((v, k) => v + (stops[i + 1][k] - v) * u);
    for (let b = 0; b < LEVELS; b++) {
      const mix = 0.3 + 0.7 * (b / (LEVELS - 1));
      out.push("#" + c.map((v, k) => Math.round(bg[k] + (v - bg[k]) * mix).toString(16).padStart(2, "0")).join(""));
    }
  }
  return out;
}
