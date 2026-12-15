'use strict';

// 一份地图只在此建立一次静态地物。图层开关影响绘制，不改变布局或缓存。
async function loadFullMap(map, baseURL) {
  const { width: MW, height: MH } = map;
  const base = new Image();
  base.src = baseURL;
  const lines = map.contourData.map(decodeContour);
  const routeLayer = createRoutes(map);
  const townLayer = createSettlements(map, routeLayer);
  const landLayer = createLandscape(map, routeLayer, townLayer, lines);
  const names = createMapNames(map, routeLayer, townLayer);
  let paper;

  // 启动图片读取后先完成静态布局，解码就绪后才向页面交付绘制对象。
  await base.decode();
  if (base.naturalWidth !== MW || base.naturalHeight !== MH) throw Error('底图尺寸不符');

  // 保留院路在主路下、建筑在主路上。纸纹在屏幕空间，标注由页面最后调用。
  function paint(c, view, options = {}) {
    const { land = true, iso = false, towns = true, roads = true, water = true, moving = false } = options;
    const { scale: k, W, H, dpr } = view,
      [x, y] = view.project(0, 0);
    paper ??= paperGrain(c);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = options.background ?? '#243236';
    c.fillRect(0, 0, W, H);
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.beginPath();
    c.rect(0, 0, MW, MH);
    c.clip();
    c.drawImage(base, 0, 0, MW, MH);
    const { bounds, devicePixelsPerUnit } = view;
    const detail = moving ? k : devicePixelsPerUnit;
    if (land) landLayer.paint(c, detail, bounds);
    if (iso) drawContours(c, lines, k);
    if (towns && roads) townLayer.access(c);
    routeLayer.paint(c, k, bounds, water, roads);
    if (towns) townLayer.paint(c, detail, bounds, water);
    c.restore();
    c.fillStyle = paper;
    c.fillRect(x, y, MW * k, MH * k);
  }
  return { paint, names, routeLayer, townLayer, landLayer };
  // B2 导出的独立等高线段，每端点两个小端 uint16，精度 1/20 地图单位。
  function decodeContour(str) {
    const bytes = Uint8Array.from(atob(str), (c) => c.charCodeAt(0)),
      view = new DataView(bytes.buffer);
    const path = new Path2D(),
      at = (i) => view.getUint16(i, true) / 20;
    for (let i = 0; i < bytes.length; i += 8) {
      path.moveTo(at(i), at(i + 2));
      path.lineTo(at(i + 4), at(i + 6));
    }
    return path;
  }
  function paperGrain(ctx) {
    const p = document.createElement('canvas');
    p.width = p.height = 256;
    const c = p.getContext('2d'),
      im = c.createImageData(256, 256),
      seeded = () => {
        let s = 517;
        return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
      },
      rand = seeded();
    for (let i = 0; i < im.data.length; i += 4) {
      const v = rand() > 0.5 ? 255 : 0;
      im.data.set([v, v, v, rand() * 14], i);
    }
    c.putImageData(im, 0, 0);
    return ctx.createPattern(p, 'repeat');
  }
}
