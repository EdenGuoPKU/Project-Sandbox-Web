'use strict';

// 曲线通过每个控制点。线、桥与接续检查共用取样结果，缩放时不再求交。
function routeGeometry(id, raw, w0, w1, river, grade) {
  const pts = [],
    rand = architectureSeed([...id].reduce((s, ch) => (31 * s + ch.charCodeAt(0)) | 0, 1805));
  let distance = 0;
  for (let i = 0; i < raw.length - 2; i += 2) {
    const [x, y, u, v] = raw.slice(i, i + 4),
      len = Math.hypot(u - x, v - y);
    const steps = Math.ceil(len / (river ? 1.18 : 2.2));
    const rough = river ? Math.min(len / 16, w0 * 0.55) : [0.08, 0.32, 0.48, 0.07][grade];
    const before = Math.max(0, i - 2),
      after = Math.min(raw.length - 2, i + 4),
      phase = rand() * TAU;
    for (let j = 0; j < steps; j++) {
      const t = j / steps,
        r = 1 - t,
        s = (j * len) / steps;
      // 端点处的扰动及其一阶导数收敛至零，保留支流和道路的接点。
      const wiggle =
        rough * Math.sin(pi * t) ** 2 * (Math.sin(s * 0.206 + phase) + 0.19 * Math.sin(s * 0.48 + phase));
      const axis = (k) => {
        const a = raw[i + k],
          b = raw[i + 2 + k],
          m = river ? 0.46 : 0.28;
        return (
          a +
          (b - a) * t * t * (3 - 2 * t) +
          m * t * r * (r * (b - raw[before + k]) - t * (raw[after + k] - a))
        );
      };
      const px = axis(0) - ((v - y) / len) * wiggle,
        py = axis(1) + ((u - x) / len) * wiggle;
      const prev = pts.at(-1);
      if (prev) distance += Math.hypot(px - prev.x, py - prev.y);
      pts.push({ x: px, y: py, d: distance });
    }
  }
  const x = raw.at(-2),
    y = raw.at(-1);
  distance += Math.hypot(x - pts.at(-1).x, y - pts.at(-1).y);
  pts.push({ x, y, d: distance });
  const path = new Path2D(),
    left = [],
    right = [],
    marks = new Path2D(),
    light = new Path2D(),
    edge = new Path2D();
  let l = Infinity,
    b = -Infinity,
    r = -Infinity,
    t = Infinity;
  pts.forEach((p, i) => {
    const a = pts[i - 1] || p,
      z = pts[i + 1] || p;
    const ang = Math.atan2(z.y - a.y, z.x - a.x),
      cos = Math.cos(ang),
      sin = Math.sin(ang);
    p.angle = ang;
    p.width =
      mix(w0, w1, p.d / distance) *
      (river ? 1 + 0.109 * Math.sin(p.d * 0.13) + 0.046 * Math.cos(p.d * 0.39) : 1);
    path.lineTo(p.x, p.y);
    l = Math.min(l, p.x);
    r = Math.max(r, p.x);
    t = Math.min(t, p.y);
    b = Math.max(b, p.y);
    const offset = (d, f = 0) => [p.x - sin * d + cos * f, p.y + cos * d + sin * f];
    if (river) {
      left.push(offset(p.width / 2));
      right.push(offset(-p.width / 2));
      if (rand() < 0.71) {
        const d = p.width * (rand() - 0.5) * 0.54;
        light.moveTo(...offset(d));
        light.lineTo(...offset(d + 0.11, 0.55 + rand() * 1.15));
      }
      for (const side of [-1, 1]) {
        if (rand() > 0.54) continue;
        const d = side * (p.width * 0.5 + 0.47);
        marks.moveTo(...offset(d));
        marks.lineTo(...offset(d + side * (0.34 + rand() * 1.1), rand() * 0.9));
      }
    } else if (grade === 3) {
      for (const side of [-1, 1]) {
        marks.moveTo(...offset(side * (1.9 + rand() * 0.45)));
        marks.lineTo(...offset(side * (3.5 + rand() * 1.6), 0.5 + rand() * 0.74));
      }
    } else if (rand() < 0.7) {
      const d = (rand() - 0.5) * p.width * 0.76;
      marks.moveTo(...offset(d));
      marks.lineTo(...offset(d, 0.4 + rand() * 0.8));
    }
  });
  if (river) {
    for (const p of left.concat(right.reverse())) edge.lineTo(...p);
    edge.closePath();
  }
  return { id, pts, path, edge, marks, light, grade, w: w0, box: [l, t, r, b] };
}

