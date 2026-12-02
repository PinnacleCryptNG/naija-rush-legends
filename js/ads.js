/* Billboard creatives. Empty image fields use the built-in placeholder. */
(function () {
  'use strict';

  var slots = [];
  var stats = { impressions: {}, taps: {}, totalImpressions: 0, totalTaps: 0 };

  function load() {
    return fetch('ads/ads.json').then(function (res) { return res.json(); }).then(function (data) {
      slots = (data && data.slots) || [];
    }).catch(function () {
      slots = [];
    });
  }

  function lagosDay() {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Lagos',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date());
    } catch (err) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function live() {
    var day = lagosDay();
    var list = [];
    for (var i = 0; i < slots.length; i++) {
      var slot = slots[i];
      if (slot.startDate && day < slot.startDate) continue;
      if (slot.endDate && day > slot.endDate) continue;
      list.push(slot);
    }
    return list;
  }

  function pick(format) {
    var list = live().filter(function (slot) { return !format || slot.format === format; });
    if (!list.length) return null;
    var total = 0;
    var i;
    for (i = 0; i < list.length; i++) total += slotWeight(list[i]);
    var roll = Math.random() * total;
    for (i = 0; i < list.length; i++) {
      roll -= slotWeight(list[i]);
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  function slotWeight(slot) {
    return slot.weight > 0 ? slot.weight : 1;
  }

  function impression(id) {
    var key = id || 'placeholder';
    stats.impressions[key] = (stats.impressions[key] || 0) + 1;
    stats.totalImpressions += 1;
  }

  function tap(ad) {
    var key = (ad && ad.id) || 'placeholder';
    stats.taps[key] = (stats.taps[key] || 0) + 1;
    stats.totalTaps += 1;
    if (ad && ad.link) window.open(ad.link, '_blank', 'noopener');
  }

  /* Send the local counters to an analytics endpoint later.
     Call NLR.ads.flush() to read them, or NLR.ads.flush('https://example.com/ads') to POST. */
  function flush(endpoint) {
    var body = JSON.stringify(stats);
    if (!endpoint) return Promise.resolve(JSON.parse(body));
    return fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: body
    });
  }

  function all() {
    return slots;
  }

  window.NLR = window.NLR || {};
  window.NLR.ads = {
    stats: stats,
    load: load,
    pick: pick,
    all: all,
    impression: impression,
    tap: tap,
    flush: flush
  };
})();
