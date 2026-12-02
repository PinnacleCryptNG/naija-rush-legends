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
      hintSeen: false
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
