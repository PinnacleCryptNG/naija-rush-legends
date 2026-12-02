/* Local save. Coins, best scores, unlocks, and mute live on this device only. */
(function () {
  'use strict';

  var KEY = 'nlr-save-v1';

  function blank() {
    return {
      v: 1,
      coins: 0,
      best: 0,
      dailyBest: {},
      unlocked: ['macaulay'],
      selected: 'macaulay',
      mute: false,
      hintSeen: false,
      activeMissions: [0, 1, 2],
      missionCursor: 3,
      totalMissions: 0,
      bestDistance: 0,
      heritage: 0,
      rides: 3,
      headstarts: 1,
      upgrades: { jetpack: 1, magnet: 1, sneakers: 1, double: 1 }
    };
  }

  function normalize(data) {
    var legends = (window.NLR && window.NLR.LEGENDS) || [];
    var known = {};
    for (var i = 0; i < legends.length; i++) known[legends[i].id] = legends[i];

    if (!Array.isArray(data.unlocked)) data.unlocked = [];
    data.unlocked = data.unlocked.filter(function (id) { return !!known[id]; });

    legends.forEach(function (legend) {
      if (legend.unlockCost <= 0 && data.unlocked.indexOf(legend.id) === -1) {
        data.unlocked.push(legend.id);
      }
    });

    if (!data.unlocked.length) data.unlocked.push('macaulay');
    if (data.unlocked.indexOf(data.selected) === -1) data.selected = data.unlocked[0];

    if (!data.dailyBest || typeof data.dailyBest !== 'object') data.dailyBest = {};
    var days = Object.keys(data.dailyBest);
    if (days.length > 21) {
      days.sort();
      days.slice(0, days.length - 21).forEach(function (day) {
        delete data.dailyBest[day];
      });
    }

    data.coins = Math.max(0, Math.floor(Number(data.coins) || 0));
    data.best = Math.max(0, Math.floor(Number(data.best) || 0));
    data.mute = !!data.mute;
    data.hintSeen = !!data.hintSeen;
    if (!Array.isArray(data.activeMissions) || data.activeMissions.length !== 3) {
      data.activeMissions = [0, 1, 2];
      data.missionCursor = 3;
    }
    data.missionCursor = Math.max(3, Math.floor(Number(data.missionCursor) || 3));
    data.totalMissions = Math.max(0, Math.floor(Number(data.totalMissions) || 0));
    data.bestDistance = Math.max(0, Number(data.bestDistance) || 0);
    data.heritage = Math.max(0, Math.floor(Number(data.heritage) || 0));
    data.rides = Math.max(0, Math.floor(Number(data.rides) || 0));
    data.headstarts = Math.max(0, Math.floor(Number(data.headstarts) || 0));
    var baseUp = { jetpack: 1, magnet: 1, sneakers: 1, double: 1 };
    data.upgrades = Object.assign(baseUp, data.upgrades || {});
    data.v = 1;
    return data;
  }

  function load() {
    var data = blank();
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          data.coins = parsed.coins;
          data.best = parsed.best;
          data.dailyBest = parsed.dailyBest || {};
          data.unlocked = parsed.unlocked;
          data.selected = parsed.selected;
          data.mute = parsed.mute;
          data.hintSeen = parsed.hintSeen;
          data.activeMissions = parsed.activeMissions;
          data.missionCursor = parsed.missionCursor;
          data.totalMissions = parsed.totalMissions;
          data.bestDistance = parsed.bestDistance;
          data.heritage = parsed.heritage;
          data.rides = parsed.rides == null ? 3 : parsed.rides;
          data.headstarts = parsed.headstarts == null ? 1 : parsed.headstarts;
          data.upgrades = parsed.upgrades;
        }
      }
    } catch (err) {
      data = blank();
    }
    return normalize(data);
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(normalize(data)));
      return true;
    } catch (err) {
      return false;
    }
  }

  function update(fn) {
    var data = load();
    fn(data);
    save(data);
    return data;
  }

  window.NLR = window.NLR || {};
  window.NLR.storage = {
    key: KEY,
    load: load,
    save: save,
    update: update
  };
})();