function createRoutes({ streams: water, tracks: roads, ponds: areas }) {
  const rivers = water.map(([id, a, b, path]) => routeGeometry(id, path, a, b, true));
  const routes = roads
    .map(([id, grade, path]) => {
      const w = [3.1, 1.95, 1.08, 2.35][grade];
      return routeGeometry(id, path, w, w, false, grade);
    })
    .sort((a, b) => b.grade - a.grade);
  const bridges = findBridges(routes, rivers);
  const check = document.createElement('canvas').getContext('2d'),
    mouths = [];
  const ponds = areas.map((p) => ({ ...p, art: pondArt(p) }));
  for (const stream of rivers) {
    for (const pts of [stream.pts.slice(0, 34), stream.pts.slice(-34).reverse()]) {
      const p = pts[0],
        pool = ponds.find((q) => check.isPointInPath(q.art.bank, p.x, p.y));
      if (!pool) continue;
      const i = pts.findIndex((q) => !check.isPointInPath(pool.art.bank, q.x, q.y));
      if (i < 1) continue;
      const mouth = new Path2D();
      const reach = pts.slice(Math.max(0, i - 6), i + 3);
      for (const q of reach) mouth.lineTo(q.x, q.y);
      mouths.push({ mouth, width: p.width * 0.82, from: reach[0], to: pts[i] });
    }
  }
  function paint(c, k, [L, T, R, B], showWater, showRoads) {
    const visible = ({ box: [l, t, r, b] }) => l < R + 10 && t < B + 10 && r > L - 10 && b > T - 10;
    const stroke = (path, w, color, dash = []) => {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.setLineDash(dash);
      c.stroke(path);
    };
    c.save();
    c.lineJoin = c.lineCap = 'round';
    if (showWater) {
      const shown = rivers.filter(visible);
      const min = Math.min(3.15, 1.15 / k);
      for (const { path, w } of shown) stroke(path, w + 4.5, '#3c542c36');
      for (const { edge, path } of shown) {
        stroke(edge, 0.98, '#584f36be');
        stroke(edge, 0.62, '#f5d59f');
        stroke(path, min, '#365658');
      }
      for (const { edge, path } of shown) {
        c.fillStyle = '#426568';
        c.fill(edge);
        stroke(path, min, '#385e64');
      }
      for (const { marks, light, path, w } of shown) {
        stroke(path, w * 0.66, k < 0.85 ? '#73989c' : '#81a1a0');
        if (k > 1.1) {
          stroke(light, 0.2, '#dce7c9b3');
          stroke(marks, 0.16, '#655233bc');
        }
      }
      paintPonds(c, k, [L, T, R, B]);
      // 水面盖过河口后，沿入水段补回水色，避免岸线与芦苇横断河道。
      for (const { mouth, width, from, to } of mouths) {
        const wash = c.createLinearGradient(from.x, from.y, to.x, to.y);
        wash.addColorStop(0, '#77979900');
        wash.addColorStop(0.84, '#779799');
        stroke(mouth, width, wash);
      }
    }
    if (showRoads) {
      const shown = routes.filter(visible),
        factor = Math.pow(Math.min(1.7, k), -0.58);
      for (const { grade, path, marks } of shown)
        if (grade === 3) {
          stroke(path, 10.8, '#53422555');
          stroke(path, 8.6, '#968456');
          stroke(path, 6.9, '#bea271');
          stroke(marks, 0.31, '#5e452ac4');
        }
      for (const { grade: g, path, w } of shown) {
        stroke(path, w + 2.1 * factor, g === 2 ? '#76513037' : '#67442179');
        stroke(
          path,
          w + (g === 0 ? 1.42 : 0.96) * factor,
          g === 2 ? '#8c683fb0' : g === 0 ? '#643614' : '#79502b',
        );
      }
      for (const { grade: g, path, w } of shown)
        stroke(path, w, g === 2 ? '#dfbe85' : g === 0 ? '#ffe2a4' : '#f5d59b');
      for (const { grade: g, path, w, marks } of shown) {
        if (g === 0) {
          stroke(path, w * 0.75, '#b3743d');
          stroke(path, w * 0.55, '#ffdfa0');
          stroke(path, 0.42, '#ad734859', [5, 1, 3, 1]);
        } else if (g !== 3) {
          stroke(path, w * 0.55, g === 2 ? '#97673966' : '#ab763d70', [4, 1, 6, 2]);
          stroke(path, w * 0.31, '#edcf9a');
        }
        if (k > 1.5 && g !== 3) stroke(marks, 0.13, '#72492c9c');
      }
      if (showWater)
        for (const bridge of bridges) {
          const { x, y, angle, length, width } = bridge;
          if (x < L - length || x > R + length || y < T - length || y > B + length) continue;
          c.save();
          c.translate(x, y);
          drawBridge(c, length, width, angle);
          c.restore();
        }
    }
    c.restore();
  }
  return { rivers, routes, bridges, ponds, paint };
  function findBridges(roads, rivers) {
    const bridges = [];
    for (const road of roads)
      for (const stream of rivers) {
        const [l, t, r, b] = stream.box,
          [x, y, u, v] = road.box;
        if (l > u || t > v || r < x || b < y) continue;
        for (let i = 1; i < road.pts.length; i++) {
          const a = road.pts[i - 1],
            z = road.pts[i],
            dx = z.x - a.x,
            dy = z.y - a.y;
          if (a.x < l - 3 || a.x > r + 3 || a.y < t - 3 || a.y > b + 3) continue;
          for (let j = 1; j < stream.pts.length; j++) {
            const p = stream.pts[j - 1],
              q = stream.pts[j];
            if (Math.abs(p.x - a.x) > 8 || Math.abs(p.y - a.y) > 8) continue;
            const ex = q.x - p.x,
              ey = q.y - p.y,
              det = dx * ey - dy * ex;
            if (Math.abs(det) < 1e-7) continue;
            const s = ((p.x - a.x) * ey - (p.y - a.y) * ex) / det,
              h = ((p.x - a.x) * dy - (p.y - a.y) * dx) / det;
            if (s < 0 || s > 1 || h < 0 || h > 1) continue;
            const X = a.x + s * dx,
              Y = a.y + s * dy;
            if (bridges.some((k) => Math.hypot(X - k.x, Y - k.y) < 0.01)) continue;
            const angle = Math.atan2(dy, dx),
              cross = Math.abs(Math.sin(angle - Math.atan2(ey, ex)));
            const length = Math.max(6, (p.width + 1.4) / Math.max(0.2, cross) + 3.6);
            bridges.push({
              x: X,
              y: Y,
              angle,
              cross,
              length,
              width: road.w + 1.32,
              road: road.id,
              river: stream.id,
            });
          }
        }
      }
    return bridges;
  }

  // Generate a restrained ink edge and small groups of reeds once in map space.
  // The paper grain is shared with the land. None of these marks encode depth.
  function pondArt({ points }) {
    let seed = 18051202;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const bank = new Path2D(),
      reeds = new Path2D(),
      straw = new Path2D();
    const light = new Path2D(),
      dark = new Path2D();
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...ys),
      b = Math.max(...ys);
    for (let i = 0; i < points.length; i++) {
      const [ax, ay] = points[(i + points.length - 1) % points.length];
      const [x, y] = points[i],
        [bx, by] = points[(i + 1) % points.length];
      const count = Math.ceil((Math.hypot(x - ax, y - ay) + Math.hypot(bx - x, by - y)) * 0.55);
      const rushes = rand() < 0.48;
      for (let j = 0; j < count; j++) {
        const f = j / count;
        // Quadratic curve from one segment midpoint to the next.
        const u = x + ((ax - x) * (1 - f) ** 2 + (bx - x) * f * f) / 2;
        const v = y + ((ay - y) * (1 - f) ** 2 + (by - y) * f * f) / 2;
        const px = u + 0.8 * Math.sin(v * 0.43 + u * 0.1) + (rand() - 0.5) * 0.65;
        const py = v + 0.9 * Math.cos(u * 0.37 - v * 0.12) + (rand() - 0.5) * 0.65;
        bank.lineTo(px, py);
        if (!rushes || rand() < 0.45) continue;
        for (let n = 0; n < 5; n++) {
          const a = px + rand() * 4 - 2,
            d = py + rand() * 3 - 1.5;
          const p = n % 3 ? reeds : straw;
          p.moveTo(a, d);
          p.lineTo(a + rand() * 1.4 - 0.5, d - 0.5 - rand() * 1.7);
        }
      }
    }
    bank.closePath();
    for (let y = t; y < b; y += 1.7 + rand() * 1.8) {
      for (let x = l + rand() * 11; x < r; x += 5 + rand() * 14) {
        const p = rand() < 0.6 ? light : dark,
          v = y + rand() * 1.7,
          w = 1 + rand() * 5.5;
        p.moveTo(x, v);
        p.quadraticCurveTo(x + w * 0.55, v + rand() * 0.65 - 0.32, x + w, v - 0.14);
        if (rand() < 0.3) {
          p.moveTo(x - 1, v + 0.74);
          p.lineTo(x + w * 0.35, v + 0.66);
        }
      }
    }
    return { bank, reeds, straw, light, dark, l, r, t, b };
  }
  function paintPonds(c, k, [L, T, R, B]) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    function ink(path, w, color) {
      c.lineWidth = w;
      c.strokeStyle = color;
      c.stroke(path);
    }
    for (const pond of ponds) {
      const { bank, reeds, straw, light, dark, l, r, t, b } = pond.art;
      if (r + 10 < L || b + 10 < T || l - 10 > R || t - 10 > B) continue;
      ink(bank, 14, '#74744318');
      ink(bank, 7, '#706d405e');
      ink(bank, 3.5, '#90744894');
      ink(bank, 1.8, '#dfc699');
      c.save();
      c.clip(bank);
      const wash = c.createLinearGradient(l, t, l + (r - l) * 0.12, b);
      wash.addColorStop(0, '#95aaa1');
      wash.addColorStop(0.38, '#688789');
      wash.addColorStop(0.72, '#799798');
      wash.addColorStop(1, '#9eafa3');
      c.fillStyle = wash;
      c.fillRect(l - 3, t - 3, r - l + 6, b - t + 6);
      ink(bank, 23, '#c0c8a01f');
      ink(bank, 13, '#dcd4a722');
      ink(bank, 7, '#fff1c860');
      ink(bank, 6.3, '#78938d9c');
      ink(dark, 0.35, '#304e5245');
      ink(light, 0.38, '#fff5d469');
      c.restore();
      ink(bank, 0.36 + 0.46 / k, '#404d39c0');
      ink(reeds, 0.39, '#514924ad');
      ink(straw, 0.34, '#f0d194bf');
    }
    c.restore();
  }
}
