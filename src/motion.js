'use strict';

function directionName(angle) {
  const directions = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'];
  return directions[(Math.round(angle / (Math.PI / 4)) % 8 + 8) % 8];
}

// 主力和分队共用同一套队形边界。区域与战况取同一条记录，避免过渡时显示错位。
function updateMovement(unit, track, seconds, pose, stage) {
  const [begin, narrow, spread, finish] = track.fold;
  const formation = seconds <= begin || seconds >= finish ? '横队' :
    seconds < narrow ? '收拢中' : seconds <= spread ? '行军队形' : '展开中';
  const state = stage || (pose.spin ? '转向' : pose.speed ? '行进' : '停驻');
  const [, area, action] = track.areas.findLast(([from]) => seconds >= from);
  unit.heading = (unit.a * 180 / Math.PI + 360) % 360;
  unit.live = { state, formation, facing: directionName(unit.a), area };
  if (action !== undefined) unit.action = action;
}

// 只改变绘图和查询共用的副本。每次都从关键点求值，不把上次的姿态当作下一次的起点。
function createManeuvers(placed, tracks) {
  const units = [...placed.values()].map(u => ({ ...u }));
  const moving = Object.entries(tracks).map(([id, track]) => {
    const unit = units.find(u => u.id === id);
    if (!unit) throw Error('轨迹缺少初始部署 ' + id);
    unit.badgeSide = track.badgeSide;
    unit.compactSide = track.compactSide;
    unit.overview = track.overview;
    return { unit, keys: [[0, unit.x, unit.y, unit.heading], ...track.keys], track };
  });
  function sample(seconds, mode = 'C') {
    for (const { unit, keys, track } of moving) {
      const pose = sampleManeuver(keys, seconds);
      unit.x = pose.x;
      unit.y = pose.y;
      unit.a = pose.a;
      unit.shape = mode === 'A' ? null : formationShape(keys, track.fold, pose, seconds, mode);
      updateMovement(unit, track, seconds, pose);
    }
    return units;
  }
  return { units, sample };
}

// B 沿展开正面依次传递起步和收步。两翼在转弯外侧稍迟跟上，转毕复齐。
// 局部坐标 x 指向正面，y 指向右翼，静止时沿用 96 × 33 的原画。
function formationShape(keys, fold, pose, seconds, mode) {
  function phase(t, start, end) {
    const v = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return v * v * (3 - 2 * v);
  }
  const [begin, narrow, spread, finish] = fold;
  const column = mode === 'C'
    ? Math.max(0, Math.min(1, (seconds - begin) / (narrow - begin), (finish - seconds) / (finish - spread))) : 0;
  const moving = p => Math.min(1, p.speed * 10);
  const lead = moving(pose);
  const wheel = Math.max(-1, Math.min(1, pose.spin * 2.9));
  const lag = moving(sampleManeuver(keys, seconds - 32));
  if (!lead && !lag && !wheel && !column) return null;

  // C 中央两段先行，两翼从外侧向后折入。后列中段让出位置，最后跟进。
  // 先取得前后间隔再内收；展开按相反顺序进行。各段宽度和排线密度不变。
  const lengthen = phase(column, 0.06, 0.61);
  const close = phase(column, 0.39, 1);
  const trail = phase(column, 0.24, 0.62);
  const line = 1 - lengthen;
  const point = 18 * lengthen + 3.5 * lead * line;
  function offset(mid, front) {
    const wing = Math.sign(mid);
    const outer = Math.abs(mid) > 20;
    const along = mid / 37.65;
    const pace = outer ? lag : lead;
    const bend = Math.abs(wheel) * (outer ? -3 : 0.6) + wheel * along * 3.5;
    // 起步中段先出，两翼逐渐追平。后列略缓，保持相邻分段的衔接。
    const stagger = outer ? -5 * lead + 2.5 * lag + along * pace * 1.6 : 3.5 * lead + along * pace;
    const turn = (wheel * (outer ? -0.16 : 0.1) + along * pace * 0.12) * line;
    let x = (bend + stagger) * line;
    let y = 0;
    if (front) {
      x += (outer ? -3 : 18) * lengthen;
      if (outer) y = -wing * 25.1 * close;
    } else {
      if (!outer) x -= 2 * lead * line;
      x -= outer ? 4 * lengthen : 17 * trail;
      if (outer) y = -wing * (Math.abs(mid) - 13.6) * close;
    }
    return { x, y, angle: turn };
  }
  return { width: 1 - 0.46 * close, depth: 1 + 2 * point / 33, rear: 1 - offset(0, false).x / 16.5, offset };
}

// M2 示意回放从九时部署出发。预留的运动范围仅供静态将领标记避让。
function createDemoPlayback(battle, scenario) {
  const paths = Object.entries(scenario.tracks).map(([id, track]) => {
    const origin = battle.placed.get(id);
    const xs = [origin.x, ...track.keys.map(k => k[1])], ys = [origin.y, ...track.keys.map(k => k[2])];
    const x = Math.min(...xs), y = Math.min(...ys);
    const width = Math.max(...xs) - x, height = Math.max(...ys) - y;
    return { x: x + width / 2, y: y + height / 2, width, height, side: track.badgeSide };
  });
  const motion = createManeuvers(battle.placed, scenario.tracks);
  const detach = scenario.detachment && createDetachment(battle, scenario);
  function fieldAt(seconds) {
    const queues = motion.sample(seconds);
    return createField(detach ? detach(queues, seconds) : queues, scenario.detachment?.unlocated);
  }
  return { paths, fieldAt };
}
