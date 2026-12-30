/* Three-lane Lagos runner.
 * World z grows toward the horizon. The player stands at HIT_Z.
 * An obstacle is judged the moment it crosses that line.
 * Powers: shield, extralife, magnet, charge, double.
 */
(function () {
  'use strict';

  var HIT_Z = 1.15;
  var SPAWN_Z = 16.8;
  var BASE_SPEED = 24;
  var ACCEL = 0.018;
  var MAX_SPEED = 56;
  var JUMP_DUR = 0.64;
  var SLIDE_DUR = 0.56;
  var MISSION_TEMPLATES = [
    { type: 'coins', target: 35, reward: 120, label: 'Collect 35 cowries in one run' },
    { type: 'jumps', target: 8, reward: 100, label: 'Jump 8 times in one run' },
    { type: 'slides', target: 5, reward: 110, label: 'Slide under 5 obstacles' },
    { type: 'distance', target: 450, reward: 150, label: 'Run 450m in a single run' },
    { type: 'roofs', target: 2, reward: 160, label: 'Land on 2 danfo roofs' },
    { type: 'ride', target: 1, reward: 130, label: 'Use a Power Okada' },
    { type: 'ult', target: 1, reward: 180, label: 'Unleash a Legend Ultimate' },
    { type: 'coins', target: 75, reward: 220, label: 'Collect 75 cowries in one run' },
    { type: 'distance', target: 900, reward: 260, label: 'Reach 900m' }
  ];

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
    [O(0, 'generator'), O(1, 'generator'), O(2, 'generator')],
    [O(0, 'keke')], [O(1, 'keke')], [O(2, 'keke')],
    [O(0, 'cone')], [O(1, 'cone')], [O(2, 'barrier')],
    [O(0, 'barrier'), O(2, 'cone')],
    [O(1, 'keke'), O(2, 'pothole')],
    [O(0, 'ramp')], [O(2, 'ramp')],
    [O(0, 'keke'), O(1, 'keke'), O(2, 'keke')],
    [O(1, 'ramp'), O(0, 'cone')],
    [O(0, 'danfo'), O(2, 'keke')]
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
    var hasRamp = false;
    for (var i = 0; i < pattern.length; i++) {
      if (pattern[i].kind === 'danfo') hasDanfo = true;
      if (pattern[i].kind === 'bridge') hasBridge = true;
      if (pattern[i].kind === 'ramp') hasRamp = true;
    }
    if (distance < 220) return pattern.length === 1 && !hasDanfo && !hasBridge && !hasRamp;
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
    var speed = Math.min(MAX_SPEED, BASE_SPEED + distance * ACCEL);
    return Math.max(12, speed * 0.92);
  }

  function spawnAhead() {
    var speed = run && run.speed ? run.speed : BASE_SPEED;
    return HIT_Z + Math.max(26, speed * 1.2);
  }

  function rollRow(rng, mod, distance) {
    var pattern = pickPattern(rng, mod, distance);
    var obstacles = [];
    var pickups = [];
    var occupied = {};
    var signature = [];
    var i;
    var POWER_PICKS = ['pshield', 'pmagnet', 'pspring', 'pglider', 'pdouble'];
    for (i = 0; i < pattern.length; i++) {
      var src = pattern[i];
      var kind = src.kind;
      if (kind === 'danfo' && rng() < 0.42) kind = 'ramp';
      occupied[src.lane] = true;
      signature.push(kind + ':' + src.lane);
      obstacles.push({
        kind: kind,
        lane: src.lane,
        variant: src.lane + i
      });
    }
    var jollofChance = mod && mod.jollof ? 0.45 : 0.11;
    for (var lane = 0; lane < 3; lane++) {
      if (occupied[lane]) continue;
      var roll = rng();
      if (roll < jollofChance) pickups.push({ kind: 'jollof', lane: lane });
      else if (roll < jollofChance + 0.08) pickups.push({ kind: POWER_PICKS[Math.floor(rng() * POWER_PICKS.length)], lane: lane });
      else if (roll < jollofChance + 0.5) {
        /* Cowries come in lines to chase, the way runners lay out their coins. */
        var trail = rng() < 0.4 ? 1 : (rng() < 0.6 ? 3 : 4);
        for (var c = 0; c < trail; c++) pickups.push({ kind: 'naira', lane: lane, back: c * 2 });
      }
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
      milestone: 0,
      countdown: 0,
      jumpCount: 0,
      roofCount: 0,
      ultT: 0,
      ultMeter: 0,
      gliderT: 0,
      gliderCd: 0,
      magnetT: 0,
      springT: 0,
      doubleT: 0,
      rideT: 0,
      rideUsed: 0,
      ultUsed: 0,
      slideClears: 0,
      headstartDist: 0,
      up: {
        jetpack: (save.upgrades && save.upgrades.jetpack) || 1,
        magnet: (save.upgrades && save.upgrades.magnet) || 1,
        sneakers: (save.upgrades && save.upgrades.sneakers) || 1,
        double: (save.upgrades && save.upgrades.double) || 1
      },
      riding: null,
      banked: false,
      revived: false,
      heritage: save.heritage ? 1 : 0,
      headstart: 0
    };
  }

  function emit(type, data) {
    if (hooks.onEvent) hooks.onEvent(type, data || {});
  }

  function toast(text) {
    emit('toast', { text: text });
  }

  function rankFor(best) {
    var n = best || 0;
    if (n >= 2500) return 'Lagos Legend';
    if (n >= 1200) return 'Bridge Runner';
    if (n >= 500) return 'Market Captain';
    if (n >= 150) return 'Danfo Rider';
    return 'Street Rookie';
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
    run.jumpCount += 1;
    window.NLR.audio.play('jump');
  }

  function beginSlide() {
    run.airT = -1;
    run.slideT = 0;
    run.queued = null;
    window.NLR.audio.play('slide');
  }

  function input(action) {
    if ((phase !== 'play' && phase !== 'count') || !run) return false;
    if (action === 'ult') return triggerUlt();
    if (action === 'ride') return triggerRide();
    if (action === 'glider') return triggerGlider();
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
    if (!run) return 1;
    var mult = run.legend.power === 'double' ? 2 : 1;
    if (run.doubleT > 0) mult += 1;
    if (run.heritage) mult += run.heritage;
    if (run.up && run.up.double > 1) mult += (run.up.double - 1) * 0.5;
    return mult;
  }

  function triggerUlt() {
    if (phase !== 'play' || !run || run.ultT > 0 || run.ultMeter < 1) return false;
    run.ultT = 6;
    run.ultMeter = 0;
    run.ultUsed = 1;
    toast(run.legend.ultName || 'Ultimate!');
    window.NLR.audio.play('power');
    return true;
  }

  function triggerGlider() {
    if (phase !== 'play' || !run || run.gliderT > 0 || run.gliderCd > 0) return false;
    var level = (run.up && run.up.jetpack) || 1;
    run.gliderT = 3 + level * 1.1;
    run.gliderCd = 16;
    toast('Eyo sky-glider!');
    window.NLR.audio.play('power');
    return true;
  }

  function triggerRide() {
    if (phase !== 'play' || !run || run.rideT > 0) return false;
    var used = false;
    window.NLR.storage.update(function (save) {
      if (save.rides > 0) {
        save.rides -= 1;
        used = true;
      }
    });
    if (!used) return false;
    run.rideT = 18;
    run.rideUsed = 1;
    toast('Power okada!');
    window.NLR.audio.play('power');
    return true;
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
    if (run.riding || run.ultT > 0 || run.rideT > 0) return false;
    if (ob.kind === 'bridge') {
      if (sliding) run.slideClears = (run.slideClears || 0) + 1;
      return !sliding;
    }
    if (ob.kind === 'danfo' || ob.kind === 'ramp') return true;
    if (ob.kind === 'pothole' || ob.kind === 'cone') return height < 0.22;
    if (ob.kind === 'generator' || ob.kind === 'barrier') return height < 0.4;
    if (ob.kind === 'okada') return height < 0.5;
    if (ob.kind === 'keke') return height < 0.58;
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
    if (run.invuln > 0 || run.chargeT > 0 || run.ultT > 0 || run.rideT > 0 || run.gliderT > 0 || run.riding) return;
    if (run.headstartDist && run.distance < run.headstartDist) return;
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

  function noteCowries(gained) {
    if (gained > 0) run.ultMeter = Math.min(1, (run.ultMeter || 0) + 0.045 * gained);
  }

  function powerBurst(pickup) {
    burst('power', pickup.lane, pickup.z);
    run.events[run.events.length - 1].kind = pickup.kind;
  }

  function collect(pickup) {
    if (pickup.kind === 'pshield') {
      powerBurst(pickup);
      run.shieldOn = true;
      toast('Shield!');
      window.NLR.audio.play('shield');
      return;
    }
    if (pickup.kind === 'pmagnet') {
      powerBurst(pickup);
      run.magnetT = 8;
      toast('Magnet!');
      window.NLR.audio.play('power');
      return;
    }
    if (pickup.kind === 'pspring') {
      powerBurst(pickup);
      run.springT = 8;
      toast('Spring sandals!');
      window.NLR.audio.play('power');
      return;
    }
    if (pickup.kind === 'pglider') {
      powerBurst(pickup);
      run.gliderT = Math.max(run.gliderT, 5);
      toast('Sky-glider!');
      window.NLR.audio.play('power');
      return;
    }
    if (pickup.kind === 'pdouble') {
      powerBurst(pickup);
      run.doubleT = 8;
      toast('2x!');
      window.NLR.audio.play('power');
      return;
    }
    var mult = scoreMult();
    var coinMul = run.mod && run.mod.coinMul ? run.mod.coinMul : 1;
    if (run.ultT > 0 && run.legend.id === 'jaja') coinMul *= 3;
    var gained = 0;
    if (pickup.kind === 'jollof') {
      gained = 4 * mult * coinMul;
      run.bonus += 40 * mult;
      run.coinsRun += gained;
      window.NLR.audio.play('jollof');
      toast('Jollof don land!');
      floater('+jollof', run.laneT);
      burst('jollof', pickup.lane, pickup.z);
    } else {
      gained = 1 * mult * coinMul;
      run.bonus += 10 * mult;
      run.coinsRun += gained;
      window.NLR.audio.play('coin');
      floater('+' + Math.round(gained), run.laneT);
      burst('coin', pickup.lane, pickup.z);
    }
    noteCowries(gained);
    recomputeScore();
  }

  function grantUnlocks(save) {
    var bestDistance = save.bestDistance || 0;
    var legends = window.NLR.LEGENDS || [];
    for (var i = 0; i < legends.length; i++) {
      var legend = legends[i];
      if (save.unlocked.indexOf(legend.id) !== -1) continue;
      var milestone = legend.milestone;
      if (!milestone) continue;
      var met = milestone.type === 'distance'
        ? bestDistance >= milestone.target
        : (save.totalMissions || 0) >= milestone.target;
      if (met) save.unlocked.push(legend.id);
    }
  }

  function syncMissions(save) {
    if (!Array.isArray(save.activeMissions) || save.activeMissions.length !== 3) {
      save.activeMissions = [0, 1, 2];
      save.missionCursor = 3;
    }
    var templates = MISSION_TEMPLATES;
    var stats = {
      coins: run.coinsRun || 0,
      jumps: run.jumpCount || 0,
      slides: run.slideClears || 0,
      distance: run.distance || 0,
      roofs: run.roofCount || 0,
      ride: run.rideUsed || 0,
      ult: run.ultUsed || 0
    };
    var finished = [];
    for (var i = 0; i < 3; i++) {
      var mission = templates[save.activeMissions[i] % templates.length];
      if (stats[mission.type] >= mission.target) {
        save.coins += mission.reward;
        save.totalMissions = (save.totalMissions || 0) + 1;
        finished.push(mission.label);
        save.activeMissions[i] = save.missionCursor % templates.length;
        save.missionCursor += 1;
      }
    }
    var sets = Math.floor((save.totalMissions || 0) / 3);
    if (sets > (save.heritage || 0)) {
      save.heritage = sets;
      run.heritageJust = true;
      run.heritage = sets;
    }
    if (run.distance > (save.bestDistance || 0)) save.bestDistance = run.distance;
    grantUnlocks(save);
    run.missionsFinished = finished;
  }

  function bankRunCoins() {
    if (!run || run.banked) return 0;
    recomputeScore();
    var awarded = Math.floor(run.coinsRun || 0);
    run.banked = true;
    window.NLR.storage.update(function (save) {
      save.coins += awarded;
      if (run.score > save.best) save.best = run.score;
      if (run.mode === 'daily' && run.date) {
        var prev = save.dailyBest[run.date] || 0;
        if (run.score > prev) save.dailyBest[run.date] = run.score;
      }
      syncMissions(save);
      save.hintSeen = true;
    });
    return awarded;
  }

  function die() {
    if (phase !== 'play' || !run) return;
    phase = 'over';
    run.shake = reduceMotion ? 0 : 0.4;
    window.NLR.audio.play('over');
    window.NLR.audio.play('hit');
    var prevBest = window.NLR.storage.load().best || 0;
    var isBest = run.score > prevBest;
    var awarded = bankRunCoins();
    var save = window.NLR.storage.load();
    emit('over', {
      score: run.score,
      best: save.best,
      isBest: isBest,
      coinsRun: awarded,
      totalCoins: save.coins,
      legend: run.legend,
      mode: run.mode,
      mod: run.mod,
      blurb: blurbFor(run.score, isBest),
      date: run.date,
      fact: run.legend.fact || '',
      heritageJust: !!run.heritageJust,
      canRevive: !run.revived && save.coins >= 40
    });
    emit('phase', { phase: phase });
  }

  function revive() {
    if (!run || phase !== 'over' || run.revived) return false;
    var ok = false;
    window.NLR.storage.update(function (save) {
      if (save.coins < 40) return;
      save.coins -= 40;
      ok = true;
    });
    if (!ok) return false;
    run.revived = true;
    run.banked = false;
    run.coinsRun = 0;
    run.invuln = 1.8;
    run.airT = -1;
    run.slideT = -1;
    run.riding = null;
    for (var i = 0; i < run.obstacles.length; i++) {
      if (run.obstacles[i].z < HIT_Z + 3.2) run.obstacles[i].z = -8;
    }
    phase = 'play';
    toast('You don rise!');
    emit('phase', { phase: 'play' });
    return true;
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
        z: spawnAhead() - overshoot,
        variant: src.variant,
        resolved: false,
        span: src.kind === 'ramp' ? 20 : (src.kind === 'danfo' ? 3.4 : 0)
      });
    }
    for (i = 0; i < row.pickups.length; i++) {
      var pickup = row.pickups[i];
      run.pickups.push({
        kind: pickup.kind,
        lane: pickup.lane,
        z: spawnAhead() + 2.3 + (pickup.back || 0) - overshoot,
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
    if (phase === 'count') {
      if (!run) return;
      run.time += dt;
      run.scroll += dt * 6;
      run.countdown -= dt;
      run.laneT += (run.lane - run.laneT) * Math.min(1, dt * 14);
      if (run.countdown <= 0) {
        phase = 'play';
        run.countdown = 0;
        if (run.headstartDist) toast('Headstart: first 350m is protected.');
        emit('phase', { phase: 'play' });
      }
      return;
    }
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

    if (run.ultT > 0) run.ultT = Math.max(0, run.ultT - dt);
    if (run.rideT > 0) run.rideT = Math.max(0, run.rideT - dt);
    if (run.gliderT > 0) run.gliderT = Math.max(0, run.gliderT - dt);
    else if (run.gliderCd > 0) run.gliderCd = Math.max(0, run.gliderCd - dt);
    if (run.magnetT > 0) run.magnetT = Math.max(0, run.magnetT - dt);
    if (run.springT > 0) run.springT = Math.max(0, run.springT - dt);
    if (run.doubleT > 0) run.doubleT = Math.max(0, run.doubleT - dt);
    if (run.riding && (run.riding.z < -(run.riding.span || 8) || run.obstacles.indexOf(run.riding) === -1)) {
      run.riding = null;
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
    if (run.ultT > 0) speed *= 1.32;
    if (run.rideT > 0) speed *= 1.18;
    if (run.gliderT > 0) speed *= 1.12;
    run.speed = speed;

    var magnetLevel = (run.up && run.up.magnet) || 1;
    var magnetOn = run.legend.power === 'magnet' || magnetLevel > 1 || run.magnetT > 0 || (run.ultT > 0 && run.legend.id === 'jaja');
    var magnetReach = Math.max(16, run.speed * 0.5);
    if (magnetOn) {
      for (var m = 0; m < run.pickups.length; m++) {
        var coin = run.pickups[m];
        if (coin.got || coin.z > magnetReach || coin.z < 0.2) continue;
        coin.lane += (run.laneT - coin.lane) * Math.min(1, dt * (5 + magnetLevel));
        if (Math.abs(coin.lane - run.laneT) < 0.35) coin.z -= dt * 3.2;
      }
    }

    var dz = speed * dt;
    var i;
    for (i = 0; i < run.obstacles.length; i++) {
      var ob = run.obstacles[i];
      var prev = ob.z;
      ob.z -= dz;
      if (run.ultT > 0 && ob.z < 8 && ob.z > -1 && !ob.resolved) {
        var smashAll = run.legend.id === 'amina';
        var smashLane = run.legend.id === 'macaulay' || run.legend.id === 'moremi';
        if (smashAll || (smashLane && Math.abs(run.laneT - ob.lane) < 0.55)) {
          if (run.legend.id === 'moremi') {
            run.bonus += 8 * scoreMult();
            run.coinsRun += 2;
          }
          ob.z = -6;
          ob.resolved = true;
        }
      }
      if (!ob.resolved && prev >= HIT_Z && ob.z < HIT_Z) {
        ob.resolved = true;
        var roofNeed = 0.5 - (((run.up && run.up.sneakers) || 1) - 1) * 0.06 - (run.springT > 0 ? 0.12 : 0);
        if (ob.kind === 'ramp' && jumpHeight() > Math.max(0.2, roofNeed) && !run.riding) {
          run.riding = ob;
          run.roofCount += 1;
          toast('Danfo roof!');
          window.NLR.audio.play('power');
        } else if (hitsPlayer(ob)) onHit(ob);
      }
    }
    if (phase !== 'play') return;

    for (i = 0; i < run.pickups.length; i++) {
      var pickup = run.pickups[i];
      if (pickup.got) continue;
      var before = pickup.z;
      pickup.z -= dz;
      var close = Math.abs(pickup.lane - run.laneT) < 0.48;
      var magnetGrab = magnetOn && pickup.z < 3.2 && Math.abs(pickup.lane - run.laneT) < 0.32;
      if (magnetGrab || (close && before >= HIT_Z && pickup.z < HIT_Z)) {
        pickup.got = true;
        collect(pickup);
      }
    }

    run.obstacles = run.obstacles.filter(function (ob) {
      return ob.z > (ob.span ? -ob.span - 1 : -2);
    });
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
    var live = phase === 'play' || phase === 'pause' || phase === 'over' || phase === 'count';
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
      countdown: run ? run.countdown : 0,
      ultT: run ? run.ultT : 0,
      ultMeter: run ? run.ultMeter : 0,
      gliderT: run ? run.gliderT : 0,
      magnetT: run ? run.magnetT : 0,
      springT: run ? run.springT : 0,
      doubleT: run ? run.doubleT : 0,
      gliderCd: run ? run.gliderCd : 0,
      rideT: run ? run.rideT : 0,
      biome: Math.floor((run ? run.distance : 0) / 500) % 4,
      jumpCount: run ? run.jumpCount : 0,
      roofCount: run ? run.roofCount : 0,
      slideClears: run ? (run.slideClears || 0) : 0,
      riding: !!(run && run.riding),
      mult: (run && run.legend && run.legend.power === 'double' ? 2 : 1) + (run && run.heritage ? 1 : 0),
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

  function present() {
    var snap = snapshot();
    if (window.NLR.scene) window.NLR.scene.render(snap, lastDt);
    if (hooks.onFrame) hooks.onFrame(snap);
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
    view.w = window.innerWidth || view.w;
    view.h = window.innerHeight || view.h;
    present();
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
    var hs = 0;
    window.NLR.storage.update(function (save) {
      save.selected = legend.id;
      if (save.headstarts > 0) {
        save.headstarts -= 1;
        hs = 350;
      }
    });
    run = freshRun(legend, mode);
    run.headstartDist = hs;
    run.countdown = 3.2;
    phase = 'count';
    window.NLR.audio.play('click');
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
    var live = phase === 'play' || phase === 'pause' || phase === 'count';
    if (live) bankRunCoins();
    var legend = run ? run.legend : resolveLegend();
    run = freshRun(legend, 'endless');
    phase = 'menu';
    run.obstacles = [];
    run.pickups = [];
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
    hooks = options || {};
    if (window.NLR.scene) window.NLR.scene.init(target);
    try {
      reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (err) {
      reduceMotion = false;
    }
    bootIdle();
    if (!raf) raf = window.requestAnimationFrame(frame);
    return selfCheck();
  }

  window.NLR = window.NLR || {};
  function buy(item) {
    var ok = false;
    window.NLR.storage.update(function (save) {
      if (item === 'ride') {
        if (save.coins < 80) return;
        save.coins -= 80;
        save.rides += 1;
        ok = true;
      } else if (item === 'headstart') {
        if (save.coins < 150) return;
        save.coins -= 150;
        save.headstarts += 1;
        ok = true;
      } else if (save.upgrades && save.upgrades[item]) {
        var level = save.upgrades[item];
        if (level >= 5) return;
        var cost = level * 150;
        if (save.coins < cost) return;
        save.coins -= cost;
        save.upgrades[item] = level + 1;
        ok = true;
      }
    });
    return ok;
  }

  function unlockLegend(id) {
    var legend = window.NLR.legendById(id);
    if (!legend) return false;
    var ok = false;
    window.NLR.storage.update(function (save) {
      grantUnlocks(save);
      if (save.unlocked.indexOf(id) === -1) {
        if (save.coins < legend.unlockCost) return;
        save.coins -= legend.unlockCost;
        save.unlocked.push(id);
      }
      save.selected = id;
      ok = true;
    });
    return ok;
  }

  window.NLR.MISSIONS = MISSION_TEMPLATES;
  window.NLR.daily = {
    today: todayKey,
    modFor: modFor,
    mods: MODS,
    preview: previewCourse
  };
  var api = {
    init: init,
    start: start,
    pause: pause,
    resume: resume,
    quit: quit,
    revive: revive,
    buy: buy,
    unlockLegend: unlockLegend,
    input: input,
    rank: rankFor,
    getPhase: function () { return phase; },
    selfCheck: selfCheck
  };
  if (/[?&]debug=1(?:&|$)/.test(window.location.search)) {
    api.debug = {
      freeze: function (value) { frozen = !!value; },
      tick: function (dt) {
        lastDt = dt;
        step(dt);
        present();
      },
      state: function () { return run; },
      set: function (partial) {
        if (!run) return;
        Object.keys(partial).forEach(function (key) { run[key] = partial[key]; });
      },
      spawnObstacle: function (kind, lane, z) {
        run.obstacles.push({
          kind: kind,
          lane: lane,
          z: z,
          variant: lane,
          resolved: false,
          span: kind === 'ramp' ? 20 : (kind === 'danfo' ? 3.4 : 0)
        });
      },
      spawnPickup: function (kind, lane, z) {
        run.pickups.push({ kind: kind, lane: lane, z: z, got: false });
      },
      phase: function () { return phase; }
    };
  }
  window.NLR.game = api;
})();
