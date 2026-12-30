/* Original canvas art. No photos, no copied characters.
 * Silhouettes and headwear are listed on NLR.draw.known.
 */
(function () {
  'use strict';

  var SILHOUETTES = ['agbada', 'suit', 'wrapper', 'buba', 'tunic', 'gown'];
  var HEADWEAR = ['fila', 'whitehair', 'crown', 'gele', 'turban', 'opobo-cap'];
  var ROUTES = ['YABA', 'CMS', 'LEKKI', 'IKEJA'];
  var particles = [];

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fillRound(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w, h, r);
    ctx.fill();
  }

  function metrics(w, h) {
    var roadW = Math.min(w * 0.94, h * 0.72);
    return {
      w: w,
      h: h,
      cx: w / 2,
      horizon: h * 0.33,
      ground: h * 0.96,
      roadW: roadW,
      base: Math.max(108, Math.min(h * 0.23, 230))
    };
  }

  function project(m, z, lane) {
    var t = clamp(z / 22, 0, 1);
    var k = Math.pow(t, 0.62);
    var y = lerp(m.ground, m.horizon, k);
    var spread = lerp(m.roadW * 0.34, m.roadW * 0.045, k);
    var x = m.cx + (lane - 1) * spread;
    var s = lerp(1, 0.12, k);
    return { x: x, y: y, s: s, k: k, spread: spread };
  }

  function roadEdge(m, k, side) {
    var y = lerp(m.ground, m.horizon, k);
    var half = lerp(m.roadW * 0.58, m.roadW * 0.08, k);
    return { x: m.cx + side * half, y: y };
  }

  function legendFigure(ctx, legend, x, footY, height, pose) {
    var u = height / 112;
    var pal = legend.palette;
    var phase = pose.phase || 0;
    var swing = pose.slide ? 0.2 : pose.tuck ? 0.7 : Math.sin(phase) * 0.6;
    ctx.save();
    ctx.translate(x, footY + (pose.bob || 0));
    if (pose.slide) {
      ctx.rotate(-1.02);
      ctx.translate(-height * 0.02, -height * 0.12);
    } else if (pose.trip) {
      ctx.rotate(0.55);
    } else if (pose.lean) {
      ctx.rotate(pose.lean);
    }

    function limb(px, py, len, rot, color, width, sandal) {
      ctx.save();
      ctx.translate(px * u, py * u);
      ctx.rotate(rot);
      fillRound(ctx, -width * u, 0, width * 2 * u, len * u, 3 * u, color);
      if (sandal) {
        fillRound(ctx, (-width - 2) * u, (len - 2) * u, (width * 2 + 5) * u, 5 * u, 2 * u, pal.trim);
      }
      ctx.restore();
    }

    var trouser = pal.trouser || pal.robe;
    if (pose.tuck) {
      limb(-7, -30, 22, 0.8, trouser, 4, true);
      limb(7, -30, 22, 0.8, trouser, 4, true);
    } else {
      limb(-7, -30, 24, swing, trouser, 4, true);
      limb(7, -30, 24, -swing, trouser, 4, true);
    }

    limb(-16, -72, 26, pose.slide ? 0.5 : -swing, pal.skin, 3.2);

    if (legend.silhouette === 'wrapper') {
      fillRound(ctx, -14 * u, -78 * u, 28 * u, 24 * u, 6 * u, pal.accent);
      ctx.fillStyle = pal.robe;
      ctx.beginPath();
      ctx.moveTo(-14 * u, -56 * u);
      ctx.lineTo(14 * u, -56 * u);
      ctx.lineTo(24 * u, -18 * u);
      ctx.quadraticCurveTo(0, -12 * u, -24 * u, -18 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-14 * u, -58 * u, 28 * u, 3 * u);
    } else if (legend.silhouette === 'buba') {
      fillRound(ctx, -15 * u, -80 * u, 30 * u, 28 * u, 7 * u, pal.accent);
      ctx.fillStyle = pal.robe;
      ctx.beginPath();
      ctx.moveTo(-15 * u, -54 * u);
      ctx.lineTo(15 * u, -54 * u);
      ctx.lineTo(22 * u, -18 * u);
      ctx.quadraticCurveTo(0, -12 * u, -22 * u, -18 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.jewel;
      ctx.fillRect(-15 * u, -56 * u, 30 * u, 3 * u);
    } else if (legend.silhouette === 'tunic') {
      fillRound(ctx, -15 * u, -80 * u, 30 * u, 40 * u, 6 * u, pal.robe);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-15 * u, -48 * u, 30 * u, 4 * u);
      ctx.fillStyle = pal.accent;
      ctx.fillRect(-3 * u, -78 * u, 6 * u, 36 * u);
    } else if (legend.silhouette === 'gown') {
      ctx.fillStyle = pal.robe;
      ctx.beginPath();
      ctx.moveTo(-18 * u, -80 * u);
      ctx.lineTo(18 * u, -80 * u);
      ctx.lineTo(22 * u, -8 * u);
      ctx.quadraticCurveTo(0, -2 * u, -22 * u, -8 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.trim;
      for (var btn = 0; btn < 4; btn++) {
        ctx.beginPath();
        ctx.arc(0, (-70 + btn * 14) * u, 1.8 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (legend.silhouette === 'suit') {
      fillRound(ctx, -16 * u, -80 * u, 32 * u, 50 * u, 6 * u, pal.robe);
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-4 * u, -62 * u, 8 * u, 5 * u);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-5 * u, -78 * u, 10 * u, 14 * u);
    } else {
      ctx.fillStyle = pal.robe;
      ctx.beginPath();
      ctx.moveTo(-20 * u, -30 * u);
      ctx.lineTo(-28 * u, -66 * u);
      ctx.quadraticCurveTo(-30 * u, -82 * u, -14 * u, -82 * u);
      ctx.lineTo(14 * u, -82 * u);
      ctx.quadraticCurveTo(30 * u, -82 * u, 28 * u, -66 * u);
      ctx.lineTo(20 * u, -30 * u);
      ctx.quadraticCurveTo(0, -22 * u, -20 * u, -30 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-2.2 * u, -78 * u, 4.4 * u, 48 * u);
    }

    limb(16, -72, 26, pose.slide ? -0.2 : swing, pal.skin, 3.2);

    ctx.fillStyle = pal.skin;
    ctx.beginPath();
    ctx.ellipse(0, -90 * u, 13 * u, 14.5 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(40, 20, 10, 0.55)';
    ctx.lineWidth = Math.max(1, 1.1 * u);
    ctx.beginPath();
    ctx.moveTo(-8 * u, -96 * u);
    ctx.lineTo(-3 * u, -95 * u);
    ctx.moveTo(3 * u, -95 * u);
    ctx.lineTo(8 * u, -96 * u);
    ctx.stroke();

    ctx.fillStyle = '#24160f';
    ctx.beginPath();
    ctx.ellipse(-5 * u, -90 * u, 1.7 * u, 2.1 * u, 0, 0, Math.PI * 2);
    ctx.ellipse(5 * u, -90 * u, 1.7 * u, 2.1 * u, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#6b3328';
    ctx.lineWidth = Math.max(1, 1.2 * u);
    ctx.beginPath();
    ctx.arc(0, -84 * u, 5 * u, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    if (legend.glasses) {
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = Math.max(1, 1.3 * u);
      ctx.beginPath();
      ctx.arc(-5 * u, -90 * u, 4.2 * u, 0, Math.PI * 2);
      ctx.arc(5 * u, -90 * u, 4.2 * u, 0, Math.PI * 2);
      ctx.moveTo(-0.8 * u, -90 * u);
      ctx.lineTo(0.8 * u, -90 * u);
      ctx.stroke();
    }

    if (legend.headwear === 'crown') {
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(-11 * u, -98 * u);
      ctx.lineTo(-8 * u, -122 * u);
      ctx.lineTo(0, -110 * u);
      ctx.lineTo(8 * u, -124 * u);
      ctx.lineTo(11 * u, -98 * u);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = pal.jewel;
      for (var bead = -2; bead <= 2; bead++) {
        ctx.beginPath();
        ctx.arc(bead * 4 * u, -100 * u, 1.7 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (legend.headwear === 'whitehair') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, -104 * u, 14 * u, 8 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(-6 * u, -84 * u, 12 * u, 3 * u);
    } else if (legend.headwear === 'gele') {
      ctx.fillStyle = (legend.palette && legend.palette.gele) || '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, -102 * u, 20 * u, 8 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-4 * u, -110 * u, 12 * u, 6 * u, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.jewel;
      ctx.fillRect(-2 * u, -104 * u, 16 * u, 2.4 * u);
    } else if (legend.headwear === 'turban') {
      ctx.fillStyle = pal.robe;
      ctx.beginPath();
      ctx.ellipse(0, -102 * u, 15 * u, 8 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.ellipse(0, -109 * u, 10 * u, 6 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.jewel;
      ctx.beginPath();
      ctx.ellipse(11 * u, -114 * u, 3 * u, 7 * u, 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (legend.headwear === 'opobo-cap') {
      fillRound(ctx, -11 * u, -114 * u, 22 * u, 18 * u, 4 * u, '#b42318');
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-11 * u, -100 * u, 22 * u, 3 * u);
    } else {
      ctx.fillStyle = '#141414';
      ctx.beginPath();
      ctx.moveTo(-13 * u, -98 * u);
      ctx.quadraticCurveTo(0, -120 * u, 13 * u, -98 * u);
      ctx.quadraticCurveTo(0, -93 * u, -13 * u, -98 * u);
      ctx.fill();
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = Math.max(1, 1.4 * u);
      ctx.stroke();
    }

    if (legend.prop === 'beads') {
      ctx.strokeStyle = pal.jewel;
      ctx.lineWidth = Math.max(2, 3.2 * u);
      ctx.beginPath();
      ctx.arc(0, -74 * u, 10 * u, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (legend.prop === 'spear') {
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = Math.max(1.5, 2 * u);
      ctx.beginPath();
      ctx.moveTo(20 * u, -18 * u);
      ctx.lineTo(10 * u, -124 * u);
      ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(10 * u, -126 * u);
      ctx.lineTo(5 * u, -114 * u);
      ctx.lineTo(15 * u, -114 * u);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function sky(ctx, m, time) {
    var g = ctx.createLinearGradient(0, 0, 0, m.horizon + 30);
    g.addColorStop(0, '#0b1322');
    g.addColorStop(0.45, '#16324a');
    g.addColorStop(0.82, '#c2410c');
    g.addColorStop(1, '#ffd026');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, m.w, m.h);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (var i = 0; i < 16; i++) {
      var sx = (i * 97 + 20) % m.w;
      var sy = (i * 37) % (m.horizon * 0.55);
      var tw = 0.6 + (i % 3) * 0.4;
      ctx.globalAlpha = 0.35 + (i % 4) * 0.12;
      ctx.fillRect(sx, sy, tw, tw);
    }
    ctx.globalAlpha = 1;

    var sunX = m.cx + m.roadW * 0.42;
    var sunY = m.horizon + 6;
    ctx.fillStyle = 'rgba(255, 208, 38, 0.2)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4c4';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.1)';
    for (var c = 0; c < 4; c++) {
      var cx = ((c * 240 - time * 14) % (m.w + 220) + m.w + 220) % (m.w + 220) - 80;
      ctx.beginPath();
      ctx.ellipse(cx, 48 + c * 22, 54, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function skyline(ctx, m) {
    var base = m.horizon + 6;
    var cols = ['#122033', '#18283d', '#10261f', '#1b2436', '#241820'];
    for (var i = 0; i < 18; i++) {
      var bw = Math.max(28, m.w * 0.075);
      var x = i * bw * 0.78 - 20;
      var bh = 26 + ((i * 53) % 78);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(x, base - bh, bw, bh);
      ctx.fillStyle = 'rgba(255, 208, 38, 0.32)';
      for (var wy = base - bh + 6; wy < base - 6; wy += 9) {
        for (var wx = x + 5; wx < x + bw - 5; wx += 8) {
          if (((i * 13 + wx + wy) % 17) > 8) ctx.fillRect(wx, wy, 3, 3);
        }
      }
    }
  }

  function sideProps(ctx, m, scroll) {
    var span = 16;
    for (var i = 0; i < 8; i++) {
      var z = (i * (span / 8) - (scroll % span) + span) % span;
      if (z < 0.5) z += span;
      var side = i % 2 === 0 ? -1 : 1;
      var p = project(m, z, side < 0 ? -0.45 : 2.45);
      var trunk = 78 * p.s;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(p.x - 2 * p.s, p.y - trunk, 4 * p.s, trunk);
      ctx.fillStyle = i % 3 === 0 ? '#007848' : '#00b871';
      for (var f = 0; f < 5; f++) {
        var ang = -Math.PI / 2 + (f - 2) * 0.5;
        ctx.beginPath();
        ctx.ellipse(
          p.x + Math.cos(ang) * 12 * p.s,
          p.y - trunk + Math.sin(ang) * 4 * p.s,
          16 * p.s,
          5 * p.s,
          ang,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      if (i % 2 === 0) {
        ctx.fillStyle = i % 4 === 0 ? '#ff5a36' : '#ffd026';
        var ux = p.x + side * 18 * p.s;
        ctx.beginPath();
        ctx.moveTo(ux - 16 * p.s, p.y - 30 * p.s);
        ctx.lineTo(ux, p.y - 52 * p.s);
        ctx.lineTo(ux + 16 * p.s, p.y - 30 * p.s);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#5c3b22';
        ctx.fillRect(ux - p.s, p.y - 30 * p.s, 2 * p.s, 30 * p.s);
      }
    }
  }

  function road(ctx, m, scroll) {
    ctx.fillStyle = '#241f19';
    ctx.fillRect(0, m.horizon, m.w, m.h - m.horizon);

    ctx.beginPath();
    var farL = roadEdge(m, 1, -1);
    var farR = roadEdge(m, 1, 1);
    var nearL = roadEdge(m, 0, -1);
    var nearR = roadEdge(m, 0, 1);
    ctx.moveTo(nearL.x, nearL.y);
    ctx.lineTo(farL.x, farL.y);
    ctx.lineTo(farR.x, farR.y);
    ctx.lineTo(nearR.x, nearR.y);
    ctx.closePath();
    var g = ctx.createLinearGradient(0, m.horizon, 0, m.ground);
    g.addColorStop(0, '#334155');
    g.addColorStop(1, '#151b28');
    ctx.fillStyle = g;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 208, 38, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(nearL.x, nearL.y);
    ctx.lineTo(farL.x, farL.y);
    ctx.moveTo(nearR.x, nearR.y);
    ctx.lineTo(farR.x, farR.y);
    ctx.stroke();

    var period = 1.7;
    var start = Math.floor(scroll / period) * period;
    for (var d = start; d < scroll + 22; d += period) {
      var z0 = d - scroll;
      if (z0 < 0.3 || z0 > 20) continue;
      var z1 = z0 + 0.7;
      for (var b = 0; b < 2; b++) {
        var lane = b === 0 ? 0.5 : 1.5;
        var a = project(m, z0, lane);
        var c = project(m, z1, lane);
        ctx.strokeStyle = 'rgba(255, 208, 38, 0.8)';
        ctx.lineWidth = Math.max(1.5, 5 * a.s);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(c.x, c.y);
        ctx.stroke();
      }
    }
  }

  function shadow(ctx, x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(0, 0, 0, ' + alpha + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawDanfo(ctx, x, y, s, variant) {
    var w = 64 * s;
    var h = 150 * s;
    shadow(ctx, x, y, w * 0.45, 10 * s, 0.35);
    fillRound(ctx, x - w / 2, y - h, w, h, 8 * s, '#f5c400');
    ctx.fillStyle = '#111827';
    ctx.fillRect(x - w / 2, y - h * 0.62, w, 10 * s);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - w * 0.32, y - h * 0.92, w * 0.64, h * 0.22);
    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x - w * 0.28, y - h * 0.88, w * 0.56, h * 0.12);
    ctx.globalAlpha = 1;
    fillRound(ctx, x - w * 0.22, y - h * 0.42, w * 0.44, h * 0.16, 3 * s, '#111827');
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(x - w * 0.28, y - 8 * s, 8 * s, 0, Math.PI * 2);
    ctx.arc(x + w * 0.28, y - 8 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    if (s > 0.28) {
      ctx.fillStyle = '#1e1b08';
      ctx.font = '700 ' + Math.max(8, 12 * s) + 'px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ROUTES[variant % ROUTES.length], x, y - h * 0.34);
    }
  }

  function drawOkada(ctx, x, y, s) {
    var w = 70 * s;
    shadow(ctx, x, y, w * 0.4, 8 * s, 0.3);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(x - 18 * s, y - 10 * s, 10 * s, 0, Math.PI * 2);
    ctx.arc(x + 20 * s, y - 10 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f5c400';
    ctx.lineWidth = Math.max(2, 5 * s);
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y - 18 * s);
    ctx.lineTo(x + 16 * s, y - 20 * s);
    ctx.lineTo(x + 8 * s, y - 34 * s);
    ctx.stroke();
    fillRound(ctx, x - 8 * s, y - 48 * s, 16 * s, 16 * s, 6 * s, '#1f2937');
    ctx.fillStyle = '#d7b89a';
    ctx.beginPath();
    ctx.arc(x, y - 36 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGenerator(ctx, x, y, s) {
    var w = 64 * s;
    var h = 48 * s;
    shadow(ctx, x, y, w * 0.4, 8 * s, 0.3);
    fillRound(ctx, x - w / 2, y - h, w, h, 4 * s, '#3f4d46');
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(x - w * 0.32, y - h * 0.78, w * 0.28, h * 0.42);
    fillRound(ctx, x + w * 0.08, y - h - 10 * s, 14 * s, 16 * s, 3 * s, '#ff5a36');
    ctx.fillStyle = '#ffd026';
    if (s > 0.3) {
      ctx.font = '700 ' + Math.max(8, 11 * s) + 'px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GEN', x + 4 * s, y - h * 0.45);
    }
  }

  function drawPothole(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, 36 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1020';
    ctx.beginPath();
    ctx.ellipse(x, y, 22 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,250,252,0.35)';
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.beginPath();
    ctx.ellipse(x, y, 36 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawBridge(ctx, x, y, s, base) {
    var post = base * 0.78 * s;
    var beam = base * 0.14 * s;
    shadow(ctx, x, y, 30 * s, 8 * s, 0.25);
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 26 * s, y - post, 6 * s, post);
    ctx.fillRect(x + 20 * s, y - post, 6 * s, post);
    var by = y - post;
    fillRound(ctx, x - 32 * s, by, 64 * s, beam, 3 * s, '#f5c400');
    ctx.fillStyle = '#111827';
    for (var i = 0; i < 4; i++) {
      ctx.fillRect(x - 28 * s + i * 16 * s, by, 8 * s, beam);
    }
  }

  function drawNaira(ctx, x, y, s, time) {
    var bob = Math.sin(time * 6 + x * 0.01) * 4 * s;
    fillRound(ctx, x - 16 * s, y - 36 * s + bob, 32 * s, 22 * s, 4 * s, '#00b871');
    ctx.strokeStyle = '#ffd026';
    ctx.lineWidth = Math.max(1, 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#ffd026';
    ctx.font = '800 ' + Math.max(10, 14 * s) + 'px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₦', x, y - 25 * s + bob);
  }

  function drawJollof(ctx, x, y, s, time) {
    var bob = Math.sin(time * 5 + y) * 3 * s;
    ctx.fillStyle = '#9a3412';
    ctx.beginPath();
    ctx.ellipse(x, y - 16 * s + bob, 16 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5a36';
    ctx.beginPath();
    ctx.ellipse(x, y - 20 * s + bob, 13 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248,250,252,0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 4 * s, y - 28 * s + bob);
    ctx.quadraticCurveTo(x - 8 * s, y - 38 * s + bob, x - 2 * s, y - 36 * s + bob);
    ctx.stroke();
  }

  function fogAlpha(z, fog) {
    if (!fog) return 1;
    if (z < 6.5) return 1;
    if (z > 13) return 0.12;
    return 1 - ((z - 6.5) / 6.5) * 0.88;
  }

  function spawnFx(type, x, y) {
    var color = type === 'jollof' ? '#ff5a36' : type === 'hit' ? '#ffd026' : '#00b871';
    var n = type === 'hit' ? 12 : 8;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 30 + Math.random() * 110;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.4 + Math.random() * 0.2,
        age: 0,
        color: color,
        r: 2 + Math.random() * 2
      });
    }
    if (particles.length > 48) particles.splice(0, particles.length - 48);
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
    }
  }

  function render(ctx, snap, dt) {
    var m = metrics(snap.w, snap.h);
    var reduce = !!snap.reduceMotion;
    updateParticles(dt || 0);

    if (snap.events && snap.events.length) {
      for (var e = 0; e < snap.events.length; e++) {
        var ev = snap.events[e];
        var ep = project(m, ev.z, ev.lane);
        spawnFx(ev.type, ep.x, ep.y - 20);
      }
      snap.events.length = 0;
    }

    ctx.clearRect(0, 0, m.w, m.h);
    sky(ctx, m, snap.time || 0);
    skyline(ctx, m);

    ctx.save();
    if (!reduce && snap.shake > 0) {
      var mag = snap.shake * 8;
      ctx.translate(Math.sin(snap.time * 45) * mag, Math.cos(snap.time * 37) * mag * 0.4);
    }

    if (snap.fog) {
      ctx.fillStyle = 'rgba(214, 206, 186, 0.28)';
      ctx.fillRect(0, m.horizon - 36, m.w, 90);
    }

    road(ctx, m, snap.scroll || 0);
    sideProps(ctx, m, snap.scroll || 0);

    var sprites = [];
    var i;
    for (i = 0; i < snap.obstacles.length; i++) sprites.push({ kind: 'ob', item: snap.obstacles[i] });
    for (i = 0; i < snap.pickups.length; i++) {
      if (!snap.pickups[i].got) sprites.push({ kind: 'pick', item: snap.pickups[i] });
    }
    sprites.sort(function (a, b) { return b.item.z - a.item.z; });

    for (i = 0; i < sprites.length; i++) {
      var item = sprites[i].item;
      if (item.z < 0.15 || item.z > 21.5) continue;
      var p = project(m, item.z, item.lane);
      var alpha = fogAlpha(item.z, snap.fog);
      var us = p.s * (m.base / 112);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (sprites[i].kind === 'pick') {
        if (item.kind === 'jollof') drawJollof(ctx, p.x, p.y, us, snap.time);
        else drawNaira(ctx, p.x, p.y, us, snap.time);
      } else if (item.kind === 'danfo') {
        drawDanfo(ctx, p.x, p.y, us, item.variant || 0);
      } else if (item.kind === 'okada') {
        drawOkada(ctx, p.x, p.y, us);
      } else if (item.kind === 'generator') {
        drawGenerator(ctx, p.x, p.y, us);
      } else if (item.kind === 'pothole') {
        drawPothole(ctx, p.x, p.y, us);
      } else if (item.kind === 'bridge') {
        drawBridge(ctx, p.x, p.y, p.s, m.base);
      }
      ctx.restore();
    }

    if (snap.legend && snap.phase !== 'menu') {
      var pz = 1.15;
      var pp = project(m, pz, snap.laneT);
      var lift = (snap.jumpH || 0) * m.base * 0.62;
      var ph = m.base * pp.s;
      shadow(ctx, pp.x, pp.y, ph * 0.28, ph * 0.08, 0.28 * (1 - (snap.jumpH || 0) * 0.6));
      ctx.fillStyle = 'rgba(0, 184, 113, 0.16)';
      ctx.beginPath();
      ctx.ellipse(pp.x, pp.y + 2, ph * 0.34, ph * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();

      var dimmed = snap.invuln > 0 && Math.floor(snap.time * 16) % 2 === 0;
      ctx.save();
      if (dimmed) ctx.globalAlpha = 0.45;
      {
        var rate = snap.phase === 'play' ? 7 + (snap.speed || 0) * 0.3 : 7;
        var phase = (snap.time || 0) * rate;
        var pose = {
          phase: phase,
          bob: reduce || snap.jumpH > 0.05 || snap.sliding ? 0 : Math.sin(phase * 2) * 3,
          slide: !!snap.sliding,
          tuck: (snap.jumpH || 0) > 0.25,
          trip: snap.phase === 'over',
          lean: reduce ? 0 : (snap.lane - snap.laneT) * 0.18
        };
        if (snap.charging && !reduce) {
          ctx.save();
          ctx.globalAlpha = 0.22;
          legendFigure(ctx, snap.legend, pp.x - 16, pp.y - lift, ph, pose);
          ctx.globalAlpha = 0.12;
          legendFigure(ctx, snap.legend, pp.x - 30, pp.y - lift, ph, pose);
          ctx.restore();
        }
        legendFigure(ctx, snap.legend, pp.x, pp.y - lift, ph, pose);
        if (snap.shieldOn) {
          ctx.strokeStyle = 'rgba(255, 208, 38, 0.9)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(pp.x, pp.y - ph * 0.48 - lift * 0.2, ph * 0.38, ph * 0.52, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (snap.floaters) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 16px Fredoka, sans-serif';
      for (i = 0; i < snap.floaters.length; i++) {
        var f = snap.floaters[i];
        var fp = project(m, f.z, f.lane);
        var t = f.age / f.life;
        ctx.globalAlpha = 1 - t;
        ctx.fillStyle = '#ffd026';
        ctx.fillText(f.text, fp.x, fp.y - 50 - t * 36);
      }
      ctx.globalAlpha = 1;
    }

    for (i = 0; i < particles.length; i++) {
      var part = particles[i];
      ctx.globalAlpha = 1 - part.age / part.life;
      ctx.fillStyle = part.color;
      ctx.beginPath();
      ctx.arc(part.x, part.y, part.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (snap.charging) {
      ctx.strokeStyle = 'rgba(255, 208, 38, 0.35)';
      ctx.lineWidth = 2;
      for (var line = 0; line < 5; line++) {
        var ly = ((snap.time * 380) + line * 90) % m.h;
        ctx.beginPath();
        ctx.moveTo(12, ly);
        ctx.lineTo(36, ly - 16);
        ctx.stroke();
      }
    }

    if (snap.phase === 'play') {
      var veil = ctx.createLinearGradient(0, 0, 0, m.h * 0.2);
      veil.addColorStop(0, 'rgba(11,19,34,0.45)');
      veil.addColorStop(1, 'rgba(11,19,34,0)');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, m.w, m.h * 0.2);
    }

    ctx.restore();
  }

  function portrait(ctx, legend, w, h, time, crop) {
    ctx.clearRect(0, 0, w, h);
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f5a3a');
    g.addColorStop(1, '#06281a');
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, w, h, 18);
    ctx.fill();
    var img = window.NLR.scene && window.NLR.scene.frontSprite && window.NLR.scene.frontSprite(legend.id, crop || 'full');
    if (img) {
      var ih = crop === 'bust' ? h : h * 0.96;
      var iw = ih * (img.width / img.height);
      ctx.save();
      roundRect(ctx, 0, 0, w, h, 18);
      ctx.clip();
      ctx.drawImage(img, (w - iw) / 2, h - ih, iw, ih);
      ctx.restore();
      return true;
    }
    var phase = (time || 0.4) * 8;
    legendFigure(ctx, legend, w / 2, h * 0.92, h * 0.78, {
      phase: phase,
      bob: Math.sin(phase) * 1.2,
      slide: false,
      tuck: false
    });
  }

  function hero(ctx, legend, w, h, time) {
    ctx.clearRect(0, 0, w, h);
    var phase = (time || 0) * 8;
    shadow(ctx, w / 2, h * 0.9, w * 0.18, 8, 0.28);
    legendFigure(ctx, legend, w / 2, h * 0.92, h * 0.86, {
      phase: phase,
      bob: Math.sin(phase * 2) * 2,
      slide: false,
      tuck: false
    });
  }

  function fitText(ctx, text, maxWidth, size, weight, family) {
    var px = size;
    do {
      ctx.font = weight + ' ' + px + 'px ' + family;
      if (ctx.measureText(text).width <= maxWidth || px <= 22) break;
      px -= 1;
    } while (px > 22);
    return px;
  }

  var SITE = 'naija-legends-rush.vercel.app';

  function cowrieIcon(ctx, cx, cy, h) {
    var w = h * 0.72;
    ctx.save();
    ctx.fillStyle = '#fff0c9';
    ctx.strokeStyle = '#c98a1b';
    ctx.lineWidth = h * 0.07;
    ctx.beginPath();
    ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5a3410';
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.09, h * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = h * 0.035;
    for (var i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.3, cy + i * h * 0.13);
      ctx.lineTo(cx + w * 0.3, cy + i * h * 0.13);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* The shared backdrop of every share image: deep green, a gold sunburst
     behind the hero, and a double frame. */
  function cardBackdrop(ctx, W, H, cx, cy, reach) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b4a2f');
    g.addColorStop(0.6, '#06281a');
    g.addColorStop(1, '#03150d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(255,208,38,0.075)';
    for (var i = 0; i < 18; i++) {
      ctx.rotate(Math.PI / 9);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(reach * 2, -reach * 0.17);
      ctx.lineTo(reach * 2, reach * 0.17);
      ctx.fill();
    }
    ctx.restore();
    var halo = ctx.createRadialGradient(cx, cy, 10, cx, cy, reach);
    halo.addColorStop(0, 'rgba(255,208,38,0.5)');
    halo.addColorStop(0.55, 'rgba(0,184,113,0.16)');
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#ffd026';
    ctx.lineWidth = 12;
    roundRect(ctx, 26, 26, W - 52, H - 52, 44);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    roundRect(ctx, 44, 44, W - 88, H - 88, 30);
    ctx.stroke();
  }

  function cardHero(ctx, legend, cx, feetY, height) {
    var photo = window.NLR.scene && window.NLR.scene.frontSprite && window.NLR.scene.frontSprite(legend.id, 'full');
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, feetY - height * 0.045, height * 0.2, height * 0.035, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (photo) {
      var w = height * (photo.width / photo.height);
      ctx.drawImage(photo, cx - w / 2, feetY - height, w, height);
    } else {
      legendFigure(ctx, legend, cx, feetY - height * 0.06, height * 0.8, { phase: 0.9, bob: 0, slide: false, tuck: false });
    }
  }

  function cardText(ctx, text, x, y, maxWidth, size, weight, family, color) {
    fitText(ctx, text, maxWidth, size, weight, family);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function pill(ctx, cx, cy, text, size, fill, color, icon) {
    ctx.font = '800 ' + size + 'px "Plus Jakarta Sans", sans-serif';
    var tw = ctx.measureText(text).width;
    var pad = size * 0.8;
    var iw = icon ? size * 1.1 : 0;
    var w = tw + pad * 2 + iw;
    var h = size * 1.9;
    ctx.fillStyle = fill;
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
    ctx.fill();
    if (icon) cowrieIcon(ctx, cx - w / 2 + pad + size * 0.36, cy, size * 1.25);
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.fillText(text, cx - w / 2 + pad + iw, cy + size * 0.04);
    ctx.textAlign = 'center';
  }

  function shareCard(legend, stats, format) {
    var tall = format === 'story';
    var W = 1080;
    var H = tall ? 1920 : 1080;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    var display = 'Fredoka, sans-serif';
    var body = '"Plus Jakarta Sans", sans-serif';
    var heroX = tall ? 540 : 300;
    var heroFeet = tall ? 1260 : 1020;
    var heroH = tall ? 1010 : 880;
    cardBackdrop(ctx, W, H, heroX, heroFeet - heroH * 0.55, tall ? 760 : 620);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var tx = tall ? 540 : 792;
    var tw = tall ? 900 : 470;
    var y = tall ? 150 : 132;
    cardText(ctx, 'NAIJA LEGENDS RUSH', tx, y, tw, tall ? 74 : 50, '700', display, '#ffd026');
    ctx.fillStyle = '#00b871';
    ctx.fillRect(tx - 90, y + (tall ? 52 : 40), 60, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(tx - 30, y + (tall ? 52 : 40), 60, 8);
    ctx.fillStyle = '#00b871';
    ctx.fillRect(tx + 30, y + (tall ? 52 : 40), 60, 8);

    cardHero(ctx, legend, heroX, heroFeet, heroH);

    y = tall ? 1345 : 270;
    if (stats.isBest) {
      pill(ctx, tx, tall ? 262 : y, 'NEW BEST', tall ? 36 : 30, '#ffd026', '#1e1b08');
    }
    if (tall) {
      cardText(ctx, legend.name, tx, 1345, tw, 62, '700', display, '#ffffff');
      cardText(ctx, legend.title || '', tx, 1408, tw, 32, '700', body, '#b6f3d0');
      ctx.font = '800 30px ' + body;
      ctx.fillStyle = '#d6e2d8';
      ctx.fillText('SCORE', tx, 1490);
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowOffsetY = 8;
      cardText(ctx, stats.scoreText || '0', tx, 1595, tw, 190, '700', display, '#ffd026');
      ctx.shadowColor = 'transparent';
      ctx.shadowOffsetY = 0;
      pill(ctx, tx, 1725, stats.sub || '', 34, 'rgba(255,255,255,0.14)', '#ffffff', true);
      cardText(ctx, 'Can you beat me?  ' + SITE, tx, 1822, tw, 34, '800', body, '#ffffff');
    } else {
      ctx.font = '800 28px ' + body;
      ctx.fillStyle = '#d6e2d8';
      ctx.fillText('SCORE', tx, 350);
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowOffsetY = 8;
      cardText(ctx, stats.scoreText || '0', tx, 455, tw, 170, '700', display, '#ffd026');
      ctx.shadowColor = 'transparent';
      ctx.shadowOffsetY = 0;
      pill(ctx, tx, 590, stats.sub || '', 30, 'rgba(255,255,255,0.14)', '#ffffff', true);
      cardText(ctx, stats.footer || '', tx, 662, tw, 26, '700', body, '#b6f3d0');
      cardText(ctx, legend.name, tx, 775, tw, 50, '700', display, '#ffffff');
      cardText(ctx, legend.title || '', tx, 830, tw, 27, '700', body, '#b6f3d0');
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      roundRect(ctx, tx - 235, 888, 470, 118, 26);
      ctx.fill();
      cardText(ctx, 'Can you beat me?', tx, 928, 430, 36, '700', display, '#ffffff');
      cardText(ctx, SITE, tx, 972, 430, 25, '800', body, '#ffd026');
    }
    return canvas;
  }

  /* The picture a link to the game shows when it is pasted into a chat or feed. */
  function linkCard() {
    var W = 1200;
    var H = 630;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    cardBackdrop(ctx, W, H, 850, 330, 560);
    var order = ['amina', 'funmilayo', 'moremi', 'jaja', 'macaulay'];
    var spots = [{ x: 640, h: 470 }, { x: 1085, h: 460 }, { x: 760, h: 500 }, { x: 975, h: 520 }, { x: 865, h: 560 }];
    for (var i = 0; i < order.length; i++) {
      var legend = window.NLR.legendById(order[i]);
      if (legend) cardHero(ctx, legend, spots[i].x, 612, spots[i].h);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffd026';
    ctx.font = '700 104px Fredoka, sans-serif';
    ctx.fillText('Naija', 78, 150);
    ctx.fillText('Legends', 78, 252);
    ctx.fillText('Rush', 78, 354);
    ctx.shadowColor = 'transparent';
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Run Lagos as Nigeria's legends", 80, 446);
    ctx.fillStyle = '#ffd026';
    roundRect(ctx, 78, 492, 372, 62, 31);
    ctx.fill();
    ctx.fillStyle = '#1e1b08';
    ctx.font = '800 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Play free in your browser', 108, 524);
    return canvas;
  }

  window.NLR = window.NLR || {};
  window.NLR.draw = {
    render: render,
    figure: legendFigure,
    portrait: portrait,
    hero: hero,
    shareCard: shareCard,
    linkCard: linkCard,
    known: { silhouettes: SILHOUETTES, headwear: HEADWEAR }
  };
})();
