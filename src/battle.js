'use strict';

// 地图按队列 ID 绘制和命中。编制反查只关心该时刻的关联，不依赖数组顺序或两类 ID 相同。
function createField(queues, unlocated = {}) {
  const byId = new Map(), byUnit = new Map(), parts = new Map();
  for (const queue of queues) {
    byId.set(queue.id, queue);
    byUnit.set(queue.unit.id, queue);
    for (const id of queue.members ?? []) byUnit.set(id, queue);
    if (queue.parentId) {
      if (!parts.has(queue.parentId)) parts.set(queue.parentId, []);
      parts.get(queue.parentId).push(queue);
    }
  }
  return { byId, byUnit, parts, unlocated };
}

// 一幅战场截面只关联一次。编制、职务和地图位置各有自己的来源。
function linkBattle(oob, portraits, moment) {
  const { units, people, events, path, children } = oob;
  const placed = new Map(), unplaced = new Map(), officers = new Map();
  const roots = [...units.values()].filter(u => !u.parent);
  const time = (moment.approximate ? '约 ' : '') + moment.localTime;
  const person = id => people.get(id);
  function attach(map, table, id, data) {
    if (!table.has(id) || map.has(id)) throw Error('部署标识无效或重复 ' + id);
    map.set(id, data);
  }
  for (const m of moment.units) {
    const unit = units.get(m.id);
    attach(placed, units, m.id, {
      ...m, unit, kind: unit.kind[0], level: unit.level, a: m.heading * Math.PI / 180,
      // 混编前卫随主体奥军用旗。实际所属与兵种仍以编制为准。
      side: unit.nation === 'RA' ? 'A' : unit.nation,
      person: person(unit.person)?.name || unit.name,
    });
  }
  for (const m of moment.unplaced) {
    if (placed.has(m.id)) throw Error('重复部署 ' + m.id);
    attach(unplaced, units, m.id, m);
  }
  const leaders = moment.leaders.map(m => {
    const ids = [m.id, ...(m.with || [])];
    const group = { ...m, ids };
    for (const id of ids) attach(officers, people, id, group);
    return group;
  });

  // 先查当前时刻的对应关系，再沿主隶属查找。九时未单列的项目不借用上级位置。
  function formation(id) {
    for (const u of path(id).reverse()) {
      const queue = battle.field.byUnit.get(u.id);
      if (queue) return queue;
      if (unplaced.has(u.id) || battle.field.unlocated[u.id]) return;
    }
  }
  function formations(id) {
    if (battle.replay?.activeStory) return battle.replay.locate(id);
    const main = formation(id);
    const detached = battle.field.parts.get(id) ?? [];
    return main ? [main, ...detached] : detached;
  }
  function commands(id) {
    return [...units.values()].filter(u => u.person === id);
  }
  function assignment(id, context) {
    const posts = commands(id);
    const records = events.filter(e => e.person === id);
    if (context && (context.person === id || records.some(e => e.unit === context.id))) return context;
    return posts[0] || units.get(records[0]?.unit);
  }
  function strength(u) {
    if (u.men == null || u.level.includes('旅')) return '';
    return (Math.round(u.men / 100) * 100).toLocaleString('zh-CN');
  }
  const battle = { units, people, events, path, children, portraits, roots, moment, time,
    field: createField(placed.values()),
    placed, unplaced, leaders, officers, person, formation, formations, commands, assignment, strength };
  return battle;
}
