// The screensaver's koi pond, seen from above and drawn in characters: four red, white and black
// koi wander, each slowly rising and sinking (the deeper, the darker, and in the shadow of the
// ones above),
// bubbles come up and ripples spread on the surface, and a shell prompt blinks in the corner. Each fish is a cloud of surface
// points built once; every frame the cloud is bent along the path its head swam, lit from the
// upper left, and z-buffered into the cell grid. Stateful and offline; main.js draws the runs.

const RAMP = '.,-~:;=!*#$@'; // dark -> bright
const LEVELS = 10; // brightness steps per color
const FISH = 4;
const MATERIALS = 5; // per fish: base, pattern, second pattern, fins, eye
const FIN = 3, EYE = 4;
const DEEPEST = .9; // how far under the surface a fish can go
const BANDS = 7; // depth steps the colors come in, surface to DEEPEST
// Color groups after the fish, LEVELS entries each.
const WATER = BANDS * MATERIALS, PROMPT = WATER + 1;
const PROMPT_TEXT = '~/pond $ ./koi --wander';

// Every fish: white, red, black, fins, eye.
const PALETTE = [[244, 240, 230], [226, 62, 44], [84, 86, 102], [226, 228, 236], [70, 74, 88]];
// What sets one fish apart from the next: how much red and black it carries, and whether its head is capped red.
const RED = [.5, .44, .57, .48], BLACK = [.72, .64, .7, .58], CAP = [true, false, true, false];
const GLOSS = .5;
// No two quite alike: length, and how stout each is for its length.
const SIZES = [1, .93, .97, .89], GIRTH = [.94, .92, .96, .93];
const DEEP = [44, 104, 128]; // what deeper fish fade toward
// Light from the upper left, toward the viewer (screen y runs down).
const LIGHT = [-.42, -.52, .74];
const HALF = (() => { const h = [LIGHT[0], LIGHT[1], LIGHT[2] + 1], l = Math.hypot(...h); return h.map(v => v / l); })();

const SPINE = 160; // samples along the body's path
const REACH = 2.7; // local length the spine covers, nose (x = 1.06) to tail tip
const PEC_X = .44, PEC_Y = .2; // where the pectoral fins join the body

const sin = Math.sin, cos = Math.cos, PI = Math.PI;
const SAMPLE = 2; // The bounded character grid does not need sub-cell surface density.

