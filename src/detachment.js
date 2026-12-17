'use strict';

// 师的左翼两段和一段后列随支队转出。分段号只描述画法，编制关系由片段指定。
// 局部坐标的 x 指向正面，y 指向右翼；与地图一样，每单位 10 米。
function splitPose(base, x, y, angle = 0) {
  const c = Math.cos(base.a), s = Math.sin(base.a);
  return { x: base.x + x * c - y * s, y: base.y + x * s + y * c, a: base.a + angle };
}

function splitProgress(t, a, b) {
  const f = clamp((t - a) / (b - a), 0, 1);
  return f * f * (3 - 2 * f);
}

// 还原分合边界那一帧的正式队形，包括两翼滞后和收步偏移。
function intactPiece(id, shape) {
  const front = id < 4;
  const mid = front ? (id - 1.5) * 25.1 : (id - 5) * (96 * .83 + 5) / 3;
  const shift = shape?.offset(mid, front) ?? { x: 0, y: 0, angle: 0 };
  return { id, front, x: ((front ? 8 : -11.75) + shift.x) * 15 / 33,
    y: (mid + shift.y) * 50 / 96, a: shift.angle,
    d: (front ? 17 : 9.5) * 15 / 33, w: (front ? 20.7 : (96 * .83 - 10) / 3) * 50 / 96 };
}

// 小队沿用 C 的先拉开纵深再收窄、转向分段跟进。主力 2+2 段，支队 2+1 段。
function reducedPieces(small, shape) {
  const ids = small ? [0, 1, 4] : [2, 3, 5, 6];
  const width = small ? 16.5 : 35, scale = small ? .76 : .97;
  const fold = shape ? clamp((1 - shape.width) / .46, 0, 1) : 0;
  const lengthen = shape ? clamp((shape.depth - 1) * 33 / 36, 0, 1) : 0;
  return ids.map((id, i) => {
    const front = i < 2;
    const span = front ? width : width * .82;
    const single = small && !front;
    const w = single ? span * .72 : (span - (small ? 1.8 : 2.4)) / 2;
    const sign = single ? 0 : i % 2 ? 1 : -1;
    const shift = shape?.offset(sign * 37.65, front);
    const file = [13, 3, -5, -11][i];
    return { id, front, w, d: (front ? 7.73 : 4.32) * scale,
      x: mix(front ? 3.6 : -5.35, file, lengthen) * scale + (shift?.x ?? 0) * .14 * (1 - lengthen),
      y: sign * (span - w) / 2 * (1 - fold * .94),
      a: (shift?.angle ?? 0) * (1 - fold) * .55 };
  });
}

function createDetachment(battle, scenario) {
  const order = scenario.detachment;
  const { parent, leave, join, keys, fold, attached } = order;
  const source = battle.placed.get(parent), unit = battle.units.get(order.unit);
  if (!source || unit?.parent !== parent) throw Error('分遣记录与原编制不符');
  const first = keys[0][0], last = keys.at(-1)[0];
  if (!(leave < first && first < last && (join == null || last < join))) throw Error('分遣时段无效');
  const track = scenario.tracks[parent];
  const base = [[0, source.x, source.y, source.heading], ...track.keys];
  const commander = battle.person(unit.person);
  const branch = { id: order.id, unit, parentId: parent, badge: source.badge, side: source.side,
    badgeSide: order.badgeSide, overview: order.overview,
    kind: source.kind, level: unit.level, person: commander.name, presence: '在场' };

  function boundary(t) {
    const pose = sampleManeuver(base, t);
    return { center: splitPose(pose, 0, -14), shape: formationShape(base, track.fold, pose, t, 'C') };
  }
  const departure = boundary(leave), arrival = join == null ? null : boundary(join);

  // 以离队和归队两个已知队形为端点。靠近主力不自动合并，反向拖动也从同一组端点求值。
  function compose(whole, t) {
    if (t < leave || (arrival && t >= join)) return null;
    const returning = arrival && t >= last;
    const edge = returning ? arrival : departure;
    const target = sampleManeuver(keys, t);
    const shape = formationShape(keys, fold, target, t, 'C');
    const wheel = (returning ? order.inTurn : order.outTurn) * Math.PI / 180;
    function wingPose(lag) {
      const f = returning ? 1 - splitProgress(t, last + lag, join - 32 + lag)
        : splitProgress(t, leave + lag, first - 32 + lag);
      const turn = splitProgress(f, 0, .33) * (1 - splitProgress(f, .62, 1));
      return { x: mix(edge.center.x, target.x, f), y: mix(edge.center.y, target.y, f),
        a: mix(mix(edge.center.a, target.a, f), wheel, turn), f };
    }
    const wing = wingPose(15);
    const branchParts = reducedPieces(true, shape).map((part, i) => {
      const p = wingPose((returning ? [9, 15, 21] : [0, 14, 32])[i]);
      const start = intactPiece(part.id, edge.shape);
      const placed = splitPose(p, mix(start.x, part.x, p.f), mix(start.y + 14, part.y, p.f),
        mix(start.a, part.a, p.f));
      const local = splitPose({ x: 0, y: 0, a: -wing.a }, placed.x - wing.x, placed.y - wing.y);
      return { ...part, x: local.x, y: local.y, a: placed.a - wing.a,
        w: mix(start.w, part.w, p.f), d: mix(start.d, part.d, p.f) };
    });

    // 两翼让出位置后，其余各段依次补位。重聚时先留出缺口，再接回支队。
    const fill = lag => returning ? 1 - splitProgress(t, last + 2 * lag, join - 32 + lag)
      : splitProgress(t, leave + 50 + lag, first - 32 + lag);
    const pivot = (1 - fill(14)) * 11;
    const main = splitPose(whole, 0, pivot);
    const mainParts = reducedPieces(false, whole.shape).map((part, i) => {
      const start = intactPiece(part.id, whole.shape);
      const f = fill([0, 6, 20, 26][i]);
      return { ...part, x: mix(start.x, part.x, f), y: mix(start.y, part.y, f) - pivot,
        w: mix(start.w, part.w, f), d: mix(start.d, part.d, f),
        a: mix(start.a, part.a, f) + (returning ? -.1 : .1) * 4 * f * (1 - f) };
    });
    const stage = t < first ? '分遣中' : returning ? '归队中' : '独立行动';
    const child = { ...branch, x: wing.x, y: wing.y, a: wing.a, pieces: branchParts, stage };
    updateMovement(child, order, t, target, t < first ? '转出' : returning ? '归队' : undefined);
    return [{ ...whole, ...main, shape: null, pieces: mainParts, stage, members: attached }, child];
  }

  return function sample(queues, t) {
    const result = [];
    for (const queue of queues) {
      const parts = queue.id === parent && compose(queue, t);
      if (parts) result.push(...parts);
      else result.push(queue);
    }
    return result;
  };
}
