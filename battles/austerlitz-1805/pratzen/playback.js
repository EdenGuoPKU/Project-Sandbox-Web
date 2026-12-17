'use strict';

// 本片段的资料以分钟编排，M2 取样以战役秒计算。保持原编制和九时部署只读。
function createPratzenPlayback(oob, portraits, chapter = Pratzen) {
  const duration = chapter.minutes * 60;
  const units = Object.entries(chapter.tracks).map(([id, {badge, keys}]) => {
    const [,x,y,heading] = keys[0];
    return {id, x, y, heading, badge, presence:'在场'};
  });
  const battle = linkBattle(oob, portraits, {...chapter, units, leaders:[], unplaced:[], approximate:true});
  // 进出场、队形、战况和分遣都在载入时统一换成战役秒。
  const inSeconds = ([minute, ...data]) => [minute * 60, ...data];
  function timeline(track, keys) {
    return {
      ...track, keys: keys.map(inSeconds), fold: track.fold.map(t => t * 60),
      areas: track.actions.map(inSeconds),
      from: (track.from ?? 0) * 60, until: (track.until ?? Infinity) * 60
    };
  }
  const tracks = Object.fromEntries(Object.entries(chapter.tracks)
    .map(([id,v])=>[id,timeline(v,v.keys.slice(1))]));
  const motion = createManeuvers(battle.placed, tracks);
  const separate = Object.entries(chapter.separate).map(([id, [from, note, until = Infinity]]) =>
    ({ id, from: from * 60, until: until * 60, note }));
  const departures = chapter.splits.map(split => {
    const order = { ...timeline(split, split.keys), id: split.unit, leave: split.leave * 60 };
    if (split.join != null) order.join = split.join * 60;
    return { order, detach: createDetachment(battle, { tracks, detachment: order }) };
  });
  const orders = new Map(departures.map(({order}) => [order.unit, order]));
  function sample(seconds) {
    const t = clamp(seconds,0,duration);
    const missing = {};
    for (const {id, from, until, note} of separate) {
      if (t >= from && t < until) missing[id] = note;
    }
    let queues = [];
    for (const q of motion.sample(t)) {
      const track = tracks[q.id];
      if (t < track.from) missing[q.id] = track.before;
      else if (t >= track.until) missing[q.id] = track.after;
      else queues.push({ ...q });
    }
    for (const {order, detach} of departures) {
      if (t < order.leave || t >= (order.join ?? Infinity)) continue;
      queues = detach(queues, t);
      // 拆成两支有名分队时，留下的一支沿用主力轨迹，改用自身的编制身份。
      if (order.other) {
        const main = queues.find(q => q.id === order.parent);
        const unit = oob.units.get(order.other);
        Object.assign(main, {
          parentId: order.parent, id: unit.id, unit, level: unit.level,
          person: battle.person(unit.person).name, flag: order.otherFlag,
          members: [unit.id, ...(order.reserve ?? [])]
        });
      }
    }
    for (const q of queues) {
      const order = orders.get(q.id);
      const track = tracks[q.id] ?? tracks[q.parentId];
      if (order) q.flag = order.flag;
      if (track.standalone) {
        q.parentId=q.unit.parent;
        q.flag=track.flag || q.person;
        q.pieces=reducedPieces(true,q.shape);
        q.shape=null;
        if (track.from) q.opacity=splitProgress(t,track.from,track.from+120);
        if (Number.isFinite(track.until)) {
          // 失去独立位置前，收拢到后队附近，避免误作整建制归队。
          q.opacity=1-splitProgress(t,track.until-180,track.until);
        }
      }
      q.refs = (order ?? track).refs;
      q.title = [q.badge, q.flag || (q.members ? '主力' : '')].filter(Boolean).join(' · ');
    }
    battle.field = createField(queues,missing);
    return queues;
  }
  function fieldAt(seconds) {
    sample(seconds);
    return battle.field;
  }
  // 隶属关系不随回放改变。只按当帧在场部队反查，分遣和归队仍以 field 为准。
  const ancestry = new Map(Array.from(oob.units.keys(), id => [id, oob.path(id).map(u => u.id)]));
  function locate(id) {
    const unit = oob.units.get(id);
    if (!unit?.parent || unit.archived || battle.field.unlocated[id]) return [];
    // 第四纵队既有直属先头，又有俄、奥两部，不能只返回直属队列。
    const group = new Set(battle.formations(id));
    for (const q of battle.field.byId.values())
      if (ancestry.get(q.unit.id).includes(id)) group.add(q);
    return [...group];
  }
  sample(0);
  return {battle, duration, sample, fieldAt, locate};
}
