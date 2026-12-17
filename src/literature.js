'use strict';

// 界面只接收本片段已交稿的作品。编排决定串读顺序，时地完全取自作品。
function createLiterature({works, groups, label}, playback) {
  const cues = groups.map(group => ({
    ...group, pages:group.ids.map(id => works[id]).filter(Boolean)
  })).filter(group => group.pages.length);
  const pages = cues.flatMap(group => group.pages);
  const people = [...new Set(pages.map(page => page.who))];
  const by = name => name ? pages.filter(page => page.who === name) : pages;
  const multipleDays = new Set(pages.map(page => page.date)).size > 1;
  const seen = new Set();
  let automatic = true, resume = false, person = '', listTop = 0, peopleTop = 0;
  let disconnect, timer;
  const dialog = document.createElement('dialog');
  dialog.id = 'literature';
  dialog.setAttribute('aria-labelledby','reading-title');
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function dateOf(page, compact = false) {
    const [y,m,d] = page.date.split('-').map(Number);
    return compact ? m+' 月 '+d+' 日' : y+' 年 '+m+' 月 '+d+' 日';
  }
  function numeral(n) {
    let result = '';
    for (const [value, mark] of [[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']]) {
      while (n >= value) { result += mark; n -= value; }
    }
    return result;
  }
  // 只在进入与离开整个阅读过程时触碰回放，翻篇不改时钟或地图。
  function enter(fromPlayback = false) {
    if (dialog.open) return;
    resume = fromPlayback || playback.pause();
    dialog.showModal();
  }
  function finish(restore = true) {
    clearTimeout(timer);
    disconnect?.();
    dialog.classList.remove('leaving');
    dialog.close();
    dialog.replaceChildren();
    if (restore && resume) playback.resume();
    resume = false;
  }
  function turn(action) {
    if (dialog.classList.contains('leaving')) return;
    if (reduced.matches) return action();
    dialog.classList.add('leaving');
    timer = setTimeout(() => {
      dialog.classList.remove('leaving');
      action();
    }, 175);
  }
  function display(html) {
    disconnect?.();
    dialog.innerHTML = html;
    find('[data-exit]').onclick = () => turn(finish);
  }
  function remember() {
    if (!find('.index')) return;
    listTop = find('.contents').scrollTop;
    peopleTop = find('.people').scrollTop;
  }
  function catalog() {
    enter();
    const selected = by(person);
    const options = ['',...people].map((name,index) =>
      `<button data-person="${index}" aria-pressed="${person===name}"><span>${escape(name)||'战役进程'}</span>
        <small>${by(name).length}</small></button>`).join('');
    const rows = selected.map((page,i) => `<button class="row" data-page="${i}">
      <time>${multipleDays?'<small>'+dateOf(page,true)+'</small>':''}${escape(page.time)}</time><i></i>
      <span class="story">${escape(page.title)}<small>${escape(page.place)}</small></span>
      <span class="who">${person?'第 '+(i+1)+' 篇':escape(page.who).replace('·','·<wbr>')}<small>${escape(page.role)}</small></span>
      <b>›</b>${page.credit?'<small class="credit-line">'+escape(page.credit)+'</small>':''}</button>`).join('');
    display(`<section class="book index">
      <div class="cover">
        <div class="heading"><div class="tint">${literaryPlates.stamp('rose')}</div>
          <h2 id="reading-title">战地群像</h2><small>历史小说</small></div>
        <div class="people">${options}</div>
        <button data-exit>‹　返回战场</button>
      </div>
      <article>
        <div class="top"><span>${escape(label)}</span>
          <button class="automatic" role="switch" aria-label="文学弹窗" aria-checked="${automatic}">文学弹窗 <i></i><span>${automatic?'开':'关'}</span></button></div>
        <div class="subject"><h3>${escape(person)||'战役进程'}</h3><span>共 ${selected.length} 篇</span>
          ${selected.length>1?'<button class="series">从头连读　›</button>':''}</div>
        <div class="contents">${rows}</div>
      </article></section>`);
    const toggle = find('.automatic');
    toggle.onclick = () => {
      automatic = !automatic;
      toggle.setAttribute('aria-checked',String(automatic));
      toggle.querySelector('span').textContent = automatic?'开':'关';
    };
    find('.people').onclick = event => {
      const item = event.target.closest('button');
      if (!item) return;
      remember();
      person = people[Number(item.dataset.person)-1] || '';
      listTop = 0;
      catalog();
    };
    if (find('.series')) find('.series').onclick = () => {
      remember();
      read(selected,0,'catalog');
    };
    find('.contents').onclick = event => {
      const item = event.target.closest('button');
      if (!item) return;
      remember();
      const i = Number(item.dataset.page);
      if (person) read(selected,i,'catalog');
      else read([selected[i]],0,'catalog');
    };
    find('.contents').scrollTop = listTop;
    find('.people').scrollTop = peopleTop;
    find('[aria-pressed=true]').focus({preventScroll:true});
  }

  function prose(page) {
    const names = [page.who, ...(page.addresses || []), page.who.split('·')[0]].sort((a,b)=>b.length-a.length);
    const name = names.find(value => page.paragraphs[0].startsWith(value));
    return page.paragraphs.map((line,i) => {
      if (i) return '<p>'+escape(line)+'</p>';
      if (!name) return '<p class="stud">'+escape(line)+'</p>';
      return '<p><span class="initial">'+escape(name)+'</span>'+escape(line.slice(name.length))+'</p>';
    }).join('');
  }
  function read(sequence, pos, origin) {
    const page = sequence[pos], line = by(page.who);
    const ordinal = line.length>1 ? numeral(line.indexOf(page)+1) : '✧';
    const back = origin==='catalog';
    const number = sequence.length>1 ? (pos+1)+' / '+sequence.length : '';
    const artwork = literaryPlates.stamp(page.nation || 'civil');
    display(`<section class="book spread">
      <div class="cover">
        <small class="genre">战地群像　·　历史小说</small>
        <div class="art">${artwork}</div>
        <div class="title-block">
          <div class="folio">${ordinal}</div>
          <h2 id="reading-title">${escape(page.title)}</h2>
          <div class="flourish">${literaryPlates.flourish}</div>
          <div class="person">${escape(page.who)}</div><div class="role">${escape(page.role)}${page.source?escape(page.source):''}</div>
        </div>
        <div class="dateline"><time>${dateOf(page)}　<span>${escape(page.time)}</span></time><div>${escape(page.place)}</div></div>
      </div>
      <article>
        <div class="prose" tabindex="0" aria-label="正文"><div class="text">${prose(page)}</div></div>
        <div class="ending"><button class="action"></button></div>
      </article>
      <div class="reader-nav">
        ${back?'<button class="back">‹　返回目录</button>':'<span></span>'}
        <span>${number}</span>
        <button data-exit>${origin==='chronicle'?'返回纪事':'返回战场'}　›</button>
      </div>
    </section>`);
    if (back) find('.back').onclick = () => turn(catalog);
    if (page.illustration) {
      const art = find('.art'), image = new Image();
      image.alt = page.illustration.alt;
      image.onload = () => art.replaceChildren(image);
      image.src = page.illustration.src;
    }
    // 优先整行显示篇名、姓名与职衔。字号达到下限后让 CSS 均衡换行。
    function fit(selector, floor) {
      const el = find(selector);
      el.style.fontSize = '';
      el.style.whiteSpace = 'nowrap';
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (size > floor && el.scrollWidth > el.clientWidth) {
        size = Math.max(floor,size-1);
        el.style.fontSize = size+'px';
      }
      el.style.whiteSpace = '';
    }
    const body = find('.prose'), button = find('.action');
    function measure() {
      const end = body.scrollHeight - body.clientHeight - body.scrollTop <= 1;
      const caption = end ? page.reply : '往下读　↓';
      if (button.textContent!==caption) button.textContent = caption;
      button.classList.toggle('reply',end);
      body.classList.toggle('continues',!end);
      return end;
    }
    function layout() {
      fit('h2',21);
      fit('.person',16);
      fit('.role',14);
      measure();
    }
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(find('.book'));
    observer.observe(body);
    observer.observe(find('.text'));
    disconnect = () => observer.disconnect();
    body.onscroll = measure;
    body.focus({preventScroll:true});
    button.onclick = () => {
      if (!measure()) {
        const height = parseFloat(getComputedStyle(body).lineHeight);
        body.scrollBy({top:Math.max(height,body.clientHeight-height*1.45),behavior:reduced.matches?'instant':'smooth'});
        return;
      }
      turn(() => {
        if (pos+1<sequence.length) read(sequence,pos+1,origin);
        else if (back) catalog();
        else finish();
      });
    };
  }
  // 原生模态框隔离鼠标与焦点。拦下原有的全局时间轴和地图快捷键。
  dialog.oncancel = event => {
    event.preventDefault();
    turn(find('.back') ? catalog : finish);
  };
  dialog.onpointerdown = event => event.stopPropagation();
  dialog.onkeydown = event => {
    event.stopPropagation();
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    // 保持 Tab 循环在书页内，避免焦点越过最后一个按钮后落回地图。
    if (event.key==='Tab') {
      const items = [...dialog.querySelectorAll('button,[tabindex="0"]')];
      const first = items[0], last = items.at(-1);
      if (event.target===dialog || event.target===(event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
      return;
    }
    if (event.repeat && ['Enter',' ','Escape'].includes(event.key)) event.preventDefault();
    else if (event.target.matches('.prose,.action')) {
      if (event.key==='Enter' || event.key===' ') {
        event.preventDefault();
        find('.action').click();
      } else if (['PageDown','PageUp','Home','End','ArrowDown','ArrowUp'].includes(event.key)) {
        find('.prose').focus({preventScroll:true});
      }
    }
  };
  return {
    catalog,
    open(page) { enter(); read([page],0,'chronicle'); },
    related(at) { return cues.filter(cue=>cue.chronicle===at).flatMap(cue=>cue.pages); },
    crossed(from,to) {
      if (!automatic || dialog.open) return;
      return cues.find(cue => !seen.has(cue) && from<cue.at*60 && cue.at*60<=to);
    },
    present(group) {
      seen.add(group);
      playback.focus(group.chronicle);
      enter(true);
      read(group.pages,0,'auto');
    },
    reset() {
      seen.clear();
      if (dialog.open) finish(false);
    }
  };
}
