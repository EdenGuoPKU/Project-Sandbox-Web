'use strict';

// UNIT-04 · 步兵师采用 A 档，正面 × 纵深（米）。其他地图编组沿用 C3 预览的同尺度符号。
const infantryDivisionSize = [500, 150];
const cavalrySize = [500, 150];

function createUnitLayer(ctx, units, state, labelFont, enamel) {
  const currentUnits = typeof units === 'function' ? units : () => units;
  let dpr, s;
  const visible = [];
  function layout(u, view) {
    const [x, y] = view.project(u.x, u.y);
    const [front, depth] = u.kind === '步' && u.level === '师' ? infantryDivisionSize : cavalrySize;
    const bodyWidth = front * view.pxPerMeter, bodyDepth = depth * view.pxPerMeter;
    let d = bodyDepth * (u.shape?.depth ?? 1), tipY = 0;
    let w = bodyWidth * (u.shape?.width ?? 1), backEdge = d / 2, frontEdge = d / 2;
    // 分遣队与主力使用各自的实际分段。选框、标注、尖标与命中共用投影。
    const pieces = u.pieces?.map(b => ({
      ...b, x: b.x * view.scale, y: b.y * view.scale, w: b.w * view.scale, d: b.d * view.scale,
      cos: Math.cos(b.a), sin: Math.sin(b.a),
    }));
    if (pieces) {
      w = backEdge = frontEdge = 0;
      for (const b of pieces) {
        const c = Math.abs(b.cos), s = Math.abs(b.sin);
        const r = (b.d * c + b.w * s) / 2;
        w = Math.max(w, 2 * Math.abs(b.y) + b.w * c + b.d * s);
        backEdge = Math.max(backEdge, r - b.x);
        frontEdge = Math.max(frontEdge, r + b.x);
      }
      const [left, right] = pieces.filter(b => b.front);
      const bias = clamp((left.x - right.x) / (8 * view.scale), -1, 1);
      tipY = mix(left.y, right.y, (1 - bias) / 2);
      d = 2 * Math.max(left.x + left.d / 2, right.x + right.d / 2);
    }
    // 两翼滞后时后列可能越出名义外框。按原画坐标投影七段的旋转外接范围，
    // 供选框、标注和点选共用。中央尖标仍锚定两支先行分段。
    if (u.shape) {
      const f = forms[Number(u.kind === '骑')];
      for (const front of [true, false]) {
        for (const b of front ? f.front : f.back) {
          const shift = u.shape.offset(b.mid, front);
          const a = Math.abs(Math.cos(shift.angle)), bsin = Math.abs(Math.sin(shift.angle));
          const half = front ? 8.5 : 4.75;
          const x = (front ? 8 : -11.75) + shift.x;
          const extent = half * a + b.h * bsin / 2;
          backEdge = Math.max(backEdge, (extent - x) * bodyDepth / 33);
          frontEdge = Math.max(frontEdge, (extent + x) * bodyDepth / 33);
          w = Math.max(w, (Math.abs(b.mid + shift.y) + b.h * a / 2 + half * bsin) * bodyWidth / 48);
        }
      }
    }
    const cos = Math.cos(u.a),
      sin = Math.sin(u.a);
    const selected = state.selectedId === u.id || !!state.selectedIds?.has(u.id);
    // 从后沿留出番号和姓名牌在朝向轴上的投影。牌面始终正读。
    const nameWidth = Math.max(58, 14 * u.person.length + 12);
    const half = badgeHalfWidth(u);
    const extent = selected
      ? Math.max(
          half * Math.abs(cos) + 11 * Math.abs(sin),
          (nameWidth / 2) * Math.abs(cos) + 31 * Math.max(0, sin),
        )
      : half * Math.abs(cos) + 11 * Math.abs(sin);
    const q = backEdge + (extent + 6 + Math.max(0, -sin) * (enamel ? 0 : 22) + (selected ? 4 : 0)) * s;
    const tip = clamp(bodyWidth / 96, 0.57, 1.22) * (u.parentId ? .78 : 1);
    return { u, x, y, w, d, bodyWidth, bodyDepth, backEdge, frontEdge, cos, sin, selected, nameWidth, half, tip,
      pieces, tipY, tab: u.parentId ? Math.max(42, (u.flag?.length ?? 2)*13+16) : 0, dx: -cos * q, dy: -sin * q };
  }
  function grad(c, y1, y2, ...stops) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    stops.forEach((v, i) => g.addColorStop(i / (stops.length - 1), v));
    return g;
  }
  function shadow(color = '#241b11a0', blur = 4, dy = 2) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur * dpr * s;
    ctx.shadowOffsetY = dy * dpr * s;
  }
  function clearShadow() {
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = ctx.shadowOffsetY = 0;
  }
  const unitFont = labelFont || '"Noto Sans SC",Bahnschrift,"Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif';
  const nameFont = labelFont || '"Noto Sans SC","Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif';
  // 按实际字体量取未缩放的牌面半宽。珐琅牌另给盾徽和两侧铆钉留位。
  const badgeHalfWidths = new Map();
  function badgeHalfWidth(u) {
    const key = u.badge || '';
    if (badgeHalfWidths.has(key)) return badgeHalfWidths.get(key);
    ctx.save();
    ctx.font = enamel?.badgeFont || '700 15px ' + unitFont;
    const textWidth = u.badge ? ctx.measureText(u.badge).width : 0;
    ctx.restore();
    const width = enamel ? Math.max(68, textWidth + 30) : Math.max(56, textWidth + 12);
    const half = Math.ceil(width / 2);
    badgeHalfWidths.set(key, half);
    return half;
  }
  function label(text, x, y, size, color, font = unitFont, weight = 700) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  // 共用的手绘军旗。旗面随高度略有错落，保留小尺寸下可辨的色块。
  function flag(side, x, y, z) {
    const c = ctx;
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    line(c, [1, 1, 1, -49], '#443118', 2.6);
    line(c, [0.3, 0, 0.3, -48], '#e6bf67', 1.15);
    poly(c, [-2, -48, 1, -55, 4, -48, 1, -46], '#e9bf57', '#674519', 0.9);
    c.translate(2, -45);
    const path = new Path2D('M0 0 Q8 -3 17 0 T34 -1 L34 22 Q26 26 17 23 T0 23Z');
    shadow('#24170780', 2.6, 1.7);
    c.fillStyle = '#fff4d4';
    c.fill(path);
    clearShadow();
    c.save();
    c.clip(path);
    if (side === 'F') {
      poly(c, [-1, -4, 18, -2, -1, 12, -1, 25, 18, 25, 35, 10, 35, 26, -1, 26], '#184481');
      poly(c, [-1, 11, 17, 23, -1, 26], '#bf3429');
      poly(c, [17, 0, 35, -4, 35, 12], '#c53a2b');
      poly(c, [17, 24, 35, 11, 35, 26], '#1c4786');
      poly(c, [0, 11, 17, 0, 34, 11, 17, 24], '#fff9e4');
      c.strokeStyle = '#b68a35';
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(17, 11, 7, 0.1 * pi, 0.9 * pi);
      c.stroke();
      label('N', 17, 11, 10, '#9e7021', 'Georgia,serif');
    } else {
      if (side === 'R') {
        c.fillStyle = '#1c5939';
        c.fillRect(0, -3, 35, 31);
        poly(
          c,
          [0, 6, 13, 8, 11, -4, 23, -3, 21, 8, 35, 5, 35, 18, 21, 15, 23, 26, 11, 26, 13, 15, 0, 18],
          '#fff4dd',
        );
      } else {
        c.fillStyle = '#eec754';
        c.fillRect(0, -4, 36, 31);
        for (let i = 0; i < 36; i += 4) poly(c, [i, 0, i + 2, 4, i + 4, 0], i % 8 ? '#25241e' : '#b34526');
      }
      oval(c, 17, 11.5, 7.5, 7.5, '#e5b44b');
      for (const f of [-1, 1]) {
        c.save();
        c.translate(17, 11);
        c.scale(f, 1);
        poly(
          c,
          [
            0, 4, 4, 7, 3, 3, 8, 4, 6, 2, 9, 1, 6, 0, 9, -2, 6, -2, 8, -6, 4, -4, 2, 0, 1, -3, 4, -5, 1, -6, 0,
            -4,
          ],
          '#332917',
        );
        c.restore();
      }
      oval(c, 17, 12, 2, 2.4, '#a43b20');
    }
    const fold = c.createLinearGradient(0, 0, 34, 0);
    ['#1a100136', '#fff9cc28', '#3a200942', '#ffffff13', '#30221336'].forEach((v, i) =>
      fold.addColorStop(i / 4, v),
    );
    c.fillStyle = fold;
    c.fillRect(-2, -4, 39, 34);
    c.restore();
    c.strokeStyle = '#5a3c17';
    c.lineWidth = 1;
    c.stroke(path);
    line(c, [1, 22, 1, 0], '#d7af55', 1.6);
    c.restore();
  }
  const cloth = {
    F: {
      outline: '#102843',
      band: '#214f89',
      top: '#487bb0',
      trim: '#a1c9e4',
      light: '#fcf4cf',
      deep: '#142f58',
      accent: '#d4382e',
    },
    R: {
      outline: '#112e24',
      band: '#1d593e',
      top: '#377b53',
      trim: '#a0c99c',
      light: '#f3e9bc',
      deep: '#153e2d',
      accent: '#cd3b2c',
    },
    A: {
      outline: '#493822',
      band: '#f9edce',
      top: '#fffbed',
      trim: '#c39949',
      light: '#633e1a',
      deep: '#b49861',
      accent: '#c99122',
    },
  };
  function divide(width, count, gap) {
    const h = (width - (count - 1) * gap) / count;
    return Array.from({ length: count }, (_, i) => {
      const lo = -width / 2 + i * (h + gap);
      return { lo, hi: lo + h, mid: lo + h / 2, h };
    });
  }

  const forms = [false, true].map((mounted) => ({
    mounted,
    w: 96,
    front: divide(96, mounted ? 3 : 4, 4.4),
    back: divide(96 * (mounted ? 0.76 : 0.83), mounted ? 2 : 3, 5),
  }));
  function engraving(c, u, frontPx, d, pieces) {
    const f = forms[Number(u.kind === '骑')];
    // 原画本体沿局部 x 从 -17 到 16，沿 y 从 -48 到 48。
    c.save();
    c.scale(d / 33, frontPx / 96);
    c.translate(0.5, 0);
    const p = cloth[u.side],
      ivory = u.side === 'A',
      k = ivory ? '#8d6735' : p.band;
    c.lineJoin = 'miter';
    c.lineCap = 'butt';
    function block(x, w, lo, hi, front) {
      const h = hi - lo,
        mid = (lo + hi) / 2;
      c.fillStyle = '#47361c3b';
      c.fillRect(x - 1.5, lo + 1.7, w + 0.4, h);
      c.fillStyle = ivory ? '#fffae8' : front ? p.band : '#e7dcb5';
      c.fillRect(x, lo, w, h);
      c.strokeStyle = p.outline;
      c.lineWidth = Math.max(1.45, 16 / d);
      c.strokeRect(x, lo, w, h);
      c.save();
      c.beginPath();
      c.rect(x + 1, lo + 1, w - 2, h - 2);
      c.clip();
      if (f.mounted) {
        // 骑兵保留一条对角留白，排线填充另一半。
        poly(c, [x, hi, x + w, lo, x + w, hi], ivory ? '#cba354' : front ? p.deep : k);
        for (let a = lo - 10; a < hi + 8; a += 2.8)
          line(c, [x, a, x + w, a + 6], front && !ivory ? '#f9e0a567' : p.outline + '80', 0.8);
        line(c, [x, hi, x + w, lo], p.outline, 4.1);
        line(c, [x, hi, x + w, lo], '#ffedc2', 2.1);
      } else {
        // 缩小时降低线密度，避免相邻排线混成一块。
        const pitch = Math.max(front ? 2.75 : 2.3, 165 / frontPx);
        for (let a = lo - 5; a < hi + 5; a += pitch)
          line(
            c,
            [x + 0.3, a, x + w - 0.3, a + (front ? 3.6 : -3)],
            front && !ivory ? '#faedcd91' : k,
            Math.max(front ? 0.85 : 1.15, 48 / frontPx),
          );
        line(c, [x + 2, lo, x + 2, hi], front ? p.outline : k, 1.3);
        if (front) {
          line(c, [x + 2, mid, x + w - 2, mid], p.outline, 1.3);
          line(c, [x + 2, mid - 0.85, x + w - 2, mid - 0.85], '#fff3d3', 0.65);
        }
      }
      c.restore();
      if (front) {
        c.fillStyle = ivory ? '#aa7a30' : p.deep;
        c.fillRect(x + w - 3.8, lo + 0.45, 3.5, h - 0.9);
        line(c, [x + w - 4.4, lo + 0.5, x + w - 4.4, hi - 0.5], '#fff2cd', 1);
        line(c, [x + w + 0.3, lo, x + w + 0.3, hi], p.outline, 1.5);
        line(c, [x - 1, lo, x + w + 1.4, lo], p.outline, 1.1);
      }
    }
    if (pieces) {
      c.restore();
      for (const b of pieces) {
        const depth = b.front ? 17 : 9.5, width = b.front ? 20.7 : (96 * .83 - 10) / 3;
        c.save();
        c.translate(b.x, b.y);
        c.rotate(b.a);
        c.scale(b.d / depth, b.w / width);
        block(-depth / 2, depth, -width / 2, width / 2, b.front);
        if (u.parentId && b.front) line(c,[7.8, -width/2, 7.8, width/2], '#f5c771', 1);
        if (b.id === 0 || b.id === 3) {
          const y = (b.id === 0 ? -1 : 1) * (width / 2 - 2);
          line(c, [-16, y, -8, y], p.outline, .85);
          poly(c, [-19,y,-16,y-2,-13,y,-16,y+2], k, p.outline,.7);
        }
        c.restore();
      }
      return;
    }
    // 保持各分段的原尺寸。可选队形在排线原稿的局部坐标中平移和旋转各段。
    function rank(x, width, blocks, front) {
      for (const b of blocks) {
        if (u.shape) {
          const shift = u.shape.offset(b.mid, front);
          c.save();
          c.translate(x + width / 2 + shift.x, b.mid + shift.y);
          c.rotate(shift.angle);
          c.translate(-x - width / 2, -b.mid);
        }
        block(x, width, b.lo, b.hi, front);
        if (u.shape) c.restore();
      }
    }
    rank(-17, 9.5, f.back, false);
    rank(-1, 17, f.front, true);
    for (const sign of [-1, 1]) {
      const y = sign * (f.w * 0.5 - 2);
      if (u.shape) {
        const shift = u.shape.offset(sign * f.front.at(-1).mid, true);
        c.save();
        c.translate(shift.x, shift.y * 0.89);
      }
      line(c, [-9, y, 16, y], p.outline, 0.85);
      poly(c, [-11, y, -8, y - 2, -5, y, -8, y + 2], k, p.outline, 0.7);
      if (u.shape) c.restore();
    }

    c.restore();
  }
  // C3 中央尖标独立于队列本体，锚定在正面中点。
  function arrow(c, { u, d, tip, tipY }) {
    c.save();
    c.translate(d / 2, tipY);
    c.scale(tip, tip);
    c.translate(-16, 0);
    const p = cloth[u.side];
    const ink = u.side === 'A' ? '#473320' : p.outline;
    poly(c, [9, -9, 18, -6.5, 26, 0, 18, 6.5, 9, 9, 12, 0], ink, '#f8e3b9', 1);
    line(c, [15, -4.55, 20, 0, 15, 4.55], '#ffdc8a', 2.15);
    c.restore();
  }

  function standard({ u, dx, dy, cos, sin, d, half, selected, nameWidth, noFlag, noName }) {
    const c = ctx,
      p = cloth[u.side],
      x = dx / s,
      y = dy / s;
    const white = u.side === 'A',
      edge = white ? '#795323' : '#eed699',
      text = white ? '#322619' : '#fff8dc';
    line(c, [x, y, (-cos * d) / (2 * s), (-sin * d) / (2 * s)], '#f1dca6', 3.5);
    line(c, [x, y, (-cos * d) / (2 * s), (-sin * d) / (2 * s)], p.outline, 1.85);
    c.save();
    c.translate(x, y);
    const r = half - 1;
    const outline = [-r, -7, 4 - r, -11, r - 4, -11, r, -7, r, 7, r - 4, 11, 4 - r, 11, -r, 7];
    if (!noFlag) flag(u.side, -13, 5, 0.74);
    shadow('#38260d85', 3.2, 1.9);
    poly(c, outline, white ? '#fff3ce' : p.deep, p.outline, 2.5);
    clearShadow();
    poly(c, outline, grad(c, -11, 11, white ? '#fff9e4' : p.band, white ? '#f2e1b4' : p.deep), edge, 1.05);
    label(u.badge ?? (String(u.num) + u.kind + u.level), 0, 0.15, 15, text);

    if (selected && !noName) {
      c.fillStyle = '#ffdf8f';
      c.strokeStyle = '#392510';
      c.lineWidth = 1.6;
      c.fillRect(-nameWidth / 2, 11, nameWidth, 20);
      c.strokeRect(-nameWidth / 2, 11, nameWidth, 20);
      label(u.person, 0, 21, 13.5, '#292216', nameFont, 600);
    }
    c.restore();
  }

  function highlight(c, { w, d, tip, selected, frontEdge, backEdge }) {
    const p = w / 2 + 4,
      back = -backEdge - 4,
      front = Math.max(frontEdge, d / 2 + tip * 10) + 3;
    c.save();
    c.fillStyle = selected ? '#ffdb742e' : '#fff8c330';
    c.fillRect(back, -p, front - back, p * 2);
    if (selected) {
      c.shadowColor = '#ffe270';
      c.shadowBlur = 6 * dpr;
      c.strokeStyle = '#fff3bf';
      c.lineWidth = 1;
      c.strokeRect(back, -p, front - back, 2 * p);
      c.shadowBlur = 0;
    }
    c.beginPath();
    for (const x of [back, front])
      for (const y of [-p, p]) {
        c.moveTo(x - Math.sign(x) * Math.min(12, (front - back) * 0.32), y);
        c.lineTo(x, y);
        c.lineTo(x, y - Math.sign(y) * Math.min(15, w * 0.25));
      }
    c.lineWidth = selected ? 4 : 3;
    c.strokeStyle = '#493012';
    c.stroke();
    c.lineWidth = selected ? 2.2 : 1.5;
    c.strokeStyle = selected ? '#ffda63' : '#fff8d0';
    c.stroke();
    c.restore();
  }
  // 先排完全部队列本体，再排旗牌。遇到邻队或控件时，先沿后沿错开，再精简装饰。
  function placeStandard(g, view) {
    const { x, y, cos, sin, d, w, nameWidth, selected } = g;
    const historical = state.replay?.activeStory;
    if (historical && (x < 0 || x > view.W || y < 0 || y > view.H)) return false;
    const sign = cos > 0 ? -1 : 1;
    const pad = selected ? 6 : 3;
    const rear = g.backEdge + pad;
    const edge = rear * Math.abs(cos) + (w / 2 + pad) * Math.abs(sin);
    const compact = view.scale < .8 && g.u.overview;
    for (const noName of selected && !compact ? [false, true] : [true]) {
      const widest = noName ? g.half : Math.max(g.half, nameWidth / 2);
      const half = enamel ? widest : g.half;
      const width = (widest + 1) * s;
      const offset = sign * (edge + width + 2);
      const spots = [[g.dx, g.dy], [offset, -sin * rear], [offset, 0]];
      // 运动时优先留在指定的一侧，避免转向经过南北轴时铭牌突然换边。
      const compactSide = view.scale < 0.8 && g.u.compactSide;
      const side = compactSide || g.u.badgeSide;
      if (compact) {
        const [dir, rise, distance = 56] = compact;
        const dx = dir * (edge + width + distance * view.scale);
        spots.unshift(...[0, 5, -5, 10, -10, 16, -16].map(y => [dx, rise + y]));
      } else if (side) {
        if (compactSide) {
          // 总览时给邻队和后列让出一段引线，避免转到南北方向时换边。
          const dx = side * (edge + width + 56 * view.scale);
          spots.unshift(...[-12, -16, -20, -8].map(dy => [dx, dy]));
        } else spots.unshift([side * (edge + width + 8), -sin * (rear + 12)]);
      }
      // 在相邻队列的窄缝中按屏幕像素找最近的可用位置。
      for (let dy = 4; dy <= 34 * s; dy += 2) spots.push([offset, -dy], [offset, dy]);
      if (enamel || selected) {
        const end = (w / 2 + pad) * Math.abs(cos) + (d / 2 + 10 * g.tip + pad) * Math.abs(sin);
        // 宽牌在相邻纵列间放不下时，先找本队两翼的空位。
        if (enamel) {
          for (const dx of [0, offset / 2]) spots.push([dx, end + 15 * s], [dx, -end - (noName ? 15 : 30) * s]);
        } else spots.push([0, end + 38 * s], [0, -end - 33 * s]);
      }
      if (side) {
        const opposite = -side * (edge + width + 10);
        for (const dy of [0, -20, 20, -40, 40]) spots.push([opposite, dy * s]);
      }
      if (g.pieces || compact) {
        // 密集处两枚同师铭牌沿同一侧错开。
        for (const dir of [side || sign, -(side || sign)]) {
          for (let i = 1; i <= 6; i++) {
            for (const dy of [-1,1]) spots.push([dir * (edge + width + 9), dy * i * 13]);
          }
        }
      }
      if (historical) {
        // 片段总览中几支同级纵队接近时，继续沿两侧寻找完整旗牌的位置。
        for(const dir of [side||sign,-(side||sign)]) {
          for(const gap of [14,48,90]) for(const dy of [0,24,-24,48,-48,72,-72,96,-96])
            spots.push([dir*(edge+width+gap),dy*s]);
        }
      }
      for (const noFlag of enamel || (view.scale < 0.48 && !selected) ? [true] : [false, true]) {
        for (const [anchor, dy] of spots) {
          const tab = g.tab * s;
          const dx = anchor - (anchor <= 0 ? tab : 0);
          const boxes = enamel
            ? [[x + dx + tab / 2, y + dy + (noName ? 0 : 7.5 * s), width * 2 + tab, (noName ? 24 : 39) * s]]
            : [[x + dx, y + dy, (half * 2 + 2) * s, 24 * s]];
          if (!noFlag) boxes.push([x + dx, y + dy - 24 * s, 31 * s, 26 * s]);
          if (!enamel && !noName) boxes.push([x + dx, y + dy + 21 * s, (nameWidth + 2) * s, 22 * s]);
          if (boxes.some(([a, b, width, height]) => a < width / 2 || a > view.W - width / 2 ||
            b < height / 2 || b > view.H - height / 2 || !view.clearAt(a, b, width, height))) continue;
          for (const box of boxes) view.reserve(...box);
          Object.assign(g, { dx, dy, noFlag, noName, half, badgeRadius: width + tab });
          return true;
        }
      }
    }
    return false;
  }
  function draw(view) {
    dpr = view.dpr;
    s = clamp(Math.sqrt(view.scale / 1.36), 0.83, 1.47);
    if (view.clearAt) s = clamp(Math.sqrt(view.scale / 1.18), 0.72, 1.35);
    if (enamel) s = clamp(Math.sqrt(view.scale / 1.13), 0.76, 1.38);
    visible.length = 0;
    for (const u of currentUnits()) {
      const g = layout(u, view);
      const { x, y, w, d, cos, sin, tip, selected } = g;
      const margin = Math.max(w / 2 + 20, d / 2 + 165);
      if (x < -margin || x > view.W + margin || y < -margin || y > view.H + margin) continue;
      visible.push(g);
      const a = Math.abs(cos),
        b = Math.abs(sin),
        pad = selected ? 12 : 6;
      const front = Math.max(g.frontEdge, d / 2 + 10 * tip);
      const offset = (front - g.backEdge) / 2;
      const length = front + g.backEdge + pad;
      view.reserve(
        x + cos * offset,
        y + sin * offset,
        (w + pad) * b + length * a,
        (w + pad) * a + length * b,
      );
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(u.a);
      if (u.opacity!=null) ctx.globalAlpha=u.opacity;
      if (selected || state.hoveredId === u.id) highlight(ctx, g);
      engraving(ctx, u, g.bodyWidth, g.bodyDepth, g.pieces);
      arrow(ctx, g);
      ctx.restore();
    }
    if (view.clearAt) visible.sort((a, b) => Number(b.selected) - Number(a.selected)
      || Number(!!b.pieces) - Number(!!a.pieces)
      || Number(!!b.u.live) - Number(!!a.u.live));
    for (const g of visible) {
      if (view.clearAt) {
        g.hidden = !placeStandard(g, view);
        if (g.hidden) continue;
      } else {
        view.reserve(g.x + g.dx, g.y + g.dy - 11 * s, (g.half * 2 + 3) * s, 51 * s);
        if (g.selected) view.reserve(g.x + g.dx, g.y + g.dy + 21 * s, g.nameWidth * s, 22 * s);
      }
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(s, s);
      if (g.u.opacity!=null) ctx.globalAlpha=g.u.opacity;
      if (enamel) enamel.draw(g, state.hoveredId === g.u.id, s, dpr);
      else standard(g);
      ctx.restore();
    }
  }
  function hit(x, y) {
    return visible.findLast((g) => {
      const { cos, sin, w, d, tip, selected, nameWidth } = g;
      const dx = x - g.x,
        dy = y - g.y,
        along = dx * cos + dy * sin,
        cross = dy * cos - dx * sin;
      const tx = (dx - g.dx) / s,
        ty = (dy - g.dy) / s;
      const body = g.pieces ? g.pieces.some(b =>
        Math.abs((along-b.x)*b.cos + (cross-b.y)*b.sin) <= b.d/2+2 &&
        Math.abs((cross-b.y)*b.cos - (along-b.x)*b.sin) <= b.w/2+2)
        || Math.hypot(dx,dy) <= 4 :
        along >= -g.backEdge - 2 && along <= g.frontEdge + 2 && Math.abs(cross) <= w / 2 + 2;
      return (
        body ||
        (along >= d / 2 && along <= d / 2 + tip * 11 && Math.abs(cross - g.tipY) <= tip * 9) ||
        (!g.hidden && (enamel
          ? (Math.abs(tx) <= g.half && ty >= -12 && ty <= (g.noName ? 12 : 27)) ||
            (g.tab && tx > g.half && tx <= g.half + g.tab && Math.abs(ty) <= 10)
          : (Math.abs(tx) <= g.half && Math.abs(ty) <= 12) ||
          (!g.noFlag && tx >= -15 && tx <= 15 && ty >= -37 && ty < -11) ||
          (selected && !g.noName && Math.abs(tx) <= nameWidth / 2 && ty >= 11 && ty <= 31)))
      );
    });
  }
  return { draw, hit };
}
