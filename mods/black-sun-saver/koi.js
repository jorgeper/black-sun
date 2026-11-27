// Stateful, offline koi simulation. Each instance owns four fish and their path histories.
export function createKoi() {
  let time = 0,
    previousTime = 0;
  const canvas = {
    clientWidth: 7,
    clientHeight: 5
  };
  const ramp = ' .,:;irsXA253hMHGS#9B&@';
  const sin = Math.sin,
    cos = Math.cos,
    PI = Math.PI;
  // Each fish follows independent, smoothly changing targets in world coordinates.
  const swimmers = Array.from({
    length: 4
  }, (_, id) => ({
    x: (id - 1) * 1.25,
    y: (id % 2 - .5) * 1.3,
    heading: id * 2.1,
    turn: 0,
    targetX: 0,
    targetY: 0,
    remaining: 0,
    speed: .25 + id * .015,
    depth: id * .28,
    history: Array.from({
      length: 100
    }, (_, j) => ({
      x: (id - 1) * 1.25 - j * .04 * Math.cos(id * 2.1),
      y: (id % 2 - .5) * 1.3 - j * .04 * Math.sin(id * 2.1)
    }))
  }));

  function updateSwimmers(dt) {
    const scale = Math.min(canvas.clientWidth / 7, canvas.clientHeight / 5);
    const limitX = Math.max(.8, canvas.clientWidth / (2 * scale) - 1.6);
    const limitY = Math.max(.8, canvas.clientHeight / (2 * scale) - 1.6);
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
        if (distance < .8 && distance > .001) {
          dx += (swimmer.x - other.x) / distance * (.8 - distance) * 2;
          dy += (swimmer.y - other.y) / distance * (.8 - distance) * 2;
        }
      }
      const desired = Math.atan2(dy, dx);
      const difference = Math.atan2(Math.sin(desired - swimmer.heading), Math.cos(desired - swimmer.heading));
      const maxTurn = swimmer.speed / 1.2;
      const targetTurn = Math.max(-maxTurn, Math.min(maxTurn, difference * .35));
      swimmer.turn += (targetTurn - swimmer.turn) * (1 - Math.exp(-dt * 1.8));
      swimmer.heading += swimmer.turn * dt;
      const speed = swimmer.speed;
      swimmer.x += Math.cos(swimmer.heading) * speed * dt;
      swimmer.y += Math.sin(swimmer.heading) * speed * dt;
      const previous = swimmer.history[0];
      if (Math.hypot(swimmer.x - previous.x, swimmer.y - previous.y) >= .018) {
        swimmer.history.unshift({
          x: swimmer.x,
          y: swimmer.y
        });
        if (swimmer.history.length > 200) swimmer.history.pop();
      }
    }
  }

  function frame(W, H, aspect, elapsed) {
    time = elapsed;
    const dt = Math.max(0, Math.min(.15, elapsed - previousTime));
    previousTime = elapsed;
    canvas.clientWidth = W * aspect;
    canvas.clientHeight = H;
    updateSwimmers(dt);
    const width = W * aspect,
      height = H;
    const cell = aspect,
      row = 1,
      cols = W,
      rows = H;
    const depth = new Float32Array(W * H).fill(-Infinity);
    const light = new Float32Array(W * H);
    const material = new Uint8Array(W * H);
    const model = false,
      scale = Math.min(width / 7, height / 5);

    function fish(cx, cy, heading, id) {
      const swimmer = swimmers[id];
      const phase = time * 2 + id * 2,
        tilt = model ? .6 : 0,
        rotation = model ? time * .22 : heading;
      const size = model ? 1 : .72 * (1 - swimmer.depth * .24);
      // Sections follow the head's recorded route by distance, making the tail trail turns.
      const spine = [];
      let segment = 0;
      let covered = 0;
      const trail = [{
        x: swimmer.x,
        y: swimmer.y
      }, ...swimmer.history];
      for (let sample = 0; sample <= 160; sample++) {
        const distance = sample / 160 * 2.7 * size;
        while (segment < trail.length - 2) {
          const length = Math.hypot(trail[segment].x - trail[segment + 1].x, trail[segment].y - trail[segment + 1].y);
          if (covered + length >= distance) break;
          covered += length;
          segment++;
        }
        const front = trail[segment],
          back = trail[segment + 1];
        const length = Math.hypot(front.x - back.x, front.y - back.y);
        const fraction = Math.min(1, (distance - covered) / Math.max(.00001, length));
        spine.push({
          x: front.x + (back.x - front.x) * fraction,
          y: front.y + (back.y - front.y) * fraction,
          angle: length > .00001 ? Math.atan2(front.y - back.y, front.x - back.x) : heading
        });
      }

      function transform(p) {
        let [x, y, z] = p;
        const bend = Math.max(0, (.65 - x) / 2);
        y += sin(phase + x * 2.8) * bend * bend * .085;
        if (model) {
          const Y = y * cos(tilt) - z * sin(tilt),
            Z = y * sin(tilt) + z * cos(tilt);
          return [x * cos(rotation) - Y * sin(rotation), x * sin(rotation) + Y * cos(rotation), Z];
        }
        const position = Math.max(0, Math.min(159.999, (1.06 - x) / 2.7 * 160));
        const index = Math.floor(position),
          fraction = position - index;
        const a = spine[index],
          b = spine[index + 1];
        const angle = a.angle + Math.atan2(sin(b.angle - a.angle), cos(b.angle - a.angle)) * fraction;
        return [a.x + (b.x - a.x) * fraction - cx - y * size * sin(angle),
          a.y + (b.y - a.y) * fraction - cy + y * size * cos(angle), z * size - swimmer.depth
        ];
      }

      function plot(p, n, mat) {
        let q = transform(p),
          end = transform(p.map((v, i) => v + n[i] * .01));
        let normal = end.map((v, i) => (v - q[i]) * 100),
          len = Math.hypot(...normal),
          brightness = .16 + .84 * Math.max(0, (-normal[1] * .18 + normal[2] * .98) / len);
        let x = Math.floor((width / 2 + (cx + q[0]) * scale) / cell),
          y = Math.floor((height / 2 + (cy + q[1]) * scale) / row);
        if (x < 0 || y < 0 || x >= cols || y >= rows) return;
        let k = y * cols + x;
        if (q[2] > depth[k]) {
          depth[k] = q[2];
          light[k] = brightness * (model ? 1 : 1 - swimmer.depth * .35);
          material[k] = mat
        }
      }
      // Elliptical sections form a slender volumetric body, with a rounded head and narrow peduncle.
      function radius(u) {
        return .025 + .225 * Math.pow(sin(PI * u), .75) * (.55 + .55 * u)
      }
      for (let u = .006; u < .998; u += .006) {
        let x = -.95 + u * 2,
          r = radius(u),
          dr = (radius(Math.min(.999, u + .002)) - radius(Math.max(.001, u - .002))) / .008;
        for (let a = 0; a < PI * 2; a += .027) {
          let y = r * cos(a),
            z = r * .74 * sin(a),
            patch = sin(x * 9 + id * 3) + sin(a * 3 + x * 4) + cos(x * 15 - a);
          let mat = patch > .65 ? 1 : patch < -.9 ? 2 : 0;
          plot([x, y, z], [-dr, cos(a), sin(a) / .74], mat)
        }
      }
      // A forked caudal fin, with tapering rays and a traveling bend.
      for (let u = 0; u < 1; u += .009)
        for (let v = -1; v < 1; v += .018) {
          let x = -.94 - u * (.56 - .19 * (1 - Math.abs(v))),
            y = v * (.025 + u * .32),
            z = .018 * sin(v * 20) * u;
          plot([x, y, z], [.05, -.1, 1], 0)
        }
      for (let side of [-1, 1])
        for (let u = 0; u < 1; u += .018)
          for (let v = 0; v < 1; v += .025) {
            let x = .35 - u * .49,
              y = side * (.12 + sin(u * PI) * v * .3),
              z = -.05 + sin(time * 1.4 + id) * v * .025;
            plot([x, y, z], [0, -side * .3, 1], 0)
          }
      // Raised dorsal ridge and dark eyes retain definition at terminal resolution.
      for (let u = 0; u < 1; u += .015)
        for (let v = 0; v < 1; v += .035) plot([-.5 + u * .85, 0, .13 + sin(u * PI) * v * .16], [0, -.5, 1], 0);
      for (let side of [-1, 1])
        for (let a = 0; a < PI * 2; a += .2)
          for (let r = 0; r < .034; r += .009) plot([.86 + r * cos(a), side * .095 + r * sin(a), .082], [0, 0, 1], 2);
    }
    if (model) fish(0, 0, 0, 0);
    else swimmers.forEach((swimmer, id) => fish(swimmer.x, swimmer.y, swimmer.heading, id));
    const output = [];
    for (let y = 0; y < H; y++) {
      const runs = [];
      let skip = 0,
        current = null;
      for (let x = 0; x < W; x++) {
        const k = y * W + x;
        if (depth[k] === -Infinity) {
          skip++;
          current = null;
          continue;
        }
        const m = material[k];
        const brightness = light[k] * (m === 2 ? .32 : 1);
        const level = Math.min(15, Math.floor(brightness * 15));
        const color = m * 16 + level;
        const character = ramp[Math.max(1, Math.min(ramp.length - 1, Math.floor(brightness * (ramp.length - 1))))];
        if (current && current.color === color) current.text += character;
        else {
          current = {
            skip,
            text: character,
            color
          };
          runs.push(current);
        }
        skip = 0;
      }
      output.push(runs);
    }
    return output;
  }
  return {
    frame
  };
}

export function colors() {
  const palette = [
    [213, 211, 195],
    [184, 98, 88],
    [91, 94, 96]
  ];
  return palette.flatMap(base => Array.from({
    length: 16
  }, (_, level) => {
    const shade = .32 + .68 * level / 15;
    return '#' + base.map(channel => Math.round(channel * shade).toString(16).padStart(2, '0')).join('');
  }));
}
