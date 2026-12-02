/* Screens, input, and the share card. */
(function () {
  'use strict';

  var screen = 'menu';
  var lastRun = null;
  var pendingShare = null;
  var toastTimer = 0;
  var introTimer = 0;
  var heroCanvas = null;
  var heroCtx = null;
  var legendCanvases = [];

  function $(id) { return document.getElementById(id); }

  function format(n) {
    return Math.floor(n || 0).toLocaleString('en-US');
  }

  function shareLine(name) {
    return 'Played as ' + name + ' on Naija Legends Rush';
  }

  function show(next) {
    screen = next;
    ['menu', 'select', 'pause', 'over', 'share'].forEach(function (name) {
      $('screen-' + name).classList.toggle('hidden', name !== next);
    });
    $('hud').classList.toggle('hidden', next !== 'play');
  }

  function showToast(text) {
    var toast = $('toast');
    toast.classList.add('hidden');
    toast.textContent = text;
    void toast.offsetWidth;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.add('hidden'); }, 2400);
  }

  function showIntro(legend, mod) {
    var banner = $('intro-banner');
    banner.textContent = '';
    var title = document.createElement('strong');
    title.textContent = legend.powerName;
    var line = document.createElement('p');
    line.textContent = legend.intro;
    banner.appendChild(title);
    banner.appendChild(line);
    if (mod) {
      var extra = document.createElement('p');
      extra.textContent = mod.name + ' — ' + mod.desc;
      banner.appendChild(extra);
    }
    var controls = document.createElement('p');
    controls.textContent = 'Swipe to change lane. Up jumps, down slides.';
    banner.appendChild(controls);
    banner.classList.remove('hidden');
    clearTimeout(introTimer);
    introTimer = setTimeout(function () { banner.classList.add('hidden'); }, 4200);
  }

  function syncMute(muted) {
    document.body.classList.toggle('is-muted', muted);
    document.querySelectorAll('.icon-btn.mute').forEach(function (btn) {
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    });
    window.NLR.audio.setMuted(muted);
  }

  function toggleMute() {
    var data = window.NLR.storage.update(function (save) { save.mute = !save.mute; });
    syncMute(data.mute);
    if (!data.mute) {
      window.NLR.audio.unlock().then(function () { window.NLR.audio.startMusic(); });
    }
  }

  function refreshMeta() {
    var save = window.NLR.storage.load();
    var legend = window.NLR.legendById(save.selected) || window.NLR.LEGENDS[0];
    $('menu-coins').textContent = format(save.coins);
    $('select-coins').textContent = format(save.coins);
    $('menu-best').textContent = format(save.best);
    $('menu-legend').textContent = legend.name + ' · ' + legend.powerName;
    var today = window.NLR.daily.today();
    var mod = window.NLR.daily.modFor(today);
    var dailyBest = save.dailyBest[today] || 0;
    $('daily-blurb').textContent = 'Today: ' + mod.name + ' — ' + mod.desc + ' Best ' + format(dailyBest) + '.';
    syncMute(save.mute);
    return save;
  }

  function powerLabel(snap) {
    if (!snap || !snap.power) return '';
    if (snap.power === 'shield') {
      return snap.shieldOn ? 'Shield ready' : 'Shield ' + Math.ceil(snap.shieldCd) + 's';
    }
    if (snap.power === 'extralife') return snap.lifeUsed ? 'Resolve spent' : 'Resolve ready';
    if (snap.power === 'magnet') return 'Gathering naira';
    if (snap.power === 'charge') {
      return snap.chargeT > 0 ? 'Charging' : 'Charge ' + Math.ceil(snap.chargeCd) + 's';
    }
    if (snap.power === 'double') return 'Ledger ×2';
    return '';
  }

  function drawHero(time) {
    if (screen !== 'menu' || !heroCtx) return;
    var save = window.NLR.storage.load();
    var legend = window.NLR.legendById(save.selected);
    if (!legend) return;
    var rect = heroCanvas.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(rect.width * dpr));
    var h = Math.max(1, Math.round(rect.height * dpr));
    if (heroCanvas.width !== w || heroCanvas.height !== h) {
      heroCanvas.width = w;
      heroCanvas.height = h;
    }
    heroCtx.setTransform(1, 0, 0, 1, 0, 0);
    window.NLR.draw.hero(heroCtx, legend, w, h, time || 0);
  }

  function renderLegends() {
    var save = window.NLR.storage.load();
    var list = $('legend-list');
    list.innerHTML = '';
    legendCanvases = [];
    window.NLR.LEGENDS.forEach(function (legend) {
      var unlocked = save.unlocked.indexOf(legend.id) !== -1;
      var selected = save.selected === legend.id;
      var card = document.createElement('article');
      card.className = 'legend-card' + (selected ? ' selected' : '') + (unlocked ? '' : ' locked');
      card.dataset.legendId = legend.id;
      card.dataset.locked = unlocked ? 'false' : 'true';
      card.dataset.cost = String(legend.unlockCost);
      var canvas = document.createElement('canvas');
      canvas.width = 192;
      canvas.height = 256;
      var body = document.createElement('div');
      var button = document.createElement('button');
      button.type = 'button';
      if (!unlocked) {
        var need = save.coins < legend.unlockCost;
        button.className = 'btn-gold';
        button.textContent = need
          ? 'Need ₦' + format(legend.unlockCost)
          : 'Unlock · ₦' + format(legend.unlockCost);
        button.disabled = need;
        button.addEventListener('click', function () { unlock(legend.id); });
      } else if (selected) {
        button.className = 'btn-play';
        button.textContent = 'Play';
        button.addEventListener('click', function () { playEndless(); });
      } else {
        button.className = 'btn-play';
        button.textContent = 'Select';
        button.addEventListener('click', function () { selectLegend(legend.id); });
      }
      body.innerHTML =
        '<h3 class="font-display"></h3>' +
        '<p class="years"></p>' +
        '<p class="title-line"></p>' +
        '<p class="power-name"></p>' +
        '<p class="power-desc"></p>' +
        '<p class="intro"></p>';
      body.querySelector('h3').textContent = legend.name;
      body.querySelector('.years').textContent = legend.years;
      body.querySelector('.title-line').textContent = legend.title;
      body.querySelector('.power-name').textContent = legend.powerName;
      body.querySelector('.power-desc').textContent = legend.powerDesc;
      body.querySelector('.intro').textContent = legend.intro;
      body.appendChild(button);
      card.appendChild(canvas);
      card.appendChild(body);
      list.appendChild(card);
      legendCanvases.push({ canvas: canvas, legend: legend });
      window.NLR.draw.portrait(canvas.getContext('2d'), legend, 192, 256, 0.4);
    });
    }

  function selectLegend(id) {
    window.NLR.storage.update(function (save) { save.selected = id; });
    window.NLR.audio.play('click');
    refreshMeta();
    renderLegends();
  }

  function unlock(id) {
    var legend = window.NLR.legendById(id);
    if (!legend) return;
    var opened = false;
    window.NLR.storage.update(function (save) {
      if (save.unlocked.indexOf(id) !== -1) return;
      if (save.coins < legend.unlockCost) return;
      save.coins -= legend.unlockCost;
      save.unlocked.push(id);
      save.selected = id;
      opened = true;
    });
    if (!opened) return;
    window.NLR.audio.play('power');
    showToast('New legend don open!');
    refreshMeta();
    renderLegends();
  }

  function playEndless() {
    var save = window.NLR.storage.load();
    window.NLR.audio.unlock().then(function () { window.NLR.audio.startMusic(); });
    window.NLR.game.start({ mode: 'endless', legendId: save.selected });
  }

  function playDaily() {
    var save = window.NLR.storage.load();
    window.NLR.audio.unlock().then(function () { window.NLR.audio.startMusic(); });
    window.NLR.game.start({ mode: 'daily', legendId: save.selected });
  }

  function fillOver(data) {
    lastRun = data;
    $('over-kicker').textContent = data.mode === 'daily' && data.mod
      ? 'Daily · ' + data.mod.name
      : data.legend.name;
    $('over-title').textContent = data.isBest ? 'New best!' : 'E don do';
    $('over-score').textContent = format(data.score);
    $('over-best').textContent = format(data.best);
    $('over-coins').textContent = '+' + format(data.coinsRun) + ' naira saved';
    $('over-blurb').textContent = data.blurb;
    $('screen-over').querySelector('.panel').classList.toggle('is-best', !!data.isBest);
    var hint = $('over-unlock-hint');
    var save = window.NLR.storage.load();
    var next = null;
    window.NLR.LEGENDS.forEach(function (legend) {
      if (save.unlocked.indexOf(legend.id) !== -1) return;
      if (save.coins < legend.unlockCost) return;
      if (!next || legend.unlockCost < next.unlockCost) next = legend;
    });
    if (next) {
      hint.textContent = 'Your naira fit unlock ' + next.name + '.';
      hint.classList.remove('hidden');
    } else {
      hint.textContent = '';
      hint.classList.add('hidden');
    }
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mime = parts[0].match(/:(.*?);/)[1];
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function downloadShare() {
    if (!pendingShare) return;
    var link = document.createElement('a');
    link.href = pendingShare.dataUrl;
    link.download = 'naija-legends-rush.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function openShare() {
    if (!lastRun) return;
    var line = shareLine(lastRun.legend.name);
    var sub = '+' + format(lastRun.coinsRun) + ' naira  ·  Best ' + format(lastRun.best);
    var footer = lastRun.mode === 'daily' && lastRun.mod ? 'Daily · ' + lastRun.mod.name : 'Endless run · Lagos';
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      var card = window.NLR.draw.shareCard(lastRun.legend, {
        scoreText: format(lastRun.score),
        line: line,
        sub: sub,
        footer: footer
      });
      var dataUrl = card.toDataURL('image/png');
      var blob = dataUrlToBlob(dataUrl);
      pendingShare = {
        dataUrl: dataUrl,
        blob: blob,
        line: line,
        file: new File([blob], 'naija-legends-rush.png', { type: 'image/png' })
      };
      $('share-img').src = dataUrl;
      $('share-img').alt = line;
      $('share-line').textContent = line;
      show('share');
    });
  }

  function doShare() {
    if (!pendingShare) return;
    var file = pendingShare.file;
    var line = pendingShare.line;
    var canFiles = false;
    try {
      canFiles = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] }));
    } catch (err) {
      canFiles = false;
    }
    if (canFiles) {
      navigator.share({ files: [file], text: line, title: 'Naija Legends Rush' }).then(function () {
        showToast('Share don ready.');
      }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        downloadShare();
        showToast('Image saved. Post am for X.');
      });
      return;
    }
    downloadShare();
    showToast('Image saved. Post am for X.');
  }

  var drag = null;

  function onPointerDown(event) {
    window.NLR.audio.unlock().then(function () {
      if (!window.NLR.audio.isMuted() && window.NLR.game.getPhase() !== 'pause') {
        window.NLR.audio.startMusic();
      }
    });
    if (window.NLR.game.getPhase() !== 'play') return;
    var target = event.target;
    if (target && target.closest && target.closest('button, a, input, textarea')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, used: false };
  }

  function onPointerMove(event) {
    if (!drag || drag.used || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.x;
    var dy = event.clientY - drag.y;
    if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
    drag.used = true;
    if (Math.abs(dx) > Math.abs(dy)) window.NLR.game.input(dx > 0 ? 'right' : 'left');
    else window.NLR.game.input(dy > 0 ? 'slide' : 'jump');
  }

  function onPointerUp(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.used) {
      var dx = event.clientX - drag.x;
      var dy = event.clientY - drag.y;
      if (Math.abs(dx) >= 28 || Math.abs(dy) >= 28) {
        if (Math.abs(dx) > Math.abs(dy)) window.NLR.game.input(dx > 0 ? 'right' : 'left');
        else window.NLR.game.input(dy > 0 ? 'slide' : 'jump');
      }
    }
    drag = null;
  }

  function onKey(event) {
    var phase = window.NLR.game.getPhase();
    if (event.key === 'Escape') {
      if (phase === 'play') window.NLR.game.pause();
      else if (phase === 'pause') window.NLR.game.resume();
      return;
    }
    if (event.code === 'Space') {
      if (phase === 'play' || phase === 'pause') {
        event.preventDefault();
        if (phase === 'play') window.NLR.game.pause();
        else window.NLR.game.resume();
      }
      return;
    }
    if (event.key === 'Enter' && phase === 'menu' && screen === 'menu') {
      event.preventDefault();
      playEndless();
      return;
    }
    var map = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'jump',
      ArrowDown: 'slide',
      a: 'left',
      d: 'right',
      w: 'jump',
      s: 'slide',
      A: 'left',
      D: 'right',
      W: 'jump',
      S: 'slide'
    };
    var action = map[event.key];
    if (!action) return;
    if (event.repeat && (action === 'jump' || action === 'slide')) return;
    event.preventDefault();
    window.NLR.game.input(action);
  }

  function bind() {
    $('btn-play').addEventListener('click', playEndless);
    $('btn-daily').addEventListener('click', playDaily);
    $('btn-legends').addEventListener('click', function () {
      refreshMeta();
      renderLegends();
      show('select');
    });
    $('btn-select-back').addEventListener('click', function () {
      refreshMeta();
      show(window.NLR.game.getPhase() === 'over' ? 'over' : 'menu');
    });
    $('btn-pause').addEventListener('click', function () { window.NLR.game.pause(); });
    $('btn-resume').addEventListener('click', function () { window.NLR.game.resume(); });
    $('btn-quit').addEventListener('click', function () {
      window.NLR.game.quit();
      refreshMeta();
      show('menu');
    });
    $('btn-again').addEventListener('click', function () {
      if (!lastRun) return;
      window.NLR.game.start({ mode: lastRun.mode, legendId: lastRun.legend.id });
    });
    $('btn-home').addEventListener('click', function () {
      window.NLR.game.quit();
      refreshMeta();
      show('menu');
    });
    $('btn-over-legends').addEventListener('click', function () {
      refreshMeta();
      renderLegends();
      show('select');
    });
    $('btn-share').addEventListener('click', openShare);
    $('btn-share-go').addEventListener('click', doShare);
    $('btn-share-save').addEventListener('click', function () {
      downloadShare();
      showToast('Image saved. Post am for X.');
    });
    $('btn-share-close').addEventListener('click', function () { show('over'); });
    document.querySelectorAll('.icon-btn.mute').forEach(function (btn) {
      btn.addEventListener('click', function (event) {
        event.stopPropagation();
        toggleMute();
      });
    });

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', function () { drag = null; });
    document.addEventListener('keydown', onKey);
    document.addEventListener('touchmove', function (event) {
      if (event.target.closest('.scrollable, .panel, #screen-menu, #screen-select')) return;
      event.preventDefault();
    }, { passive: false });
    document.addEventListener('gesturestart', function (event) { event.preventDefault(); });
    document.addEventListener('contextmenu', function (event) { event.preventDefault(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && window.NLR.game.getPhase() === 'play') window.NLR.game.pause();
    });
  }

  function boot() {
    heroCanvas = $('menu-hero');
    heroCtx = heroCanvas.getContext('2d');
    refreshMeta();
    bind();
    var check = window.NLR.game.init($('game-canvas'), {
      onEvent: function (type, data) {
        if (type === 'toast') showToast(data.text);
        if (type === 'start') {
          show('play');
          showIntro(data.legend, data.mod);
          var chip = $('power-chip');
          chip.dataset.power = data.legend.power;
        }
        if (type === 'phase') {
          if (data.phase === 'pause' || data.phase === 'over') $('toast').classList.add('hidden');
          if (data.phase === 'pause') show('pause');
          if (data.phase === 'play' && screen !== 'share') show('play');
          if (data.phase === 'menu') {
            refreshMeta();
            show('menu');
          }
        }
        if (type === 'over') {
          fillOver(data);
          show('over');
          refreshMeta();
        }
      },
      onFrame: function (snap) {
        if (screen === 'play') {
          var score = $('hud-score');
          var next = format(snap.score);
          if (score.textContent !== next) score.textContent = next;
          var coins = $('hud-coins');
          var coinText = format(snap.coinsRun);
          if (coins.textContent !== coinText) coins.textContent = coinText;
          var chip = $('power-chip');
          var label = powerLabel(snap);
          if (chip.textContent !== label) chip.textContent = label;
          chip.dataset.power = snap.power || '';
        }
        if (screen === 'menu') drawHero(snap.time);
      }
    });
    if (!check.ok) console.error('Naija Legends Rush self-check', check.errors);
    show('menu');
    window.NLR.shareLine = shareLine;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
