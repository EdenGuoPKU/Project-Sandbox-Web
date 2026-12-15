'use strict';

// 相邻田区共享不规则边界。每区按附近道路与地方耕作方向分条，
// 同组条田使用同一条缓弯曲线，田头沿界线逐条收进。
function winterFields({ width: MW, height: MH, countryside: config }, network, mask, random, plant, onRidge) {
  const fields = [],
    seeds = [],
    road = [],
    size = 89,
    rand = random(900),
    edge = random(901);
  for (const r of network.routes)
    if (r.grade !== 3) for (let i = 0; i < r.pts.length; i += 7) road.push(r.pts[i]);
  for (let j = -1; j <= MH / size + 1; j++)
    for (let i = -1; i <= MW / size + 1; i++) {
      seeds.push({ x: (i + 0.08 + rand() * 0.84) * size, y: (j + 0.08 + rand() * 0.84) * size });
    }
  function direction(x, y) {
    let angle = 0,
      min = Infinity;
    for (const [u, v, degrees] of config.tillage) {
      const d = (x - u) ** 2 + (y - v) ** 2;
      if (d < min) {
        min = d;
        angle = (degrees * pi) / 180;
      }
    }
    let near = 85 ** 2,
      roadAngle = angle;
    for (const p of road) {
      const d = (x - p.x) ** 2 + (y - p.y) ** 2;
      if (d < near) {
        near = d;
        roadAngle = p.angle;
      }
    }
    if (near < 85 ** 2) {
      const delta = roadAngle - angle;
      angle += Math.atan2(Math.sin(2 * delta), Math.cos(2 * delta)) * 0.27 * (1 - near / 85 ** 2);
    }
    return angle + (rand() - 0.5) * 0.36;
  }
  // 在局部坐标里，离本田区中心更近的半平面限定每行耕作的起止点。
  function sow(center) {
    const { x, y } = center;
    if (x < -60 || y < -60 || x > MW + 60 || y > MH + 60 || rand() < 0.1) return;
    const angle = direction(x, y),
      u = Math.cos(angle),
      v = Math.sin(angle);
    const planes = [];
    for (const other of seeds) {
      const dx = other.x - x,
        dy = other.y - y,
        d = dx * dx + dy * dy;
      if (d && d < 6 * size * size) planes.push([dx * u + dy * v, dy * u - dx * v, d * 0.5]);
    }
    const bend = (rand() - 0.5) * 0.00155,
      phase = rand() * TAU;
    const bow = (t) => bend * t * t + 1.3 * Math.sin(phase + t * 0.035);
    const point = (t, h) => [x + t * u - (h + bow(t)) * v, y + t * v + (h + bow(t)) * u];
    function limits(h) {
      let a = -size,
        b = size;
      for (const [dx, dy, c] of planes) {
        if (Math.abs(dx) < 0.001) {
          if (dy * h > c) return [1, 0];
          continue;
        }
        let t = (c - dy * h) / dx;
        // 用弯曲后的行高修正端点，防止长条田互相穿插。
        if (Math.abs(t) < size && Math.abs(dy) < 3 * Math.abs(dx)) t = (c - dy * (h + bow(t))) / dx;
        if (dx < 0) a = Math.max(a, t);
        else b = Math.min(b, t);
      }
      return [a, b];
    }
    const family = (rand() * config.crops.length) | 0;
    for (let h = -size + rand() * 14; h < size; ) {
      const w = 6.3 + rand() * 10.8,
        top = h,
        bottom = h + w;
      h = bottom + 0.19 + rand() * 0.54;
      const [a, b] = limits(top),
        [c, d] = limits(bottom);
      if (b - a < 12 || d - c < 12 || rand() < 0.075) continue;
      const left = Math.max(a, c),
        right = Math.min(b, d);
      if (right - left < 12) continue;
      // 按横断面分段，碰到路、水、院落或密林时仅截去局部。
      let start = null,
        steep = 0,
        trees = 0;
      function end(t) {
        if (start === null) return;
        const len = t - start;
        if (len > 15 && steep < len * 0.39 && trees < len * 0.42) {
          const l = start + rand() * 2.8,
            r = t - rand() * 2.8;
          // 斜田头只延伸到相邻田区的边缘，向外延伸前再查道路与岸线。
          function extend(h, room, direction, origin) {
            let limit = 0;
            for (let j = 1; j <= Math.min(room, 9); j++) {
              const [px, py] = point(origin + j * direction, h);
              if (
                px < 0 ||
                py < 0 ||
                px >= MW ||
                py >= MH ||
                mask[(Math.floor(px) + Math.floor(py) * MW) * 4]
              )
                break;
              limit = j;
            }
            return origin + limit * direction;
          }
          const l0 = start === left ? extend(top, left - a, -1, l) : l,
            l1 = start === left ? extend(bottom, left - c, -1, l) : l;
          const r0 = t === right ? extend(top, b - right, 1, r) : r,
            r1 = t === right ? extend(bottom, d - right, 1, r) : r;
          const at = (s, f) => point(mix(mix(l0, l1, f), mix(r0, r1, f), s), mix(top, bottom, f));
          const [mx, my] = at(0.5, 0.5),
            pale = onRidge(mx, my, 12);
          const choice = rand() < 0.45 ? family : (rand() * config.crops.length) | 0;
          const tone = config.crops[choice],
            alpha = (pale ? 0.14 : 1) * (0.48 + rand() * 0.23) * (1 - (steep / len) * 1.85);
          const border = new Path2D(),
            rows = new Path2D(),
            chaff = new Path2D(),
            ridge = new Path2D();
          function trace(path, f, from, to) {
            const steps = Math.ceil(len / 10);
            path.moveTo(...at(from, f));
            for (let i = 1; i <= steps; i++) path.lineTo(...at(mix(from, to, i / steps), f));
          }
          const steps = Math.ceil(len / 8);
          for (let i = 0; i <= steps; i++) border.lineTo(...at(i / steps, 0));
          for (let i = steps; i >= 0; i--) border.lineTo(...at(i / steps, 1));
          border.closePath();
          trace(ridge, 1, 0.02, 0.98);
          const n = Math.floor(w / (0.85 + rand() * 0.65));
          for (let i = 1; i < n; i++) {
            const f = i / n;
            trace(rows, f, rand() * 0.13, 0.87 + rand() * 0.13);
            if (choice === 0 || choice === 3)
              for (let j = 0; j < len / 5; j++) {
                const [px, py] = at(0.04 + rand() * 0.92, f);
                chaff.moveTo(px, py);
                chaff.lineTo(px + 0.18 + rand() * 0.26, py - 0.19 - rand() * 0.45);
              }
          }
          fields.push({ border, rows, chaff, ridge, tone, alpha, mx, my, r: len * 0.56 + w });
          if (!pale && edge() < 0.26) {
            const s = 0.09 + edge() * 0.82; // 树丛随弯曲田埂展开，间杂缺口。
            for (let i = 0, n = 2 + edge() ** 2 * 8; i < n; i++) {
              const [px, py] = at(clamp(s + ((i - n * 0.5) * 3.7) / len, 0, 1), 1);
              plant(
                px + edge() * 7 - 3.5,
                py + edge() * 6 - 3,
                0.88 + edge() * 1.82,
                (edge() * 32) | 0,
                'hedge',
              );
            }
          }
        }
        start = null;
        steep = trees = 0;
      }
      for (let t = left; t < right; t += 2) {
        let blocked = false,
          green = 0,
          blue = 0;
        for (let f = 0; f < 1.01; f += 0.2) {
          const [px, py] = point(t, top + f * w),
            i = 4 * (Math.floor(px) + Math.floor(py) * MW);
          if (px < 0 || py < 0 || px >= MW || py >= MH || mask[i]) {
            blocked = true;
            break;
          }
          if (mask[i + 1]) green++;
          if (mask[i + 2]) blue++;
        }
        if (blocked || blue >= 3) {
          end(t - 1);
          continue;
        }
        start ??= t;
        steep += green / 3;
        trees += blue / 3;
      }
      end(right);
    }
  }
  for (const p of seeds) sow(p);
  return fields;
}

function paintFields(c, fields, k, [l, t, u, v]) {
  for (const p of fields) {
    if (p.mx + p.r < l || p.mx - p.r > u || p.my + p.r < t || p.my - p.r > v) continue;
    c.globalAlpha = p.alpha;
    c.fillStyle = p.tone;
    c.fill(p.border);
    c.lineWidth = 0.26;
    c.strokeStyle = '#f5db9b56';
    c.stroke(p.ridge);
    if (k > 1) {
      c.strokeStyle = '#65431e46';
      c.lineWidth = 0.135;
      c.stroke(p.rows);
      if (k > 2.5) {
        c.strokeStyle = '#ffe7ad9a';
        c.lineWidth = 0.16;
        c.stroke(p.chaff);
      }
    }
  }
  c.globalAlpha = 1;
}
