'use strict';

// 菱形和「回看此刻并定位」共用跳时与取景。气泡和翻阅纪事只改变阅读内容。
function createChronicle({ story, reader, battle, roster, refresh, jump, openUnit, openPerson }) {
  const field = $('field'), track = $('seek').parentElement, events = story.events;
  const duration = Number($('seek').max);
  const start = story.startMinute * 60;
  const pad = n => String(Math.floor(n)).padStart(2, '0');
  function time(at) {
    const seconds = start + at * 60;
    return pad(seconds / 3600) + ':' + pad(seconds / 60 % 60);
  }
  function element(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function button(className, text, label, action) {
    const el = element('button', className, text);
    el.type = 'button';
    if (label) el.setAttribute('aria-label', label);
    el.onclick = action;
    return el;
  }
  const tools = element('div', 'chronicle-tools');
  tools.dataset.mapControl = '';
  const archive = button('chronicle-open', '战况纪事', '打开战况纪事', () => show(currentIndex));
  archive.setAttribute('aria-controls', 'chronicle-panel');
  archive.setAttribute('aria-expanded', 'false');
  const hints = button('chronicle-hints', '提示', '显示战况提示', () => {
    showHints = dismissed === currentIndex || !showHints;
    if (showHints) dismissed = null;
    updateHints();
    render(lastSeconds);
    refresh();
  });
  tools.append(archive);
  if (reader) {
    const library = button('literature-open', '战地群像', null, reader.catalog);
    library.setAttribute('aria-haspopup','dialog');
    tools.append(library);
  }
  tools.append(hints);
  const cue = element('div', 'chronicle-cue');
  cue.dataset.mapControl = '';
  const cueText = button('chronicle-cue-text', '', '阅读战况纪事', () => show(currentIndex));
  const dismiss = button('chronicle-dismiss', '×', '关闭本条战况提示', () => {
    dismissed = currentIndex;
    updateHints();
    updateCue();
    refresh();
  });
  cue.append(cueText, dismiss);
  const panel = element('section', 'chronicle-panel');
  panel.id = 'chronicle-panel';
  panel.dataset.mapControl = '';
  panel.setAttribute('aria-label', '战况纪事');
  const header = element('div', 'chronicle-head');
  header.append(element('strong', '', '战况纪事'));
  const closeButton = button('chronicle-close', '×', '关闭战况纪事', () => {
    close();
    archive.focus({ preventScroll: true });
  });
  const follow = button('chronicle-follow', '跟随播放', null, () => {
    setFollowing(!following);
    if (following) read(currentIndex);
  });
  header.append(follow, closeButton);
  const body = element('div', 'chronicle-body');
  const menu = element('details', 'chronicle-menu');
  menu.append(element('summary', '', '选择事件'));
  const list = element('div', 'chronicle-list');
  menu.append(list);
  const article = element('article', 'chronicle-article');
  const nav = element('div', 'chronicle-nav');
  let active = false, opened = false, showHints = true, dismissed = null;
  let currentIndex = -1, reading = -1, lastSeconds = 0;
  let following = true;
  const previous = button('', '‹ 上一条', '阅读上一条', () => browse(reading - 1));
  const next = button('', '下一条 ›', '阅读下一条', () => browse(reading + 1));
  nav.append(previous, next);
  body.append(menu, article);
  panel.append(header, body, nav);
  field.append(tools, cue, panel);
  const markers = events.map((event, i) => {
    const marker = button('chronicle-mark', '', '约 ' + time(event.at) + ' · ' + event.title, () => {
      // 先展开纪事，镜头才知道左侧需要留出多宽。
      show(i);
      jump(event);
      render(event.at * 60);
    });
    marker.dataset.title = event.title;
    marker.dataset.mapControl = '';
    marker.style.left = 100 * event.at * 60 / duration + '%';
    marker.title = '约 ' + time(event.at) + ' · ' + event.title;
    marker.setAttribute('aria-controls', panel.id);
    track.append(marker);
    return marker;
  });
  const links = events.map((event, i) => {
    const item = button('chronicle-entry', '', null, () => browse(i));
    item.append(element('small', '', time(event.at)), element('span', '', event.title));
    list.append(item);
    return item;
  });

  function updateHints() {
    const showing = showHints && dismissed !== currentIndex;
    hints.setAttribute('aria-pressed', String(showing));
    hints.title = showing ? '关闭战况提示' : '恢复战况提示';
    hints.setAttribute('aria-label', hints.title);
  }
  function updateCue() {
    const visible = active && showHints && !opened && dismissed !== currentIndex;
    cue.hidden = !visible;
    if (!visible) return;
    const event = events[currentIndex];
    if (cueText.dataset.index !== String(currentIndex)) {
      cueText.dataset.index = String(currentIndex);
      cueText.replaceChildren(
        element('b', '', event.title),
        element('span', '', event.brief)
      );
      cueText.setAttribute('aria-label', '阅读' + event.title);
    }
  }
  function section(title, text) {
    const part = element('section', 'chronicle-section');
    part.append(element('h3', '', title), element('p', '', text));
    return part;
  }
  function read(i) {
    if (i < 0 || i >= events.length) return;
    reading = i;
    const event = events[i];
    article.replaceChildren();
    article.append(element('small', 'chronicle-date', '约 ' + time(event.at) + '　·　' + event.place));
    article.append(element('h2', '', event.title));
    article.append(element('p', '', event.detail));
    if (event.effect) article.append(section('战况影响', event.effect));
    const locate = button('chronicle-jump', '回看此刻并定位', null, () => {
      close();
      jump(event);
    });
    article.append(locate);
    const works = reader?.related(event.at);
    if (works?.length) {
      const group = element('section','chronicle-section');
      group.append(element('h3','','战地群像 · 历史小说'));
      for (const work of works) {
        group.append(button('literature-link', '《'+work.title+'》　'+work.who, null, () => reader.open(work)));
      }
      article.append(group);
    }
    function related(title, ids, lookup, action, portrait) {
      const group = element('section', 'chronicle-section');
      const items = element('div', 'chronicle-related');
      for (const id of ids ?? []) {
        const record = lookup(id);
        if (!record) continue;
        const link = button('', '', record.name, () => {
          close();
          action(id);
        });
        if (portrait) {
          const image = roster.portrait(id);
          if (image) {
            const holder = element('span');
            holder.innerHTML = image;
            link.append(holder);
          }
        }
        link.append(element('span', '', record.name));
        items.append(link);
      }
      if (items.children.length) {
        group.append(element('h3', '', title), items);
        article.append(group);
      }
    }
    related('相关人物', event.people, id => battle.person(id), openPerson, true);
    related('相关部队', event.units, id => battle.units.get(id), openUnit, false);
    const evidence = element('details', 'chronicle-evidence');
    evidence.append(element('summary', '', '史料依据'));
    if (event.evidence) evidence.append(element('p', '', event.evidence));
    const refs = Array.isArray(event.refs) ? event.refs : String(event.refs ?? '').split(/\s+/);
    for (const ref of refs.filter(Boolean)) {
      const source = story.sources?.[ref];
      evidence.append(element('p', '', source ? ref + ' · ' + source : ref));
    }
    article.append(evidence);
    links.forEach((link, n) => link.setAttribute('aria-current', n === i ? 'true' : 'false'));
    previous.disabled = i === 0;
    next.disabled = i === events.length - 1;
    menu.open = false;
    body.scrollTop = 0;
  }
  function setFollowing(value) {
    following = value;
    follow.setAttribute('aria-pressed', String(value));
    follow.title = value ? '停止跟随，保留本条纪事' : '返回当前战况并跟随播放';
  }
  function browse(i) {
    setFollowing(false);
    read(i);
  }
  function show(i = currentIndex) {
    if (!active || !events.length) return;
    const opening = !opened;
    opened = true;
    panel.hidden = false;
    archive.setAttribute('aria-expanded', 'true');
    setFollowing(true);
    read(i);
    updateCue();
    refresh();
    if (opening) closeButton.focus({ preventScroll: true });
  }
  function close() {
    if (!opened) return false;
    opened = false;
    panel.hidden = true;
    archive.setAttribute('aria-expanded', 'false');
    updateCue();
    refresh();
    return true;
  }
  function position() {
    const bounds = field.getBoundingClientRect(), player = $('player').getBoundingClientRect();
    const bottom = player.height ? Math.max(12, bounds.bottom - player.top + 12) : 100;
    const value = bottom + 'px';
    if (panel.style.getPropertyValue('--chronicle-bottom') !== value)
      panel.style.setProperty('--chronicle-bottom', value);
  }
  function render(seconds) {
    lastSeconds = seconds;
    if (!active) return;
    const index = events.findLastIndex(e => e.at * 60 <= seconds);
    if (index !== currentIndex) {
      currentIndex = index;
      if (opened && following && reading !== index) read(index);
      dismissed = null;
      updateHints();
      markers.forEach((marker, i) => {
        marker.dataset.status = i === index ? 'current' : i < index ? 'past' : 'next';
      });
    }
    updateCue();
  }
  function activate(on) {
    active = !!on;
    tools.hidden = !active;
    markers.forEach(marker => { marker.hidden = !active; });
    if (!active) {
      close();
      cue.hidden = true;
    } else {
      position();
      render(0);
    }
  }
  // 纪事可用 Enter 阅读，空格与左右键继续控制时间。
  for (const el of [tools, cue, panel, ...markers]) el.addEventListener('keydown', e => {
    if (e.key === 'Escape' && opened) {
      e.preventDefault();
      e.stopPropagation();
      close();
      archive.focus({ preventScroll: true });
    } else if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      e.stopPropagation();
    }
  });
  const observer = new ResizeObserver(position);
  observer.observe(field);
  observer.observe($('player'));
  tools.hidden = cue.hidden = panel.hidden = true;
  markers.forEach(marker => { marker.hidden = true; });
  updateHints();
  return { activate, render, close, get opened() { return opened; } };
}
