'use strict';

// 位置用地图单位，投影、DOM、鼠标命中用画布内的 CSS 像素。
// 只有画布分辨率、阴影和细节缓存用实际设备像素（已应用像素预算）。
function createMapView(canvas, map, paint, { maxZoom, fitMultiple, pixelBudget, round = Math.round, bottomInset }) {
  const { width, height, home: start, metersPerUnit } = map;
  const full = { x: width / 2, y: height / 2, width, height };
  let W = 0,
    H = 0, inset = 0,
    dpr,
    minScale,
    maxScale,
    x,
    y,
    scale;
  let preset = start,
    freeView,
    mode = 'home',
    queued = false;

  function project(u, v) {
    return [W / 2 + (u - x) * scale, H / 2 + (v - y) * scale];
  }
  function unproject(px, py) {
    return [x + (px - W / 2) / scale, y + (py - H / 2) / scale];
  }
  function refresh() {
    if (queued || !W || !H) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (W && H) paint(view);
    });
  }
  function update(cx, cy, k) {
    scale = clamp(k, minScale, maxScale);
    const hw = W / (2 * scale),
      hh = H / (2 * scale);
    x = hw >= width / 2 ? width / 2 : clamp(cx, hw, width - hw);
    // 窄画幅中时间轴上移。总览在可用高度内居中，放大时只消耗剩余留白。
    y = hh >= height / 2 ? height / 2 + Math.min(inset, H - height * scale) / (2 * scale) :
      clamp(cy, hh, height - hh);
    refresh();
  }
  function fit(target) {
    const k = Math.min(W / target.width, (target === full ? H - inset : H) / target.height);
    // 默认视野尽量显示指定范围，必要时裁边以填满画布。总览始终等比容纳。
    return target.cover ? Math.max(k, W / width, H / height) : k;
  }
  function focus(target, key) {
    preset = target;
    mode = key;
    if (W && H) update(target.x, target.y, fit(target));
  }
  function resize() {
    // 正式入口的 canvas 填满两侧栏之间的 #field。无需假设侧栏宽度。
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(2, globalThis.devicePixelRatio || 1, Math.sqrt(pixelBudget / (W * H)));
    const w = round(W * dpr),
      h = round(H * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    inset = bottomInset ? clamp(bottomInset(H), 0, H * 0.25) : 0;
    minScale = fit(full);
    maxScale = Math.max(maxZoom, minScale * fitMultiple);
    if (preset) focus(preset, mode);
    else update(freeView.x, freeView.y, freeView.scale);
  }
  function move(cx, cy, k) {
    preset = null;
    mode = 'free';
    update(cx, cy, k);
    // 侧栏暂时隐藏时画布变宽，边界会限制中心点。保留上次实际操作的取景，供恢复布局时使用。
    freeView = { x, y, scale };
  }
  function zoom(px, py, factor, dx = 0, dy = 0) {
    const next = clamp(scale * factor, minScale, maxScale);
    const [u, v] = unproject(px, py);
    move(u - (px + dx - W / 2) / next, v - (py + dy - H / 2) / next, next);
  }
  function center(u, v, minimum = scale) {
    move(u, v, Math.max(scale, minimum));
  }
  function ruler(steps, limit, fallback) {
    const meters = steps.find((n) => (n * scale) / metersPerUnit < limit) || fallback;
    return { meters, pixels: (meters * scale) / metersPerUnit };
  }
  const view = {
    project,
    unproject,
    resize,
    refresh,
    zoom,
    center,
    focus,
    ruler,
    home: () => focus(start, 'home'),
    overview: () => focus(full, 'all'),
    get x() {
      return x;
    },
    get y() {
      return y;
    },
    get scale() {
      return scale;
    },
    get W() {
      return W;
    },
    get H() {
      return H;
    },
    get dpr() {
      return dpr;
    },
    get mode() {
      return mode;
    },
    get minScale() {
      return minScale;
    },
    get homeScale() {
      return fit(start);
    },
    get pxPerMeter() {
      return scale / metersPerUnit;
    },
    get devicePixelsPerUnit() {
      return scale * dpr;
    },
    get bounds() {
      return [...unproject(0, 0), ...unproject(W, H)];
    },
  };
  return view;
}
