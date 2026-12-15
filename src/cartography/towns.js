'use strict';

function createSettlements(map, network) {
  const { width: MW, height: MH, lanes, landmarks: buildings, settlements, sites } = map;
  const start = performance.now();
  const alleys = lanes.map((points, i) => routeGeometry('lane' + i, points, 1, 1, false, 2));
  const streets = [...network.routes, ...alleys];
  const landmarks = buildings.map((building) => {
    const p = { ...building, drive: new Path2D() };
    for (let i = 0; i < p.entry.length; i += 2) p.drive.lineTo(p.entry[i], p.entry[i + 1]);
    return p;
  });
  const groups = Object.entries(settlements).map(
    ([name, [radius, limit, seed, x = sites[name][0], y = sites[name][1]]]) => {
      const rand = architectureSeed(seed),
        houses = [],
        candidates = [],
        r = radius + 16;
      const urban = limit >= 70;
      const reserve = plotGrid(x, y, r);
      for (const road of streets) {
        if (road.grade === 3) continue;
        for (const p of road.pts) {
          const distance = Math.hypot(p.x - x, p.y - y);
          if (distance > radius) continue;
          for (const side of [-1, 1]) {
            // 村心密，外沿沿街间断留空，避免沿每条出村路长出相同的房排。
            candidates.push({
              p,
              side,
              priority: distance * (0.68 + rand() * 0.68) + rand() * radius * 0.32,
            });
            if (urban && distance < radius * 0.88)
              candidates.push({ p, side, back: true, priority: distance + radius * 0.45 + rand() * 10 });
          }
        }
      }
      candidates.sort((a, b) => a.priority - b.priority);
      for (const { p, side, back } of candidates) {
        if (houses.length >= limit) break;
        const w = urban ? 3.6 + rand() * 1.72 : 4.1 + rand() * 2.1,
          h = urban ? 2.5 + rand() * 0.64 : 2.6 + rand();
        const gable = rand() < (urban ? 0.18 : 0.28);
        const a = p.angle + (gable ? pi / 2 : 0) + (rand() - 0.5) * (urban ? 0.14 : 0.31);
        const sn = Math.sin(p.angle) * side,
          cs = Math.cos(p.angle) * side;
        const offset =
          p.width / 2 +
          (gable ? w : h) / 2 +
          1.27 +
          (urban ? 1.2 + rand() * 1.28 + (back ? 6.5 : 0) : rand() * 3.5);
        const u = p.x - sn * offset,
          v = p.y + cs * offset + 0.8;
        const ca = Math.abs(Math.cos(a)),
          sa = Math.abs(Math.sin(a));
        const rx = (ca * w + sa * h) / 2 + 0.24,
          ry = (sa * w + ca * h) / 2 + 1;
        if (!reserve(u, v - 0.8, rx, ry)) continue;
        const house = { x: u, y: v, w, h, a, seed: rand() * 4294967296, front: p };
        if (rand() < (urban ? 0.1 : 0.47)) {
          const depth = 3 + rand() * 2.7,
            breadth = (gable ? h : w) * 0.91;
          const distance = ((gable ? w : h) + depth) / 2 - 0.18;
          const gx = u - sn * distance,
            gy = v + cs * distance;
          const sx = (Math.abs(cs) * breadth + Math.abs(sn) * depth) / 2;
          const sy = (Math.abs(sn) * breadth + Math.abs(cs) * depth) / 2;
          // 先检查院墙远端，近端与自家屋檐重叠。
          if (
            Math.min(Math.abs(sn), Math.abs(cs)) < 0.43 &&
            reserve(
              gx - sn * 1.12,
              gy + cs * 1.12,
              Math.max(0.4, sx - Math.abs(sn)),
              Math.max(0.4, sy - Math.abs(cs)),
            )
          )
            house.yard = { gx, gy, breadth, depth, a: p.angle + (side < 0 ? pi : 0) };
        }
        if (urban && !back && Math.hypot(u - x, v - y) < radius * 0.76 && rand() < 0.52) house.storey = true;
        houses.push(house);
      }
      return { name, x, y, r, seed, houses };
    },
  );
  function access(c) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    for (const { path } of alleys) {
      c.strokeStyle = '#704823b3';
      c.lineWidth = 1.63;
      c.stroke(path);
      c.strokeStyle = '#ebca91';
      c.lineWidth = 1;
      c.stroke(path);
    }
    for (const { drive } of landmarks) {
      c.lineWidth = 2.15;
      c.strokeStyle = '#75533688';
      c.stroke(drive);
      c.lineWidth = 1.6;
      c.strokeStyle = '#efd29a';
      c.stroke(drive);
    }
    c.restore();
  }
  // 远景时反复描每条瓦缝的成本最高。每个村只合成一次，近景保留矢量。
  const cacheScale = 2.5;
  function villageImage(g) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = g.r * 2 * cacheScale;
    const c = tile.getContext('2d');
    c.scale(cacheScale, cacheScale);
    c.translate(g.r - g.x, g.r - g.y);
    c.lineJoin = c.lineCap = 'round';
    for (const p of g.houses) drawPlot(c, p);
    return tile;
  }
  function paint(c, pixelsPerUnit, [l, t, u, v], waterOn) {
    c.save();
    c.lineJoin = c.lineCap = 'round';
    for (const g of groups) {
      if (g.x + g.r < l || g.y + g.r < t || g.x - g.r > u || g.y - g.r > v) continue;
      if (pixelsPerUnit <= cacheScale) {
        g.image ??= villageImage(g);
        c.drawImage(g.image, g.x - g.r, g.y - g.r, 2 * g.r, 2 * g.r);
        continue;
      }
      for (const p of g.houses) {
        if (p.x < l - 15 || p.x > u + 15 || p.y < t - 15 || p.y > v + 15) continue;
        drawPlot(c, p);
      }
    }
    for (const p of landmarks) {
      if (p.x < l - 24 || p.x > u + 24 || p.y < t - 24 || p.y > v + 24) continue;
      c.save();
      c.translate(p.x, p.y);
      if (waterOn && p.flume) p.flume(c);
      p.draw(c);
      c.restore();
    }
    c.restore();
  }
  return { groups, alleys, landmarks, paint, access, drawPlot, drawResidence, ms: performance.now() - start };
  // 只在村镇周边把实际道路、桥面、水岸和地标转为占用格。每格约 3.3 米。
  // 碰撞范围包含屋脊向北的投影。院墙放在能容纳它的空地上。
  function plotGrid(x, y, r) {
    const scale = 3,
      left = Math.floor(x - r),
      top = Math.floor(y - r),
      n = Math.ceil(r * 2 + 2) * scale;
    const tile = document.createElement('canvas');
    tile.width = tile.height = n;
    const c = tile.getContext('2d', { willReadFrequently: true });
    c.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
    c.lineJoin = c.lineCap = 'round';
    const near = ({ box: [a, b, d, e] }) => a < x + r + 8 && d > x - r - 8 && b < y + r + 8 && e > y - r - 8;
    function stroke(path, w) {
      c.lineWidth = w;
      c.stroke(path);
    }
    for (const water of network.ponds) {
      const art = water.art;
      if (near({ box: [art.l, art.t, art.r, art.b] })) {
        c.fill(art.bank);
        stroke(art.bank, 4);
      }
    }
    for (const s of network.rivers.filter(near)) {
      c.fill(s.edge);
      stroke(s.edge, 2.4);
    }
    for (const s of streets.filter(near)) stroke(s.path, s.grade === 3 ? 11 : s.w + 1.5);
    for (const p of network.bridges) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.angle);
      c.fillRect(-p.length / 2 - 1, -p.width / 2 - 1, p.length + 2, p.width + 2);
      c.restore();
    }
    for (const p of landmarks) {
      const [l, t, u, v] = p.box;
      c.fillRect(p.x + l - 2, p.y + t - 2, u - l + 4, v - t + 4);
      stroke(p.drive, 3.6);
    }
    const data = c.getImageData(0, 0, n, n).data;
    // 先检查，再登记，拒绝时保持原有占用状态。
    return (u, v, rx, ry) => {
      if (u - rx < 0 || v - ry < 0 || u + rx > MW || v + ry > MH) return false;
      const l = Math.floor((u - rx - left) * scale),
        t = Math.floor((v - ry - top) * scale);
      const end = Math.ceil((u + rx - left) * scale),
        bottom = Math.ceil((v + ry - top) * scale);
      if (l < 0 || t < 0 || end > n || bottom > n) return false;
      for (let j = t; j < bottom; j++)
        for (let i = l; i < end; i++) if (data[(j * n + i) * 4 + 3]) return false;
      for (let j = t; j < bottom; j++) data.fill(255, (j * n + l) * 4, (j * n + end) * 4);
      return true;
    };
  }

  function drawPlot(c, p) {
    if (p.yard) {
      const { gx, gy, breadth: w, depth: h, a } = p.yard;
      c.save();
      c.translate(gx, gy);
      c.rotate(a);
      c.fillStyle = '#c9ae7e80';
      c.fillRect(-w / 2, -h / 2, w, h);
      const fence = [-w / 2, -h / 2, -w / 2, h / 2, w / 2, h / 2, w / 2, -h / 2];
      line(c, fence, '#624326', 0.26);
      line(c, fence, '#efd09a', 0.13);
      c.restore();
    }
    c.save();
    c.translate(p.x, p.y);
    drawResidence(c, p);
    c.restore();
  }

  function drawResidence(c, p) {
    if (!p.storey) {
      drawCottage(c, p.w, p.h, p.a, p.seed);
      return;
    }
    c.save();
    c.translate(1.4, 1.6);
    c.rotate(p.a);
    c.fillStyle = '#37261168';
    c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    c.restore();
    estateWing(c, p.w, p.h, p.a, 1.72, ['#b46341', '#93402b', '#74372a', '#ffbf80'], true);
  }
}
