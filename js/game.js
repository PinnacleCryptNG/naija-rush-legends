/* Three-lane Lagos runner.
 * World z grows toward the horizon. The player stands at HIT_Z.
 * An obstacle is judged the moment it crosses that line.
 * Powers: shield, extralife, magnet, charge, double.
 */
(function () {
  'use strict';

  var HIT_Z = 1.15;
  var SPAWN_Z = 16.8;
  var BASE_SPEED = 8.2;
  var ACCEL = 0.02;
  var MAX_SPEED = 17.6;
  var JUMP_DUR = 0.64;
  var SLIDE_DUR = 0.56;

  var MODS = [
    { id: 'rush', name: 'Rush Hour', desc: 'Traffic dey move quick today.', speedMul: 1.12 },
    { id: 'market', name: 'Balogun Market', desc: 'Naira plenty for this road.', coinMul: 2 },
    { id: 'jollof', name: 'Sunday Jollof', desc: 'Jollof full the street.', jollof: true },
    { id: 'nepa', name: 'NEPA Don Go', desc: 'Generator full everywhere.', weight: { generator: 3.5 } },
    { id: 'oshodi', name: 'Oshodi Jam', desc: 'Danfo no gree today.', weight: { danfo: 3.5 } },
    { id: 'harmattan', name: 'Harmattan', desc: 'Haze dey cover the road small.', fog: true }
  ];

  function O(lane, kind) {
    return { lane: lane, kind: kind };
  }

  var PATTERNS = [
    [O(0, 'pothole')], [O(1, 'pothole')], [O(2, 'pothole')],
    [O(0, 'generator')], [O(1, 'generator')], [O(2, 'generator')],
    [O(0, 'okada')], [O(1, 'okada')], [O(2, 'okada')],
    [O(0, 'bridge')], [O(1, 'bridge')], [O(2, 'bridge')],
    [O(0, 'danfo')], [O(1, 'danfo')], [O(2, 'danfo')],
    [O(0, 'danfo'), O(1, 'danfo')],
    [O(1, 'danfo'), O(2, 'danfo')],
    [O(0, 'danfo'), O(2, 'danfo')],
    [O(0, 'pothole'), O(2, 'generator')],
    [O(0, 'okada'), O(1, 'pothole')],
    [O(1, 'generator'), O(2, 'okada')],
    [O(0, 'bridge'), O(2, 'bridge')],
    [O(0, 'bridge'), O(1, 'bridge')],
    [O(1, 'bridge'), O(2, 'bridge')],
    [O(0, 'danfo'), O(2, 'pothole')],
    [O(0, 'pothole'), O(2, 'danfo')],
    [O(1, 'danfo'), O(0, 'bridge')],
    [O(0, 'okada'), O(1, 'okada'), O(2, 'okada')],
    [O(0, 'pothole'), O(1, 'generator'), O(2, 'okada')],
    [O(0, 'pothole'), O(1, 'pothole'), O(2, 'pothole')],
    [O(0, 'bridge'), O(1, 'bridge'), O(2, 'bridge')],
    [O(0, 'generator'), O(1, 'generator'), O(2, 'generator')]
  ];

  var canvas = null;
  var ctx = null;
  var hooks = {};
  var raf = 0;
  var lastTs = 0;
  var lastDt = 0;
  var frozen = false;
  var view = { w: 390, h: 844 };
  var reduceMotion = false;

  var phase = 'menu';
  var run = null;

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function todayKey(date) {
    var d = date || new Date();
    var m = String(d.getMonth() + 1);
    var day = String(d.getDate());
    if (m.length < 2) m = '0' + m;
    if (day.length < 2) day = '0' + day;
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function modFor(dateStr) {
    return MODS[hashString('mod:' + dateStr) % MODS.length];
  }

  function dodgeOf(kind) {
    if (kind === 'bridge') return 'slide';
    if (kind === 'danfo') return 'lane';
    return 'jump';
  }

  function isFair(list) {
    var lanes = [null, null, null];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (item.lane < 0 || item.lane > 2) return false;
      if (lanes[item.lane]) return false;
      lanes[item.lane] = item.kind;
    }
    var filled = lanes.filter(Boolean);
    if (!filled.length || filled.length > 3) return false;
    if (filled.length < 3) return true;
    var dodge = dodgeOf(filled[0]);
    if (dodge === 'lane') return false;
    for (var j = 0; j < filled.length; j++) {
      if (dodgeOf(filled[j]) !== dodge) return false;
    }
    return true;
  }

  function patternAllowed(pattern, distance) {
    var hasDanfo = false;
    var hasBridge = false;
    for (var i = 0; i < pattern.length; i++) {
      if (pattern[i].kind === 'danfo') hasDanfo = true;
      if (pattern[i].kind === 'bridge') hasBridge = true;
    }
    if (distance < 28) return pattern.length === 1 && !hasDanfo && !hasBridge;
    if (distance < 75) return pattern.length <= 2 && !(pattern.length === 2 && hasDanfo);
    if (distance < 150) return pattern.length <= 2 || !hasDanfo;
    return true;
  }

  function pickPattern(rng, mod, distance) {
    var pool = [];
    for (var i = 0; i < PATTERNS.length; i++) {
      if (patternAllowed(PATTERNS[i], distance)) pool.push(PATTERNS[i]);
    }
    if (!pool.length) {
      pool = PATTERNS.filter(function (p) { return p.length === 1; });
    }
    var weights = pool.map(function (p) {
      var w = 1;
      if (mod && mod.weight) {
        for (var n = 0; n < p.length; n++) w += mod.weight[p[n].kind] || 0;
      }
      return w;
    });
    var total = 0;
    for (var t = 0; t < weights.length; t++) total += weights[t];
    var r = rng() * total;
    for (var k = 0; k < pool.length; k++) {
      r -= weights[k];
      if (r <= 0) return pool[k];
    }
    return pool[pool.length - 1];
  }

  function nextGap(distance) {
    return Math.max(5.35, 9.1 - distance * 0.01);
  }

  function rollRow(rng, mod, distance) {
    var pattern = pickPattern(rng, mod, distance);
    var obstacles = [];
    var pickups = [];
    var occupied = {};
    var signature = [];
    var i;
    for (i = 0; i < pattern.length; i++) {
      var src = pattern[i];
      occupied[src.lane] = true;
      signature.push(src.kind + ':' + src.lane);
      obstacles.push({
        kind: src.kind,
        lane: src.lane,
        variant: src.lane + i
      });
    }
    var jollofChance = mod && mod.jollof ? 0.45 : 0.11;
    for (var lane = 0; lane < 3; lane++) {
      if (occupied[lane]) continue;
      var roll = rng();
      if (roll < jollofChance) pickups.push({ kind: 'jollof', lane: lane });
      else if (roll < jollofChance + 0.62) pickups.push({ kind: 'naira', lane: lane });
    }
    return { obstacles: obstacles, pickups: pickups, signature: signature.join(',') };
  }

  function previewCourse(dateStr, rows) {
    var rng = mulberry32(hashString('course:' + dateStr));
    var mod = modFor(dateStr);
    var at = 8;
    var out = [];
    var count = rows || 8;
    for (var i = 0; i < count; i++) {
      out.push(rollRow(rng, mod, at).signature);
      at += nextGap(at);
    }
    return { mod: mod.id, rows: out };
  }

  function freshRun(legend, mode) {
    var date = todayKey();
    var daily = mode === 'daily';
    var mod = daily ? modFor(date) : null;
    var rng = daily ? mulberry32(hashString('course:' + date)) : Math.random;
    var save = window.NLR.storage.load();
    return {
      legend: legend,
      mode: daily ? 'daily' : 'endless',
      mod: mod,
      date: date,
      rng: rng,
      lane: 1,
      laneT: 1,
      airT: -1,
      slideT: -1,
      queued: null,
      queueT: 0,
      invuln: 0.45,
      shieldOn: legend.power === 'shield',
      shieldCd: 0,
      lifeUsed: false,
      chargeT: 0,
      chargeCd: 7.5,
      distance: 0,
      scroll: 0,
      score: 0,
      bonus: 0,
      coinsRun: 0,
      bestAtStart: save.best || 0,
      bestAnnounced: false,
      speed: BASE_SPEED,
      obstacles: [],
      pickups: [],
      floaters: [],
      events: [],
      nextSpawnAt: 8,
      spawnLog: [],
      time: 0,
      hintT: save.hintSeen ? 0 : 4.6,
      shake: 0,
      milestone: 0
    };
  }

  function emit(type, data) {
    if (hooks.onEvent) hooks.onEvent(type, data || {});
  }

  function toast(text) {
    emit('toast', { text: text });
  }

  function blurbFor(score, isBest) {
    if (isBest && score >= 400) return 'New best score. Chai!';
    if (score < 250) return 'E don do. You try.';
    if (score < 800) return 'You dey move. Oya again!';
    if (score < 1600) return 'No shaking. Lagos dey watch.';
    return 'You too much!';
  }

  function markHint() {
    window.NLR.storage.update(function (save) { save.hintSeen = true; });
  }

  function beginJump() {
    run.slideT = -1;
    run.airT = 0;
    run.queued = null;
    window.NLR.audio.play('jump');
  }

  function beginSlide() {
    run.airT = -1;
    run.slideT = 0;
    run.queued = null;
    window.NLR.audio.play('slide');
  }

  function input(action) {
    if (phase !== 'play' || !run) return false;
    if (action === 'left' || action === 'right') {
      var next = action === 'left' ? run.lane - 1 : run.lane + 1;
      if (next < 0) next = 0;
      if (next > 2) next = 2;
      if (next !== run.lane) {
        run.lane = next;
        window.NLR.audio.play('lane');
        return true;
      }
      return false;
    }
    if (action === 'jump') {
      if (run.airT < 0 && run.slideT < 0) beginJump();
      else {
        run.queued = 'jump';
        run.queueT = 0.15;
      }
      return true;
    }
    if (action === 'slide') {
      if (run.airT >= 0) {
        beginSlide();
        return true;
      }
      if (run.slideT < 0) beginSlide();
      else {
        run.queued = 'slide';
        run.queueT = 0.12;
      }
      return true;
    }
    return false;
  }

  function scoreMult() {
    return run && run.legend.power === 'double' ? 2 : 1;
  }

  function recomputeScore() {
    var distPts = Math.floor(run.distance * 2) * scoreMult();
    run.score = distPts + run.bonus;
  }

  function jumpHeight() {
    if (!run || run.airT < 0) return 0;
    return Math.sin(Math.min(run.airT, 1) * Math.PI);
  }

  function hitsPlayer(ob) {
    if (Math.abs(run.laneT - ob.lane) > 0.46) return false;
    var height = jumpHeight();
    var sliding = run.slideT >= 0 && run.slideT < 1;
    if (ob.kind === 'bridge') return !sliding;
    if (ob.kind === 'danfo') return true;
    if (ob.kind === 'pothole') return height < 0.22;
    if (ob.kind === 'generator') return height < 0.4;
    if (ob.kind === 'okada') return height < 0.5;
    return true;
  }

  function burst(type, lane, z) {
    run.events.push({ type: type, lane: lane, z: z });
    if (run.events.length > 16) run.events.shift();
  }

  function floater(text, lane) {
    run.floaters.push({ text: text, lane: lane, z: HIT_Z, age: 0, life: 0.7 });
    if (run.floaters.length > 8) run.floaters.shift();
  }

  function onHit(ob) {
    if (phase !== 'play') return;
    if (run.invuln > 0 || run.chargeT > 0) return;
    if (run.legend.power === 'shield' && run.shieldOn) {
      run.shieldOn = false;
      run.shieldCd = 11.5;
      run.invuln = 1.15;
      run.shake = reduceMotion ? 0 : 0.28;
      ob.z = -3;
      toast('Shield hold am!');
      window.NLR.audio.play('shield');
      burst('hit', run.laneT, HIT_Z);
      return;
    }
    if (run.legend.power === 'extralife' && !run.lifeUsed) {
      run.lifeUsed = true;
      run.invuln = 1.7;
      run.shake = reduceMotion ? 0 : 0.34;
      for (var i = 0; i < run.obstacles.length; i++) {
        if (run.obstacles[i].z < HIT_Z + 2.6) run.obstacles[i].z = -4;
      }
      toast('Rise up, you never finish.');
      window.NLR.audio.play('power');
      burst('hit', run.laneT, HIT_Z);
      return;
    }
    die();
  }

  function collect(pickup) {
    var mult = scoreMult();
    var coinMul = run.mod && run.mod.coinMul ? run.mod.coinMul : 1;
    if (pickup.kind === 'jollof') {
      run.bonus += 40 * mult;
      run.coinsRun += 4 * mult * coinMul;
      window.NLR.audio.play('jollof');
      toast('Jollof don land!');
      floater('+jollof', run.laneT);
      burst('jollof', pickup.lane, pickup.z);
    } else {
      run.bonus += 10 * mult;
      run.coinsRun += 1 * mult * coinMul;
      window.NLR.audio.play('coin');
      floater('+₦', run.laneT);
      burst('coin', pickup.lane, pickup.z);
    }
    recomputeScore();
  }

  function die() {
    if (phase !== 'play' || !run) return;
    phase = 'over';
    run.shake = reduceMotion ? 0 : 0.4;
    window.NLR.audio.play('over');
    window.NLR.audio.play('hit');
    recomputeScore();
    var awarded = Math.floor(run.coinsRun);
    var isBest = false;
    var best = 0;
    window.NLR.storage.update(function (save) {
      save.coins += awarded;
      if (run.score > save.best) {
        isBest = true;
        save.best = run.score;
      }
      best = save.best;
      if (run.mode === 'daily') {
        var prev = save.dailyBest[run.date] || 0;
        if (run.score > prev) save.dailyBest[run.date] = run.score;
      }
      save.hintSeen = true;
    });
    emit('over', {
      score: run.score,
      best: best,
      isBest: isBest,
      coinsRun: awarded,
      totalCoins: window.NLR.storage.load().coins,
      legend: run.legend,
      mode: run.mode,
      mod: run.mod,
      blurb: blurbFor(run.score, isBest),
      date: run.date
    });
    emit('phase', { phase: phase });
  }

  function placeRow(distance) {
    var overshoot = Math.max(0, run.distance - distance);
    var row = rollRow(run.rng, run.mod, distance);
    var i;
    for (i = 0; i < row.obstacles.length; i++) {
      var src = row.obstacles[i];
      run.obstacles.push({
        kind: src.kind,
        lane: src.lane,
        z: SPAWN_Z - overshoot,
        variant: src.variant,
        resolved: false
      });
    }
    for (i = 0; i < row.pickups.length; i++) {
      var pickup = row.pickups[i];
      run.pickups.push({
        kind: pickup.kind,
        lane: pickup.lane,
        z: SPAWN_Z + 2.3 - overshoot,
        got: false
      });
    }
    run.spawnLog.push(row.signature);
    if (run.spawnLog.length > 40) run.spawnLog.shift();
  }

  function milestoneToast() {
    var marks = [300, 800, 1500, 2500, 4000];
    var lines = ['You dey move!', 'No shaking!', 'E dey sweet!', 'You too much!', 'Lagos don see you!'];
    while (run.milestone < marks.length && run.score >= marks[run.milestone]) {
      toast(lines[run.milestone]);
      run.milestone += 1;
    }
  }

  function step(dt) {
    if (phase === 'pause' || phase === 'over') return;
    if (phase !== 'play') {
      if (!run) {
        viewTime += dt;
        return;
      }
      run.time += dt;
      run.scroll += dt * 5.5;
      run.laneT += (1 - run.laneT) * Math.min(1, dt * 2);
      return;
    }

    run.time += dt;
    if (run.shake > 0) run.shake = Math.max(0, run.shake - dt);
    if (run.invuln > 0) run.invuln = Math.max(0, run.invuln - dt);
    if (run.hintT > 0) {
      run.hintT -= dt;
      if (run.hintT <= 0) markHint();
    }

    if (run.queueT > 0) {
      run.queueT -= dt;
      if (run.queued === 'jump' && run.airT < 0 && run.slideT < 0) beginJump();
      else if (run.queued === 'slide' && run.airT < 0) beginSlide();
      if (run.queueT <= 0) run.queued = null;
    }

    if (run.airT >= 0) {
      run.airT += dt / JUMP_DUR;
      if (run.airT >= 1) run.airT = -1;
    }
    if (run.slideT >= 0) {
      run.slideT += dt / SLIDE_DUR;
      if (run.slideT >= 1) run.slideT = -1;
    }

    run.laneT += (run.lane - run.laneT) * Math.min(1, dt * 14);

    if (run.legend.power === 'shield' && !run.shieldOn) {
      run.shieldCd -= dt;
      if (run.shieldCd <= 0) {
        run.shieldOn = true;
        run.shieldCd = 0;
        toast('Shield don ready.');
        window.NLR.audio.play('shield');
      }
    }

    if (run.legend.power === 'charge') {
      if (run.chargeT > 0) {
        run.chargeT -= dt;
        if (run.chargeT <= 0) {
          run.chargeT = 0;
          run.chargeCd = 10.5;
        }
      } else {
        run.chargeCd -= dt;
        if (run.chargeCd <= 0) {
          run.chargeT = 2.8;
          toast('Full speed!');
          window.NLR.audio.play('power');
        }
      }
    }

    var speed = Math.min(MAX_SPEED, BASE_SPEED + run.distance * ACCEL);
    if (run.mod && run.mod.speedMul) speed *= run.mod.speedMul;
    if (run.chargeT > 0) speed *= 1.52;
    run.speed = speed;

    if (run.legend.power === 'magnet') {
      for (var m = 0; m < run.pickups.length; m++) {
        var coin = run.pickups[m];
        if (coin.got || coin.z > 9 || coin.z < 0.2) continue;
        coin.lane += (run.laneT - coin.lane) * Math.min(1, dt * 7);
        if (Math.abs(coin.lane - run.laneT) < 0.35) coin.z -= dt * 3.2;
      }
    }

    var dz = speed * dt;
    var i;
    for (i = 0; i < run.obstacles.length; i++) {
      var ob = run.obstacles[i];
      var prev = ob.z;
      ob.z -= dz;
      if (!ob.resolved && prev >= HIT_Z && ob.z < HIT_Z) {
        ob.resolved = true;
        if (hitsPlayer(ob)) onHit(ob);
      }
    }
    if (phase !== 'play') return;

    for (i = 0; i < run.pickups.length; i++) {
      var pickup = run.pickups[i];
      if (pickup.got) continue;
      var before = pickup.z;
      pickup.z -= dz;
      var close = Math.abs(pickup.lane - run.laneT) < 0.48;
      var magnetGrab = run.legend.power === 'magnet' && pickup.z < 3.2 && Math.abs(pickup.lane - run.laneT) < 0.32;
      if (magnetGrab || (close && before >= HIT_Z && pickup.z < HIT_Z)) {
        pickup.got = true;
        collect(pickup);
      }
    }

    run.obstacles = run.obstacles.filter(function (ob) { return ob.z > -2; });
    run.pickups = run.pickups.filter(function (p) { return !p.got && p.z > -2; });

    for (i = run.floaters.length - 1; i >= 0; i--) {
      run.floaters[i].age += dt;
      if (run.floaters[i].age >= run.floaters[i].life) run.floaters.splice(i, 1);
    }

    run.distance += dz;
    while (run.distance >= run.nextSpawnAt) {
      var spawnAt = run.nextSpawnAt;
      placeRow(spawnAt);
      var gap = nextGap(spawnAt);
      if (run.mode !== 'daily') gap *= 0.9 + run.rng() * 0.2;
      run.nextSpawnAt += gap;
    }

    run.scroll += dz;
    recomputeScore();
    milestoneToast();
    if (!run.bestAnnounced && run.bestAtStart > 0 && run.score > run.bestAtStart) {
      run.bestAnnounced = true;
      toast('New best. You dey lead!');
    }
  }

  var viewTime = 0;

  function resize() {
    if (!canvas) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(1, rect.width);
    var h = Math.max(1, rect.height);
    var bw = Math.round(w * dpr);
    var bh = Math.round(h * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w;
    view.h = h;
  }

  function snapshot() {
    var legend = run ? run.legend : window.NLR.legendById(window.NLR.storage.load().selected);
    var live = phase === 'play' || phase === 'pause' || phase === 'over';
    var moving = phase === 'play';
    return {
      w: view.w,
      h: view.h,
      time: run ? run.time : viewTime,
      scroll: run ? run.scroll : viewTime * 5,
      phase: phase,
      legend: legend,
      laneT: run ? run.laneT : 1,
      lane: run ? run.lane : 1,
      jumpH: moving || phase === 'pause' ? jumpHeight() : 0,
      sliding: (moving || phase === 'pause') && run && run.slideT >= 0 && run.slideT < 1,
      charging: moving && run.chargeT > 0,
      shieldOn: (moving || phase === 'pause') && run && run.shieldOn,
      invuln: moving || phase === 'pause' ? run.invuln : 0,
      speed: moving ? run.speed : 0,
      fog: !!(live && run && run.mod && run.mod.fog),
      shake: moving ? run.shake : 0,
      obstacles: live && run ? run.obstacles : [],
      pickups: live && run ? run.pickups : [],
      floaters: moving && run ? run.floaters : [],
      events: run ? run.events : [],
      hint: moving && run && run.hintT > 0,
      reduceMotion: reduceMotion,
      score: run ? run.score : 0,
      coinsRun: run ? Math.floor(run.coinsRun) : 0,
      power: legend ? legend.power : '',
      shieldCd: run ? run.shieldCd : 0,
      lifeUsed: run ? run.lifeUsed : false,
      chargeT: run ? run.chargeT : 0,
      chargeCd: run ? run.chargeCd : 0
    };
  }

  function frame(ts) {
    raf = window.requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt > 0.034) dt = 0.034;
    if (dt < 0) dt = 0;
    lastDt = dt;
    if (!frozen) step(dt);
    resize();
    if (window.NLR.draw) window.NLR.draw.render(ctx, snapshot(), dt);
    if (hooks.onFrame) hooks.onFrame(snapshot());
  }

  function resolveLegend(id) {
    var save = window.NLR.storage.load();
    var legend = window.NLR.legendById(id) || window.NLR.legendById(save.selected) || window.NLR.legendById('macaulay');
    if (!legend) return window.NLR.LEGENDS[0];
    if (save.unlocked.indexOf(legend.id) === -1 && legend.unlockCost > 0) {
      legend = window.NLR.legendById('macaulay') || window.NLR.LEGENDS[0];
    }
    return legend;
  }

  function start(opts) {
    opts = opts || {};
    var legend = resolveLegend(opts.legendId);
    var mode = opts.mode === 'daily' ? 'daily' : 'endless';
    window.NLR.storage.update(function (save) { save.selected = legend.id; });
    run = freshRun(legend, mode);
    phase = 'play';
    window.NLR.audio.play('click');
    toast('Oya, make we run!');
    emit('start', {
      legend: legend,
      mode: mode,
      mod: run.mod,
      intro: legend.intro
    });
    emit('phase', { phase: phase });
  }

  function pause() {
    if (phase !== 'play') return;
    phase = 'pause';
    window.NLR.audio.stopMusic();
    emit('phase', { phase: phase });
  }

  function resume() {
    if (phase !== 'pause') return;
    phase = 'play';
    if (!window.NLR.audio.isMuted()) window.NLR.audio.startMusic();
    emit('phase', { phase: phase });
  }

  function quit() {
    phase = 'menu';
    var legend = run ? run.legend : resolveLegend();
    run = freshRun(legend, 'endless');
    phase = 'menu';
    run.obstacles = [];
    run.pickups = [];
    if (!window.NLR.audio.isMuted()) window.NLR.audio.startMusic();
    emit('phase', { phase: 'menu' });
  }

  function bootIdle() {
    var legend = resolveLegend();
    run = freshRun(legend, 'endless');
    phase = 'menu';
    run.obstacles = [];
    run.pickups = [];
  }

  function selfCheck() {
    var errors = [];
    for (var i = 0; i < PATTERNS.length; i++) {
      if (!isFair(PATTERNS[i])) errors.push('unfair pattern ' + i);
    }
    var legends = window.NLR.LEGENDS || [];
    if (legends.length < 5) errors.push('expected 5 legends');
    var powers = {};
    legends.forEach(function (legend) {
      powers[legend.power] = true;
      if (window.NLR.POWERS.indexOf(legend.power) === -1) errors.push('bad power ' + legend.id);
      if (window.NLR.draw && window.NLR.draw.known.silhouettes.indexOf(legend.silhouette) === -1) {
        errors.push('bad silhouette ' + legend.id);
      }
      if (window.NLR.draw && window.NLR.draw.known.headwear.indexOf(legend.headwear) === -1) {
        errors.push('bad headwear ' + legend.id);
      }
      if (!legend.intro || legend.intro.length < 8) errors.push('intro ' + legend.id);
    });
    window.NLR.POWERS.forEach(function (power) {
      if (!powers[power]) errors.push('missing power ' + power);
    });
    var free = legends.filter(function (legend) { return legend.unlockCost <= 0; });
    if (!free.length) errors.push('no free legend');
    return { ok: errors.length === 0, errors: errors };
  }

  function init(target, options) {
    canvas = target;
    ctx = canvas.getContext('2d');
    hooks = options || {};
    try {
      reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (err) {
      reduceMotion = false;
    }
    bootIdle();
    resize();
    if (!raf) raf = window.requestAnimationFrame(frame);
    return selfCheck();
  }

  window.NLR = window.NLR || {};
  window.NLR.daily = {
    today: todayKey,
    modFor: modFor,
    mods: MODS,
    preview: previewCourse
  };
  window.NLR.game = {
    init: init,
    start: start,
    pause: pause,
    resume: resume,
    quit: quit,
    input: input,
    getPhase: function () { return phase; },
    selfCheck: selfCheck,
    debug: {
      freeze: function (value) { frozen = !!value; },
      tick: function (dt) {
        step(dt);
        resize();
        if (window.NLR.draw) window.NLR.draw.render(ctx, snapshot(), dt);
        if (hooks.onFrame) hooks.onFrame(snapshot());
      },
      state: function () { return run; },
      set: function (partial) {
        if (!run) return;
        Object.keys(partial).forEach(function (key) { run[key] = partial[key]; });
      },
      spawnObstacle: function (kind, lane, z) {
        run.obstacles.push({ kind: kind, lane: lane, z: z, variant: lane, resolved: false });
      },
      spawnPickup: function (kind, lane, z) {
        run.pickups.push({ kind: kind, lane: lane, z: z, got: false });
      },
      phase: function () { return phase; }
    }
  };
})();
