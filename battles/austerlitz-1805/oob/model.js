'use strict';
// 供离线页面和 Node 共同读取。顺序只决定展示顺序，身份、隶属与引用均使用固定键。
const OOB = (() => {
  const units = new Map(), people = new Map(), sources = new Map(), events = [];
  function put(table, row) {
    if (!row.id || table.has(row.id)) throw Error('空标识或重复标识 ' + row.id);
    table.set(row.id, row);
  }
  function add(side, register) {
    register({
      source(id, title, url, note) { put(sources, { id, title, url, note }); },
      person(id, name, original, rank, nation, ref, options = {}) {
        put(people, { id, side, name, original, rank, nation, ref, priority: 3, ...options });
      },
      unit(id, parent, name, original, level, kind, nation, person, ref, options = {}) {
        put(units, { id, side, parent, name, original, level, kind, nation, person, ref, status: '待核', ...options });
      },
      record(unit, type, time, note, ref, data = {}) {
        events.push({ unit, type, time, note, ref, ...data });
      }
    });
  }
  // 旧表异文保留标识供旧资料追溯，不列入会战日的下属编组。
  const children = id => [...units.values()].filter(u => u.parent === id && !u.archived);
  function path(id) {
    const branch = [], seen = new Set();
    while (id) {
      if (seen.has(id) || !units.has(id)) throw Error('上级缺失或循环 ' + id);
      seen.add(id);
      const u = units.get(id);
      branch.unshift(u);
      id = u.parent;
    }
    return branch;
  }
  function division(id) {
    return path(id).reverse().find(u => u.level === '师' && u.status !== '未抵达');
  }
  return { add, units, people, sources, events, path, children, division };
})();
if (typeof module !== 'undefined') module.exports = OOB;
