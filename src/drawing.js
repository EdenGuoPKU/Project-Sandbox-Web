'use strict';
const pi = Math.PI,
  TAU = 2 * pi;
const $ = (id) => document.getElementById(id),
  clamp = (x, l, h) => Math.max(l, Math.min(x, h)),
  mix = (a, b, t) => a + (b - a) * t;
function line(c, p, color, width = 1) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function poly(c, p, fill, stroke, w = 1) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.stroke();
  }
}
function oval(c, x, y, rx, ry, col) {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * pi);
  c.fill();
}

// 等高线的线宽随镜头缩放，透明度和笔触沿用 T3+。
function drawContours(c, paths, k) {
  c.lineCap = c.lineJoin = 'round';
  const tone = '#624125';
  for (let i = 0; i < 2; i++) {
    c.globalAlpha = 0.29 + i * 0.14;
    c.strokeStyle = tone;
    c.lineWidth = (i ? 1.04 : 0.58) / Math.pow(k, 0.71);
    c.stroke(paths[i]);
  }
  c.globalAlpha = 1;
}
