'use strict';

// 每帧按优先顺序登记。调用方给中心和宽高，内部统一存 CSS 像素边界。
// 相邻矩形可以共边。地物布局使用的地图占用格与此无关。
function createLabelSpace() {
  const blocks = [];
  function reserve(x, y, w, h) {
    blocks.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2]);
  }
  function clearAt(x, y, w, h) {
    const left = x - w / 2,
      top = y - h / 2,
      right = x + w / 2,
      bottom = y + h / 2;
    return !blocks.some(([l, t, r, b]) => right > l && left < r && bottom > t && top < b);
  }
  function reset(canvas, controls, padX = 0, padY = 0) {
    blocks.length = 0;
    const frame = canvas.getBoundingClientRect();
    for (const el of controls) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height)
        reserve(r.x - frame.x + r.width / 2, r.y - frame.y + r.height / 2, r.width + padX, r.height + padY);
    }
  }
  return { reserve, clearAt, reset };
}
