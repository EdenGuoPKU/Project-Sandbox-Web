'use strict';

// 时钟以战役秒计。播放只改变时间，不逐帧积累队列的位移或转角。
function createBattleClock(duration, rate, now = () => performance.now()) {
  let start = 0, anchor = 0, playing = false;
  function read() {
    if (!playing) return anchor;
    const seconds = anchor + Math.max(0, now() - start) * rate / 1000;
    if (seconds < duration) return seconds;
    playing = false;
    return anchor = duration;
  }
  function seek(seconds) {
    anchor = Math.max(0, Math.min(seconds, duration));
    start = now();
    if (anchor === duration) playing = false;
  }
  function pause() {
    seek(read());
    playing = false;
  }
  function play() {
    if (playing) return;
    seek(anchor === duration ? 0 : anchor);
    playing = true;
  }
  function setRate(next) {
    if (!(next > 0 && Number.isFinite(next))) throw Error('无效速率');
    seek(read());
    rate = next;
  }
  return { read, seek, play, pause, setRate, get playing() { return playing; } };
}

// 每一段运动有加速、匀速和减速。位置与正面角可分别编排。
// 朝向使用连续角，如 350° → 370° 表示顺时针转 20°。
function sampleManeuver(keys, seconds) {
  let i = 1;
  while (i < keys.length - 1 && seconds > keys[i][0]) i++;
  const [start, x, y, heading] = keys[i - 1];
  const [end, tx, ty, angle] = keys[i];
  const t = Math.max(0, Math.min(1, (seconds - start) / (end - start)));
  const ramp = 0.24;
  const edge = Math.min(t, 1 - t);
  const travel = edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2;
  const u = t <= 0.5 ? travel / (1 - ramp) : 1 - travel / (1 - ramp);
  const turn = t * t * (3 - 2 * t);
  return {
    x: x + (tx - x) * u,
    y: y + (ty - y) * u,
    a: (heading + (angle - heading) * turn) * Math.PI / 180,
    speed: Math.hypot(tx - x, ty - y) * Math.min(1, edge / ramp) / ((end - start) * (1 - ramp)),
    spin: (angle - heading) * 6 * t * (1 - t) / (end - start),
  };
}

// 时钟、跳时和阅读统一在这里衔接。示意和历史回放各自提供对应时刻的战场。
function createReplay(battle, scenario) {
  const { story, source = createDemoPlayback(battle, scenario) } = scenario;
  const { fieldAt, locate, paths } = source;
  const morning = battle.field;
  const clock = createBattleClock(scenario.duration, scenario.rate);
  let player, reader, sampledAt, active = false, seconds = 0;
  function connect(refresh, focusEvent) {
    if (scenario.literature) {
      reader = createLiterature(scenario.literature, {
        // 只借用关联纪事的取景，不回跳到纪事时间（如 09:10 的《旗杆》）。
        focus: minute => focusEvent(story.events.find(event => event.at === minute)),
        pause() {
          const playing = clock.playing;
          clock.pause();
          // 主动阅读冻结已经呈现的那一帧，避免阅读期间漏掉即将到达的节点。
          clock.seek(seconds);
          refresh();
          return playing;
        },
        resume() {
          if (active && seconds < scenario.duration) clock.play();
          refresh();
        }
      });
    }
    player = createPlayer(clock, scenario.duration, scenario.rate, refresh, false, story ? scenario : null,
      (target, restart) => {
        // 拖动、键盘步进只更换起算点。重播才重置已弹出的篇组。
        seconds = target;
        if (restart) reader?.reset();
      });
  }
  function seek(minute) {
    clock.pause();
    clock.seek(minute * 60);
    update();
  }
  function update() {
    const playing = clock.playing;
    const next = clock.read();
    const group = playing && reader?.crossed(seconds, next);
    if (group) {
      // 越过节点时先截停，再让地图、战签、纪事和人物资料共同取样。
      clock.pause();
      clock.seek(group.at * 60);
      seconds = clock.read();
      reader.present(group);
    } else seconds = next;
    // 暂停期间平移、缩放和查阅只重绘界面，不重建队列和编制索引。
    if (seconds !== sampledAt) {
      battle.field = fieldAt(seconds);
      sampledAt = seconds;
    }
    player.render(seconds);
  }
  function activate(on, play) {
    reader?.reset();
    active = on;
    player.reset();
    $('player').hidden = !on;
    $('switchMode').textContent = on ? '九时部署' : story ? '历史回放' : '示意回放';
    $('switchMode').title = on ? '切换到约九时的静态部署' : story ? '播放普拉岑高地的争夺（空格）' : '播放普拉岑示意轨迹（空格）';
    const history = on && !!story;
    document.body.classList.toggle('historical',history);
    document.querySelector('.mast h1').textContent = history ? '普拉岑高地的争夺' : '奥斯特里茨战役';
    $('theatre').textContent = history ? '奥斯特里茨 · 局部回放' : 'AUSTERLITZ';
    $('switchMode').setAttribute('aria-expanded', on);
    if (on) {
      update();
      if (play) clock.play();
    } else {
      sampledAt = undefined;
      battle.field = morning;
      $('moment').textContent = '1805 年 12 月 2 日　' + battle.time;
      $('moment').dateTime = battle.moment.date + 'T' + battle.moment.localTime;
    }
  }
  function frame(view) {
    if (!active) return;
    update();
    if (clock.playing) view.refresh();
  }
  return { connect, activate, frame, seek, story, locate, home: scenario.home, paths, labelOffsets: scenario.labelOffsets,
    detachment: scenario.detachment,
    // 切回九时部署仍保留 story 供控件复用；只有历史回放中的地图和资料卡使用 activeStory。
    get activeStory() { return active ? story : null; },
    get reader() { return reader; },
    get seconds() { return seconds; },
    get active() { return active; },
    get time() { return active ? player.time : battle.time; } };
}
