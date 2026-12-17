'use strict';

// 只有原对照页保留精确读数与机械表。精修版只在显示时取约数。
function createPlayer(clock, duration, baseRate, refresh, comparison = false, chapter = null, onJump = null) {
  const panel = $('player'), seek = $('seek'), track = seek.parentElement, toggle = $('toggle');
  const rates = [...$('rates').children];
  const [hour, minute] = (chapter ?? AusterlitzMorning).localTime.split(':').map(Number);
  const start = hour * 3600 + minute * 60;
  const pad = value => String(Math.floor(value)).padStart(2, '0');
  function timeAt(seconds, exact = false) {
    const t = start + seconds;
    return pad(t / 3600 % 24) + ':' + pad(t / 60 % 60) + (exact ? ':' + pad(t % 60) : '');
  }
  function displayTime(seconds) {
    if (comparison) return timeAt(Math.floor(seconds), true);
    const rounded = Math.round((start + seconds) / 300) * 300;
    return '约 ' + timeAt(rounded - start);
  }
  let speed = 1, resume = false, dragging = false, continueAfterDrag = false;
  let lastLabel, playing;
  seek.max = duration;
  // 标尺用真实时间比例。末段不足一个主刻度时，仍保留原时长。
  const interval = [5, 10, 15, 30, 60, 120].find(minutes => duration <= minutes * 60 * 7) ?? 240;
  const major = comparison ? 360 : interval * 60;
  const minor = comparison ? 60 : major / 5;
  track.style.setProperty('--division', 100 * minor / duration + '%');
  for (let t = 0; t <= duration; t += minor) {
    const tick = document.createElement('i');
    tick.style.left = 100 * t / duration + '%';
    if (t % major === 0) tick.dataset.label = timeAt(t);
    track.querySelector('.ticks').append(tick);
  }
  if (comparison) for (let i = 0; i < 60; i++) {
    const tick = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tick.setAttribute('d', i % 5 ? 'M0 -41v2.3' : 'M0 -41v5');
    tick.setAttribute('transform', 'rotate(' + i * 6 + ')');
    tick.setAttribute('stroke', i % 5 ? '#bea473' : '#fff0c6');
    $('dialMarks').append(tick);
  }
  function render(seconds) {
    if (!dragging && seek.valueAsNumber !== Math.floor(seconds)) seek.value = Math.floor(seconds);
    const time = displayTime(seconds);
    if (lastLabel !== time) {
      lastLabel = time;
      $('moment').textContent = '1805 年 12 月 2 日　' + (chapter ? '' : comparison ? '示意 ' : '示意 · ') + time;
      $('moment').dateTime = AusterlitzMorning.date + 'T' + time.replace(/^约 /, '');
      seek.setAttribute('aria-valuetext', time);
      if (comparison) {
        $('readout').textContent = time;
        const t = start + Math.floor(seconds);
        $('hour').setAttribute('transform', 'rotate(' + t / 120 + ')');
        $('minute').setAttribute('transform', 'rotate(' + t / 10 + ')');
        $('second').setAttribute('transform', 'rotate(' + t % 60 * 6 + ')');
      }
    }
    track.style.setProperty('--at', 100 * seconds / duration + '%');
    if (playing !== clock.playing) {
      playing = clock.playing;
      const label = playing ? '暂停' : '播放';
      toggle.setAttribute('aria-label', label);
      toggle.title = label + '（空格）';
      toggle.querySelector('path').setAttribute('d', playing
        ? 'M5 3H10V21H5ZM14 3H19V21H14Z' : 'M6 3 21 12 6 21Z');
    }
  }
  function jump(t) {
    clock.seek(t);
    onJump?.(Math.min(duration, Math.max(0, t)), false);
    refresh();
  }
  function step(direction) {
    jump(clock.read() + direction * 60);
  }
  toggle.onclick = () => {
    if (clock.playing) clock.pause();
    else {
      if (clock.read() === duration) onJump?.(0, true);
      clock.play();
    }
    refresh();
  };
  $('restart').onclick = () => {
    onJump?.(0, true);
    clock.seek(0);
    clock.play();
    refresh();
  };
  $('backward').onclick = () => step(-1);
  $('forward').onclick = () => step(1);

  function closeRates() {
    $('rates').hidden = document.body.dataset.skin !== 'C';
    $('rate').setAttribute('aria-expanded', 'false');
    refresh();
  }
  function setSpeed(index) {
    speed = clamp(index, 0, rates.length - 1);
    const factor = Number(rates[speed].dataset.rate);
    clock.setRate(factor * baseRate);
    $('rate').textContent = factor + '×';
    $('rate').setAttribute('aria-label', '播放速度 ' + factor + ' 倍');
    for (const item of rates) {
      item.setAttribute('aria-pressed', item === rates[speed]);
      item.title = '每秒播放 ' + baseRate * Number(item.dataset.rate) + ' 秒战役时间';
    }
    if (comparison) {
      $('slower').disabled = speed === 0;
      $('faster').disabled = speed === rates.length - 1;
    }
    closeRates();
  }
  $('rate').onclick = () => {
    if (!$('rates').hidden) return closeRates();
    $('rates').hidden = false;
    $('rate').setAttribute('aria-expanded', 'true');
    rates[speed].focus({ preventScroll: true });
    refresh();
  };
  rates.forEach((item, index) => item.onclick = () => {
    setSpeed(index);
    if (document.body.dataset.skin !== 'C') $('rate').focus({ preventScroll: true });
  });
  if (comparison) {
    $('slower').onclick = () => setSpeed(speed - 1);
    $('faster').onclick = () => setSpeed(speed + 1);
  }
  setSpeed(1);
  document.addEventListener('pointerdown', e => {
    if ($('rate').getAttribute('aria-expanded') === 'true' && !e.target.closest('#pace')) closeRates();
  });

  const hint = $('previewTime'), groove = track.querySelector('.groove');
  function showTime(e) {
    const rect = groove.getBoundingClientRect();
    const fraction = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    hint.textContent = displayTime(Math.round(fraction * duration));
    hint.style.left = 100 * fraction + '%';
    hint.hidden = false;
  }
  seek.onpointermove = showTime;
  seek.onpointerleave = () => { if (!dragging) hint.hidden = true; };
  seek.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    continueAfterDrag = clock.playing;
    clock.pause();
    onJump?.(clock.read(), false);
    dragging = true;
    seek.setPointerCapture(e.pointerId);
    showTime(e);
    refresh();
  };
  seek.oninput = () => jump(seek.valueAsNumber);
  seek.onlostpointercapture = () => {
    dragging = false;
    hint.hidden = true;
    if (continueAfterDrag && clock.read() < duration) clock.play();
    refresh();
  };
  document.addEventListener('visibilitychange', () => {
    if (panel.hidden) return;
    if (document.hidden) {
      resume = clock.playing;
      clock.pause();
    } else if (resume) {
      resume = false;
      if (clock.read() < duration) clock.play();
      refresh();
    }
  });
  document.addEventListener('keydown', e => {
    if (panel.hidden || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const key = e.key.toLowerCase();
    if (key === 'escape' && $('rate').getAttribute('aria-expanded') === 'true') {
      closeRates();
      $('rate').focus({ preventScroll: true });
    } else if (key === ' ') {
      if (!e.repeat && !dragging) toggle.click();
    } else if (key === 'r') {
      if (!e.repeat) $('restart').click();
    } else if (key === 'arrowleft' || key === 'arrowright') {
      step(key === 'arrowleft' ? -1 : 1);
    } else if (panel.contains(e.target) && (key === 'home' || key === 'end')) {
      jump(key === 'home' ? 0 : duration);
    } else {
      if (key === 'h') closeRates();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  });
  function reset() {
    resume = continueAfterDrag = dragging = false;
    hint.hidden = true;
    lastLabel = undefined;
    clock.pause();
    clock.seek(0);
    closeRates();
  }
  return { render, closeRates, reset, get time() { return lastLabel; } };
}