// Smooth 2D value noise, 0..1, for the color patches.
function hash(i, j, seed) {
  const h = sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
  return h - Math.floor(h);
}
function noise(x, y, seed) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j, seed), b = hash(i + 1, j, seed), c = hash(i, j + 1, seed), d = hash(i + 1, j + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Half-width of the body seen from above; u runs from the tail root (0) to the nose (1).
function halfWidth(u) {
  return .036 + .235 * Math.pow(sin(PI * Math.pow(u, .92)), .62) * (.56 + .5 * u);
}

// One fish as flat arrays: 8 numbers per point (x, y, z, nx, ny, nz, material, tone) and a part
// id per point (0 body, 1 and 2 the pectoral fins, which paddle).
function buildFish(id) {
  const data = [], parts = [];
  function add(x, y, z, nx, ny, nz, material, tone, part = 0) {
    const l = Math.hypot(nx, ny, nz) || 1;
    data.push(x, y, z, nx / l, ny / l, nz / l, material, tone);
    parts.push(part);
  }

  // Body: the upper half of elliptical sections, flatter at the head.
  for (let u = .004; u < .999; u += .0082 * SAMPLE) {
    const x = -.95 + u * 1.9, w = halfWidth(u) * GIRTH[id];
    const dw = GIRTH[id] * (halfWidth(Math.min(.999, u + .004)) - halfWidth(Math.max(.001, u - .004))) / (.008 * 1.9);
    const tall = (u > .8 ? .66 : .8) * w;
    for (let a = .04; a < PI - .03; a += .07 * SAMPLE) {
      const q = cos(a), y = w * q, z = tall * sin(a);
      const large = noise(u * 4.4, q * 1.5 + id * 9, id), small = noise(u * 9, q * 3.2 + id * 5, id + 7);
      let material = 0;
      const scales = .1;
      if ((large > RED[id] && u < .84 && u > .05) || (CAP[id] && u > .8 && u < .92 && Math.abs(q) < .6)) material = 1;
      if (small > BLACK[id] && Math.abs(q) < .85 && u < .82 && u > .08) material = 2;
      let tone = 1 - scales * (.5 + .5 * sin(u * 150 + 1.6 * sin(a * 13)));
      if (Math.abs(u - .795) < .009) tone *= .78; // the gill cover's edge
      tone *= .86 + .14 * Math.sqrt(sin(a)); // darker where the flank turns under
      add(x, y, z, -dw * q, q, sin(a) * w / tall, material, tone);
    }
  }

  // Tail: a forked fan of rays that thins out toward the tips.
  for (let s = .02; s < 1; s += .026 * SAMPLE)
    for (let v = -1; v <= 1; v += .045 * SAMPLE) {
      const length = .54 * (.66 + .34 * Math.pow(Math.abs(v), 1.4)), angle = v * .5;
      const tone = (1 - .5 * s) * (.72 + .28 * Math.abs(cos(v * 13)));
      add(-.93 - s * length * cos(angle), s * length * sin(angle), .02 - .03 * s, .1, .45 * sin(v * 26), 1, FIN, tone);
    }

  // Pectoral fins: fans swept back from behind the head (they paddle), and a smaller pelvic pair.
  for (const side of [-1, 1]) {
    for (let s = .03; s < 1; s += .045 * SAMPLE)
      for (let v = 0; v <= 1; v += .045 * SAMPLE) {
        const length = .36 * (.7 + .3 * sin(PI * v)), angle = .3 + v * 1.05;
        const tone = (1 - .48 * s) * (.7 + .3 * Math.abs(cos(v * 11)));
        add(PEC_X - s * length * cos(angle), side * (PEC_Y + s * length * sin(angle)), .03 - .05 * s,
          .15, side * .4 * sin(v * 22), 1, FIN, tone, side < 0 ? 1 : 2);
      }
    for (let s = .05; s < 1; s += .07 * SAMPLE)
      for (let v = 0; v <= 1; v += .09 * SAMPLE) {
        const angle = .35 + v * .8;
        add(-.22 - s * .2 * cos(angle), side * (.16 + s * .2 * sin(angle)), .01, .1, side * .3, 1, FIN, (1 - .6 * s) * .8);
      }
  }

  // Dorsal fin: from above, a bright ridge along the back.
  for (let u = 0; u < 1; u += .012)
    for (const y of [-.008, .008]) add(-.42 + u * .72, y, .2 + .05 * sin(u * PI), y * 30, 0, 1, FIN, .95);

  // Eyes: dark beads on the sides of the head.
  for (const side of [-1, 1])
    for (let a = 0; a < PI * 2; a += .35)
      for (let r = 0; r <= .024; r += .008) add(.77 + r * cos(a), side * (.125 + r * sin(a)), .17, 0, 0, 1, EYE, 1);

  return { points: new Float32Array(data), parts: new Uint8Array(parts) };
}

const CLOUDS = Array.from({ length: FISH }, (_, id) => buildFish(id));

export function createKoi() {
  let previousTime = 0, nextRipple = 2;
  const ripples = [];
  const pond = { width: 7, height: 5 }; // in cell heights; set every frame
  const swimmers = Array.from({ length: FISH }, (_, id) => {
    const heading = id * 2.1, x = (id - 1.5) * 1.2, y = (id % 2 - .5) * 1.5;
    return {
      x, y, heading, turn: 0, targetX: 0, targetY: 0, remaining: 0,
      cruise: .3 - SIZES[id] * .04, /* the small ones are a little quicker */ speed: .27, mood: id * 1.7, phase: id * 2,
      depth: 0, size: SIZES[id],
      // Its own slow rhythm of rising and sinking; they start spread out, top to bottom.
      dive: .085 + id * .017, diveStart: -1.57 + id * 1.05,
      history: Array.from({ length: 200 }, (_, j) => ({ x: x - j * .018 * cos(heading), y: y - j * .018 * sin(heading) })),
    };
  });
  const clouds = CLOUDS;
  const spineX = new Float32Array(SPINE + 1), spineY = new Float32Array(SPINE + 1);
  const spineCos = new Float32Array(SPINE + 1), spineSin = new Float32Array(SPINE + 1);
  const wave = new Float32Array(SPINE + 1), slope = new Float32Array(SPINE + 1);
  let depth = new Float32Array(0), light = new Float32Array(0), group = new Uint8Array(0), glyph = new Uint16Array(0), owner = new Int8Array(0);

  function updateSwimmers(dt, time) {
    const scale = Math.min(pond.width / 7, pond.height / 5);
    const limitX = Math.max(.8, pond.width / (2 * scale) - 1.5);
    const limitY = Math.max(.8, pond.height / (2 * scale) - 1.5);
    for (const swimmer of swimmers) {
      swimmer.remaining -= dt;
      if (swimmer.remaining <= 0 || Math.hypot(swimmer.targetX - swimmer.x, swimmer.targetY - swimmer.y) < .35) {
        swimmer.targetX = (Math.random() * 2 - 1) * limitX;
        swimmer.targetY = (Math.random() * 2 - 1) * limitY;
        swimmer.remaining = 8 + Math.random() * 12;
      }
      let dx = swimmer.targetX - swimmer.x;
      let dy = swimmer.targetY - swimmer.y;
      // Gradual wall avoidance starts before the fish reaches the viewport edge.
      dx -= Math.sign(swimmer.x) * Math.max(0, Math.abs(swimmer.x) - limitX) * 5;
      dy -= Math.sign(swimmer.y) * Math.max(0, Math.abs(swimmer.y) - limitY) * 5;
      for (const other of swimmers) {
        if (other === swimmer) continue;
        const distance = Math.hypot(swimmer.x - other.x, swimmer.y - other.y);
        // Fish at about the same depth can't pass through each other, so they keep further apart.
        const room = Math.abs(swimmer.depth - other.depth) < .2 ? 1.3 : .8;
        if (distance < room && distance > .001) {
          dx += (swimmer.x - other.x) / distance * (room - distance) * 2;
          dy += (swimmer.y - other.y) / distance * (room - distance) * 2;
        }
      }
      swimmer.depth = DEEPEST * (.5 + .5 * sin(time * swimmer.dive + swimmer.diveStart));
      // Glide, then a few stronger tail beats: the speed breathes, and the tail keeps time with it.
      swimmer.speed = swimmer.cruise * (1 + .3 * sin(time * .37 + swimmer.mood) + .12 * sin(time * .83 + swimmer.mood * 2));
      swimmer.phase += dt * (1.1 + 4.2 * swimmer.speed);
      const desired = Math.atan2(dy, dx);
      const difference = Math.atan2(sin(desired - swimmer.heading), cos(desired - swimmer.heading));
      const maxTurn = swimmer.speed / 1.2;
      const targetTurn = Math.max(-maxTurn, Math.min(maxTurn, difference * .35));
      swimmer.turn += (targetTurn - swimmer.turn) * (1 - Math.exp(-dt * 1.8));
      swimmer.heading += swimmer.turn * dt;
      swimmer.x += cos(swimmer.heading) * swimmer.speed * dt;
      swimmer.y += sin(swimmer.heading) * swimmer.speed * dt;
      const previous = swimmer.history[0];
      if (Math.hypot(swimmer.x - previous.x, swimmer.y - previous.y) >= .018) {
        swimmer.history.unshift({ x: swimmer.x, y: swimmer.y });
        if (swimmer.history.length > 220) swimmer.history.pop();
      }
    }
  }

  // A ring now and then: where a fish comes up to the surface, or a drop somewhere else.
  function updateRipples(dt, time, halfX, halfY) {
    for (let i = ripples.length - 1; i >= 0; i--) if (time - ripples[i].born > ripples[i].life) ripples.splice(i, 1);
    nextRipple -= dt;
    if (nextRipple > 0 || ripples.length >= 3) return;
    nextRipple = 2.5 + Math.random() * 3.5;
    const up = swimmers.filter(swimmer => swimmer.depth < .25); // only a fish near the surface can break it
    const swimmer = up[Math.floor(Math.random() * up.length)];
    const drop = !swimmer || Math.random() < .3;
    ripples.push({
      x: drop ? (Math.random() * 2 - 1) * halfX * .85 : swimmer.x,
      y: drop ? (Math.random() * 2 - 1) * halfY * .85 : swimmer.y,
      born: time, life: 5 + Math.random() * 2, seed: Math.random() * 6,
    });
  }

  function frame(W, H, aspect, elapsed) {
    const time = elapsed;
    const dt = Math.max(0, Math.min(.15, elapsed - previousTime));
    previousTime = elapsed;
    pond.width = W * aspect;
    pond.height = H;
    const scale = Math.min(pond.width / 7, pond.height / 5); // cell heights per world unit
    const scaleX = scale / aspect; // columns per world unit
    const halfX = pond.width / (2 * scale), halfY = pond.height / (2 * scale);
    updateSwimmers(dt, time);
    updateRipples(dt, time, halfX, halfY);
    if (depth.length !== W * H) {
      depth = new Float32Array(W * H);
      light = new Float32Array(W * H);
      group = new Uint8Array(W * H);
      glyph = new Uint16Array(W * H);
      owner = new Int8Array(W * H);
    }
    depth.fill(-Infinity);
    owner.fill(-1);
    glyph.fill(0);

    function fish(swimmer, id) {
      const size = swimmer.size;
      // Sections follow the head's recorded route by distance, so the tail trails the turns.
      const trail = swimmer.history;
      let segment = -1, covered = 0;
      let frontX = swimmer.x, frontY = swimmer.y, backX = trail[0].x, backY = trail[0].y;
      let length = Math.hypot(frontX - backX, frontY - backY);
      for (let sample = 0; sample <= SPINE; sample++) {
        const distance = sample / SPINE * REACH * size;
        while (segment < trail.length - 2 && covered + length < distance) {
          covered += length;
          segment++;
          frontX = backX; frontY = backY;
          backX = trail[segment + 1].x; backY = trail[segment + 1].y;
          length = Math.hypot(frontX - backX, frontY - backY);
        }
        const fraction = Math.min(1, (distance - covered) / Math.max(.00001, length));
        spineX[sample] = frontX + (backX - frontX) * fraction;
        spineY[sample] = frontY + (backY - frontY) * fraction;
        const angle = length > .00001 ? Math.atan2(frontY - backY, frontX - backX) : swimmer.heading;
        spineCos[sample] = cos(angle);
        spineSin[sample] = sin(angle);
        // The swimming wave: nothing at the head, growing toward the tail.
        const x = 1.06 - sample / SPINE * REACH, bend = Math.max(0, (.65 - x) / 2);
        const amplitude = .1 + .12 * swimmer.speed;
        wave[sample] = amplitude * sin(swimmer.phase + x * 2.8) * bend * bend;
        slope[sample] = amplitude * (-bend * sin(swimmer.phase + x * 2.8) + 2.8 * bend * bend * cos(swimmer.phase + x * 2.8));
      }
      // The pectoral fins paddle, and the one on the inside of a turn opens wider.
      const paddle = .16 * sin(time * 1.5 + id * 1.3);
      const finCos = [1, cos(-(paddle - swimmer.turn * 1.4)), cos(paddle + swimmer.turn * 1.4)];
      const finSin = [0, sin(-(paddle - swimmer.turn * 1.4)), sin(paddle + swimmer.turn * 1.4)];
      const { points, parts } = clouds[id];
      const dim = 1 - swimmer.depth * .24, base = Math.round(swimmer.depth / DEEPEST * (BANDS - 1)) * MATERIALS;
      const centerX = W / 2, centerY = H / 2;
      for (let i = 0, n = 0; i < points.length; i += 8, n++) {
        let x = points[i], y = points[i + 1];
        const part = parts[n];
        if (part) {
          const rootY = part === 1 ? -PEC_Y : PEC_Y, dx = x - PEC_X, dy = y - rootY;
          x = PEC_X + dx * finCos[part] - dy * finSin[part];
          y = rootY + dx * finSin[part] + dy * finCos[part];
        }
        const position = Math.max(0, Math.min(SPINE - .001, (1.06 - x) / REACH * SPINE));
        const index = position | 0, fraction = position - index;
        y += wave[index] + (wave[index + 1] - wave[index]) * fraction;
        const c = spineCos[index] + (spineCos[index + 1] - spineCos[index]) * fraction;
        const s = spineSin[index] + (spineSin[index + 1] - spineSin[index]) * fraction;
        const worldX = spineX[index] + (spineX[index + 1] - spineX[index]) * fraction - y * size * s;
        const worldY = spineY[index] + (spineY[index + 1] - spineY[index]) * fraction + y * size * c;
        const col = Math.floor(centerX + worldX * scaleX), row = Math.floor(centerY + worldY * scale);
        if (col < 0 || row < 0 || col >= W || row >= H) continue;
        const k = row * W + col, z = points[i + 2] * size - swimmer.depth;
        // Within one fish the nearer surface wins. Between two fish the shallower one always
        // does, whole: their bodies are about as thick as the gaps between their depths, so
        // comparing surfaces would let the back of a deeper fish poke through the one above.
        const other = owner[k];
        if (other === id) { if (z <= depth[k]) continue; }
        else if (other >= 0 && (swimmers[other].depth < swimmer.depth || (swimmers[other].depth === swimmer.depth && other < id))) continue;
        owner[k] = id;
        // Normals shear with the wave, then turn with the body.
        const localX = points[i + 3] - slope[index] * points[i + 4], localY = points[i + 4];
        let nx = localX * c - localY * s, ny = localX * s + localY * c, nz = points[i + 5];
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l; ny /= l; nz /= l;
        const material = points[i + 6];
        const wrap = .5 + .5 * (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]), diffuse = Math.pow(wrap, 2.3); // wrapped, so the far flank still reads
        const shine = material >= FIN ? 0 : GLOSS * Math.pow(Math.max(0, nx * HALF[0] + ny * HALF[1] + nz * HALF[2]), 36); // wet skin
        depth[k] = z;
        light[k] = Math.min(1, (.15 + .95 * diffuse + shine) * points[i + 7] * dim);
        group[k] = base + material;
      }
    }
    swimmers.forEach(fish);

    // A fish nearer the surface shades whatever swims below it: look from each cell toward the
    // light, and darken it if something higher is in the way.
    const reachX = -LIGHT[0] / LIGHT[2] * scaleX, reachY = -LIGHT[1] / LIGHT[2] * scale;
    for (let row = 0; row < H; row++)
      for (let col = 0; col < W; col++) {
        const k = row * W + col;
        if (depth[k] === -Infinity) continue;
        let shade = 1;
        for (const rise of [.16, .34, .55]) {
          const c = Math.round(col - reachX * rise), r = Math.round(row - reachY * rise);
          if (c < 0 || r < 0 || c >= W || r >= H) continue;
          if (depth[r * W + c] > depth[k] + rise * .8) shade -= .17;
        }
        light[k] *= shade;
      }

    // Ripples: two broken rings each, widening and fading, in the cells nothing else covers.
    for (const ripple of ripples) {
      const age = time - ripple.born, fade = 1 - age / ripple.life;
      // The bubbles that set it off: a few of them wobble up and pop in the first moments.
      for (let n = 0; n < 4; n++) {
        const pops = .5 + n * .35;
        if (age > pops) continue;
        const col = Math.floor(W / 2 + (ripple.x + .09 * sin(ripple.seed * (n + 2)) + .015 * sin(age * 9 + n)) * scaleX);
        const row = Math.floor(H / 2 + (ripple.y + .09 * cos(ripple.seed * (n + 3))) * scale);
        if (col < 0 || row < 0 || col >= W || row >= H) continue;
        const k = row * W + col;
        depth[k] = 8; light[k] = .55 + .45 * age / pops; group[k] = WATER;
        glyph[k] = (age > pops * .7 ? 'O' : age > pops * .35 ? 'o' : '.').charCodeAt(0);
      }
      for (let ring = 0; ring < 2; ring++) {
        const radius = .12 + .26 * age - ring * .22;
        if (radius <= .05) continue;
        const steps = Math.ceil(2 * PI * radius * scaleX * 1.3);
        for (let i = 0; i < steps; i++) {
          const a = i / steps * 2 * PI;
          if (sin(a * 5 + ripple.seed + ring * 2 + radius * 2) < -.25 - fade) continue; // gaps open as it fades
          const col = Math.floor(W / 2 + (ripple.x + radius * cos(a)) * scaleX);
          const row = Math.floor(H / 2 + (ripple.y + radius * sin(a)) * scale);
          if (col < 0 || row < 0 || col >= W || row >= H) continue;
          const k = row * W + col;
          if (depth[k] !== -Infinity) continue;
          depth[k] = -100;
          // Lit on the side facing the light, like a small swell.
          light[k] = (.22 + .6 * fade) * (ring ? .7 : 1) * (.6 + .4 * Math.max(0, -cos(a) * .63 - sin(a) * .77));
          group[k] = WATER;
        }
      }
    }

    // The prompt, with its blinking cursor.
    if (W >= PROMPT_TEXT.length + 8 && H >= 16) {
      const row = H - 2, text = PROMPT_TEXT + (Math.floor(time * 2) % 2 === 0 ? ' █' : '');
      for (let col = 0; col < W; col++) {
        depth[row * W + col] = -Infinity;
        glyph[row * W + col] = 0;
      }
      for (let i = 0; i < text.length; i++) {
        if (text[i] === ' ') continue;
        const k = row * W + 2 + i;
        depth[k] = 9; light[k] = 0; group[k] = PROMPT; glyph[k] = text.charCodeAt(i);
      }
    }

    const output = [];
    for (let y = 0; y < H; y++) {
      const runs = [];
      let skip = 0, current = null;
      for (let x = 0; x < W; x++) {
        const k = y * W + x;
        if (depth[k] === -Infinity) {
          skip++;
          current = null;
          continue;
        }
        const brightness = light[k];
        const color = group[k] * LEVELS + Math.min(LEVELS - 1, Math.floor(brightness * LEVELS));
        const character = glyph[k] ? String.fromCharCode(glyph[k]) : RAMP[Math.min(RAMP.length - 1, Math.floor(brightness * RAMP.length))];
        if (current && current.color === color) current.text += character;
        else {
          current = { skip, text: character, color };
          runs.push(current);
        }
        skip = 0;
      }
      output.push(runs);
    }
    return output;
  }
  return { frame };
}

