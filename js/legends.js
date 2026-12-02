/* Naija Legends Rush — roster
 *
 * Add a legend by pushing an object onto NLR.LEGENDS.
 * Required fields:
 *   id            unique string used in the save file
 *   name          display name (also used on the share card)
 *   title         short honour, shown on the select card
 *   years         date line; use a period if exact years are uncertain
 *   intro         one respectful sentence, shown when a run starts
 *   power         one of: shield, extralife, magnet, charge, double
 *   powerName     short power label
 *   powerDesc     one line under the power name
 *   unlockCost    naira coins collected across runs; 0 means free
 *   silhouette    agbada, wrapper, buba, tunic, or gown
 *   headwear      fila, crown, gele, turban, or opobo-cap
 *   glasses       optional boolean
 *   prop          none, spear, or beads
 *   palette       robe, trim, accent, skin, trouser, jewel hex colours
 *
 * Reusing a silhouette and headwear needs no other code.
 * A new silhouette or headwear needs a branch in js/draw.js.
 * Keep every portrait original, stylized, and respectful.
 */
(function () {
  'use strict';

  var LEGENDS = [
    {
      id: 'macaulay',
      name: 'Herbert Macaulay',
      title: 'Father of Nigerian nationalism',
      years: '1864–1946',
      intro: 'Herbert Macaulay sets the pace. One blow will not end the journey.',
      power: 'shield',
      powerName: 'National Shield',
      powerDesc: 'Absorbs one hit, then rebuilds.',
      unlockCost: 0,
      silhouette: 'agbada',
      headwear: 'fila',
      glasses: true,
      prop: 'none',
      palette: {
        robe: '#0e8a58',
        trim: '#ffd026',
        accent: '#063526',
        skin: '#8d5a3c',
        trouser: '#123024',
        jewel: '#ffd026'
      }
    },
    {
      id: 'moremi',
      name: 'Queen Moremi',
      title: 'Queen of Ile-Ife',
      years: 'Ile-Ife oral tradition',
      intro: 'Queen Moremi stands again. Courage gives you one more chance.',
      power: 'extralife',
      powerName: "Moremi's Resolve",
      powerDesc: 'Get up once after a hit.',
      unlockCost: 40,
      silhouette: 'wrapper',
      headwear: 'crown',
      glasses: false,
      prop: 'beads',
      palette: {
        robe: '#ff5a36',
        trim: '#ffd026',
        accent: '#7f1d1d',
        skin: '#a86b45',
        trouser: '#7f1d1d',
        jewel: '#ffd026'
      }
    },
    {
      id: 'funmilayo',
      name: 'Funmilayo Ransome-Kuti',
      title: "Leader of the Abeokuta Women's Union",
      years: '1900–1978',
      intro: 'Funmilayo Ransome-Kuti calls everything you have earned toward you.',
      power: 'magnet',
      powerName: 'The Gathering',
      powerDesc: 'Naira and jollof pull into your lane.',
      unlockCost: 90,
      silhouette: 'buba',
      headwear: 'gele',
      glasses: true,
      prop: 'none',
      palette: {
        robe: '#1e3a8a',
        trim: '#ffd026',
        accent: '#f8fafc',
        skin: '#8c5a3c',
        trouser: '#1e3a8a',
        jewel: '#ff5a36'
      }
    },
    {
      id: 'amina',
      name: 'Queen Amina',
      title: 'Warrior queen of Zazzau',
      years: 'Zazzau, 16th century',
      intro: 'Queen Amina takes the charge. For a breath, the road cannot hold her.',
      power: 'charge',
      powerName: 'The Charge',
      powerDesc: 'A burst of speed that shrugs off hits.',
      unlockCost: 160,
      silhouette: 'tunic',
      headwear: 'turban',
      glasses: false,
      prop: 'spear',
      palette: {
        robe: '#0f766e',
        trim: '#ffd026',
        accent: '#115e59',
        skin: '#7a4e32',
        trouser: '#134e4a',
        jewel: '#ffd026'
      }
    },
    {
      id: 'jaja',
      name: 'Jaja of Opobo',
      title: 'Merchant prince of Opobo',
      years: 'c. 1821–1891',
      intro: 'Jaja of Opobo keeps the ledger. Every gain is counted twice.',
      power: 'double',
      powerName: "Merchant's Ledger",
      powerDesc: 'Score and naira count double.',
      unlockCost: 260,
      silhouette: 'gown',
      headwear: 'opobo-cap',
      glasses: false,
      prop: 'beads',
      palette: {
        robe: '#172554',
        trim: '#ffd026',
        accent: '#0b1322',
        skin: '#6b422c',
        trouser: '#172554',
        jewel: '#ff5a36'
      }
    }
  ];

  var POWERS = ['shield', 'extralife', 'magnet', 'charge', 'double'];

  function byId(id) {
    for (var i = 0; i < LEGENDS.length; i++) {
      if (LEGENDS[i].id === id) return LEGENDS[i];
    }
    return null;
  }

  window.NLR = window.NLR || {};
  window.NLR.LEGENDS = LEGENDS;
  window.NLR.POWERS = POWERS;
  window.NLR.legendById = byId;
})();
