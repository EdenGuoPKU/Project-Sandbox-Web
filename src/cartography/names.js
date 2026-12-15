'use strict';

function createMapNames(map, routeLayer, townLayer) {
  const { sites, routeLabels } = map;
  const { landmarks } = townLayer,
    { ponds } = routeLayer;
  const byName = new Map(landmarks.map((p) => [p.name, p]));
  const places = Object.entries(sites)
    .map(([cn, [x, y, en, kind, min]]) => [x, y, cn, en, kind, min])
    .sort((a, b) => a[5] - b[5]);

  // 路名位置和方向只与静态线位有关。
  const anchors = routeLabels.map(([layer, id, at, label, side, min]) => {
    const source = layer === 'water' ? routeLayer.rivers : routeLayer.routes;
    const pts = source.find((r) => r.id === id).pts;
    const index = pts.findIndex((p) => p.d >= pts.at(-1).d * at);
    const center = pts[index],
      a = pts[Math.max(0, index - 15)],
      b = pts[Math.min(pts.length - 1, index + 15)];
    let angle = Math.atan2(b.y - a.y, b.x - a.x);
    if (Math.abs(angle) > pi / 2) angle -= Math.sign(angle) * pi;
    return { layer, label, side, min, center, angle };
  });
  const labelTest = document.createElement('canvas').getContext('2d');
  return function names(c, view, { reserve, clearAt }, options = {}) {
    const { scale: k, W, H, minScale: minK, project } = view;
    const { towns: built = true, water = true, roads = true } = options;
    // 根据取景范围控制信息层次，避免大屏总览触发村镇双语标注。
    const detail = Math.min(k, (0.41 * k) / minK),
      second = detail > 1.12;
    const size = clamp(14 + 2 * k, 15, 23);
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    const font = '600 ' + size + 'px "LXGW WenKai","KaiTi","Kaiti SC","STKaiti","Songti SC",serif',
      latin = 'italic ' + Math.round(size * 0.78) + 'px Georgia';

    const visible = places
      .filter((p) => p[5] <= detail)
      .map(([x, y, ...info]) => {
        const p = built && byName.get(info[0]);
        return [...(p ? project(p.x, p.y) : project(x, y)), ...info];
      })
      .filter(([x, y]) => x > 4 && x < W - 4 && y > 4 && y < H - 4);
    const free = (x, y, w, h) =>
      x > w / 2 + 3 && x < W - w / 2 - 3 && y > h / 2 + 3 && y < H - h / 2 - 3 && clearAt(x, y, w, h);
    if (roads && water && k > 0.8) {
      for (const p of routeLayer.bridges) {
        const [x, y] = project(p.x, p.y),
          s = p.length * k + 5;
        reserve(x, y, s, s);
      }
    }
    const roofs = [];
    if (built && k > 0.78)
      for (const g of townLayer.groups)
        for (const p of g.houses) {
          const [x, y] = project(p.x, p.y - 1);
          if (x > -40 && x < W + 40 && y > -40 && y < H + 40) roofs.push([x, y]);
        }
    if (built)
      for (const p of landmarks) {
        const [l, t, r, b] = p.box;
        reserve(...project(p.x + (l + r) / 2, p.y + (t + b) / 2), (r - l) * k + 6, (b - t) * k + 6);
      }
    // 文字可以另找位置，山峰和堤坝的定位符号不能移位或盖在队列、番号与将领锚点上。
    const covered = new Set();
    for (const [x, y, cn] of visible) {
      if (options.battle && !clearAt(x, y, 14, 14)) covered.add(cn);
      reserve(x, y, 10, 10);
    }
    function waterLabels() {
      // 先为水域保留标注位置，避免同名村庄被误读成池名。
      if (water && detail > 0.78) {
        c.font = '600 ' + Math.min(size, 20) + 'px "LXGW WenKai","KaiTi","Kaiti SC","STKaiti","Songti SC",serif';
        c.lineWidth = 2.6;
        c.strokeStyle = '#e2ead9aa';
        c.fillStyle = '#24484d';
        for (const { label, x, y, vertical } of ponds) {
          const [u, v] = project(x, y),
            w = c.measureText(label).width + 10;
          if (vertical) {
            const step = Math.min(size, 20) * 1.25,
              h = step * label.length;
            if (detail > 1.48 && free(u, v, size + 8, h)) {
              [...label].forEach((ch, i) => {
                const y = v + step * (i - (label.length - 1) / 2);
                c.strokeText(ch, u, y);
                c.fillText(ch, u, y);
              });
              reserve(u, v, size + 8, h);
            }
            continue;
          }
          if (!free(u, v, w, size + 8)) continue;
          c.strokeText(label, u, v);
          c.fillText(label, u, v);
          reserve(u, v, w, size + 8);
        }
      }
    }
    function placeLabels() {
      for (const [x, y, cn, en, kind] of visible) {
        const title = map.title(cn, built, detail);
        c.font = font;
        let width = c.measureText(title).width + 10;
        if (second) {
          c.font = latin;
          width = Math.max(width, c.measureText(en).width + 10);
        }
        const height = second ? size * 2 + 9 : size + 8,
          a = width / 2 + 7,
          b = height / 2 + 7;
        const choices = map.placements(cn, kind, built, built && byName.get(cn), second, a, b, k, options.battle);
        const candidates = choices.filter(([u, v]) => free(x + u, y + v, width, height));
        const onLand = ([u, v]) => {
          if (!water || kind === 'dam') return true;
          const [mx, my] = view.unproject(x + u, y + v);
          return !ponds.some(
            ({ art }) =>
              mx >= art.l &&
              mx <= art.r &&
              my >= art.t &&
              my <= art.b &&
              labelTest.isPointInPath(art.bank, mx, my),
          );
        };
        const dry = candidates.filter(onLand);
        const pos =
          dry.find(
            ([u, v]) =>
              !roofs.some(
                ([px, py]) =>
                  Math.abs(px - x - u) < width / 2 + 3 * k && Math.abs(py - y - v) < height / 2 + 3 * k,
              ),
          ) || dry[0];
        if (!pos) continue;
        const px = x + pos[0],
          py = y + pos[1];
        reserve(px, py, width, height);
        c.fillStyle = kind === 'hill' ? '#58321d' : kind === 'dam' ? '#254955' : '#302419';
        c.strokeStyle = '#fff0c9e8';
        c.lineWidth = 3.6;
        c.beginPath();
        if (kind === 'hill') {
          c.moveTo(x, y - 5);
          c.lineTo(x + 5, y + 4);
          c.lineTo(x - 5, y + 4);
          c.closePath();
        } else if (kind === 'castle') c.rect(x - 4, y - 4, 8, 8);
        else c.arc(x, y, 3.4, 0, TAU);
        if ((!built || kind === 'hill' || kind === 'dam') && !covered.has(cn)) {
          c.stroke();
          c.fill();
        }
        function label(str, f, v) {
          c.font = f;
          c.strokeText(str, px, v);
          c.fillText(str, px, v);
        }
        label(title, font, py - (second ? size * 0.45 : 0));
        if (second) label(en, latin, py + size * 0.55);
      }
    }
    function lineLabels() {
      // 文字相对河岸留出空隙。用一段河道的整体方向，避免随微小弯折翻转。
      for (const { layer, label, side, min, center, angle } of anchors) {
        if (options[layer] === false || detail < min) continue;
        const [u, v] = project(center.x, center.y),
          dx = Math.cos(angle),
          dy = Math.sin(angle);
        const h = clamp(12 + k * 1.3, 13, 19);
        c.font = '600 ' + h + 'px "LXGW WenKai","KaiTi","Kaiti SC","STKaiti","Songti SC",serif';
        const w = c.measureText(label).width + 8;
        const width = Math.abs(dx) * w + Math.abs(dy) * (h + 5),
          height = Math.abs(dy) * w + Math.abs(dx) * (h + 5);
        for (const sign of [side, -side, side * 1.75, -side * 1.75]) {
          const d = sign * (h + 3 + 2.3 * k),
            px = u - dy * d,
            py = v + dx * d;
          if (!free(px, py, width, height)) continue;
          reserve(px, py, width, height);
          c.save();
          c.translate(px, py);
          c.rotate(angle);
          c.lineWidth = 3.1;
          c.strokeStyle = '#fff1d2db';
          c.fillStyle = layer === 'water' ? '#26535d' : '#723e1f';
          c.strokeText(label, 0, 0);
          c.fillText(label, 0, 0);
          c.restore();
          break;
        }
      }
    }
    waterLabels();
    placeLabels();
    lineLabels();
    c.restore();
  };
}
