'use strict';

function createMap(map, terrain, units, state, markers) {
  const canvas = $('scene'),
    ctx = canvas.getContext('2d', { alpha: false });
  const { width, height, metersPerUnit } = map;
  const font = getComputedStyle(canvas).fontFamily;
  const unitLayer = createUnitLayer(ctx, units, state, font, createInsignia(ctx, font));
  const labels = createLabelSpace();
  const controls = document.querySelectorAll('.army, .mast>div, nav, .scale, .tools, .credit, .compass');
  const { layers } = state;
  // 顶部战签改为悬浮，给北翼留出题签下方的可见范围。
  const home = { ...map.home, y: map.home.y - 60, height: map.home.height + 60 };
  const view = createMapView(canvas, { ...map, home }, paint, {
    maxZoom: 6,
    fitMultiple: 4,
    pixelBudget: 7300000,
    round: Math.ceil,
  });
  $('overview').title =
    '全战场总览 · ' + (width * metersPerUnit) / 1000 + ' × ' + (height * metersPerUnit) / 1000 + ' 公里';

  // 高分屏的中远景会同时覆盖大片林田。连续操作时复用总览缓存，
  // 停下后按原设备像素密度重绘，队列、文字和路桥始终保持原精度。
  let settle;
  function zoom(...args) {
    view.zoom(...args);
    clearTimeout(settle);
    settle = undefined;
    const { cacheLimit } = terrain.landLayer;
    if (view.devicePixelsPerUnit > cacheLimit && view.scale <= cacheLimit) {
      settle = setTimeout(() => {
        settle = undefined;
        view.refresh();
      }, 120);
    }
  }

  function locate(u, focus) {
    const [x, y] = view.project(u.x, u.y);
    if (focus || x < 125 || x > view.W - 125 || y < 90 || y > view.H - 105)
      view.center(u.x, u.y, focus ? Math.max(view.homeScale * 1.85, 1.5) : undefined);
    else view.refresh();
  }
  function paint() {
    const { W, H, dpr, scale, pxPerMeter, project } = view;
    const options = { iso: layers[1], moving: settle !== undefined, background: '#cfbe99' };
    terrain.paint(ctx, view, options);
    // 总览留白沿用正式界面的暖纸色和双线图框。
    const [left, top] = project(0, 0);
    if (left > 1 || top > 1) {
      ctx.save();
      ctx.strokeStyle = '#614d32';
      for (const gap of [4, 1]) {
        ctx.lineWidth = gap === 4 ? 1 : 2;
        ctx.strokeRect(left - gap, top - gap, width * scale + gap * 2, height * scale + gap * 2);
      }
      ctx.restore();
    }
    const { meters, pixels } = view.ruler(
      [5000, 2000, 1000, 500, 250, 200, 100, 50, 20, 10],
      Math.min(188, W * 0.35),
      10,
    );
    const pretty = n => n >= 1000 ? n / 1000 + ' km' : n + ' m';
    const middle = $('ruler').children[1];
    middle.hidden = pixels < 144;
    middle.textContent = pretty(meters / 2);
    $('ruler').lastElementChild.textContent = pretty(meters);
    $('ruler').style.width = $('bar').style.width = pixels + 'px';
    labels.reset(canvas, controls, 10, 12);
    $('leaders').hidden = !layers[2];
    if (layers[2]) {
      $('leaders').classList.toggle('compact', scale < 0.74);
      for (const m of markers) labels.reserve(...project(m.x, m.y), 8, 8);
      const overlay = {
        W,
        H,
        dpr,
        scale,
        pxPerMeter,
        project,
        reserve: labels.reserve,
        clearAt: labels.clearAt,
      };
      unitLayer.draw(overlay);
      positionLeaders(ctx, overlay, markers, state.selectedId);
    }
    if (layers[0]) terrain.names(ctx, view, labels, { ...options, battle: layers[2] });
    canvas.dataset.view = [view.x, view.y, scale].map((v) => v.toFixed(4)).join(',');
    canvas.dataset.style = 'B3-6';
  }
  return {
    resize: view.resize,
    refresh: view.refresh,
    home: view.home,
    overview: view.overview,
    zoom,
    locate,
    hit: (x, y) => (layers[2] ? unitLayer.hit(x, y) : undefined),
    get W() {
      return view.W;
    },
    get H() {
      return view.H;
    },
  };
}

// 让姓名牌沿锚点四周寻找最近的空位。较远时画引线和原位圆点。
function positionLeaders(ctx, { project, reserve, clearAt, W, H }, markers, selectedId) {
  for (const { x, y, button, id } of markers) {
    const [u, v] = project(x, y);
    button.style.visibility = 'hidden';
    if (u < 0 || u > W || v < 0 || v > H) continue;
    button.classList.toggle('chosen', id === selectedId);
    for (const mini of [false, true]) {
      button.classList.toggle('mini', mini);
      const w = button.offsetWidth + 10, h = button.offsetHeight + 10;
      let best;
      for (const radius of [0, 15, 31, 50, 73, 96]) {
        for (const dx of [0, -0.5, 0.5, -1, 1]) {
          for (const dy of [0, -0.5, 0.5, -1, 1]) {
            const a = u + (w / 2 + radius) * dx, b = v + (h / 2 + radius) * dy;
            if (a < w / 2 || a > W - w / 2 || b < h / 2 || b > H - h / 2) continue;
            if (!clearAt(a, b, w, h)) continue;
            const ex = clamp(u, a - w / 2 + 12, a + w / 2 - 12);
            const ey = clamp(v, b - h / 2 + 12, b + h / 2 - 12);
            const distance = Math.hypot(ex - u, ey - v);
            let cost = distance + Math.abs(a - u) * 0.06;
            // 避开标题周围逐渐透明的浅色纸面。
            if (b - h / 2 < 72 && Math.abs(a - W / 2) < 360) cost += 95;
            for (let i = 6; i < distance - 6; i += 5)
              if (!clearAt(mix(u, ex, i / distance), mix(v, ey, i / distance), 2, 2)) cost += 25;
            if (!best || cost < best.cost) best = { a, b, ex, ey, cost };
          }
        }
        if (best && best.cost < radius + 16) break;
      }
      if (!best) continue;
      const { a, b, ex, ey } = best;
      if (Math.abs(a - u) >= w / 2 || Math.abs(b - v) >= h / 2) {
        line(ctx, [u, v, ex, ey], '#fff4cd', 3);
        line(ctx, [u, v, ex, ey], '#533915', 1.3);
        oval(ctx, u, v, 3.8, 3.8, '#ffe8ad');
        oval(ctx, u, v, 2.5, 2.5, '#50371c');
        for (let i = 0; i < 1; i += 0.12) reserve(mix(u, ex, i), mix(v, ey, i), 4, 4);
      }
      reserve(a, b, w, h);
      button.style.left = a + 'px';
      button.style.top = b + 'px';
      button.style.visibility = 'visible';
      break;
    }
  }
}
