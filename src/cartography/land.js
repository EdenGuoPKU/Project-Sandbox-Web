'use strict';

function createLandscape(map, network, towns, contours) {
  const { width: MW, height: MH, sites, countryside: config } = map;
  const start = performance.now(),
    mask = landMask();
  const trees = [],
    counts = { wood: 0, orchard: 0, bank: 0, hedge: 0, yard: 0 };
  const stamps = winterTrees();
  // 林下铺一层低对比的灰绿底色，随树冠疏密渐隐，保留原有坡面明暗。
  const litter = document.createElement('canvas');
  litter.width = litter.height = 48;
  const floor = litter.getContext('2d');
  const fade = floor.createRadialGradient(24, 24, 4, 24, 24, 24);
  fade.addColorStop(0, '#4859418c');
  fade.addColorStop(0.61, '#69714553');
  fade.addColorStop(1, '#535d3700');
  floor.fillStyle = fade;
  floor.fillRect(0, 0, 48, 48);
  const random = (n) => architectureSeed(config.seed + n * 7919);
  const ridges = config.ridges.map(([name, w, h, angle]) => {
    const [x, y] = sites[name];
    const a = (angle * pi) / 180;
    return { x, y, w, h, u: Math.cos(a), v: Math.sin(a) };
  });
  function onRidge(x, y, margin = 0) {
    return ridges.some((p) => {
      const dx = x - p.x,
        dy = y - p.y;
      return (
        ((dx * p.u + dy * p.v) / (p.w + margin)) ** 2 + ((dx * p.v - dy * p.u) / (p.h + margin)) ** 2 < 1
      );
    });
  }
  // 蓝通道登记树间距。完整树贴图（含东南侧投影）都要避开地物。
  function reserve(x, y, s, gap, clearance = gap) {
    if (x < s || x >= MW - s || y < s || y >= MH - s || onRidge(x, y, s * 1.6)) return false;
    const l = Math.floor(x - s),
      right = Math.floor(x + s);
    for (let j = Math.floor(y - s); j <= y + s; j++) {
      for (let i = l; i <= right; i++) {
        const n = (i + j * MW) * 4;
        if (
          mask[n] ||
          (mask[n + 2] && Math.abs(x - i - 0.5) < clearance && Math.abs(y - j - 0.5) < clearance)
        )
          return false;
      }
    }
    for (let j = Math.floor(y - gap); j <= y + gap; j++)
      for (let i = Math.floor(x - gap); i <= x + gap; i++) mask[(i + j * MW) * 4 + 2] = 255;
    return true;
  }
  function plant(x, y, r, id, kind) {
    const s = (r * 64) / 30;
    if (!reserve(x, y, s, r * (kind === 'wood' ? 0.58 : 0.85), r * 0.72)) return false;
    trees.push({ x, y, s, id, kind });
    counts[kind]++;
    return true;
  }
  // 保留成排果树，林斑再向园外扩展。
  config.orchards.forEach(([x, y, n, m, angle, d], i) => {
    const a = (angle * pi) / 180,
      u = d * Math.cos(a),
      v = d * Math.sin(a),
      rand = random(i + 200);
    for (let j = 0; j < m; j++)
      for (let k = 0; k < n; k++) {
        if (rand() < 0.09) continue;
        plant(
          x + u * k - v * j + rand() - 0.5,
          y + u * j + v * k + rand() - 0.5,
          1.52 + rand() * 0.65,
          [2, 5, 7, 8, 10, 12, 18, 25][Math.floor(rand() * 8)],
          'orchard',
        );
      }
  });
  const foliage = [0, 3, 5, 8, 10, 13, 15, 18, 20, 23, 25, 28, 30, 1, 7, 9, 17, 19];
  config.woods.forEach(([x, y, w, h, angle, density], i) => {
    const a = (angle * pi) / 180,
      u = Math.cos(a),
      v = Math.sin(a),
      rand = random(i + 1);
    const phase = rand() * TAU;
    for (let j = 0; j < w * h * density * 0.68; j++) {
      const t = rand() * TAU,
        q = Math.sqrt(rand());
      const edge =
        1 + 0.14 * Math.sin(t * 5 + phase) + 0.08 * Math.sin(t * 9) + 0.06 * Math.sin(t * 17 + phase);
      const dx = w * q * Math.cos(t) * edge,
        dy = h * q * Math.sin(t) * edge;
      const px = x + dx * u - dy * v,
        py = y + dx * v + dy * u;
      const patch = Math.sin(px * 0.087 + phase) + Math.cos(py * 0.16) + Math.sin((px + py) * 0.22);
      if (patch < -1.48 || (q > 0.82 && rand() < (q - 0.82) * 3.6)) continue;
      plant(
        px,
        py,
        (1.22 + rand() * 1.92) * (1.09 - q * 0.2),
        foliage[Math.floor(rand() * foliage.length)],
        'wood',
      );
    }
  });
  // 在部分林斑外围留下小丛与空地，降低突变的林缘密度。
  const fringe = random(363);
  for (const [x, y, w, h, angle] of config.woods) {
    const a = (angle * pi) / 180;
    for (let i = 0; i < (w + h) / 18; i++) {
      const t = fringe() * TAU,
        dx = w * Math.cos(t) * 1.12,
        dy = h * Math.sin(t) * 1.12;
      const cx = x + Math.cos(a) * dx - Math.sin(a) * dy,
        cy = y + Math.sin(a) * dx + Math.cos(a) * dy;
      for (let j = 0; j < 7; j++)
        plant(
          cx + fringe() * 16 - 8,
          cy + fringe() * 14 - 7,
          0.82 + fringe() * 1.42,
          (fringe() * 32) | 0,
          'wood',
        );
    }
  }
  for (const [x, y, w, h] of config.copses) {
    for (let j = 0; j < w * h * 0.18; j++) {
      const a = fringe() * TAU,
        r = Math.sqrt(fringe());
      plant(
        x + w * r * Math.cos(a),
        y + h * r * Math.sin(a),
        1.17 + fringe() * 1.69,
        (fringe() * 32) | 0,
        'yard',
      );
    }
  }
  // 分段落在一侧河岸或田间路旁，保留两段树丛之间的空地。
  const bankRand = random(400);
  for (const p of [...network.rivers, ...network.routes]) {
    if (p.grade === 3) continue;
    const bank = p.grade === undefined;
    let end = 0,
      side = 1,
      active = false;
    for (const q of p.pts) {
      if (q.d > end) {
        end = q.d + 14 + bankRand() * 42;
        side = bankRand() < 0.5 ? -1 : 1;
        active = bankRand() < (bank ? 0.76 : p.grade === 0 ? 0.23 : 0.13);
      }
      if (!active || bankRand() > (bank ? 0.56 : 0.32)) continue;
      const r = (bank ? 1.01 : 0.87) + bankRand() * 1.76,
        offset = side * (q.width / 2 + r * 2.22 + 1.2 + bankRand() * (bank ? 4 : 3));
      plant(
        q.x - Math.sin(q.angle) * offset,
        q.y + Math.cos(q.angle) * offset,
        r,
        bank && bankRand() < 0.34 ? 4 : Math.floor(bankRand() * 32),
        bank ? 'bank' : 'hedge',
      );
    }
  }
  // 小簇枯枝、灌木只沿部分河段生长，不把溪岸描成连续的深色线。
  const rush = random(444);
  for (const river of network.rivers) {
    for (const q of river.pts) {
      if (rush() > 0.094) continue;
      const side = rush() < 0.5 ? -1 : 1;
      for (let i = 0; i < 6; i++) {
        const r = 0.46 + rush() * 0.69,
          d = (q.width / 2 + 2.4 * r + 1.3 + rush() * 3) * side;
        const dx = Math.cos(q.angle),
          dy = Math.sin(q.angle),
          f = rush() * 12 - 6;
        plant(q.x - d * dy + f * dx, q.y + d * dx + f * dy, r, [4, 8, 12, 17, 18, 19][i], 'bank');
      }
    }
  }
  // 延续 B2 水岸笔触。按河道弯折程度及池岸控制点添加间断的湿草与灌丛。
  const reeds = [];
  function thicket(x, y, angle) {
    const u = Math.cos(angle),
      v = Math.sin(angle);
    for (let i = 0; i < 19; i++) {
      const a = rush() * 22 - 11,
        b = rush() * 11 - 5.5;
      const px = x + a * u - b * v,
        py = y + a * v + b * u;
      if (i < 7) plant(px, py, 0.8 + rush() * 1.95, (rush() * 32) | 0, 'bank');
      else if (reserve(px, py, 1.65, 1.25)) reeds.push({ x: px, y: py, s: 1.65, id: (rush() * 6) | 0 });
    }
  }
  for (const river of network.rivers) {
    const pts = river.pts;
    for (let j = 8; j < pts.length - 8; j += 13) {
      const q = pts[j],
        bend = Math.sin(pts[j + 7].angle - pts[j - 7].angle);
      if (rush() > 0.08 + Math.abs(bend) * 0.64) continue;
      const d = (q.width / 2 + 6 + rush() * 5) * Math.sign(bend || 1);
      thicket(q.x - d * Math.sin(q.angle), q.y + d * Math.cos(q.angle), q.angle);
    }
  }
  for (const { points } of network.ponds)
    points.forEach(([x, y], i) => {
      if (rush() > 0.49) return;
      const [a, b] = points[(i + 1) % points.length],
        angle = Math.atan2(b - y, a - x);
      thicket((x + a) / 2 + 7 * Math.sin(angle), (y + b) / 2 - 7 * Math.cos(angle), angle);
    });
  const tufts = winterRushes();
  const plots = farmyards(towns.groups, random, reserve, plant);
  for (const g of towns.groups) {
    const rand = random(g.seed + 500);
    for (const p of g.houses) {
      for (let i = 0; i < 15; i++) {
        const t = rand() * TAU,
          d = 5 + rand() * 9;
        const x = p.x + Math.cos(t) * d,
          y = p.y + Math.sin(t) * d;
        const r = 1.14 + rand() * 1.69,
          id = Math.floor(rand() * 32);
        if (!plant(x, y, r, id, 'yard') && i % 2) plant(x, y, 0.61 + r * 0.21, id, 'yard');
      }
    }
  }
  const fields = winterFields(map, network, mask, random, plant, onRidge);
  // 院角使用小株落叶灌木。排在农田之后，局部补植不改变田块布局。
  const shrubs = random(1873);
  for (const g of towns.groups)
    for (const p of g.houses) {
      if (shrubs() > 0.64) continue;
      const a = p.front.angle + pi * 0.5,
        side = (p.x - p.front.x) * Math.cos(a) + (p.y - p.front.y) * Math.sin(a) > 0 ? 1 : -1;
      const d = side * ((p.yard ? 7 : 4.5) + shrubs() * 3),
        f = (shrubs() - 0.5) * 13;
      const u = p.x + Math.cos(a) * d - Math.sin(a) * f,
        v = p.y + Math.sin(a) * d + Math.cos(a) * f;
      for (let i = 0; i < 6; i++)
        plant(
          u + shrubs() * 6 - 3,
          v + shrubs() * 6 - 3,
          0.48 + shrubs() * 0.64,
          [4, 5, 8, 11, 13, 17][i],
          'yard',
        );
    }
  trees.sort((a, b) => a.y - b.y);
  function render(c, k, [l, t, u, v]) {
    c.save();
    paintFields(c, fields, k, [l, t, u, v]);
    paintFarmyards(c, plots, k, [l, t, u, v]);
    for (const { x, y, id, s } of reeds)
      if (x > l - 2 && x < u + 2 && y > t - 2 && y < v + 2)
        c.drawImage(tufts[id], x - s, y - s, 2 * s, 2 * s);
    for (const { x, y, s, kind } of trees) {
      if (y > v + 8) break;
      if (y < t - 8 || x < l - 8 || x > u + 8) continue;
      c.globalAlpha = kind === 'wood' ? 1 : 0.68;
      c.drawImage(litter, x - s, y - s, 2 * s, 2 * s);
    }
    c.globalAlpha = 1;
    for (const { x, y, s, id } of trees) {
      if (y > v + 8) break;
      if (y < t - 8 || x < l - 8 || x > u + 8) continue;
      c.drawImage(stamps[id], x - s, y - s, 2 * s, 2 * s);
    }
    c.restore();
  }
  // 总览只合成一次。放大后使用原始矢量田纹与 B1 树木贴图。
  const overview = document.createElement('canvas');
  // 北翼长视野会同时覆盖密林、村镇和大量条田。复用同一张中远景缓存。
  const scale = 1.4, cacheLimit = 1.75;
  overview.width = MW * scale;
  overview.height = MH * scale;
  const overviewContext = overview.getContext('2d');
  overviewContext.scale(scale, scale);
  render(overviewContext, 1, [0, 0, MW, MH]);
  function paint(c, devicePixelsPerUnit, bounds) {
    if (devicePixelsPerUnit <= cacheLimit) c.drawImage(overview, 0, 0, MW, MH);
    else render(c, devicePixelsPerUnit, bounds);
  }
  counts.fields = fields.length;
  counts.gardens = plots.filter((p) => p.kind === 'garden').length;
  counts.hay = plots.length - counts.gardens;
  counts.reeds = reeds.length;
  return { paint, cacheLimit, trees, plots, reeds, counts, ms: performance.now() - start };
  // 将实际地物栅格化一次，和缩放、开关状态无关。红通道留空，绿通道表示等高线。
  function landMask() {
    const tile = document.createElement('canvas');
    tile.width = MW;
    tile.height = MH;
    const c = tile.getContext('2d', { willReadFrequently: true });
    c.lineJoin = c.lineCap = 'round';
    function stroke(path, w) {
      c.lineWidth = w;
      c.stroke(path);
    }
    c.strokeStyle = '#0f0';
    for (const path of contours) stroke(path, 1.6);
    c.fillStyle = c.strokeStyle = '#f00';
    for (const pond of network.ponds) {
      c.fill(pond.art.bank);
      stroke(pond.art.bank, 3);
    }
    for (const r of network.rivers) {
      c.fill(r.edge);
      stroke(r.edge, 1.1);
    }
    for (const p of [...network.routes, ...towns.alleys]) stroke(p.path, p.grade === 3 ? 11 : p.w + 1.8);
    for (const b of network.bridges) {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.angle);
      c.fillRect(-b.length / 2 - 2, -b.width / 2 - 2, b.length + 4, b.width + 4);
      c.restore();
    }
    for (const p of towns.landmarks) {
      const [l, t, u, v] = p.box;
      c.fillRect(p.x + l - 2, p.y + t - 2, u - l + 4, v - t + 4);
      stroke(p.drive, 4);
    }
    for (const g of towns.groups)
      for (const p of g.houses) {
        const ca = Math.abs(Math.cos(p.a)),
          sa = Math.abs(Math.sin(p.a));
        const w = p.w * ca + p.h * sa,
          h = p.w * sa + p.h * ca;
        c.fillRect(p.x - w / 2 - 0.4, p.y - h / 2 - 2.6, w + 0.8, h + 3.1);
        if (p.yard) {
          const { gx, gy, a, breadth, depth } = p.yard;
          c.save();
          c.translate(gx, gy);
          c.rotate(a);
          c.fillRect(-breadth / 2, -depth / 2, breadth, depth);
          c.restore();
        }
      }
    const pixels = c.getImageData(0, 0, MW, MH).data;
    tile.width = 0;
    return pixels;
  }
}