// The palette `color` indexes: LEVELS brightnesses for a fish's five materials at each of BANDS
// depths (deeper is darker and fades toward the water's color), then the ripples and the prompt.
export function colors(background) {
  const bg = /^#[0-9a-f]{6}/i.test(background ?? '') ? [1, 3, 5].map(i => parseInt(background.slice(i, i + 2), 16)) : [16, 18, 20];
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const out = [];
  const shades = (base, floor, veil = 0) => {
    for (let level = 0; level < LEVELS; level++) {
      const shade = floor + (1 - floor) * Math.pow(level / (LEVELS - 1), .85);
      out.push(hex(mix(base.map(v => v * shade), bg, veil)));
    }
  };
  for (let band = 0; band < BANDS; band++)
    for (let material = 0; material < MATERIALS; material++) {
      const depth = band / (BANDS - 1) * DEEPEST, sunk = mix(PALETTE[material], DEEP, depth * .36);
      shades(sunk, material === EYE ? .5 : .3, material === FIN ? .22 + depth * .12 : depth * .2);
    }
  for (let level = 0; level < LEVELS; level++) out.push(hex(mix(bg, [120, 196, 214], .1 + .5 * level / (LEVELS - 1)))); // water
  for (let level = 0; level < LEVELS; level++) out.push(hex(mix(bg, [130, 200, 214], .42))); // prompt
  return out;
}
