/* Screens, input, share card. */
(function () {
  'use strict';

  var screen = 'menu';
  var lastRun = null;
  var pendingShare = null;
  var previewId = 'macaulay';
  var toastTimer = 0;
  var drag = null;

  function $(id) { return document.getElementById(id); }
  function format(n) { return Math.floor(n || 0).toLocaleString('en-US'); }
  function shareLine(name) { return 'Played as ' + name + ' on Naija Legends Rush'; }

  function show(next) {
    screen = next;
    ['menu', 'select', 'missions', 'shop', 'settings', 'pause', 'over', 'share'].forEach(function (name) {
      $('screen-' + name).classList.toggle('hidden', name !== next);
    });
    var hudOn = next === 'hud';
    $('hud').classList.toggle('hidden', !hudOn);
    if (window.NLR.scene) {
      var legend = next === 'select' ? previewId : window.NLR.storage.load().selected;
      window.NLR.scene.setPresentation(next === 'select' ? 'select' : (hudOn ? 'play' : 'menu'), legend);
    }
  }

  /* One chip per running power-up: its icon, and a bar that drains with it. */
  var BUFFS = [
    { key: 'magnetT', full: 8, color: '#ff4d4d', svg: '<path d="M5 3v8a7 7 0 0 0 14 0V3h-4.5v8a2.5 2.5 0 0 1-5 0V3z" fill="#fff"/><path d="M5 3h4.5v3H5zM14.5 3H19v3h-4.5z" fill="#1f2937"/>' },
    { key: 'doubleT', full: 8, color: '#a855f7', svg: '<text x="12" y="17" text-anchor="middle" font-size="13" font-weight="900" font-family="Fredoka,sans-serif" fill="#fff">2×</text>' },
    { key: 'springT', full: 8, color: '#ff9a2e', svg: '<path d="M4 6h16v3H4z" fill="#fff"/><path d="M7 11l10 2-10 2 10 2-10 2" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>' },
    { key: 'gliderT', full: 8, color: '#22b8f0', svg: '<path d="M12 2l7 7-7 10-7-10z" fill="#fff"/><path d="M12 2v17M5 9h14" stroke="#0c4a6e" stroke-width="1.2"/><path d="M12 19l2 3" stroke="#fff" stroke-width="1.6"/>' },
    { key: 'shieldOn', full: 0, color: '#22c55e', svg: '<path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="#fff"/><path d="M12 5v14" stroke="#15803d" stroke-width="3"/>' }
  ];
  var buffEls = null;

  function paintBuffs(snap) {
    var i;
    if (!buffEls) {
      buffEls = [];
      var host = $('buffs');
      for (i = 0; i < BUFFS.length; i++) {
        var chip = document.createElement('div');
        chip.className = 'buff hidden';
        chip.style.setProperty('--c', BUFFS[i].color);
        chip.innerHTML = '<span class="buff-ico"><svg viewBox="0 0 24 24">' + BUFFS[i].svg + '</svg></span><span class="buff-bar"><b></b></span>';
        host.appendChild(chip);
        buffEls.push({ chip: chip, bar: chip.querySelector('b'), on: false, width: -1 });
      }
    }
    for (i = 0; i < BUFFS.length; i++) {
      var value = snap[BUFFS[i].key];
      var on = BUFFS[i].full ? value > 0 : !!value;
      var el = buffEls[i];
      if (on !== el.on) {
        el.on = on;
        el.chip.classList.toggle('hidden', !on);
      }
      if (!on) continue;
      var width = BUFFS[i].full ? Math.round(Math.min(1, value / BUFFS[i].full) * 50) * 2 : 100;
      if (width !== el.width) {
        el.width = width;
        el.bar.style.width = width + '%';
        el.chip.classList.toggle('ending', BUFFS[i].full > 0 && value < 2);
      }
    }
  }

  function pop(el) {
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  }

  function showToast(text) {
    var toast = $('toast');
    toast.textContent = text;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.add('hidden'); }, 2200);
  }

  function syncMute(muted) {
    document.body.classList.toggle('is-muted', muted);
    window.NLR.audio.setMuted(muted);
    var label = muted ? 'Unmute sound' : 'Mute sound';
    document.querySelectorAll('.mute').forEach(function (btn) {
      btn.setAttribute('aria-label', label);
      btn.textContent = muted ? '✕' : '♪';
    });
  }

  function toggleMute() {
    var data = window.NLR.storage.update(function (save) { save.mute = !save.mute; });
    syncMute(data.mute);
    if (!data.mute) window.NLR.audio.unlock().then(function () { window.NLR.audio.startMusic(); });
  }

  function refresh() {
    var save = window.NLR.storage.load();
    var legend = window.NLR.legendById(save.selected) || window.NLR.LEGENDS[0];
    $('menu-coins').textContent = format(save.coins);
    $('select-coins').textContent = format(save.coins);
    $('shop-coins').textContent = format(save.coins);
    $('menu-rank').textContent = window.NLR.game.rank(save.best) + ' · ' + (1 + (save.heritage || 0)) + 'x';
    $('menu-legend').textContent = legend.name + ' · ' + legend.powerName;
    var today = window.NLR.daily.today();
    var mod = window.NLR.daily.modFor(today);
    $('daily-blurb').textContent = 'Today: ' + mod.name + ' · best ' + format(save.dailyBest[today] || 0);
    $('headstart-note').classList.toggle('hidden', !(save.headstarts > 0));
    $('set-radio').textContent = window.NLR.audio.trackName();
    $('missions-mult').textContent = 'Sets cleared: ' + (save.heritage || 0) + ' · each 3 missions adds +1x';
    syncMute(save.mute);
    return save;
  }

  var legendRetry = 0;
  var photoTries = 0;

  function renderLegends() {
    var save = refresh();
    var list = $('legend-list');
    list.innerHTML = '';
    var photosIn = true;
    window.NLR.LEGENDS.forEach(function (legend) {
      var unlocked = save.unlocked.indexOf(legend.id) !== -1;
      var tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'legend-tile' + (previewId === legend.id ? ' selected' : '') + (unlocked ? '' : ' locked');
      tile.dataset.legendId = legend.id;
      tile.setAttribute('aria-label', legend.name + (unlocked ? '' : ', locked'));
      var canvas = document.createElement('canvas');
      canvas.width = 180;
      canvas.height = 216;
      if (!window.NLR.draw.portrait(canvas.getContext('2d'), legend, 180, 216, 0.4, 'bust')) photosIn = false;
      var label = document.createElement('span');
      label.textContent = legend.id.charAt(0).toUpperCase() + legend.id.slice(1);
      tile.appendChild(canvas);
      tile.appendChild(label);
      if (!unlocked) {
        var lock = document.createElement('i');
        lock.className = 'lock';
        tile.appendChild(lock);
      }
      tile.addEventListener('click', function () {
        previewId = legend.id;
        window.NLR.scene.setPresentation('select', legend.id);
        renderLegends();
      });
      list.appendChild(tile);
    });
    /* The 3D photos arrive once the models have loaded: draw the tiles again then. */
    clearTimeout(legendRetry);
    if (photosIn) photoTries = 0;
    else if (photoTries++ < 40) legendRetry = setTimeout(function () { if (screen === 'select') renderLegends(); }, 400);
    var current = window.NLR.legendById(previewId);
    $('preview-name').textContent = current.name;
    var open = save.unlocked.indexOf(current.id) !== -1;
    $('preview-title').textContent = current.title + (current.years ? ' · ' + current.years : '');
    $('preview-power').textContent = current.powerName;
    $('preview-power-desc').textContent = current.powerDesc;
    $('preview-ult').textContent = current.ultName;
    $('preview-ult-desc').textContent = current.ultDesc;
    $('preview-rule').textContent = 'Locked · ' + current.unlockRule;
    $('preview-rule').classList.toggle('hidden', open);
    var play = $('btn-preview-play');
    play.textContent = open ? 'Play' : 'Unlock · ' + format(current.unlockCost) + ' cowries';
    play.className = open ? 'btn-play font-display' : 'btn-gold font-display';
    play.onclick = function () {
      if (open) {
        window.NLR.storage.update(function (data) { data.selected = current.id; });
        startRun('endless');
      } else if (window.NLR.game.unlockLegend(current.id)) {
        showToast(current.name + ' don open!');
        renderLegends();
      } else {
        showToast('You need more cowries, or the milestone.');
      }
    };
  }

  function renderMissions() {
    var save = refresh();
    var list = $('missions-list');
    list.innerHTML = '';
    save.activeMissions.forEach(function (index) {
      var mission = window.NLR.MISSIONS[index % window.NLR.MISSIONS.length];
      var row = document.createElement('div');
      row.className = 'mission';
      row.innerHTML = '<div><strong></strong><p></p></div><b></b>';
      row.querySelector('strong').textContent = mission.label;
      row.querySelector('p').textContent = 'One run · +' + mission.reward + ' cowries';
      row.querySelector('b').textContent = mission.target;
      list.appendChild(row);
    });
  }

  function renderShop() {
    var save = refresh();
    var list = $('shop-list');
    var items = [
      { id: 'ride', name: 'Power Okada', desc: '18s hover ride. Owned ' + save.rides, label: '80' },
      { id: 'headstart', name: 'Headstart', desc: 'First 350m protected. Owned ' + save.headstarts, label: '150' },
      { id: 'jetpack', name: 'Eyo Sky-Glider', desc: 'Fly the roofs. Level ' + save.upgrades.jetpack, label: save.upgrades.jetpack >= 5 ? 'Max' : String(save.upgrades.jetpack * 150) },
      { id: 'magnet', name: 'Talking Drum Magnet', desc: 'Pulls cowries. Level ' + save.upgrades.magnet, label: save.upgrades.magnet >= 5 ? 'Max' : String(save.upgrades.magnet * 150) },
      { id: 'sneakers', name: 'Aso-Oke Spring Sandals', desc: 'Easier roof landings. Level ' + save.upgrades.sneakers, label: save.upgrades.sneakers >= 5 ? 'Max' : String(save.upgrades.sneakers * 150) },
      { id: 'double', name: 'Ankara 2x', desc: 'Adds to your multiplier. Level ' + save.upgrades.double, label: save.upgrades.double >= 5 ? 'Max' : String(save.upgrades.double * 150) }
    ];
    list.innerHTML = '';
    items.forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'shop-item';
      var copy = document.createElement('div');
      copy.innerHTML = '<strong></strong><p></p>';
      copy.querySelector('strong').textContent = item.name;
      copy.querySelector('p').textContent = item.desc;
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.label === 'Max' ? 'Max' : item.label + ' cowries';
      button.disabled = item.label === 'Max';
      button.addEventListener('click', function () {
        if (window.NLR.game.buy(item.id)) renderShop();
        else showToast('Not enough cowries.');
      });
      row.appendChild(copy);
      row.appendChild(button);
      list.appendChild(row);
    });
  }

  function startRun(mode) {
    window.NLR.audio.unlock().then(function () {
      if (!window.NLR.audio.isMuted()) window.NLR.audio.startMusic();
    });
    window.NLR.game.start({ mode: mode, legendId: window.NLR.storage.load().selected });
  }

  function fillOver(data) {
    lastRun = data;
    $('over-kicker').textContent = data.mode === 'daily' && data.mod ? 'Daily · ' + data.mod.name : data.legend.name;
    $('over-title').textContent = data.isBest ? 'New best!' : 'E don do';
    $('over-score').textContent = format(data.score);
    $('over-best').textContent = format(data.best);
    $('over-coins').textContent = '+' + format(data.coinsRun) + ' cowries saved · bank ' + format(data.totalCoins);
    $('over-blurb').textContent = data.blurb;
    $('over-fact').textContent = data.fact || '';
    var save = window.NLR.storage.load();
    var nudge = '';
    window.NLR.LEGENDS.forEach(function (legend) {
      if (save.unlocked.indexOf(legend.id) !== -1 || nudge) return;
      if (save.coins >= legend.unlockCost) nudge = 'You fit unlock ' + legend.name + '.';
    });
    $('over-nudge').textContent = nudge;
    $('btn-revive').classList.toggle('hidden', !data.canRevive);
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mime = parts[0].match(/:(.*?);/)[1];
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  var shareFormat = 'square';

  function buildShare() {
    var line = shareLine(lastRun.legend.name);
    var card = window.NLR.draw.shareCard(lastRun.legend, {
      scoreText: format(lastRun.score),
      sub: '+' + format(lastRun.coinsRun) + ' cowries',
      footer: lastRun.mode === 'daily' && lastRun.mod ? 'Daily · ' + lastRun.mod.name : 'Endless run · Lagos',
      isBest: !!lastRun.isBest
    }, shareFormat);
    var dataUrl = card.toDataURL('image/png');
    pendingShare = {
      dataUrl: dataUrl,
      line: line,
      name: 'naija-legends-rush-' + shareFormat + '.png',
      file: new File([dataUrlToBlob(dataUrl)], 'naija-legends-rush-' + shareFormat + '.png', { type: 'image/png' })
    };
    $('share-img').src = dataUrl;
    $('share-img').alt = line + ', score ' + format(lastRun.score);
    $('share-img').className = shareFormat;
    $('share-line').textContent = line;
    $('btn-share-square').classList.toggle('on', shareFormat === 'square');
    $('btn-share-story').classList.toggle('on', shareFormat === 'story');
  }

  function openShare() {
    if (!lastRun) return;
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () {
      var photo = window.NLR.scene && window.NLR.scene.frontSprite;
      /* Ask once to wake the 3D photo, then build the card with it. */
      if (photo && !photo(lastRun.legend.id, 'full')) {
        setTimeout(function () { buildShare(); show('share'); }, 350);
        return;
      }
      buildShare();
      show('share');
    });
  }

  function setShareFormat(next) {
    if (!lastRun || next === shareFormat) return;
    shareFormat = next;
    buildShare();
  }

  function downloadShare() {
    if (!pendingShare) return;
    var link = document.createElement('a');
    link.href = pendingShare.dataUrl;
    link.download = pendingShare.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function doShare() {
    if (!pendingShare) return;
    var file = pendingShare.file;
    var can = false;
    try { can = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [file] })); } catch (err) { can = false; }
    if (!can) {
      downloadShare();
      showToast('Image saved. Post am for X.');
      return;
    }
    navigator.share({ files: [file], text: pendingShare.line, title: 'Naija Legends Rush' }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
      downloadShare();
    });
  }

  var padHeld = { jump: false, slide: false, left: false, right: false };

  function pollPad() {
    if (!navigator.getGamepads) return;
    var pads = navigator.getGamepads();
    var pad = null;
    for (var i = 0; i < pads.length; i++) if (pads[i]) pad = pads[i];
    if (!pad) return;
    var axis = pad.axes && pad.axes[0] ? pad.axes[0] : 0;
    var left = axis < -0.5 || (pad.buttons[14] && pad.buttons[14].pressed);
    var right = axis > 0.5 || (pad.buttons[15] && pad.buttons[15].pressed);
    var jump = pad.buttons[0] && pad.buttons[0].pressed;
    var slide = pad.buttons[1] && pad.buttons[1].pressed;
    if (left && !padHeld.left) window.NLR.game.input('left');
    if (right && !padHeld.right) window.NLR.game.input('right');
    if (jump && !padHeld.jump) window.NLR.game.input('jump');
    if (slide && !padHeld.slide) window.NLR.game.input('slide');
    padHeld.left = left;
    padHeld.right = right;
    padHeld.jump = jump;
    padHeld.slide = slide;
  }

  function onKey(event) {
    var phase = window.NLR.game.getPhase();
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      if (phase === 'play' || phase === 'count') window.NLR.game.pause();
      else if (phase === 'pause') window.NLR.game.resume();
      return;
    }
    if (event.code === 'Space' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
      event.preventDefault();
      window.NLR.game.input('jump');
      return;
    }
    var map = {
      ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'slide',
      a: 'left', d: 'right', s: 'slide', A: 'left', D: 'right', S: 'slide'
    };
    if (event.key === 'e' || event.key === 'E' || event.key === 'f' || event.key === 'F') {
      window.NLR.game.input('ult');
      return;
    }
    if (event.key === 'b' || event.key === 'B' || event.key === 'Shift') {
      window.NLR.game.input('ride');
      return;
    }
    if (event.key === 'g' || event.key === 'G') window.NLR.game.input('glider');
    var action = map[event.key];
    if (!action || (event.repeat && action === 'slide')) return;
    event.preventDefault();
    window.NLR.game.input(action);
  }

  function onPointerDown(event) {
    window.NLR.audio.unlock().then(function () {
      if (!window.NLR.audio.isMuted() && window.NLR.game.getPhase() !== 'pause') window.NLR.audio.startMusic();
    });
    var phase = window.NLR.game.getPhase();
    if (phase !== 'play' && phase !== 'count') return;
    if (event.target.closest && event.target.closest('button, a, input, label')) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, used: false };
  }

  function onPointerMove(event) {
    if (!drag || drag.id !== event.pointerId || drag.used) return;
    var dx = event.clientX - drag.x;
    var dy = event.clientY - drag.y;
    if (Math.abs(dx) < 28 && Math.abs(dy) < 28) return;
    drag.used = true;
    if (Math.abs(dx) > Math.abs(dy)) window.NLR.game.input(dx > 0 ? 'right' : 'left');
    else window.NLR.game.input(dy > 0 ? 'slide' : 'jump');
  }

  function onPointerUp(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.used && window.NLR.scene && window.NLR.scene.tap(event.clientX, event.clientY)) drag.used = true;
    drag = null;
  }

  function bind() {
    $('btn-play').addEventListener('click', function () { startRun('endless'); });
    $('btn-daily').addEventListener('click', function () { startRun('daily'); });
    $('btn-legends').addEventListener('click', function () { renderLegends(); show('select'); });
    $('btn-missions').addEventListener('click', function () { renderMissions(); show('missions'); });
    $('btn-shop').addEventListener('click', function () { renderShop(); show('shop'); });
    $('btn-settings').addEventListener('click', function () { refresh(); show('settings'); });
    $('btn-select-back').addEventListener('click', function () { show(window.NLR.game.getPhase() === 'over' ? 'over' : 'menu'); });
    $('btn-missions-back').addEventListener('click', function () { show('menu'); });
    $('btn-shop-back').addEventListener('click', function () { show(window.NLR.game.getPhase() === 'over' ? 'over' : 'menu'); });
    $('btn-settings-back').addEventListener('click', function () { show('menu'); });
    $('btn-pause').addEventListener('click', function () { window.NLR.game.pause(); });
    $('btn-resume').addEventListener('click', function () { window.NLR.game.resume(); });
    $('btn-quit').addEventListener('click', function () { window.NLR.game.quit(); refresh(); show('menu'); });
    $('btn-again').addEventListener('click', function () {
      if (lastRun) window.NLR.game.start({ mode: lastRun.mode, legendId: lastRun.legend.id });
    });
    $('btn-revive').addEventListener('click', function () {
      if (!window.NLR.game.revive()) showToast('Not enough cowries.');
    });
    $('btn-home').addEventListener('click', function () { window.NLR.game.quit(); refresh(); show('menu'); });
    $('btn-over-legends').addEventListener('click', function () { renderLegends(); show('select'); });
    $('btn-over-shop').addEventListener('click', function () { renderShop(); show('shop'); });
    $('btn-share').addEventListener('click', openShare);
    $('btn-share-go').addEventListener('click', doShare);
    $('btn-share-square').addEventListener('click', function () { setShareFormat('square'); });
    $('btn-share-story').addEventListener('click', function () { setShareFormat('story'); });
    $('btn-share-save').addEventListener('click', function () { downloadShare(); showToast('Image saved.'); });
    $('btn-share-close').addEventListener('click', function () { show('over'); });
    $('ult-btn').addEventListener('click', function () { window.NLR.game.input('ult'); });
    $('btn-ride').addEventListener('click', function () { window.NLR.game.input('ride'); });
    $('btn-glider').addEventListener('click', function () { window.NLR.game.input('glider'); });
    $('btn-left').addEventListener('click', function () { window.NLR.game.input('left'); });
    $('btn-right').addEventListener('click', function () { window.NLR.game.input('right'); });
    $('btn-jump').addEventListener('click', function () { window.NLR.game.input('jump'); });
    $('btn-slide').addEventListener('click', function () { window.NLR.game.input('slide'); });
    $('btn-set-next').addEventListener('click', function () { $('set-radio').textContent = window.NLR.audio.nextTrack(1); });
    $('btn-set-prev').addEventListener('click', function () { $('set-radio').textContent = window.NLR.audio.nextTrack(-1); });
    $('mp3-file').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (file) $('set-radio').textContent = window.NLR.audio.useFile(file);
    });
    document.querySelectorAll('.mute').forEach(function (btn) {
      btn.addEventListener('click', function (event) { event.stopPropagation(); toggleMute(); });
    });
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', function () { drag = null; });
    document.addEventListener('keydown', onKey);
    document.addEventListener('touchmove', function (event) {
      if (event.target.closest('.scrollable, .sheet, .carousel')) return;
      event.preventDefault();
    }, { passive: false });
    document.addEventListener('contextmenu', function (event) { event.preventDefault(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (window.NLR.game.getPhase() === 'play') window.NLR.game.pause();
        if (window.NLR.audio) window.NLR.audio.stopMusic();
      } else if (window.NLR.audio) {
        window.NLR.audio.poke();
      }
    });
    window.addEventListener('pageshow', function () {
      if (window.NLR.audio) window.NLR.audio.poke();
    });
    document.addEventListener('gesturestart', function (event) { event.preventDefault(); }, { passive: false });
    document.addEventListener('touchstart', function (event) {
      if (event.target.closest && event.target.closest('.scrollable, .sheet, .carousel')) return;
      if (event.touches && event.touches.length > 1) event.preventDefault();
    }, { passive: false });
  }

  function boot() {
    refresh();
    bind();
    var check = window.NLR.game.init($('stage'), {
      onEvent: function (type, data) {
        if (type === 'toast') showToast(data.text);
        if (type === 'start') {
          show('hud');
          var banner = $('intro-banner');
          banner.textContent = data.legend.name + ' · ' + data.legend.ultName;
          banner.classList.remove('hidden');
          setTimeout(function () { banner.classList.add('hidden'); }, 3600);
        }
        if (type === 'phase') {
          if (data.phase === 'pause') show('pause');
          if (data.phase === 'play' || data.phase === 'count') show('hud');
          if (data.phase === 'menu') { refresh(); show('menu'); }
        }
        if (type === 'over') {
          $('toast').classList.add('hidden');
          fillOver(data);
          show('over');
          refresh();
          if (data.heritageJust) showToast('Heritage multiplier don land.');
        }
      },
      onFrame: function (snap) {
        pollPad();
        if (screen === 'hud') {
          var score = format(snap.score);
          if ($('hud-score').textContent !== score) $('hud-score').textContent = score;
          var coins = format(snap.coinsRun);
          if ($('hud-coins').textContent !== coins) {
            $('hud-coins').textContent = coins;
            pop($('hud-coin-pill'));
          }
          var hot = snap.doubleT > 0;
          $('hud-mult').textContent = 'x' + (Math.round(snap.mult * (hot ? 2 : 1) * 10) / 10);
          $('hud-mult-pill').classList.toggle('hot', hot);
          paintBuffs(snap);
          var meter = $('ult-meter');
          var width = snap.ultT > 0 ? Math.max(0, snap.ultT / 6) : (snap.ultMeter || 0);
          meter.style.width = Math.round(width * 100) + '%';
          $('ult-label').textContent = snap.ultT > 0 ? 'Ultimate' : (snap.ultMeter >= 1 ? 'READY' : 'Ultimate');
          var count = $('count');
          if (snap.phase === 'count') {
            count.classList.remove('hidden');
            count.textContent = snap.countdown > 0.45 ? String(Math.ceil(snap.countdown)) : 'GO';
          } else count.classList.add('hidden');
        }
        if (window.NLR.scene) {
          var mode = screen === 'select' ? 'select' : (screen === 'hud' || screen === 'pause' || screen === 'over' ? 'play' : 'menu');
          var legendId = screen === 'select' ? previewId : (snap.legend && snap.legend.id);
          window.NLR.scene.setPresentation(mode, legendId);
        }
      }
    });
    if (!check.ok) console.error('Naija Legends Rush self-check', check.errors);
    /* Not while developing: a cached copy would hide every edit. */
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if ('serviceWorker' in navigator && !local) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
    show('menu');
    window.NLR.shareLine = shareLine;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
