'use strict';

// 珐琅铭牌使用局部坐标。普通牌与选中牌共用一条金属边，第二行仅在空间允许时出现。
function createInsignia(ctx, font) {
  const badgeFont = '14px ' + font;
  const shield = new Path2D('M-6-7H6V0Q6 5 0 8Q-6 5-6 0Z');
  const eagle = new Path2D('M0 4L-1 1-4 2-3 0-5-2-5-4-1-2-2-5 0-4 2-5 1-2 5-4 5-2 3 0 4 2 1 1Z');
  function crest(side, x) {
    ctx.save();
    ctx.translate(x, 0);
    ctx.fillStyle = side === 'F' ? '#fff4d4' : side === 'R' ? '#185338' : '#e4b747';
    ctx.fill(shield);
    ctx.strokeStyle = '#42280e';
    ctx.lineWidth = 2;
    ctx.stroke(shield);
    ctx.clip(shield);
    if (side === 'F') {
      poly(ctx, [-6,-7, 0,-7, -6,0, -6,7, 0,7, 6,0, 6,9, -6,9], '#174479');
      poly(ctx, [0,-7, 6,-7, 6,0], '#c9362b');
      poly(ctx, [-6,0, 0,7, -6,7], '#bd3021');
      ctx.font = 'bold 7px Georgia,serif';
      ctx.fillStyle = '#714614';
      ctx.fillText('N', 0, 0.5);
    } else {
      if (side === 'R') {
        poly(ctx, [-3,-7, 3,-7, 2,-2, 6,-3, 6,3, 2,2, 3,8, -3,8, -2,2, -6,3, -6,-3, -2,-2], '#fff5dc');
        oval(ctx, 0, 0, 4, 4, '#d8a84c');
      }
      ctx.fillStyle = '#362517';
      ctx.fill(eagle);
      oval(ctx, 0, 0, 1, 1.4, '#cc3725');
    }
    ctx.strokeStyle = '#ffe49b';
    ctx.lineWidth = 1.5;
    ctx.stroke(shield);
    ctx.restore();
  }
  function draw(g, hovered, scale, dpr) {
    const { u, dx, dy, d, cos, sin, noName, half } = g;
    const x = dx / scale, y = dy / scale, ivory = u.side === 'A';
    const rear = g.pieces ? 2 * g.backEdge : u.shape ? g.bodyDepth * u.shape.rear : d;
    const lead = [x, y, -cos * rear / (2 * scale), -sin * rear / (2 * scale)];
    line(ctx, lead, '#fff0c5', 2.6);
    line(ctx, lead, ivory ? '#634726' : u.side === 'F' ? '#172e4c' : '#173b2a', 1.3);
    ctx.translate(x, y);
    const w = half - 1.5, b = noName ? 10.5 : 25.5;
    const path = new Path2D(`M${-w+4} -10.5H${w-4}q0 4 4 4V${b-4}q-4 0-4 4H${-w+4}q0-4-4-4V-6.5q4 0 4-4Z`);
    function glaze(...colors) {
      const gradient = ctx.createLinearGradient(0, -11, 0, b);
      colors.forEach((c,i) => gradient.addColorStop(i/(colors.length-1), c));
      return gradient;
    }
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#261304b0';
    ctx.shadowBlur = 3 * scale * dpr;
    ctx.shadowOffsetY = 2.5 * scale * dpr;
    ctx.strokeStyle = '#523716';
    ctx.lineWidth = 3.4;
    ctx.stroke(path);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = ivory ? glaze('#fff6d9','#ead9b6','#c9af7b') : u.side === 'F'
      ? glaze('#385e89','#1d3962','#091c3b') : glaze('#316044','#154433','#07271f');
    ctx.fill(path);
    const gold = glaze('#ffe8a6','#bc8544','#ffe9af','#916132','#f9d791');
    ctx.strokeStyle = hovered ? '#fff5c4' : gold;
    ctx.lineWidth = g.selected ? 2.4 : 1.8;
    ctx.stroke(path);
    for (const sign of [-1,1]) oval(ctx, sign*(w-3.2), (b-10.5)/2, 1.15, 1.15, gold);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    crest(u.side, -w+11.5);
    ctx.fillStyle = ivory ? '#38230e' : '#fff8df';
    ctx.font = badgeFont;
    ctx.fillText(u.badge, 6.5, 0.8);
    if (g.tab) {
      ctx.save();
      ctx.translate(w, 0);
      const end = g.tab;
      poly(ctx, [0,-9,end,-9,end-5,0,end,9,0,9], '#fff1c5', '#64401a', 1.3);
      ctx.fillStyle = '#192f4c';
      ctx.font = '13px ' + font;
      ctx.fillText(u.flag || '支队', (end-6)/2, 0.5);
      ctx.restore();
    }
    if (!noName) {
      line(ctx, [-w+7,9,w-7,9], ivory ? '#8d6638' : '#f6d18a9e', 0.7);
      ctx.fillStyle = ivory ? '#392617' : '#ffe5a4';
      ctx.font = '12.5px ' + font;
      ctx.fillText(u.person, 0, 17.4);
    }
  }
  return { draw, badgeFont };
}
