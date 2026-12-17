'use strict';

// 两军共用树与档案，节点深度由实际隶属决定。
function createRoster(battle) {
  const { units, path, children, placed, unplaced, person, portraits, strength, events, time } = battle;
  const portraitBase = battle.portraitBase ?? 'assets/portraits/';
  const order = battle.replay?.detachment;
  const country = { F: '法军', R: '俄军', A: '奥军', RA: '俄奥联军', I: '意大利' };
  const kinds = { 步兵: 'inf', 骑兵: 'cav', 混合: 'mixed', 炮兵: 'art' };
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const ornament = (id, style = 'ornament') => `<svg class="${style}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const banner = id => `<svg class="flag" aria-hidden="true"><use href="#${id}"/></svg>`;
  const flag = nation => nation === 'RA' ? banner('R') + banner('A') : nation === 'I' ? icon('inf') : banner(nation);
  function portrait(id) {
    const p = portraits[id];
    if (!p) return '';
    const [z, x, y] = p.crop, [s, b] = p.tone;
    return `<span class="portrait" style="--zoom:${z}%;--cx:-${x}%;--cy:-${y}%;--sat:${s};--light:${b}">
      <img draggable="false" alt="" src="${portraitBase}${p.file}"></span>`;
  }
  const flourish = `<div class="end">${ornament('noteleaf', 'flour')}</div>`;
  const corners = ['nw', 'ne', 'sw', 'se'].map(c => ornament('corner', 'corn ' + c)).join('');
  function crest(u) {
    const [left, right] = u.side === 'fr' ? ['FL', 'F'] : ['R', 'A'];
    return `<span class="regalia">${ornament('wreath', 'wreath')}${ornament('crown', 'eag')}
      ${ornament(left, 'banner b1')}${ornament(right, 'banner b2')}
      ${portrait(u.person) || `<span class="seal">${icon(kinds[u.kind])}</span>`}</span>`;
  }
  function mural(id) {
    const p = portraits[id];
    if (!p) return '';
    const [z, x, y] = p.crop, [sat, light] = p.tone;
    return `<div class="mural" style="--imgw:${Math.max(100, z * .55)}%;--x:${x}%;--y:${y}%;--sat:${sat};--light:${light}">
      <img draggable="false" alt="" src="${portraitBase}${p.file}"></div>`;
  }
  function panel(root) {
    const chief = person(root.person);
    return `<div class="register"><button class="chief" data-person="${chief.id}" title="查看统帅资料">
      ${portrait(chief.id)}<span class="headCopy"><small class="overline">${root.role || '最高统帅'}</small><strong class="bigword">${chief.name}</strong>
        <em class="foreign">${chief.original}</em></span>${icon('chevron')}</button>
      <div class="total"><span>全天参战约 <strong>${strength(root)}</strong> 人</span>
        <button data-unit="${root.id}">统帅部 ${icon('chevron')}</button></div>
      <div class="treeTitle"><svg class="star"><use href="#rank"/></svg><h3>作战序列</h3><i></i><button class="minor" data-collapse>全部收起</button></div>
      <div class="tree"></div></div><div class="detail" hidden></div>`;
  }
  function tree(side, opened, selection) {
    const ancestors = path(selection?.node.id).map(u => u.id);
    function row(u, depth) {
      const lower = children(u.id), open = opened.has(u.id), top = depth === 0;
      const chief = person(u.person), active = selection?.node.id === u.id;
      const number = strength(u);
      const symbol = top ? portrait(u.person) || `<span class="insignia">${flag(u.nation)}</span>`
        : depth === 1 ? icon(kinds[u.kind]) : '<i class="twig"></i>';
      const branch = lower.length && open
        ? `<div class="branch">${lower.map(v => row(v, depth + 1)).join('')}</div>` : '';
      return `<div class="level d${Math.min(depth,3)}${top && open ? ' unfolded' : ''}${active ? ' active' : ancestors.includes(u.id) ? ' ancestor' : ''}">
        ${lower.length ? `<button class="fold" data-fold="${u.id}" aria-label="展开或收起${u.name}" aria-expanded="${open}">${icon('chevron')}</button>` : '<span class="fold empty"></span>'}<button class="unit openUnit" data-unit="${u.id}" aria-pressed="${active}" title="${u.name} · ${u.kind}">
          ${symbol}<span class="designation unitCopy"><b>${u.name}</b>${chief && top ? `<small>${chief.name}</small>` : ''}
          ${battle.replay ? `<small hidden data-moving="${u.id}"></small>` : ''}</span>
          ${number ? `<em>${number}</em>` : ''}
        </button></div>${branch}`;
    }
    return children(side).map(u => row(u, 0)).join('') + '<div class="footlabel">各级人数为全日参考约数</div>' + flourish;
  }
  function unitLink(u, label = u.name, showChief = true) {
    const chief = person(u.person);
    return `<button class="brigade" data-unit="${u.id}">${icon(kinds[u.kind])}<b>${label}</b>
      ${showChief && chief && !label.includes(chief.name) ? `<span>${chief.name}</span>` : ''}${icon('chevron')}</button>`;
  }
  function personLink(id, text) {
    const p = person(id);
    return `<button class="brigade officer" data-person="${id}">${portrait(id)}
      <b>${p.name}</b><span>${text || p.rank}</span>${icon('chevron')}</button>`;
  }
  // 动态说明与九时史料并列，旅级条目只报告所属地图编组的运动。
  function liveReport(u) {
    if (!battle.replay) return '';
    if (battle.replay.story) return '<section hidden class="motionReport historicalReport" data-moving="'+u.id+'"></section>';
    return `<section hidden class="motionReport" data-moving="${u.id}">
      <h3><b></b><i></i><span class="clock"></span></h3>
      <button data-locate="${u.id}">${ornament('pin')}<b></b><span></span>${icon('target')}</button>
      <p></p>
      ${order?.parent === u.id ? `<small class="attached" hidden></small>
        <button data-detached="${order.unit}"><b></b><span></span>${icon('chevron')}</button>` : ''}
    </section>`;
  }
  // 单位身份保持不变。名单只写当前归属，档案可逐队定位，不借九时部署补空缺。
  function syncStory() {
    const { replay, field } = battle;
    for (const el of document.querySelectorAll('aside [data-moving]')) {
      const id = el.dataset.moving, row = el.tagName === 'SMALL';
      if (!replay.active) {
        el.hidden = true;
        continue;
      }
      const missing = field.unlocated[id];
      const group = row && !field.byUnit.has(id) && !field.parts.has(id) ? [] : replay.locate(id);
      el.hidden = row && !group.length;
      if (el.hidden) continue;
      const key = group.map(q=>[q.id,q.title,q.action,q.live.area,q.live.facing,q.live.formation].join('|')).join('/');
      if (el.dataset.frame !== (missing || key)) {
        el.dataset.frame = missing || key;
        if (row) el.textContent = group.length>1 ? group.length+' 支队列' : group[0].live.area;
        else {
          const body = group.length ? group.map(q=>
            '<button data-queue="'+q.id+'" title="定位到'+q.title+'">'+ornament('pin')+
            '<b>'+q.title+'</b>'+icon('target')+'</button><small class="attached">'+q.live.area+
            ' · 朝'+q.live.facing+' · '+q.live.formation+'</small><p>'+q.action+'</p>').join('') :
            '<p>'+(missing || '本片段未单独标示该部位置。')+'</p>';
          el.innerHTML = '<h3>所部动向<i></i><span class="clock"></span></h3>'+body;
        }
      }
      if (!row) {
        const clock = el.querySelector('.clock');
        if (clock.textContent !== replay.time) clock.textContent = replay.time;
      }
    }
  }
  function syncMovement() {
    if (!battle.replay) return;
    if (battle.replay.story) return syncStory();
    const branch = order && battle.field.byUnit.get(order.unit);
    const stage = branch?.stage ?? (order?.join != null && battle.replay.seconds >= order.join ? '已归队' : '随师行动');
    for (const el of document.querySelectorAll('aside [data-moving]')) {
      const id = el.dataset.moving;
      const row = el.tagName === 'SMALL';
      const mark = row && id !== order?.unit ? battle.field.byUnit.get(id) : battle.formation(id);
      const live = mark?.live, missing = battle.field.unlocated[id];
      const hidden = !battle.replay.active || (!live && !missing);
      if (el.hidden !== hidden) el.hidden = hidden;
      if (hidden) continue;
      if (missing) {
        if (el.dataset.frame === 'unlocated') continue;
        el.dataset.frame = 'unlocated';
        if (row) el.textContent = '未单绘 · 无定位';
        else {
          el.querySelector('h3 b').textContent = '示意回放';
          el.querySelector('[data-locate]').hidden = true;
          el.querySelector('p').textContent = missing;
        }
        continue;
      }
      const { state, formation, area, facing } = live;
      const key = [mark.id, state, formation, area, facing, stage, battle.replay.time].join('|');
      if (el.dataset.frame === key) continue;
      el.dataset.frame = key;
      if (row) {
        const action = id === order?.unit ? (branch ? '支队 · ' + stage : stage) :
          mark.members ? (id === mark.unit.id ? '已分遣' : '随主力') : '示意';
        el.textContent = action + ' · ' + state + ' · ' + formation;
        continue;
      }
      const name = mark.parentId ? '支队' : mark.members ? '主力' : '';
      const caption = id === order?.unit ? '示意 · ' + stage :
        mark.unit.id === id ? '示意回放' : '所属编组示意';
      const locate = el.querySelector('[data-locate]');
      locate.hidden = false;
      el.querySelector('h3 b').textContent = caption;
      locate.title = '定位到' + mark.badge + name + '当前所在位置';
      locate.querySelector('b').textContent = mark.badge + (name ? ' · ' + name : '');
      el.querySelector('.clock').textContent = battle.replay.time;
      locate.querySelector('span').textContent = area;
      el.querySelector('p').textContent = state + ' · ' + formation + ' · 正面朝' + facing;
      const link = el.querySelector('[data-detached]');
      if (link) {
        const brigade = units.get(order.unit);
        const attached = el.querySelector('.attached');
        attached.hidden = !order.attached.length;
        attached.textContent = (branch ? '随主力 · ' : '随师行动 · ') + order.attached.map(id => units.get(id).name).join('、');
        link.querySelector('b').textContent = brigade.name;
        link.querySelector('span').textContent = branch ? '支队 · ' + stage : stage;
        link.title = '查看' + brigade.name + '的当前编组和位置 · ' + person(brigade.person).name;
      }
    }
  }
  function report(u, title = '战场态势') {
    if (battle.replay?.activeStory) return '';
    const mark = placed.get(u.id);
    if (mark) {
      const presence = mark.presence === '在场' ? '' : ' · ' + mark.presence;
      return `<h3>${title}<i></i><span class="clock">${time}</span></h3>
        <p class="location">${ornament('pin')}<b>${mark.place}</b><span>${mark.status}${presence}</span></p>
        <p>${mark.note.replace('C1 另存', '另有')}</p>`;
    }
    const entry = unplaced.get(u.id);
    if (entry) return `<h3>未单列队列</h3><p>${entry.note}</p>`;
    // 九时说明固定从初始部署读取，不能把当前独立队列误作自己的上级。
    const parent = path(u.id).slice(0, -1).reverse().map(v => placed.get(v.id)).find(Boolean);
    if (!parent || order?.unlocated?.[u.id]) return '';
    return `<h3>九时所属编组</h3>${unitLink(parent.unit, parent.unit.name + ' · ' + parent.status)}`;
  }
  function history(u) {
    const notes = events.filter(e => e.unit === u.id && !['兵力', '职务'].includes(e.type));
    if (!notes.length) return '';
    return '<h3>会战记录</h3>' + notes.map(e => {
      const extra = e.person && e.person !== u.person ? personLink(e.person, e.type) : '';
      return `${extra}<p><b>${e.type} · ${e.time}</b>　${e.note}</p>`;
    }).join('');
  }
  function unitDetail(u) {
    const chief = person(u.person), number = strength(u), mark = placed.get(u.id);
    const upper = units.get(u.parent), lower = children(u.id);
    const trail = path(u.id).slice(1, -1).map(a => a.name);
    const heading = u.parent ? [country[u.nation], ...trail, mark?.badge].filter(Boolean).join(' / ') : '全军';
    const notes = u.note ? `<h3>编制说明</h3><p>${u.note}</p>` : '';
    const staff = events.filter(e => e.unit === u.id && e.type === '职务');
    const related = unplaced.get(u.id)?.context;
    const linked = [...unplaced.values()].filter(m => m.context === u.id).map(m => units.get(m.id));
    if (related) linked.push(units.get(related));
    const identity = `${crest(u)}<span class="identity-copy"><small>${heading}</small>
      <strong>${u.name}</strong><em>${u.original || u.level}</em></span>
      ${chief ? `<span class="leaderlink">${u.role || (u.level === '师' ? '师长' : '指挥官')}　<b>${chief.name}</b>${icon('chevron')}</span>` : ''}`;
    return `${chief ? `<button class="identity unitIdentity" data-person="${chief.id}" title="查看${chief.name}资料">${identity}</button>`
      : `<div class="identity unitIdentity">${identity}</div>`}
      <div class="facts">${icon(kinds[u.kind])}<b>${u.kind === '混合' ? '混编' : u.kind}</b>
        ${number ? `<span>${order?.parent === u.id ? '全师' : ''}全日约 <em>${number}</em> 人</span>` : ''}</div>
      ${liveReport(u)}${report(u)}
      ${staff.length ? '<h3>统帅部</h3>' + staff.map(e => personLink(e.person)).join('') : ''}
      ${lower.length ? `<h3>下属编制<i></i><span class="count">${lower.length}</span></h3>` + lower.map(v => unitLink(v)).join('') : ''}
      ${notes}
      ${upper ? '<h3>直属上级</h3>' + unitLink(upper) : ''}
      ${history(u)}
      ${linked.length ? '<h3>关联部队</h3>' + linked.map(v => unitLink(v)).join('') : ''}`;
  }
  function personDetail(p) {
    const area = battle.replay?.activeStory ? null : battle.officers.get(p.id);
    const posts = battle.commands(p.id);
    const records = events.filter(e => e.person === p.id);
    const link = area?.ids.filter(id => id !== p.id).map(id => personLink(id, '同处此地')).join('');
    const roles = posts.map(u => unitLink(u, u.name, false)).join('') + records.map(e => {
      const unit = units.get(e.unit);
      return `${posts.includes(unit) ? '' : unitLink(unit)}<p>${e.note}</p>`;
    }).join('');
    // 如第四纵队的共同指挥，不能把同一指挥记录里的另一位主官列作本人的直属上级。
    const superiors = [...new Set(posts.map(u => units.get(u.parent)).filter(Boolean))]
      .filter(u => !records.some(e => e.type === '指挥' && e.unit === u.id))
      .map(u => u.person && u.person !== p.id ? personLink(u.person, u.name) : unitLink(u)).join('');
    const picture = mural(p.id);
    const movements = posts.filter(u => placed.has(u.id)).map(u => report(u, '所部动向')).join('');
    return `<div class="identity personIdentity${picture ? ' muralmode' : ''}">
        ${picture || `<span class="flagHero">${flag(p.nation)}</span>`}
        <span class="identity-copy"><small>${p.rank}　·　${country[p.nation]}</small>
          <strong>${p.name}</strong><em>${p.original}</em></span></div>
      ${portraits[p.id]?.conjectural ? '<p>肖像为艺术推定</p>' : ''}
      ${posts.map(liveReport).join('')}
      ${p.note ? `<p>${p.note}</p>` : ''}
      <h3>指挥与职务</h3>${roles}
      ${superiors ? `<h3>直属上级</h3>${superiors}` : ''}
      ${area ? `<h3>所在位置<span class="clock">${time}</span></h3>
        <p class="location">${ornament('pin')}<b>${area.place}</b></p><p>${area.note}</p>${link}` : ''}
      ${movements}`;
  }
  function dossier({ node, officer }, previous) {
    const back = previous ? (previous.officer ? '人物' : '部队') : '编制';
    return `${officer ? '' : corners}<div class="detailTitle">
      <button class="back" aria-label="返回${back}" data-back>${icon('arrow')}${back}</button>
      <b>${officer ? '人物档案' : '部队详情'}</b>
      <button aria-label="返回作战序列" data-close>${icon('close')}</button></div>
      <div class="record">${officer ? personDetail(officer) : unitDetail(node)}${flourish}</div>`;
  }
  function summary({ unit, status, presence, badge, live, parentId, members, title }) {
    const chief = person(unit.person), number = (parentId || members) ? '' : strength(unit);
    const label = [country[unit.nation], units.get(unit.parent)?.name, unit.name];
    if (live && battle.replay?.activeStory)
      return '<b>'+title+'　'+unit.name+'</b>'+live.area+' · 朝'+live.facing+' · '+live.formation;
    const info = live && battle.replay?.active
      ? [badge, parentId ? '支队' : members ? '主力' : '', chief?.name, '示意', live.state, live.formation]
      : [badge, chief?.name, battle.replay?.active ? '九时' + status : status, presence === '在场' ? '' : presence];
    return `<b>${[...new Set(label)].join(' · ')}</b>${info.filter(Boolean).join(' · ')}
      ${number ? `<div>全日参考约 ${number} 人</div>` : ''}`;
  }
  return { panel, tree, dossier, summary, portrait, banner, syncMovement };
}
