'use strict';

function winterRushes() {
  return Array.from({ length: 6 }, (_, i) => {
    const tile = document.createElement('canvas'),
      rand = architectureSeed(991 + i * 133);
    tile.width = tile.height = 48;
    const c = tile.getContext('2d');
    c.translate(24, 24);
    oval(c, 1, 6, 22, 13, '#59552655');
    oval(c, 0, 3, 18, 10, '#6b602d88');
    for (let j = 0; j < 32; j++) {
      const x = rand() * 30 - 15,
        y = rand() * 11 + 1,
        dx = rand() * 11 - 5;
      line(c, [x, y, x + dx, y - 6 - rand() * 16], ['#675333', '#b69b59', '#e7ca89', '#81723a'][j % 4], 1.55);
    }
    return tile;
  });
}

// 从真实的沿街住宅向屋后探测空地。菜畦、短篱与草垛共享地物净空。
function farmyards(groups, random, reserve, plant) {
  const plots = [];
  for (const g of groups) {
    const rand = random(1200 + g.seed);
    for (const p of g.houses) {
      const { angle, x, y } = p.front;
      const dir = angle + ((p.y - y) * Math.cos(angle) - (p.x - x) * Math.sin(angle) < 0 ? pi : 0);
      const co = Math.cos(dir),
        si = Math.sin(dir);
      const behind = (d, f) => [p.x - d * si + f * co, p.y + d * co + f * si];
      if (rand() < 0.66) {
        const w = 4.5 + rand() * 3.6,
          h = 5.5 + rand() * 5.2,
          s = Math.hypot(w, h) / 2 + 0.45;
        for (let i = 0; i < 4; i++) {
          const [u, v] = behind((p.yard ? 8 : 4) + s + rand() * 5, rand() * 8 - 4);
          if (!reserve(u, v, s, s)) continue;
          plots.push({ x: u, y: v, s, w, h, a: dir, kind: 'garden', fence: rand() < 0.67, seed: rand() });
          break;
        }
      }
      if (rand() < 0.36)
        for (let i = 0; i < 5; i++) {
          const [u, v] = behind(5 + rand() * 10, rand() * 19 - 9.5),
            r = 0.97 + rand() * 0.55,
            s = r * 1.86;
          if (!reserve(u, v, s, s)) continue;
          plots.push({ x: u, y: v, s, r, kind: 'hay' });
          break;
        }
      if (rand() < 0.48) continue;
      const [u, v] = behind(9 + rand() * 19, rand() * 25 - 12);
      for (let i = 0; i < 11; i++) {
        plant(u + rand() * 18 - 9, v + rand() * 15 - 7.5, 1.05 + rand() * 1.76, (rand() * 32) | 0, 'yard');
      }
    }
  }
  return plots;
}

function paintFarmyards(c, plots, k, [l, t, u, v]) {
  for (const p of plots) {
    if (p.x < l - 9 || p.x > u + 9 || p.y < t - 9 || p.y > v + 9) continue;
    c.save();
    c.translate(p.x, p.y);
    if (p.kind === 'garden') {
      c.rotate(p.a);
      const { w, h } = p,
        x = -w / 2,
        y = -h / 2;
      c.fillStyle = '#60402168';
      c.fillRect(x, y, w, h);
      const count = Math.floor(h / 1.54),
        step = (h - 0.7) / count;
      for (let j = 0; j < count; j++) {
        c.fillStyle = j % 3 === Math.floor(p.seed * 3) ? '#6c703ab5' : '#955f37a6';
        c.fillRect(x + 0.42, y + 0.35 + j * step, w - 0.84, step * 0.74);
      }
      if (p.fence && k > 1) {
        const fence = [x, y, x, -y, -x, -y, -x, y * 0.4];
        line(c, fence, '#49311be0', 0.31);
        line(c, fence, '#fcedb8', 0.13);
        for (let i = 0; i < 4; i++)
          for (const a of [x, -x]) {
            if (a > 0 && i === 0) continue;
            c.fillStyle = '#473220';
            c.fillRect(a - 0.12, y + (i * h) / 3 - 0.12, 0.25, 0.25);
          }
      }
    } else {
      c.scale(p.r, p.r);
      oval(c, 0.51, 0.55, 1.27, 0.79, '#36220f68');
      oval(c, 0, 0.12, 1, 0.81, '#613916');
      poly(
        c,
        [
          -1, 0.1, -0.62, -0.85, -0.25, -1.18, 0.15, -1.12, 0.6, -0.63, 1, 0.12, 0.67, 0.55, 0.12, 0.7, -0.52,
          0.6,
        ],
        '#98652b',
      );
      poly(
        c,
        [-1, 0.1, -0.62, -0.85, -0.25, -1.18, 0.15, -1.12, 0.42, -0.49, 0.24, 0.27, -0.1, 0.5, -0.59, 0.47],
        '#c69851',
      );
      poly(c, [-0.94, -0.02, -0.62, -0.85, -0.25, -1.18, 0.15, -1.12, -0.16, -0.83, -0.44, -0.23], '#efce87');
      if (k > 2.5) {
        for (let i = -3; i <= 3; i++)
          line(c, [i * 0.08 - 0.1, -0.9, i * 0.25, 0.52 - 0.024 * i * i], '#71411a78', 0.062);
        line(c, [-0.12, -1.47, -0.13, -1.03], '#664024', 0.16);
      }
    }
    c.restore();
  }
}
