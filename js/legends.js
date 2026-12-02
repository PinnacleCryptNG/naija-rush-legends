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
 *   silhouette    suit, wrapper, buba, tunic, gown (older names still draw)
 *   headwear      whitehair, fila, crown, gele, turban, or opobo-cap
 *   fact          one respectful sentence for the game-over card
 *   ultName, ultDesc   the special move
 *   costume       suit, wrapper, ankara, warrior, or royal (3D stand-in)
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
      fact: 'Herbert Macaulay founded the Nigerian National Democratic Party in 1923, edited the Lagos Daily News, and is widely called the father of Nigerian nationalism.',
      ultName: 'Press Wave Dash',
      ultDesc: 'Surges ahead on a wave of headlines and clears the lane.',
      power: 'shield',
      powerName: 'National Shield',
      powerDesc: 'Absorbs one hit, then rebuilds.',
      unlockCost: 0,
      silhouette: 'suit',
      headwear: 'whitehair',
      glasses: true,
      prop: 'none',
      costume: 'suit',
      palette: {
        robe: '#e7e1d1',
        trim: '#b91c1c',
        accent: '#f8fafc',
        skin: '#8d5a3c',
        trouser: '#d9d3c5',
        jewel: '#6b3e26',
        gele: '#f8fafc'
      }
    },
    {
      id: 'moremi',
      name: 'Queen Moremi',
      title: 'Queen of Ile-Ife',
      years: 'Ile-Ife oral tradition',
      intro: 'Queen Moremi stands again. Courage gives you one more chance.',
      fact: 'Queen Moremi of Ile-Ife is remembered for a courageous plan that helped her city. She is honoured at the Edi festival, and a tall statue of her stands in Ile-Ife.',
      ultName: 'Sacred Edi Flame',
      ultDesc: 'An invincible aura that turns nearby obstacles into cowries.',
      power: 'extralife',
      powerName: "Moremi's Resolve",
      powerDesc: 'Get up once after a hit.',
      unlockCost: 300,
      unlockRule: '300 cowries or 650m in one run',
      milestone: { type: 'distance', target: 650 },
      silhouette: 'wrapper',
      headwear: 'crown',
      glasses: false,
      prop: 'beads',
      costume: 'wrapper',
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
      fact: 'Funmilayo Ransome-Kuti led the Abeokuta Women\'s Union against unfair taxation. She was a teacher, a women\'s rights leader, and the mother of Fela Kuti.',
      ultName: 'Pioneer Roadster',
      ultDesc: 'A turbo cruise. She was the first Nigerian woman to drive a car.',
      power: 'magnet',
      powerName: 'The Gathering',
      powerDesc: 'Cowries and jollof pull into your lane.',
      unlockCost: 1100,
      unlockRule: '1,100 cowries or 1,400m in one run',
      milestone: { type: 'distance', target: 1400 },
      silhouette: 'buba',
      headwear: 'gele',
      glasses: false,
      prop: 'none',
      costume: 'ankara',
      palette: {
        robe: '#0f766e',
        trim: '#ffd026',
        accent: '#115e59',
        skin: '#8c5a3c',
        trouser: '#0f766e',
        jewel: '#ffd026',
        gele: '#ffd026'
      }
    },
    {
      id: 'amina',
      name: 'Queen Amina',
      title: 'Warrior queen of Zazzau',
      years: 'Zazzau, 16th century',
      intro: 'Queen Amina takes the charge. For a breath, the road cannot hold her.',
      fact: 'Queen Amina of Zazzau was a Hausa warrior queen, remembered for military leadership and for extending her city\'s walls.',
      ultName: 'Zazzau War Charge',
      ultDesc: 'An armoured charge that smashes straight through the traffic.',
      power: 'charge',
      powerName: 'The Charge',
      powerDesc: 'A burst of speed that shrugs off hits.',
      unlockCost: 650,
      unlockRule: '650 cowries or 3 Heritage Missions',
      milestone: { type: 'missions', target: 3 },
      silhouette: 'tunic',
      headwear: 'turban',
      glasses: false,
      prop: 'spear',
      costume: 'warrior',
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
      fact: 'Jaja of Opobo founded Opobo, built a palm-oil trading house that rivalled European firms, and defended the Niger Delta\'s trade.',
      ultName: 'Opobo Gold Vortex',
      ultDesc: 'A trade-wind vortex pulls every cowrie in at triple value.',
      power: 'double',
      powerName: "Merchant's Ledger",
      powerDesc: 'Score and naira count double.',
      unlockCost: 1800,
      unlockRule: '1,800 cowries or 6 Heritage Missions',
      milestone: { type: 'missions', target: 6 },
      silhouette: 'gown',
      headwear: 'opobo-cap',
      glasses: false,
      prop: 'beads',
      costume: 'royal',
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
