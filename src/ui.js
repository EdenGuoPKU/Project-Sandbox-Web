'use strict';

function startBattle(map, terrain, battle, opening, beforePaint) {
  const { units, person, leaders, moment, time, replay } = battle;
  const roster = createRoster(battle);
  const canvas = $('scene'), tip = $('tip'), sides = battle.roots.map(root => root.id);
  const [year, month, day] = moment.date.split('-');
  $('moment').dateTime = moment.date + 'T' + moment.localTime;
  $('moment').textContent = `${year} 年 ${+month} 月 ${+day} 日　${time}`;
  const state = { selectedId: null, hoveredId: null, layers: [true, true, true], replay, beforePaint };
  state.selectedIds = new Set();
  const { layers } = state;
  const expanded = Object.fromEntries(sides.map(side => [side, new Set()]));
  const pages = Object.fromEntries(sides.map(side => [side, { stack: [], scroll: 0, detail: false }]));
  let lastTap = null, currentSide = null;
  const emblem = (id, style) => `<svg class="${style}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const markers = leaders.map(group => {
    const chief = person(group.id);
    const button = document.createElement('div');
    button.className = 'leader ' + $(chief.side).className;
    button.dataset.leader = chief.id;
    button.title = group.ids.map(id => person(id).name).join('、') + ' · ' + group.place;
    const faces = group.ids.map(id => {
      const name = person(id).name;
      return `<button data-chief="${id}" aria-label="${name}" title="${name} · ${group.place}">${roster.portrait(id)}</button>`;
    });
    const names = group.ids.map(id => `<span data-chief="${id}">${person(id).name}</span>`);
    button.innerHTML = `<div class="medals">
      ${roster.banner(chief.nation === 'F' ? 'FL' : chief.nation)}${roster.banner(chief.nation)}
      ${emblem('crown', 'crest')}${emblem('wreath', 'laurel')}${faces.join('')}
      </div><div class="ribbon" title="${group.place}"><strong>${names.join('·')}</strong></div>`;
    button.onclick = e => selectPerson(e.target.closest('[data-chief]')?.dataset.chief || chief.id, false);
    $('leaders').append(button);
    return { ...group, button };
  });
  // 先创建控件，地图才能把纪事和提示框计入每帧的标注避让。
  let view;
  function focusEvent(event) {
    if (!event?.focus) return;
    hideTip();
    const [x, y, width, height] = event.focus;
    view.focusScene({x, y, width, height});
  }
  replay?.connect(() => view?.refresh(), focusEvent);
  const chronicle = replay?.story && createChronicle({
    story:replay.story, reader:replay.reader, battle, roster, refresh:()=>view?.refresh(),
    openPerson:id=>select(battle.assignment(id),person(id),true), openUnit:id=>selectUnit(id,true),
    jump(event) {
      replay.seek(event.at);
      if (!layers[2]) toggleLayer(2);
      focusEvent(event);
    }
  });
  view = createMap(map, terrain, () => battle.field.byId.values(), state, markers);
  const { resize, refresh, hit, overview, zoom } = view;
  const home = () => replay?.active ? view.focusReplay(replay.home) : view.home();
  let pointer = null, tipContent = '';
  if (replay) {
    state.beforePaint = camera => {
      replay.frame(camera);
      if (replay.active) chronicle?.render(replay.seconds);
      resolveSelection(currentSide);
    };
    state.afterPaint = () => {
      if (!replay.active) return;
      roster.syncMovement();
      // 即使指针静止，队列也可能移入或离开它所在的位置。
      if (pointer && !drag) showTip(pointer);
    };
  }

  function renderTree(side) {
    const tree = $(side).querySelector('.tree'), prev = tree.scrollTop;
    tree.innerHTML = roster.tree(side, expanded[side], pages[side].selection);
    roster.syncMovement();
    tree.scrollTop = prev;
    return tree;
  }
  // 两侧独立保存名册与查阅历史。地图只跟随最近一次定位。
  function drawSide(side, offset = 0) {
    const panel = $(side), page = pages[side];
    const register = panel.querySelector('.register'), detail = panel.querySelector('.detail');
    register.hidden = page.detail;
    detail.hidden = !page.detail;
    if (page.detail) {
      detail.classList.toggle('gallery', !!page.selection.officer);
      detail.innerHTML = roster.dossier(page.selection, page.stack.at(-1));
      roster.syncMovement();
      detail.querySelector('.record').scrollTop = offset;
      return;
    }
    detail.replaceChildren();
    const tree = renderTree(side);
    tree.scrollTop = page.scroll;
    const row = tree.querySelector('.active');
    if (!row) return;
    const y = row.getBoundingClientRect().top - tree.getBoundingClientRect().top;
    if (y < 0 || y + row.offsetHeight > tree.clientHeight)
      tree.scrollTop += y - tree.clientHeight * 0.28;
  }
  const narrow = matchMedia('(max-width:980px)');
  function setPanel(side, open) {
    if (open && narrow.matches) {
      for (const other of sides) if (other !== side && !$(other).hidden) setPanel(other, false);
    }
    if ($(side).hidden === !open) return;
    const page = pages[side];
    if (!open && !page.detail) page.scroll = $(side).querySelector('.tree').scrollTop;
    $(side).hidden = !open;
    document.querySelector('[aria-controls="' + side + '"]').setAttribute('aria-expanded', open);
    if (open && !page.detail) $(side).querySelector('.tree').scrollTop = page.scroll;
    if (!open && currentSide === side) highlight(null);
    if (open && page.selection && !currentSide && layers[2]) highlight(side);
    hideTip();
    resize();
  }
  function resolveSelection(side) {
    const { node, officer } = pages[side]?.selection || {};
    const disputed = officer && battle.events.some(e => e.person === officer.id &&
      e.unit === node.id && e.type === '史料异文');
    const formations = node && !disputed ? battle.formations(node.id) : [];
    // 历史回放不借用九时人物位置，缺省时由下方的所部队列提供定位目标。
    const person = officer && !replay?.activeStory ? battle.officers.get(officer.id) : null;
    const targets = person || (officer && !(replay?.active && formations[0]?.live)) ? [] : formations;
    state.selectedIds.clear();
    for (const item of targets) state.selectedIds.add(item.id);
    const first = person ?? targets[0];
    state.selectedId = first?.id ?? null;
    return first;
  }
  function highlight(side) {
    currentSide = side;
    const officer = pages[side]?.selection?.officer;
    const target = resolveSelection(side);
    for (const face of $('leaders').querySelectorAll('button'))
      face.setAttribute('aria-pressed', face.dataset.chief === officer?.id);
    refresh();
    return target;
  }
  function back(side, toTree = false) {
    const page = pages[side];
    if (!toTree && page.stack.length) {
      const previous = page.stack.pop();
      page.selection = previous;
      drawSide(side, previous.offset);
      highlight(side);
    } else {
      // 直接关掉多级档案时，回到最初查阅的条目。
      page.selection = page.stack[0] || page.selection;
      page.stack.length = 0;
      page.detail = false;
      page.restore = null;
      for (const u of battle.path(page.selection.node.id).slice(0, -1)) expanded[side].add(u.id);
      drawSide(side);
      if (currentSide === side) highlight(side);
    }
  }
  function clearUnit() {
    lastTap = null;
    for (const side of sides) {
      const page = pages[side];
      if (!page.selection) continue;
      const restore=page.restore;
      page.restore=null;
      page.selection = null;
      page.stack.length = 0;
      if (page.detail) {
        page.detail = false;
        if (restore) {
          expanded[side].clear();
          for (const id of restore.opened) expanded[side].add(id);
          page.scroll=restore.scroll;
        }
        drawSide(side);
        if (restore && !restore.visible) setPanel(side,false);
      } else renderTree(side);
    }
    highlight(null);
  }
  function select(node, officer, focus, fromDetail = false) {
    setUIHidden(false);
    hideTip();
    lastTap = null;
    const side = node.side, page = pages[side];
    if (!page.detail) page.restore={
      visible:!$(side).hidden, opened:new Set(expanded[side]),
      scroll:$(side).hidden?page.scroll:$(side).querySelector('.tree').scrollTop
    };
    setPanel(side, true);
    if (!page.detail) page.scroll = $(side).querySelector('.tree').scrollTop;
    if (fromDetail && page.detail) {
      const offset = $(side).querySelector('.record').scrollTop;
      page.stack.push({ ...page.selection, offset });
    } else page.stack.length = 0;
    page.selection = { node, officer };
    page.detail = true;
    drawSide(side);
    const target = highlight(side);
    if (target) {
      if (!layers[2]) toggleLayer(2);
      const group=battle.formations(node.id);
      if (focus && replay?.activeStory && group.length>1) view.fitGroup(group);
      else view.locate(target, focus);
    }
  }
  function selectUnit(id, focus = false, fromDetail = false) {
    select(units.get(id), null, focus, fromDetail);
  }
  function selectPerson(id, focus, fromDetail = false) {
    const officer = person(id);
    select(battle.assignment(id, pages[officer.side].selection?.node), officer, focus, fromDetail);
  }
  function makePanel(root) {
    const side = root.id, panel = $(side), opened = expanded[side];
    panel.innerHTML = roster.panel(root);
    panel.onclick = e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const { fold, unit, person, locate, detached, queue } = btn.dataset;
      if (queue || locate) {
        // 历史纪事给出当帧队列，示意回放按原编制反查。
        const target = queue ? battle.field.byId.get(queue) : battle.formation(locate);
        if (!target) return;
        if (!layers[2]) toggleLayer(2);
        highlight(side);
        view.locate(target, true);
      } else if (detached) {
        selectUnit(detached, true, true);
      } else if (btn.hasAttribute('data-collapse')) {
        opened.clear();
        pages[side].scroll = 0;
        renderTree(side).scrollTop = 0;
      } else if (fold) {
        if (opened.has(fold)) opened.delete(fold);
        else opened.add(fold);
        const tree = renderTree(side);
        tree.querySelector('[data-fold="' + fold + '"]').focus({ preventScroll: true });
      } else if (unit) selectUnit(unit, true, pages[side].detail);
      else if (person) selectPerson(person, true, pages[side].detail);
      else if (btn.hasAttribute('data-close')) back(side, true);
      else if (btn.hasAttribute('data-back')) back(side);
    };
    document.querySelector('[aria-controls="' + side + '"]').onclick = () => setPanel(side, panel.hidden);
  }
  function hideTip(keepPointer = false) {
    if (keepPointer !== true) pointer = null;
    tip.hidden = true;
    canvas.style.cursor = '';
    if (state.hoveredId) {
      state.hoveredId = null;
      refresh();
    }
  }
  function showTip(e) {
    pointer = e;
    const g = hit(e.offsetX, e.offsetY);
    if (!g || state.selectedIds.has(g.u.id)) {
      hideTip(true);
      return;
    }
    const { u, x, y, w, d, cos, sin, dx } = g,
      { W, H } = view;
    if (u.id !== state.hoveredId) {
      state.hoveredId = u.id;
      refresh();
      canvas.style.cursor = 'pointer';
      tip.hidden = false;
    }
    const content = roster.summary(u);
    if (tipContent !== content) {
      tip.innerHTML = content;
      tipContent = content;
    }
    const margin = (Math.abs(sin) * w + Math.abs(cos) * d) / 2 + 18;
    const half = g.hidden ? 0 : g.badgeRadius;
    const right = x + Math.max(margin, dx + half + 12);
    const left = x - Math.max(margin, half + 12 - dx) - tip.offsetWidth;
    tip.style.left = clamp(right + tip.offsetWidth < W - 6 ? right : left, 6, W - tip.offsetWidth - 6) + 'px';
    const belowTitle = document.querySelector('header').offsetHeight + 6;
    tip.style.top = clamp(y - tip.offsetHeight / 2, belowTitle, H - tip.offsetHeight - 6) + 'px';
  }
  function adjust(x, y, factor, dx, dy) {
    lastTap = null;
    hideTip();
    zoom(x, y, factor, dx, dy);
  }
  function toggleLayer(i) {
    layers[i] = !layers[i];
    $('options').children[i].setAttribute('aria-pressed', layers[i]);
    if (!layers[2]) {
      hideTip();
      clearUnit();
    }
    refresh();
  }
  const uiHidden = () => document.body.classList.contains('ui-hidden');
  function setUIHidden(hidden) {
    if (uiHidden() === hidden) return;
    lastTap = null;
    hideTip();
    if (!$('options').hidden) $('layers').click();
    // 仅改变布局，保留原来的开栏状态、选中项和两侧的返回栈。
    document.body.classList.toggle('ui-hidden', hidden);
    resize();
  }
  $('showUI').onclick = () => setUIHidden(false);
  function preset(mode) {
    setUIHidden(false);
    lastTap = null;
    layers.forEach((on, i) => {
      if (!on) toggleLayer(i);
    });
    if (!$('options').hidden) $('layers').click();
    clearUnit();
    hideTip();
    for (const side of sides) {
      expanded[side].clear();
      for (const id of opening.expanded) if (units.get(id).side === side) expanded[side].add(id);
      setPanel(side, mode === 'armies' || (mode === 'detail' && side === units.get(opening.example).side));
      pages[side].scroll = 0;
      renderTree(side).scrollTop = 0;
    }
    resize();
    home();
    if (mode === 'detail') selectUnit(opening.example);
  }
  function repeatsTap(e) {
    return lastTap !== null &&
      performance.now() - lastTap.at < 480 &&
      Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 9;
  }
  // 首击展开侧栏后，军旗、侧栏或其他控件可能移到原点击位置。
  // Canvas 自己在 pointerup 处理，只有落到其他元素的鼠标点击需要在捕获阶段接管。
  document.querySelector('main').addEventListener(
    'click',
    (e) => {
      if (!lastTap || e.target === canvas) return;
      const unit = lastTap.unit;
      const repeat = e.detail > 0 && repeatsTap(e);
      lastTap = null;
      if (!repeat) return;
      e.preventDefault();
      e.stopPropagation();
      selectUnit(unit, true);
    },
    true,
  );
  let drag;
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    hideTip();
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, unit: hit(e.offsetX, e.offsetY)?.u.unit.id, moving: false };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return showTip(e);
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moving && Math.hypot(dx, dy) < 4) return;
    drag.moving = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    adjust(e.offsetX, e.offsetY, 1, dx, dy);
  };
  canvas.onpointerup = (e) => {
    if (drag && !drag.moving) {
      const repeat = repeatsTap(e);
      const u = repeat ? lastTap.unit : drag.unit;
      if (u) {
        selectUnit(u, repeat);
        lastTap = repeat ? null : { unit: u, at: performance.now(), x: e.clientX, y: e.clientY };
      } else if (!uiHidden()) {
        chronicle?.close();
        clearUnit();
      }
    }
    drag = null;
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerleave = () => hideTip();
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (drag) drag.moving=true;
    adjust(
      e.offsetX,
      e.offsetY,
      Math.exp(-clamp(e.deltaY * (e.deltaMode === 1 ? 17 : 1), -290, 290) * 0.00165),
    );
  };
  $('layers').onclick = () => {
    $('options').hidden = !$('options').hidden;
    $('layers').setAttribute('aria-expanded', !$('options').hidden);
    refresh();
  };
  document.addEventListener('pointerdown', (e) => {
    if (!$('options').hidden && !e.target.closest('footer')) $('layers').click();
  });
  [...$('options').children].forEach((b, i) => (b.onclick = () => toggleLayer(i)));
  const actions = [
    () => adjust(view.W / 2, view.H / 2, 0.8),
    () => adjust(view.W / 2, view.H / 2, 1.25),
    () => { hideTip(); home(); },
    () => { hideTip(); overview(); },
    () => setUIHidden(true),
  ];
  document.querySelectorAll('nav button').forEach((b, i) => (b.onclick = actions[i]));
  window.onkeydown = (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' && replay && !replay.active && !e.target.closest('button')) {
      if (!e.repeat) $('switchMode').click();
    } else if (e.key.toLowerCase() === 'h') {
      if (!e.repeat) setUIHidden(!uiHidden());
    } else if (['1', '2', '3'].includes(e.key)) preset(['map', 'armies', 'detail'][+e.key - 1]);
    else if (e.key === 'Escape') {
      if (uiHidden()) setUIHidden(false);
      else if (chronicle?.opened) chronicle.close();
      else if (!$('options').hidden) $('layers').click();
      else if (pages[currentSide]?.detail && !$(currentSide).hidden) back(currentSide);
      else if (sides.some(side => pages[side].detail && !$(side).hidden))
        back(sides.find(side => pages[side].detail && !$(side).hidden));
      else if (currentSide) clearUnit();
      else preset('map');
    } else if (['0', 'Home'].includes(e.key)) actions[2]();
    else if (['-', '+', '='].includes(e.key)) actions[Number(e.key !== '-')]();
    else if (e.key.startsWith('Arrow'))
      adjust(
        view.W / 2,
        view.H / 2,
        1,
        60 * ((e.key === 'ArrowLeft') - (e.key === 'ArrowRight')),
        60 * ((e.key === 'ArrowUp') - (e.key === 'ArrowDown')),
      );
    else return;
    e.preventDefault();
  };
  battle.roots.forEach(makePanel);
  window.onresize = () => {
    if (narrow.matches && sides.every(side => !$(side).hidden)) setPanel(currentSide || sides[0], true);
    resize();
  };
  let playOnEntry = false;
  const modeForHash=()=>location.hash.slice(1) || (replay?.story?'replay':'map');
  const playbackMode=replay?.story?'replay':'demo';
  function activate(mode) {
    const active=mode===playbackMode;
    replay.activate(active,playOnEntry);
    chronicle?.activate(active);
    for (const m of markers) m.button.hidden=!!replay.activeStory;
    for (const side of sides) if (pages[side].detail) drawSide(side);
    playOnEntry=false;
  }
  if (replay) {
    $('switchMode').onclick = () => {
      playOnEntry = !replay.active;
      location.hash = replay.active ? 'static' : playbackMode;
    };
    activate(modeForHash());
  }
  window.onhashchange = () => {
    const mode = modeForHash();
    if (replay) {
      if ((mode==='demo' && replay.story) || (mode==='replay' && !replay.story)) return location.reload();
      activate(mode);
      roster.syncMovement();
      if (mode === 'static' || mode === playbackMode) {
        lastTap = null;
        hideTip();
        if (!layers[2]) toggleLayer(2);
        if (currentSide) highlight(currentSide);
        resize();
        home();
        return;
      }
    }
    preset(mode);
  };
  preset(modeForHash());
  document.fonts.ready.then(refresh);
  return refresh;
}
