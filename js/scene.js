/* 2.5D Lagos street. Original painted sprites, cached once. Not photographs. */
(function () {
  'use strict';

  var canvas = null;
  var ctx = null;
  var dpr = 1;
  var viewW = 1;
  var viewH = 1;
  var cx = 0;
  var horizon = 0;
  var ground = 0;
  var roadHalf = 0;
  var presentation = { screen: 'menu', legendId: 'macaulay' };
  var sprites = {};
  var adsReady = false;
  var adImages = {};
  var boards = [];
  var scenery = [];
  var pool = [];
  var order = [];
  var slotCount = 0;
  var LOOP = 96;
  var K = 0.108;

  var BIOMES = [
    { name: 'Lagos Golden Hour', sky: ['#3d6d8c', '#f0b56a', '#f6d7a2'], road: 'rgba(255,176,80,0.07)', night: false },
    { name: 'Abeokuta Olumo Rock', sky: ['#5d6b52', '#d7c4a2', '#efe2c8'], road: 'rgba(180,160,120,0.06)', night: false },
    { name: 'Zazzau Harmattan', sky: ['#c9c3b4', '#f3ecdc', '#f7f1e6'], road: 'rgba(255,248,230,0.12)', night: false },
    { name: 'Lagos Neon Night', sky: ['#05070e', '#0c1830', '#16304f'], road: 'rgba(2,6,16,0.74)', night: true }
  ];

  for (var si = 0; si < 96; si++) {
    pool.push({ z: 0, lane: 0, kind: '', id: '', ref: null });
    order.push(0);
  }

  function rr(c, x, y, w, h, r) {
    var rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function fillRR(c, x, y, w, h, r, color) {
    c.fillStyle = color;
    rr(c, x, y, w, h, r);
    c.fill();
  }

  function sheet(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function lodOf(src) {
    var c = sheet(Math.max(28, (src.width / 3) | 0), Math.max(28, (src.height / 3) | 0));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  function store(id, c) {
    sprites[id] = c;
    sprites[id + ':far'] = lodOf(c);
  }

  function shade(c, x, y, w, h) {
    var g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0.34)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  }

  function limb(c, x, y, len, thick, rot, color, shoe) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    var g = c.createLinearGradient(-thick, 0, thick, len);
    g.addColorStop(0, 'rgba(255,255,255,0.28)');
    g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(0,0,0,0.25)');
    c.fillStyle = color;
    rr(c, -thick / 2, 0, thick, len, thick * 0.45);
    c.fill();
    c.fillStyle = g;
    rr(c, -thick / 2, 0, thick, len, thick * 0.45);
    c.fill();
    if (shoe) {
      c.fillStyle = shoe;
      rr(c, -thick * 0.65, len - 6, thick * 1.7, thick * 0.72, 5);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.fillRect(-thick * 0.4, len - 4, thick * 0.7, 3);
    }
    c.restore();
  }

  function paintAsphalt() {
    var c = sheet(128, 256);
    var g = c.getContext('2d');
    g.fillStyle = '#6d7470';
    g.fillRect(0, 0, 128, 256);
    var i;
    for (i = 0; i < 700; i++) {
      var n = Math.sin(i * 12.9898) * 43758.5453;
      var f = n - Math.floor(n);
      var n2 = Math.sin(i * 78.233) * 22578.1459;
      var f2 = n2 - Math.floor(n2);
      g.fillStyle = f > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
      g.fillRect((f * 128) | 0, (f2 * 256) | 0, 2, 2);
    }
    g.strokeStyle = 'rgba(40,36,32,0.45)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(20, 10);
    g.bezierCurveTo(40, 40, 18, 80, 36, 120);
    g.bezierCurveTo(50, 160, 22, 190, 30, 240);
    g.stroke();
    g.beginPath();
    g.moveTo(90, 30);
    g.bezierCurveTo(70, 70, 100, 110, 84, 180);
    g.stroke();
    store('asphalt', c);
  }

  function paintSky(biome, index) {
    var c = sheet(8, 256);
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, biome.sky[0]);
    grad.addColorStop(0.55, biome.sky[1]);
    grad.addColorStop(1, biome.sky[2]);
    g.fillStyle = grad;
    g.fillRect(0, 0, 8, 256);
    if (!biome.night) {
      g.fillStyle = 'rgba(255,244,214,0.95)';
      g.beginPath();
      g.arc(5, 168, 3, 0, Math.PI * 2);
      g.fill();
    }
    sprites['sky' + index] = c;
  }

  function paintShadow() {
    var c = sheet(128, 48);
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(64, 24, 4, 64, 24, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 48);
    sprites.shadow = c;
  }

  function paintGlow(id, color) {
    var c = sheet(64, 64);
    var g = c.getContext('2d');
    var grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    sprites[id] = c;
  }

  function paintPlaceholder(wide) {
    var w = wide ? 512 : 384;
    var h = wide ? 128 : 256;
    var c = sheet(w, h);
    var g = c.getContext('2d');
    g.fillStyle = '#0b3d2a';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffd026';
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffd026';
    g.font = '700 ' + (wide ? 42 : 36) + 'px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('YOUR BRAND HERE', w / 2, h / 2);
    sprites[wide ? 'banner' : 'board'] = c;
  }

  function paintBuilding(variant, night) {
    var c = sheet(180, 260);
    var g = c.getContext('2d');
    var walls = ['#c47b5a', '#7f96a8', '#efe6d4', '#5f7d68', '#e2c98a'];
    g.fillStyle = walls[variant % 5];
    g.fillRect(8, 20, 164, 230);
    shade(g, 8, 20, 164, 230);
    g.fillStyle = night ? '#f6e27a' : '#243044';
    var r;
    var col;
    for (r = 0; r < 4; r++) {
      for (col = 0; col < 3; col++) {
        g.fillRect(28 + col * 46, 40 + r * 36, 28, 22);
        if (night) {
          g.fillStyle = 'rgba(255,220,120,0.35)';
          g.fillRect(24 + col * 46, 36 + r * 36, 36, 30);
          g.fillStyle = '#f6e27a';
        }
      }
    }
    g.fillStyle = ['#b42318', '#0f766e', '#1d4ed8', '#b45309', '#7c2d12'][variant % 5];
    g.fillRect(8, 176, 164, 74);
    g.fillStyle = '#f8fafc';
    g.font = '700 18px sans-serif';
    g.textAlign = 'center';
    var names = ['MAMA PUT', 'SUYA SPOT', 'TAILOR', 'PHARMACY', 'ANKARA'];
    g.fillText(names[variant % 5], 90, 210);
    g.fillStyle = 'rgba(255,255,255,0.15)';
    g.fillRect(20, 188, 140, 8);
    g.fillStyle = '#6b5a48';
    g.fillRect(70, 220, 40, 30);
    store((night ? 'bn' : 'bd') + variant, c);
  }

  function paintPalm() {
    var c = sheet(120, 180);
    var g = c.getContext('2d');
    g.fillStyle = '#6b4a2e';
    g.fillRect(54, 70, 12, 100);
    g.fillStyle = '#166534';
    var i;
    for (i = 0; i < 6; i++) {
      g.save();
      g.translate(60, 74);
      g.rotate((i / 6) * Math.PI - 0.4);
      g.beginPath();
      g.ellipse(28, 0, 34, 8, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    store('palm', c);
  }

  function paintPerson() {
    var c = sheet(48, 90);
    var g = c.getContext('2d');
    g.fillStyle = '#1f2937';
    rr(g, 16, 28, 16, 36, 6);
    g.fill();
    g.fillStyle = '#8d5a3c';
    g.beginPath();
    g.arc(24, 18, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f5c400';
    g.fillRect(14, 64, 8, 16);
    g.fillRect(26, 64, 8, 16);
    store('person', c);
  }

  function paintDanfo(ramp) {
    var c = sheet(280, 300);
    var g = c.getContext('2d');
    var body = g.createLinearGradient(30, 36, 250, 240);
    body.addColorStop(0, '#ffe56a');
    body.addColorStop(0.5, '#f5c400');
    body.addColorStop(1, '#c99700');
    g.fillStyle = body;
    rr(g, 28, 36, 224, 196, 14);
    g.fill();
    g.fillStyle = '#111827';
    g.fillRect(28, 118, 224, 22);
    g.fillStyle = '#16324a';
    rr(g, 48, 52, 184, 52, 6);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.fillRect(58, 60, 150, 10);
    g.strokeStyle = '#1f2937';
    g.lineWidth = 3;
    g.strokeRect(118, 58, 2, 40);
    g.fillStyle = '#7f1d1d';
    g.beginPath();
    g.arc(58, 168, 9, 0, Math.PI * 2);
    g.arc(222, 168, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fecaca';
    g.beginPath();
    g.arc(55, 165, 3, 0, Math.PI * 2);
    g.arc(219, 165, 3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#374151';
    rr(g, 36, 214, 208, 18, 3);
    g.fill();
    g.fillStyle = '#f8fafc';
    rr(g, 96, 186, 88, 26, 3);
    g.fill();
    g.fillStyle = '#111827';
    g.font = '700 14px sans-serif';
    g.textAlign = 'center';
    g.fillText('LAG 482', 140, 204);
    g.fillStyle = 'rgba(120,50,20,0.5)';
    g.beginPath();
    g.ellipse(78, 150, 12, 7, 0.3, 0, Math.PI * 2);
    g.ellipse(190, 96, 9, 5, -0.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111827';
    rr(g, 24, 228, 30, 52, 6);
    g.fill();
    rr(g, 226, 228, 30, 52, 6);
    g.fill();
    g.fillStyle = '#d1d5db';
    g.beginPath();
    g.arc(39, 258, 9, 0, Math.PI * 2);
    g.arc(241, 258, 9, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#1f2937';
    g.strokeRect(70, 18, 140, 12);
    if (ramp) {
      g.fillStyle = '#1f2937';
      g.beginPath();
      g.moveTo(70, 248);
      g.lineTo(210, 248);
      g.lineTo(190, 150);
      g.lineTo(90, 160);
      g.closePath();
      g.fill();
    }
    store(ramp ? 'ramp' : 'danfo', c);
  }

  function paintDanfoSide() {
    var c = sheet(360, 180);
    var g = c.getContext('2d');
    var body = g.createLinearGradient(10, 20, 10, 140);
    body.addColorStop(0, '#ffe56a');
    body.addColorStop(1, '#d4a000');
    g.fillStyle = body;
    rr(g, 16, 28, 328, 100, 12);
    g.fill();
    g.fillStyle = '#111827';
    g.fillRect(16, 70, 328, 16);
    g.fillStyle = '#16324a';
    var i;
    for (i = 0; i < 4; i++) rr(g, 40 + i * 74, 38, 58, 26, 4), g.fill();
    g.fillStyle = '#111827';
    g.font = '700 18px sans-serif';
    g.textAlign = 'center';
    g.fillText('DANFO', 180, 112);
    g.fillStyle = '#111827';
    rr(g, 48, 120, 32, 40, 6);
    g.fill();
    rr(g, 270, 120, 32, 40, 6);
    g.fill();
    store('danfo-side', c);
  }

  function paintRoof() {
    var c = sheet(280, 120);
    var g = c.getContext('2d');
    g.fillStyle = '#e0b000';
    g.beginPath();
    g.moveTo(40, 100);
    g.lineTo(240, 100);
    g.lineTo(210, 18);
    g.lineTo(70, 18);
    g.closePath();
    g.fill();
    g.fillStyle = '#111827';
    g.fillRect(55, 28, 170, 8);
    g.strokeStyle = '#1f2937';
    g.lineWidth = 3;
    g.strokeRect(80, 40, 120, 28);
    g.beginPath();
    g.moveTo(100, 40);
    g.lineTo(100, 68);
    g.moveTo(140, 40);
    g.lineTo(140, 68);
    g.moveTo(180, 40);
    g.lineTo(180, 68);
    g.stroke();
    g.fillStyle = 'rgba(120,50,20,0.55)';
    g.beginPath();
    g.ellipse(96, 78, 16, 6, 0.2, 0, Math.PI * 2);
    g.fill();
    store('roof', c);
  }

  function paintKeke() {
    var c = sheet(280, 240);
    var g = c.getContext('2d');
    g.fillStyle = '#111827';
    rr(g, 36, 168, 26, 46, 8);
    g.fill();
    rr(g, 150, 168, 26, 46, 8);
    g.fill();
    rr(g, 210, 150, 24, 42, 8);
    g.fill();
    g.fillStyle = '#d1d5db';
    g.beginPath();
    g.arc(49, 192, 8, 0, Math.PI * 2);
    g.arc(163, 192, 8, 0, Math.PI * 2);
    g.arc(222, 172, 8, 0, Math.PI * 2);
    g.fill();
    var body = g.createLinearGradient(30, 70, 180, 180);
    body.addColorStop(0, '#ffe56a');
    body.addColorStop(1, '#e0ac00');
    g.fillStyle = body;
    rr(g, 30, 96, 160, 78, 12);
    g.fill();
    g.fillStyle = '#15803d';
    g.beginPath();
    g.ellipse(110, 96, 78, 28, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = '#166534';
    g.fillRect(40, 78, 140, 12);
    g.fillStyle = '#dbeafe';
    rr(g, 48, 108, 70, 36, 6);
    g.fill();
    g.strokeStyle = '#111827';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(188, 120);
    g.lineTo(230, 108);
    g.moveTo(214, 102);
    g.lineTo(246, 102);
    g.stroke();
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(236, 128, 7, 0, Math.PI * 2);
    g.fill();
    store('keke', c);
  }

  function paintOkada() {
    var c = sheet(200, 240);
    var g = c.getContext('2d');
    g.strokeStyle = '#111827';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(58, 176, 32, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(142, 176, 32, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#9ca3af';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(58, 176, 14, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(142, 176, 14, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#1f2937';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(58, 176);
    g.lineTo(100, 120);
    g.lineTo(142, 176);
    g.moveTo(100, 120);
    g.lineTo(150, 100);
    g.stroke();
    g.fillStyle = '#f5c400';
    rr(g, 78, 108, 48, 28, 8);
    g.fill();
    g.fillStyle = '#8d5a3c';
    rr(g, 86, 62, 36, 48, 10);
    g.fill();
    shade(g, 86, 62, 36, 48);
    g.fillStyle = '#111827';
    g.beginPath();
    g.arc(104, 48, 16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f8fafc';
    g.beginPath();
    g.arc(156, 96, 5, 0, Math.PI * 2);
    g.fill();
    store('okada', c);
  }

  function paintSmalls() {
    var gen = sheet(140, 120);
    var g = gen.getContext('2d');
    g.fillStyle = '#3f4d46';
    rr(g, 16, 36, 108, 70, 6);
    g.fill();
    shade(g, 16, 36, 108, 70);
    g.fillStyle = '#ff5a36';
    g.fillRect(86, 16, 22, 24);
    g.fillStyle = '#111827';
    g.fillRect(28, 52, 40, 28);
    store('generator', gen);

    var bar = sheet(180, 80);
    g = bar.getContext('2d');
    var i;
    for (i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#111827' : '#f5c400';
      g.fillRect(8 + i * 20, 28, 20, 28);
    }
    store('barrier', bar);

    var cone = sheet(80, 110);
    g = cone.getContext('2d');
    g.fillStyle = '#f97316';
    g.beginPath();
    g.moveTo(40, 8);
    g.lineTo(64, 96);
    g.lineTo(16, 96);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff';
    g.fillRect(24, 48, 32, 8);
    store('cone', cone);

    var hole = sheet(140, 70);
    g = hole.getContext('2d');
    g.fillStyle = '#1c1917';
    g.beginPath();
    g.ellipse(70, 36, 58, 22, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#57534e';
    g.lineWidth = 4;
    g.stroke();
    store('pothole', hole);

    var sign = sheet(280, 90);
    g = sign.getContext('2d');
    g.fillStyle = '#e5e7eb';
    rr(g, 8, 16, 264, 58, 6);
    g.fill();
    g.fillStyle = '#111827';
    g.font = '700 22px sans-serif';
    g.textAlign = 'center';
    g.fillText('THIRD MAINLAND', 140, 52);
    store('bridge', sign);
  }

  function paintPickup(id, ring, draw) {
    var c = sheet(160, 160);
    var g = c.getContext('2d');
    g.strokeStyle = ring;
    g.lineWidth = 5;
    g.beginPath();
    g.arc(80, 80, 68, 0, Math.PI * 2);
    g.stroke();
    draw(g);
    store(id, c);
  }

  function paintPickups() {
    paintPickup('naira', 'rgba(255,208,38,0.7)', function (g) {
      g.fillStyle = '#92400e';
      g.beginPath();
      g.arc(80, 86, 46, 0, Math.PI * 2);
      g.fill();
      var grad = g.createRadialGradient(64, 62, 4, 80, 78, 40);
      grad.addColorStop(0, '#fff7cc');
      grad.addColorStop(0.55, '#f5c400');
      grad.addColorStop(1, '#b45309');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(80, 76, 40, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#fde68a';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(80, 76, 32, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#7c2d12';
      g.font = '700 36px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('₦', 80, 80);
    });
    paintPickup('jollof', 'rgba(234,88,12,0.65)', function (g) {
      g.fillStyle = '#9a3412';
      g.beginPath();
      g.ellipse(80, 96, 48, 22, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ea580c';
      g.beginPath();
      g.ellipse(80, 84, 44, 20, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#fde68a';
      var i;
      for (i = 0; i < 8; i++) g.fillRect(58 + (i % 4) * 12, 76 + ((i / 4) | 0) * 8, 6, 4);
    });
    paintPickup('pmagnet', 'rgba(220,38,38,0.6)', function (g) {
      g.strokeStyle = '#dc2626';
      g.lineWidth = 16;
      g.beginPath();
      g.arc(80, 78, 36, Math.PI * 0.15, Math.PI * 0.85, true);
      g.stroke();
      g.strokeStyle = '#e5e7eb';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(80, 78, 36, Math.PI * 0.12, Math.PI * 0.28, false);
      g.stroke();
      g.beginPath();
      g.arc(80, 78, 36, Math.PI * 0.72, Math.PI * 0.88, false);
      g.stroke();
    });
    paintPickup('pshield', 'rgba(34,197,94,0.7)', function (g) {
      g.fillStyle = '#15803d';
      g.beginPath();
      g.moveTo(80, 28);
      g.lineTo(124, 48);
      g.lineTo(116, 96);
      g.quadraticCurveTo(80, 128, 44, 96);
      g.lineTo(36, 48);
      g.closePath();
      g.fill();
      g.fillStyle = '#86efac';
      g.beginPath();
      g.moveTo(80, 42);
      g.lineTo(108, 56);
      g.lineTo(102, 90);
      g.quadraticCurveTo(80, 110, 58, 90);
      g.lineTo(52, 56);
      g.closePath();
      g.fill();
    });
    paintPickup('pdouble', 'rgba(255,208,38,0.7)', function (g) {
      var grad = g.createRadialGradient(64, 64, 4, 80, 80, 48);
      grad.addColorStop(0, '#fff7cc');
      grad.addColorStop(1, '#d4a017');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(80, 80, 46, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1c1917';
      g.font = '700 42px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('2×', 80, 84);
    });
    paintPickup('pspring', 'rgba(249,115,22,0.65)', function (g) {
      g.fillStyle = '#c2410c';
      rr(g, 28, 78, 40, 22, 8);
      g.fill();
      rr(g, 92, 78, 40, 22, 8);
      g.fill();
      g.strokeStyle = '#fdba74';
      g.lineWidth = 3;
      var i;
      for (i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(48, 70 - i * 8, 10, Math.PI, 0);
        g.stroke();
        g.beginPath();
        g.arc(112, 70 - i * 8, 10, Math.PI, 0);
        g.stroke();
      }
    });
    paintPickup('pglider', 'rgba(56,189,248,0.7)', function (g) {
      g.fillStyle = '#38bdf8';
      g.beginPath();
      g.moveTo(80, 28);
      g.lineTo(140, 80);
      g.lineTo(80, 132);
      g.lineTo(20, 80);
      g.closePath();
      g.fill();
      g.strokeStyle = '#ffd026';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(80, 28);
      g.lineTo(80, 132);
      g.moveTo(20, 80);
      g.lineTo(140, 80);
      g.stroke();
    });
    var wings = sheet(220, 80);
    var w = wings.getContext('2d');
    w.fillStyle = '#7dd3fc';
    w.beginPath();
    w.moveTo(110, 40);
    w.lineTo(8, 18);
    w.lineTo(20, 48);
    w.closePath();
    w.fill();
    w.beginPath();
    w.moveTo(110, 40);
    w.lineTo(212, 18);
    w.lineTo(200, 48);
    w.closePath();
    w.fill();
    store('wings', wings);
  }

  function cloth(c, x, y, w, h, base) {
    var g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, 'rgba(255,255,255,0.4)');
    g.addColorStop(0.3, base);
    g.addColorStop(1, 'rgba(0,0,0,0.28)');
    c.fillStyle = base;
    c.beginPath();
    c.moveTo(x + w * 0.12, y);
    c.quadraticCurveTo(x + w * 0.5, y - 6, x + w * 0.88, y);
    c.lineTo(x + w, y + h * 0.22);
    c.lineTo(x + w * 0.8, y + h);
    c.lineTo(x + w * 0.2, y + h);
    c.lineTo(x, y + h * 0.22);
    c.closePath();
    c.fill();
    c.fillStyle = g;
    c.fill();
  }

  function ankara(c, x, y, w, h) {
    c.save();
    rr(c, x, y, w, h, 12);
    c.clip();
    c.fillStyle = '#0f766e';
    c.fillRect(x, y, w, h);
    var row;
    var col;
    for (row = 0; row < 6; row++) {
      for (col = 0; col < 4; col++) {
        c.fillStyle = (row + col) % 2 ? '#1d4ed8' : '#34d399';
        c.beginPath();
        c.ellipse(x + 16 + col * 28, y + 16 + row * 28, 8, 12, 0.6, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
    c.strokeStyle = 'rgba(255,208,38,0.8)';
    c.lineWidth = 3;
    rr(c, x, y, w, h, 12);
    c.stroke();
  }

  function headBack(c, legend, x, y) {
    c.fillStyle = legend.palette.skin;
    c.beginPath();
    c.ellipse(x, y, 28, 32, 0, 0, Math.PI * 2);
    c.fill();
    shade(c, x - 28, y - 32, 56, 64);
    var id = legend.id;
    if (id === 'macaulay') {
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.ellipse(x, y - 22, 26, 14, 0, Math.PI, 0, true);
      c.fill();
      c.fillRect(x - 8, y - 30, 16, 10);
    } else if (id === 'moremi') {
      c.fillStyle = '#ffd026';
      c.beginPath();
      c.moveTo(x - 26, y - 10);
      c.lineTo(x, y - 58);
      c.lineTo(x + 26, y - 10);
      c.closePath();
      c.fill();
      c.fillStyle = '#b42318';
      var b;
      for (b = 0; b < 5; b++) {
        c.beginPath();
        c.arc(x - 16 + b * 8, y - 8, 3, 0, Math.PI * 2);
        c.fill();
      }
    } else if (id === 'funmilayo') {
      c.fillStyle = '#ffd026';
      c.beginPath();
      c.ellipse(x, y - 18, 34, 22, 0, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.arc(x, y + 8, 4, 0, Math.PI * 2);
      c.fill();
    } else if (id === 'amina') {
      c.fillStyle = '#ffd026';
      rr(c, x - 30, y - 36, 60, 22, 6);
      c.fill();
      c.fillStyle = '#1e3a8a';
      c.fillRect(x - 26, y - 30, 52, 10);
    } else {
      c.fillStyle = '#7f1d1d';
      rr(c, x - 26, y - 40, 52, 24, 8);
      c.fill();
      c.fillStyle = '#ffd026';
      c.fillRect(x - 26, y - 22, 52, 5);
    }
  }

  function faceFront(c, legend, x, y) {
    var skin = legend.palette.skin;
    c.fillStyle = skin;
    c.beginPath();
    c.ellipse(x, y, 30, 34, 0, 0, Math.PI * 2);
    c.fill();
    var g = c.createLinearGradient(x - 30, y - 20, x + 30, y + 30);
    g.addColorStop(0, 'rgba(255,255,255,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0.18)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, 30, 34, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1c120c';
    c.beginPath();
    c.ellipse(x - 10, y - 2, 4, 5, 0, 0, Math.PI * 2);
    c.ellipse(x + 10, y - 2, 4, 5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.7)';
    c.fillRect(x - 12, y - 4, 3, 2);
    c.fillRect(x + 8, y - 4, 3, 2);
    c.strokeStyle = 'rgba(90,40,30,0.7)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y + 12, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    if (legend.id === 'macaulay') {
      c.fillStyle = '#f8fafc';
      c.beginPath();
      c.ellipse(x, y - 30, 28, 12, 0, Math.PI, 0, true);
      c.fill();
      c.beginPath();
      c.ellipse(x - 12, y + 10, 9, 4, 0.2, 0, Math.PI * 2);
      c.ellipse(x + 12, y + 10, 9, 4, -0.2, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#1f2937';
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x - 10, y - 2, 9, 6, 0, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(x + 10, y - 2, 9, 6, 0, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(x - 1, y - 2);
      c.lineTo(x + 1, y - 2);
      c.stroke();
    } else if (legend.id === 'moremi') {
      c.fillStyle = '#ffd026';
      c.beginPath();
      c.moveTo(x - 28, y - 16);
      c.lineTo(x, y - 64);
      c.lineTo(x + 28, y - 16);
      c.closePath();
      c.fill();
      c.fillStyle = '#b42318';
      var b;
      for (b = 0; b < 4; b++) c.beginPath(), c.arc(x - 18 + b * 12, y + 18, 4, 0, Math.PI * 2), c.fill();
    } else if (legend.id === 'funmilayo') {
      c.fillStyle = '#ffd026';
      c.beginPath();
      c.ellipse(x, y - 28, 36, 18, 0, 0, Math.PI * 2);
      c.fill();
      rr(c, x - 34, y - 20, 68, 16, 6);
      c.fill();
      c.fillStyle = '#f8fafc';
      for (b = 0; b < 5; b++) c.beginPath(), c.arc(x - 16 + b * 8, y + 20, 3, 0, Math.PI * 2), c.fill();
    } else if (legend.id === 'amina') {
      c.fillStyle = '#1e3a8a';
      rr(c, x - 32, y - 46, 64, 28, 8);
      c.fill();
      c.fillStyle = '#ffd026';
      c.fillRect(x - 32, y - 24, 64, 5);
    } else {
      c.fillStyle = '#7f1d1d';
      rr(c, x - 28, y - 48, 56, 26, 8);
      c.fill();
      c.fillStyle = '#ffd026';
      c.fillRect(x - 28, y - 28, 56, 5);
      for (b = 0; b < 4; b++) c.beginPath(), c.arc(x - 12 + b * 8, y + 22, 3, 0, Math.PI * 2), c.fill();
    }
  }

  function strokeLimb(c, x1, y1, x2, y2, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }

  function plantLeg(c, hipX, hipY, lift, color, shoe) {
    var kneeX = hipX + lift * 16;
    var kneeY = hipY + 62 - lift * 28;
    strokeLimb(c, hipX, hipY, kneeX, kneeY, 16, color);
    var footX = hipX - lift * 8;
    var footY = lift < 0.12 ? 408 : kneeY + 58 * (1 - lift * 0.55);
    if (footY > 408) footY = 408;
    strokeLimb(c, kneeX, kneeY, footX, footY, 14, color);
    c.fillStyle = shoe;
    rr(c, footX - 14, footY - 5, 28, 12, 4);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)';
    c.fillRect(footX - 8, footY - 3, 10, 3);
  }

  function paintLegend(legend, view, frame) {
    var c = sheet(260, 420);
    var g = c.getContext('2d');
    var pal = legend.palette;
    var shoe = legend.id === 'macaulay' ? '#6b3e26' : '#1c1917';
    var clothColor = legend.id === 'amina' ? '#1e3a8a' : pal.robe;
    var trouser = pal.trouser || clothColor;
    var cycles = [
      { l: 0, r: 0.92, al: 0.85, ar: -0.85, lean: 0.08 },
      { l: 0.28, r: 0.42, al: 0.25, ar: -0.25, lean: 0.03 },
      { l: 0.92, r: 0, al: -0.85, ar: 0.85, lean: -0.08 },
      { l: 0.42, r: 0.28, al: -0.25, ar: 0.25, lean: -0.03 }
    ];
    var pose = frame === 'jump'
      ? { l: 0.95, r: 0.95, al: -0.2, ar: -0.2, lean: 0 }
      : frame === 'slide'
        ? null
        : (cycles[frame] || cycles[0]);
    if (view === 'back' && frame === 'slide') {
      g.fillStyle = trouser;
      strokeLimb(g, 70, 300, 40, 360, 14, trouser);
      strokeLimb(g, 110, 310, 90, 390, 14, trouser);
      g.fillStyle = shoe;
      rr(g, 24, 352, 28, 12, 4);
      g.fill();
      rr(g, 74, 384, 28, 12, 4);
      g.fill();
      if (legend.id === 'funmilayo') ankara(g, 120, 250, 110, 70);
      else cloth(g, 120, 250, 110, 70, clothColor);
      strokeLimb(g, 130, 270, 100, 300, 12, pal.skin);
      strokeLimb(g, 210, 270, 230, 310, 12, pal.skin);
      headBack(g, legend, 200, 230);
      return c;
    }
    if (view === 'back') {
      g.save();
      if (frame === 'jump') g.translate(0, 96);
      g.translate(130, 230);
      g.rotate(pose.lean);
      g.translate(-130, -230);
      plantLeg(g, 108, 248, pose.l, trouser, shoe);
      plantLeg(g, 152, 248, pose.r, trouser, shoe);
      if (legend.id === 'funmilayo') ankara(g, 78, 150, 104, 110);
      else {
        cloth(g, 78, 150, 104, 110, clothColor);
        if (legend.id === 'macaulay') {
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(126, 158, 6, 90);
          g.fillStyle = pal.trim;
          g.fillRect(118, 146, 24, 10);
        } else if (legend.id === 'moremi' || legend.id === 'jaja') {
          g.fillStyle = pal.trim;
          g.fillRect(78, 186, 104, 8);
        } else if (legend.id === 'amina') {
          g.strokeStyle = '#ffd026';
          g.lineWidth = 3;
          g.strokeRect(86, 164, 88, 80);
        }
      }
      var armY = frame === 'jump' ? 40 : 78;
      strokeLimb(g, 78, 168, 78 + pose.al * 18, 168 + armY, 12, pal.skin);
      strokeLimb(g, 182, 168, 182 + pose.ar * 18, 168 + armY, 12, pal.skin);
      headBack(g, legend, 130, 118);
      g.restore();
      return c;
    }
    plantLeg(g, 104, 250, 0.08, trouser, shoe);
    plantLeg(g, 156, 250, 0.08, trouser, shoe);
    if (legend.id === 'funmilayo') ankara(g, 74, 150, 112, 112);
    else {
      cloth(g, 74, 150, 112, 112, clothColor);
      g.fillStyle = pal.trim;
      if (legend.id === 'macaulay') {
        g.beginPath();
        g.moveTo(112, 160);
        g.lineTo(130, 214);
        g.lineTo(148, 160);
        g.fill();
        g.fillStyle = '#b91c1c';
        g.beginPath();
        g.moveTo(118, 166);
        g.lineTo(130, 186);
        g.lineTo(142, 166);
        g.fill();
      } else g.fillRect(82, 188, 96, 8);
    }
    strokeLimb(g, 74, 168, 58, 250, 12, pal.skin);
    strokeLimb(g, 186, 168, 202, 250, 12, pal.skin);
    faceFront(g, legend, 130, 112);
    return c;
  }

  function bakeLegends() {
    var legends = window.NLR.LEGENDS || [];
    var i;
    var f;
    for (i = 0; i < legends.length; i++) {
      for (f = 0; f < 4; f++) store(legends[i].id + ':back:' + f, paintLegend(legends[i], 'back', f));
      store(legends[i].id + ':back:jump', paintLegend(legends[i], 'back', 'jump'));
      store(legends[i].id + ':back:slide', paintLegend(legends[i], 'back', 'slide'));
      store(legends[i].id + ':front', paintLegend(legends[i], 'front', 0));
    }
  }

  function bakeAll() {
    paintAsphalt();
    paintShadow();
    paintGlow('glow', 'rgba(255,220,120,0.9)');
    paintGlow('tail', 'rgba(255,60,40,0.85)');
    paintGlow('lamp', 'rgba(255,214,120,0.9)');
    paintPlaceholder(false);
    paintPlaceholder(true);
    var b;
    for (b = 0; b < BIOMES.length; b++) paintSky(BIOMES[b], b);
    for (b = 0; b < 5; b++) {
      paintBuilding(b, false);
      paintBuilding(b, true);
    }
    paintPalm();
    paintPerson();
    paintDanfo(false);
    paintDanfo(true);
    paintDanfoSide();
    paintRoof();
    paintKeke();
    paintOkada();
    paintSmalls();
    paintPickups();
    bakeLegends();
  }

  function scaleAt(z) {
    return 1 / (1 + z * K);
  }

  function xAt(z, lane) {
    return cx + (lane - 1) * roadHalf * 0.58 * scaleAt(z);
  }

  function yAt(z) {
    return horizon + (ground - horizon) * scaleAt(z);
  }

  function pushSlot(z, lane, kind, id, ref) {
    if (slotCount >= pool.length) return;
    var s = pool[slotCount++];
    s.z = z;
    s.lane = lane;
    s.kind = kind;
    s.id = id;
    s.ref = ref;
  }

  function sortSlots() {
    var n = slotCount;
    var a;
    var b;
    for (a = 0; a < n; a++) order[a] = a;
    for (a = 1; a < n; a++) {
      var key = order[a];
      var z = pool[key].z;
      b = a - 1;
      while (b >= 0 && pool[order[b]].z < z) {
        order[b + 1] = order[b];
        b--;
      }
      order[b + 1] = key;
    }
  }

  function blit(id, x, foot, height, far) {
    var img = sprites[far && sprites[id + ':far'] ? id + ':far' : id];
    if (!img) return 0;
    var ih = height;
    var iw = height * (img.width / img.height);
    ctx.drawImage(img, x - iw / 2, foot - ih, iw, ih);
    return iw;
  }

  function groundShadow(x, foot, w, lift) {
    var sw = Math.max(8, w * (0.85 - lift * 0.3));
    ctx.globalAlpha = 0.72;
    ctx.drawImage(sprites.shadow, x - sw / 2 + sw * 0.16, foot - sw * 0.05, sw, sw * 0.2);
    ctx.globalAlpha = 1;
  }

  function drawRoad(scroll, biome) {
    var tint = biome && biome.road;
    var night = biome && biome.night;
    ctx.fillStyle = '#c4b8a4';
    ctx.fillRect(0, horizon, viewW, ground - horizon + 4);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - roadHalf, ground);
    ctx.lineTo(cx + roadHalf, ground);
    ctx.lineTo(cx + roadHalf * scaleAt(80), yAt(80));
    ctx.lineTo(cx - roadHalf * scaleAt(80), yAt(80));
    ctx.closePath();
    ctx.clip();
    var step = 3.2;
    var shift = scroll % step;
    var i;
    var tex = sprites.asphalt;
    for (i = 0; i < 22; i++) {
      var z0 = i * step + shift;
      var z1 = z0 + step;
      var y0 = yAt(z0);
      var y1 = yAt(z1);
      var half = roadHalf * scaleAt(z0);
      ctx.drawImage(tex, 0, (i * 37) % 200, 128, 48, cx - half, y1, half * 2, Math.max(1, y0 - y1));
    }
    ctx.restore();
    var edge;
    for (edge = -1; edge <= 1; edge += 2) {
      ctx.fillStyle = '#e7e0d4';
      ctx.beginPath();
      ctx.moveTo(cx + edge * roadHalf, ground);
      ctx.lineTo(cx + edge * roadHalf * 1.08, ground);
      ctx.lineTo(cx + edge * roadHalf * scaleAt(80) * 1.08, yAt(80));
      ctx.lineTo(cx + edge * roadHalf * scaleAt(80), yAt(80));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f5c400';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + edge * roadHalf * 0.98, ground);
      ctx.lineTo(cx + edge * roadHalf * scaleAt(70) * 0.98, yAt(70));
      ctx.stroke();
    }
    var dash = 4;
    var off = scroll % dash;
    for (i = 0; i < 16; i++) {
      var z = i * dash + off;
      var z2 = z + 1.5;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = Math.max(2, 6 * scaleAt(z));
      ctx.beginPath();
      ctx.moveTo(xAt(z, 0.5), yAt(z));
      ctx.lineTo(xAt(z2, 0.5), yAt(z2));
      ctx.moveTo(xAt(z, 1.5), yAt(z));
      ctx.lineTo(xAt(z2, 1.5), yAt(z2));
      ctx.stroke();
    }
    var wireBase = scroll % 14;
    ctx.strokeStyle = 'rgba(30,41,59,0.6)';
    ctx.lineWidth = 1;
    for (i = 0; i < 6; i++) {
      var wz = wireBase + i * 14;
      var wz2 = wz + 14;
      ctx.beginPath();
      ctx.moveTo(xAt(wz, -1.2), yAt(wz) - viewH * 0.22 * scaleAt(wz));
      ctx.quadraticCurveTo(xAt((wz + wz2) / 2, -1.2), yAt(wz) - viewH * 0.16 * scaleAt(wz), xAt(wz2, -1.2), yAt(wz2) - viewH * 0.22 * scaleAt(wz2));
      ctx.moveTo(xAt(wz, 3.2), yAt(wz) - viewH * 0.22 * scaleAt(wz));
      ctx.quadraticCurveTo(xAt((wz + wz2) / 2, 3.2), yAt(wz) - viewH * 0.16 * scaleAt(wz), xAt(wz2, 3.2), yAt(wz2) - viewH * 0.22 * scaleAt(wz2));
      ctx.stroke();
    }
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, horizon, viewW, ground - horizon + 2);
    }
    if (night && sprites.lamp) {
      var lampStep = 16;
      var lampOff = scroll % lampStep;
      var side;
      for (i = 0; i < 5; i++) {
        var lz = lampOff + i * lampStep + 3;
        var ls = scaleAt(lz);
        var ly = yAt(lz);
        var glow = 90 * ls;
        for (side = -1; side <= 1; side += 2) {
          var lx = cx + side * roadHalf * ls * 1.12;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(lx - 2, ly - viewH * 0.18 * ls, 4, viewH * 0.18 * ls);
          ctx.drawImage(sprites.lamp, lx - glow, ly - glow * 0.85, glow * 2, glow * 1.2);
        }
      }
    }
  }

  function spriteFor(slot, snap) {
    if (slot.kind === 'pick') return slot.id;
    if (slot.kind === 'runner') {
      var id = slot.id;
      if (snap.sliding) return id + ':back:slide';
      if ((snap.jumpH || 0) > 0.18 && !snap.riding) return id + ':back:jump';
      var rate = 7 + (snap.speed || 0) * 0.08;
      var frame = snap.reduceMotion ? 0 : (Math.floor((snap.time || 0) * rate) % 4);
      return id + ':back:' + frame;
    }
    return slot.id;
  }

  function drawSlot(slot, snap, night) {
    var z = slot.z;
    var s = scaleAt(z);
    var x = xAt(z, slot.lane);
    var y = yAt(z);
    var far = s < 0.34;
    if (slot.kind === 'board') {
      drawBoard(slot.ref, z, s);
      return;
    }
    if (slot.kind === 'wire') {
      var other = slot.ref;
      ctx.strokeStyle = night ? 'rgba(226,232,240,0.35)' : 'rgba(30,41,59,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y - 150 * s);
      ctx.quadraticCurveTo((x + other) / 2, y - 120 * s, other, y - 150 * s);
      ctx.stroke();
      return;
    }
    if (slot.kind === 'bld') {
      var bld = sprites[(night ? 'bn' : 'bd') + slot.ref];
      if (!bld) return;
      var heights = [1, 0.78, 1.18, 0.66, 0.92];
      var bh = viewH * 0.36 * s * heights[slot.ref % 5];
      var bw = bh * (bld.width / bld.height);
      var edge = cx + (slot.lane < 1 ? -1 : 1) * roadHalf * s * 1.06;
      var bx = slot.lane < 1 ? edge - bw : edge;
      groundShadow(bx + bw / 2, y, bw, 0);
      ctx.drawImage(bld, bx, y - bh, bw, bh);
      return;
    }
    var height = (slot.kind === 'runner' ? viewH * 0.28 : viewH * 0.2) * s;
    if (slot.kind === 'pick') height = viewH * 0.16 * s;
    if (slot.id === 'danfo' || slot.id === 'ramp') height = viewH * 0.26 * s;
    if (slot.id === 'danfo-side') height = viewH * 0.16 * s;
    if (slot.id === 'keke' || slot.id === 'okada') height = viewH * 0.22 * s;
    if (slot.id === 'bridge') height = viewH * 0.1 * s;
    if (slot.kind === 'bld' || slot.id === 'palm') height = viewH * 0.36 * s;
    var lift = 0;
    if (slot.kind === 'runner') {
      if (snap.riding) lift = viewH * 0.2 * s;
      else if (snap.gliderT > 0) lift = height * 0.7;
      else lift = (snap.jumpH || 0) * height * 0.85;
      if (snap.rideT > 0) lift = height * 0.22;
    }
    var foot = y - lift;
    if (slot.id === 'bridge') foot = y - viewH * 0.22 * s;
    if (slot.kind === 'pick' && !snap.reduceMotion) foot -= Math.sin((snap.time || 0) * 4 + z) * 8 * s;
    if (slot.kind !== 'bld') groundShadow(x, y, height, lift / Math.max(1, height));
    if (slot.kind === 'runner' && snap.rideT > 0) blit('okada', x, y, height * 0.7, far);
    if (slot.kind === 'runner' && snap.riding) {
      var deck = height * 0.5;
      blit('roof', x, foot + deck * 0.22, deck, false);
    }
    if (slot.kind === 'runner' && snap.gliderT > 0) blit('wings', x, foot - height * 0.45, height * 0.36, false);
    var key = spriteFor(slot, snap);
    var drawn = blit(key, x, foot, height, far && slot.kind !== 'runner');
    if (night && (slot.id === 'danfo' || slot.id === 'ramp' || slot.id === 'keke' || slot.id === 'okada' || slot.id === 'danfo-side')) {
      ctx.save();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(x - drawn * 0.12, foot - height * 0.78);
      ctx.lineTo(x - drawn * 0.42, foot - height * 1.25);
      ctx.lineTo(x, foot - height * 1.05);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + drawn * 0.12, foot - height * 0.78);
      ctx.lineTo(x + drawn * 0.42, foot - height * 1.25);
      ctx.lineTo(x, foot - height * 1.05);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(sprites.tail, x - drawn * 0.28, foot - height * 0.22, drawn * 0.16, drawn * 0.16);
      ctx.drawImage(sprites.tail, x + drawn * 0.12, foot - height * 0.22, drawn * 0.16, drawn * 0.16);
    }
    if (slot.kind === 'runner') drawRunnerFx(snap, x, foot, height, drawn);
  }

  function drawRunnerFx(snap, x, foot, height, drawn) {
    if (snap.shieldOn) {
      ctx.strokeStyle = 'rgba(255, 236, 190, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, foot - height * 0.48, drawn * 0.42, height * 0.46, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (snap.magnetT > 0) blit('pmagnet', x, foot - height - 8, height * 0.28, false);
    if (snap.doubleT > 0 || (snap.legend && snap.legend.power === 'double' && snap.phase === 'play')) {
      blit('pdouble', x + drawn * 0.35, foot - height * 0.62, height * 0.22, false);
    }
    if (snap.springT > 0) blit('pspring', x, foot + 4, height * 0.16, false);
    if (snap.ultT > 0) {
      ctx.strokeStyle = 'rgba(255,208,38,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - drawn * 0.7, foot - height * 0.3);
      ctx.lineTo(x - drawn * 0.35, foot - height * 0.45);
      ctx.stroke();
    }
  }

  function drawBoard(board, z, s) {
    var wide = board.format === 'banner-4x1';
    var span = roadHalf * 2 * s;
    var width = span * (wide ? 0.9 : 0.74);
    var height = Math.min(width * (wide ? 0.2 : 0.28), viewH * 0.1 * s);
    var yGround = yAt(z);
    var y = yGround - viewH * 0.52 * s - height;
    var x = cx - width / 2;
    board.rect.x = x;
    board.rect.y = y;
    board.rect.w = width;
    board.rect.h = height;
    var left = cx - roadHalf * s;
    var right = cx + roadHalf * s;
    var post = Math.max(0, yGround - (y + height));
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(left - 3, y + height, 6, post);
    ctx.fillRect(right - 3, y + height, 6, post);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(x - 4, y - 4, width + 8, height + 8);
    var img = board.tex;
    if (!(img && img.complete && img.naturalWidth)) img = sprites[wide ? 'banner' : 'board'];
    if (img) ctx.drawImage(img, x, y, width, height);
  }

  function layout(scroll) {
    var i;
    for (i = 0; i < scenery.length; i++) {
      var item = scenery[i];
      var z = item.home - scroll;
      while (z < -6) {
        item.home += LOOP;
        z += LOOP;
      }
      while (z > LOOP) {
        item.home -= LOOP;
        z -= LOOP;
      }
      item.z = z;
      if (z > 0.4 && z < 78) pushSlot(z, item.lane, item.kind, item.id, item.ref);
    }
    for (i = 0; i < boards.length; i++) {
      var board = boards[i];
      z = board.home - scroll;
      var wrapped = false;
      while (z < -8) {
        board.home += LOOP;
        z += LOOP;
        wrapped = true;
      }
      board.z = z;
      if (wrapped) assignAd(board);
      if (adsReady && z > 1 && z < 78) pushSlot(z, 1, 'board', board.format, board);
    }
  }

  function assignAd(board) {
    var slot = window.NLR.ads ? window.NLR.ads.pick(board.format) : null;
    board.ad = slot || { id: 'placeholder', alt: 'Your brand here', link: '' };
    board.tex = board.ad.image ? adImages[board.ad.image] : null;
    board.seen = 0;
    board.counted = false;
  }

  function preloadAds() {
    var list = window.NLR.ads && window.NLR.ads.all ? window.NLR.ads.all() : [];
    var pending = 0;
    var i;
    function finish() {
      adsReady = true;
      for (i = 0; i < boards.length; i++) assignAd(boards[i]);
    }
    for (i = 0; i < list.length; i++) {
      if (!list[i].image || adImages[list[i].image]) continue;
      pending += 1;
      (function (url) {
        var img = new Image();
        adImages[url] = img;
        img.onload = function () {
          pending -= 1;
          if (pending <= 0) finish();
        };
        img.onerror = function () {
          pending -= 1;
          if (pending <= 0) finish();
        };
        img.src = url;
      })(list[i].image);
    }
    if (pending === 0) finish();
  }

  function render(snap, dt) {
    if (!canvas) return;
    var biome = BIOMES[snap.biome || 0] || BIOMES[0];
    var night = biome.night;
    slotCount = 0;
    var sky = sprites['sky' + (snap.biome || 0)] || sprites.sky0;
    if (sky) ctx.drawImage(sky, 0, 0, viewW, horizon + 8);
    else {
      ctx.fillStyle = biome.sky[1];
      ctx.fillRect(0, 0, viewW, horizon + 8);
    }
    ctx.save();
    if (!snap.reduceMotion && snap.shake > 0) {
      ctx.translate(Math.sin((snap.time || 0) * 40) * snap.shake * 6, 0);
    }
    drawRoad(snap.scroll || 0, biome);
    layout(snap.scroll || 0);
    var list = snap.obstacles || [];
    var i;
    for (i = 0; i < list.length; i++) {
      var ob = list[i];
      if (ob.z < -1 || ob.z > 78) continue;
      pushSlot(ob.z, ob.lane, 'ob', ob.kind, ob);
    }
    var picks = snap.pickups || [];
    for (i = 0; i < picks.length; i++) {
      if (picks[i].got || picks[i].z < -1 || picks[i].z > 78) continue;
      pushSlot(picks[i].z, picks[i].lane, 'pick', picks[i].kind, picks[i]);
    }
    var playing = snap.phase === 'play' || snap.phase === 'count' || snap.phase === 'pause' || snap.phase === 'over';
    if (playing && snap.legend) pushSlot(1.15, snap.laneT, 'runner', snap.legend.id, snap.legend);
    sortSlots();
    for (i = 0; i < slotCount; i++) drawSlot(pool[order[i]], snap, night);
    if (!playing && presentation.legendId) {
      var hero = sprites[presentation.legendId + ':front'];
      if (hero) {
        var hz = 5.5;
        var hs = scaleAt(hz);
        var hh = viewH * 0.3 * hs;
        var hw = hh * (hero.width / hero.height);
        var hx = cx;
        var hy = yAt(hz);
        groundShadow(hx, hy, hh * 0.7, 0);
        ctx.drawImage(hero, hx - hw / 2, hy - hh, hw, hh);
      }
    }
    if (night) {
      ctx.fillStyle = 'rgba(18, 36, 72, 0.16)';
      ctx.fillRect(0, 0, viewW, viewH);
    }
    if (snap.fog) {
      ctx.fillStyle = 'rgba(214,206,186,0.22)';
      ctx.fillRect(0, horizon - 20, viewW, 80);
    }
    if (adsReady && window.NLR.ads) {
      for (i = 0; i < boards.length; i++) {
        var board = boards[i];
        if (board.z > 2 && board.z < 24 && board.rect.h > 28) {
          board.seen += dt || 0;
          if (!board.counted && board.seen > 1) {
            board.counted = true;
            window.NLR.ads.impression(board.ad && board.ad.id);
          }
        }
      }
    }
    if (snap.floaters && snap.floaters.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd026';
      ctx.font = '800 14px sans-serif';
      for (i = 0; i < snap.floaters.length; i++) {
        var f = snap.floaters[i];
        ctx.globalAlpha = 1 - f.age / f.life;
        ctx.fillText(f.text, xAt(f.z, f.lane), yAt(f.z) - 36);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function tap(clientX, clientY) {
    if (!canvas || !adsReady) return false;
    var rect = canvas.getBoundingClientRect();
    var x = clientX - rect.left;
    var y = clientY - rect.top;
    var i;
    for (i = boards.length - 1; i >= 0; i--) {
      var r = boards[i].rect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h && boards[i].z > 1 && boards[i].z < 40) {
        if (window.NLR.ads) window.NLR.ads.tap(boards[i].ad);
        return true;
      }
    }
    return false;
  }

  function resize() {
    if (!canvas) return;
    var parent = canvas.parentElement;
    var w = parent ? parent.clientWidth : window.innerWidth;
    var h = parent ? parent.clientHeight : window.innerHeight;
    if (!w || !h) return;
    viewW = w;
    viewH = h;
    cx = w * 0.5;
    horizon = h * 0.28;
    ground = h * 0.98;
    roadHalf = Math.min(w * 0.42, h * 0.34);
    var next = Math.min(1.5, window.devicePixelRatio || 1);
    var bw = Math.round(w * next);
    var bh = Math.round(h * next);
    if (canvas.width !== bw || canvas.height !== bh) {
      dpr = next;
      canvas.width = bw;
      canvas.height = bh;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function init(container) {
    if (!container) return;
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { alpha: false });
    container.appendChild(canvas);
    var i;
    for (i = 0; i < 8; i++) {
      scenery.push({ home: 8 + i * 12, lane: -0.95, kind: 'bld', id: 'bd', ref: i % 5, z: 0 });
      scenery.push({ home: 14 + i * 12, lane: 2.95, kind: 'bld', id: 'bd', ref: (i + 2) % 5, z: 0 });
      scenery.push({ home: 10 + i * 12, lane: -1.35, kind: 'ob', id: 'palm', ref: null, z: 0 });
      scenery.push({ home: 20 + i * 12, lane: 3.35, kind: 'ob', id: 'person', ref: i, z: 0 });
      if (i % 2 === 0) scenery.push({ home: 18 + i * 18, lane: -0.62, kind: 'ob', id: 'danfo-side', ref: null, z: 0 });
    }
    boards = [
      { home: 22, format: 'billboard-16x9', rect: { x: 0, y: 0, w: 0, h: 0 }, seen: 0, counted: false, ad: null, tex: null, z: 0 },
      { home: 46, format: 'banner-4x1', rect: { x: 0, y: 0, w: 0, h: 0 }, seen: 0, counted: false, ad: null, tex: null, z: 0 },
      { home: 70, format: 'billboard-16x9', rect: { x: 0, y: 0, w: 0, h: 0 }, seen: 0, counted: false, ad: null, tex: null, z: 0 },
      { home: 94, format: 'banner-4x1', rect: { x: 0, y: 0, w: 0, h: 0 }, seen: 0, counted: false, ad: null, tex: null, z: 0 }
    ];
    resize();
    window.addEventListener('resize', resize);
    var start = window.NLR.ads ? window.NLR.ads.load() : Promise.resolve();
    start.then(preloadAds).catch(preloadAds);
  }

  function setPresentation(screen, legendId) {
    presentation.screen = screen;
    if (legendId) presentation.legendId = legendId;
  }

  function biomeName(index) {
    return (BIOMES[index] || BIOMES[0]).name;
  }

  function frontSprite(id) {
    return sprites[id + ':front'] || null;
  }

  bakeAll();

  window.NLR = window.NLR || {};
  window.NLR.scene = {
    init: init,
    render: render,
    tap: tap,
    setPresentation: setPresentation,
    biomeName: biomeName,
    frontSprite: frontSprite
  };
})();
