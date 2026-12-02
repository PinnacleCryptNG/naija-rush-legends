/* Third-person Lagos street. Procedural legends stand in until a GLB is dropped in. */
(function () {
  'use strict';

  var THREE = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var clockTime = 0;
  var scroll = 0;
  var presentation = { screen: 'menu', legendId: 'macaulay' };
  var reduce = false;
  var rigs = {};
  var buildingsMesh = null;
  var peopleMesh = null;
  var _euler = null;
  var obstaclePools = {};
  var billboards = [];
  var banners = [];
  var coins = null;
  var texCache = {};
  var loader = null;
  var boardMat = null;
  var bannerMat = null;
  var shieldMat = null;
  var horseGeo = null;
  var magnetMat = null;
  var badgeGeo = null;
  var badgeMat = null;
  var wingMat = null;
  var springMat = null;
  var shared = null;
  var poolCursor = null;
  var pickupMeshes = null;
  var pickupCount = null;
  var sun = null;
  var hemi = null;
  var fog = null;
  var skyMat = null;
  var roadMat = null;
  var lastBiome = -1;
  var ready = false;
  var LANE = 1.82;
  var PICK_KINDS = ['naira', 'jollof', 'pmagnet', 'pshield', 'pdouble', 'pspring', 'pglider'];
  var skyColor = null;

  var _v = null;
  var _look = null;
  var _ray = null;
  var _ndc = null;
  var _quat = null;
  var _mat = null;
  var _scl = null;

  var BIOMES = [
    { fog: 0xf0d7a8, sun: 0xffc56b, skyTop: '#2a4a66', skyBot: '#ffc56b', hemi: 0xfff4e0, ground: 0xc4b49a, near: 28, far: 110, name: 'Lagos Golden Hour' },
    { fog: 0xd9d0c0, sun: 0xffe0b0, skyTop: '#4d5c48', skyBot: '#e7d7c0', hemi: 0xfff0d8, ground: 0xb7aa96, near: 26, far: 100, name: 'Abeokuta Olumo Rock' },
    { fog: 0xefe6d4, sun: 0xfff6df, skyTop: '#d5d0c4', skyBot: '#f7f1e4', hemi: 0xfff8ee, ground: 0xd9d0c0, near: 22, far: 90, name: 'Zazzau Harmattan' },
    { fog: 0x2a3c55, sun: 0xfff3d0, skyTop: '#0b1220', skyBot: '#1e3a5f', hemi: 0xffe7c2, ground: 0x6b5a48, near: 18, far: 80, name: 'Lagos Neon Night' }
  ];

  function canvasTex(w, h, draw, repeatY) {
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    if (repeatY) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1, repeatY);
    }
    return tex;
  }

  function mat(color, rough, metal, map) {
    return new THREE.MeshStandardMaterial({
      color: color,
      roughness: rough == null ? 0.55 : rough,
      metalness: metal || 0,
      map: map || null
    });
  }

  function addMesh(parent, geo, material, x, y, z) {
    var mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    parent.add(mesh);
    return mesh;
  }

  function pivot(parent, x, y, z) {
    var group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }

  function paintAnkara(ctx, w, h) {
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1d4ed8';
    for (var i = 0; i < 18; i++) {
      ctx.save();
      ctx.translate((i % 6) * 22 + 8, Math.floor(i / 6) * 28 + 10);
      ctx.rotate(-0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffd026';
    for (var d = 0; d < 20; d++) ctx.fillRect((d * 17) % w, (d * 29) % h, 3, 3);
  }

  function paintDanfo(ctx, w, h) {
    ctx.fillStyle = '#f5c400';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, h * 0.42, w, h * 0.12);
    ctx.fillStyle = '#7c4a12';
    ctx.beginPath();
    ctx.arc(40, 30, 10, 0, 7);
    ctx.arc(180, 70, 14, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(18, 16, 70, 28);
    ctx.fillRect(110, 16, 70, 28);
    ctx.fillStyle = '#111';
    ctx.font = '700 28px sans-serif';
    ctx.fillText('DANFO', 16, h - 18);
  }

  function paintSign(ctx, w, h, label) {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd026';
    ctx.fillRect(0, 0, w, 8);
    ctx.fillRect(0, h - 8, w, 8);
    ctx.fillStyle = '#fff';
    ctx.font = '700 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2);
  }

  function paintPlaceholder(ctx, w, h) {
    ctx.fillStyle = '#008751';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffd026';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#fff';
    ctx.font = '700 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('YOUR BRAND HERE', w / 2, h / 2);
  }

  function paintRoad(ctx, w, h) {
    ctx.fillStyle = '#c5ced6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b0bac4';
    for (var i = 0; i < 180; i++) ctx.fillRect((i * 37) % w, (i * 53) % h, 3, 2);
    ctx.fillStyle = '#f8fafc';
    for (var y = 0; y < h; y += 64) {
      ctx.fillRect(w * 0.33 - 3, y, 5, 28);
      ctx.fillRect(w * 0.66 - 2, y, 5, 28);
    }
    ctx.fillStyle = '#f5c400';
    ctx.fillRect(6, 0, 7, h);
    ctx.fillRect(w - 13, 0, 7, h);
  }

  function paintSky(biome) {
    return canvasTex(8, 256, function (ctx, w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, biome.skyTop);
      g.addColorStop(1, biome.skyBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  function buildRunner(legend) {
    var skin = mat(legend.palette.skin, 0.58, 0.02);
    var rig = {
      root: new THREE.Group(),
      bones: [],
      mixer: null,
      model: null
    };
    var bob = new THREE.Group();
    rig.root.add(bob);
    rig.bob = bob;
    var hips = pivot(bob, 0, 0.58, 0);
    rig.legL = pivot(hips, -0.12, 0, 0);
    rig.legR = pivot(hips, 0.12, 0, 0);
    var torso = new THREE.Group();
    torso.position.y = 0.28;
    hips.add(torso);
    rig.torso = torso;
    rig.armL = pivot(torso, -0.26, 0.32, 0);
    rig.armR = pivot(torso, 0.26, 0.32, 0);
    rig.head = pivot(torso, 0, 0.5, 0);
    var limb = new THREE.CapsuleGeometry(0.075, 0.32, 3, 8);
    var headGeo = new THREE.SphereGeometry(0.25, 22, 16);
    addMesh(rig.legL, limb, skin, 0, -0.26, 0);
    addMesh(rig.legR, limb, skin, 0, -0.26, 0);
    addMesh(rig.armL, limb, skin, 0, -0.24, 0);
    addMesh(rig.armR, limb, skin, 0, -0.24, 0);
    addMesh(rig.head, headGeo, skin, 0, 0.02, 0);
    addMesh(rig.legL, new THREE.BoxGeometry(0.14, 0.08, 0.24), mat(legend.id === 'macaulay' ? 0x6b3e26 : 0x3f2a1d, 0.45, 0.15), 0, -0.48, 0.04);
    addMesh(rig.legR, new THREE.BoxGeometry(0.14, 0.08, 0.24), mat(legend.id === 'macaulay' ? 0x6b3e26 : 0x3f2a1d, 0.45, 0.15), 0, -0.48, 0.04);

    var eye = mat(0x1c120c, 0.4, 0);
    addMesh(rig.head, new THREE.SphereGeometry(0.035, 8, 8), eye, -0.08, 0.04, 0.2);
    addMesh(rig.head, new THREE.SphereGeometry(0.035, 8, 8), eye, 0.08, 0.04, 0.2);
    var smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 10, Math.PI), mat(0x6b3328, 0.5, 0));
    smile.position.set(0, -0.06, 0.2);
    smile.rotation.z = Math.PI;
    rig.head.add(smile);

    if (legend.costume === 'suit') {
      var cream = mat(0xe7e1d1, 0.48, 0.04);
      addMesh(torso, new THREE.BoxGeometry(0.52, 0.48, 0.28), cream, 0, 0.05, 0);
      addMesh(hips, new THREE.BoxGeometry(0.16, 0.36, 0.18), cream, -0.1, -0.12, 0);
      addMesh(hips, new THREE.BoxGeometry(0.16, 0.36, 0.18), cream, 0.1, -0.12, 0);
      addMesh(hips, new THREE.BoxGeometry(0.18, 0.06, 0.2), mat(0xc8c0b0, 0.5, 0), -0.1, -0.32, 0);
      addMesh(hips, new THREE.BoxGeometry(0.18, 0.06, 0.2), mat(0xc8c0b0, 0.5, 0), 0.1, -0.32, 0);
      addMesh(torso, new THREE.BoxGeometry(0.1, 0.06, 0.04), mat(0xb91c1c, 0.4, 0.1), 0, 0.22, 0.15);
      addMesh(rig.head, new THREE.SphereGeometry(0.22, 16, 12), mat(0xf8fafc, 0.7, 0), 0, 0.12, -0.02);
      addMesh(rig.head, new THREE.BoxGeometry(0.16, 0.04, 0.04), mat(0xf8fafc, 0.6, 0), 0, -0.02, 0.22);
      var glass = mat(0xffd026, 0.2, 0.6);
      var ring = new THREE.TorusGeometry(0.045, 0.008, 6, 12);
      addMesh(rig.head, ring, glass, -0.08, 0.04, 0.22);
      addMesh(rig.head, ring, glass, 0.08, 0.04, 0.22);
    } else if (legend.costume === 'wrapper') {
      var red = mat(0xb91c1c, 0.45, 0.08);
      var gold = mat(0xffd026, 0.32, 0.72);
      addMesh(torso, new THREE.CylinderGeometry(0.2, 0.28, 0.42, 10), red, 0, 0.02, 0);
      addMesh(hips, new THREE.CylinderGeometry(0.16, 0.34, 0.5, 12), red, 0, -0.05, 0);
      addMesh(torso, new THREE.TorusGeometry(0.18, 0.025, 6, 12), gold, 0, 0.16, 0);
      addMesh(torso, new THREE.TorusGeometry(0.2, 0.03, 6, 14), mat(0xff5a36, 0.4, 0.35), 0, -0.02, 0);
      addMesh(rig.head, new THREE.ConeGeometry(0.16, 0.38, 7), gold, 0, 0.32, 0);
      for (var bead = -2; bead <= 2; bead++) {
        addMesh(rig.head, new THREE.SphereGeometry(0.03, 8, 8), mat(0xff5a36, 0.35, 0.4), bead * 0.05, 0.16, 0.12);
      }
      addMesh(rig.armL, new THREE.TorusGeometry(0.06, 0.015, 6, 10), gold, 0, -0.16, 0);
      addMesh(rig.armR, new THREE.TorusGeometry(0.06, 0.015, 6, 10), gold, 0, -0.16, 0);
    } else if (legend.costume === 'ankara') {
      var cloth = mat(0xffffff, 0.55, 0.02, canvasTex(128, 84, paintAnkara));
      addMesh(torso, new THREE.BoxGeometry(0.46, 0.36, 0.24), cloth, 0, 0.08, 0);
      addMesh(hips, new THREE.CylinderGeometry(0.18, 0.36, 0.55, 12), cloth, 0, -0.02, 0);
      var gele = mat(0xffd026, 0.35, 0.55);
      addMesh(rig.head, new THREE.SphereGeometry(0.3, 14, 10), gele, 0, 0.12, 0);
      addMesh(rig.head, new THREE.SphereGeometry(0.16, 10, 8), gele, -0.12, 0.18, 0);
      addMesh(torso, new THREE.TorusGeometry(0.16, 0.018, 6, 12), mat(0xf8fafc, 0.3, 0.5), 0, 0.02, 0);
    } else if (legend.costume === 'warrior') {
      var indigo = mat(0x1e3a8a, 0.42, 0.2);
      var goldW = mat(0xffd026, 0.3, 0.7);
      addMesh(torso, new THREE.BoxGeometry(0.48, 0.42, 0.26), indigo, 0, 0.06, 0);
      addMesh(torso, new THREE.BoxGeometry(0.5, 0.08, 0.28), goldW, 0, -0.08, 0);
      addMesh(hips, new THREE.BoxGeometry(0.14, 0.4, 0.16), indigo, -0.1, -0.1, 0);
      addMesh(hips, new THREE.BoxGeometry(0.14, 0.4, 0.16), indigo, 0.1, -0.1, 0);
      addMesh(rig.head, new THREE.SphereGeometry(0.2, 12, 10), goldW, 0, 0.1, 0);
      var spear = addMesh(rig.armR, new THREE.CylinderGeometry(0.015, 0.015, 1.3, 6), goldW, 0.08, 0.2, 0);
      spear.rotation.z = 0.15;
    } else {
      var green = mat(0x065f46, 0.45, 0.12);
      var chain = mat(0xffd026, 0.28, 0.8);
      addMesh(torso, new THREE.BoxGeometry(0.5, 0.55, 0.3), green, 0, 0.02, 0);
      addMesh(hips, new THREE.CylinderGeometry(0.22, 0.32, 0.45, 10), green, 0, -0.08, 0);
      addMesh(torso, new THREE.TorusGeometry(0.2, 0.028, 6, 12), chain, 0, 0.05, 0);
      addMesh(rig.head, new THREE.CylinderGeometry(0.18, 0.2, 0.16, 10), mat(0xb42318, 0.45, 0.15), 0, 0.2, 0);
      addMesh(rig.head, new THREE.BoxGeometry(0.28, 0.04, 0.22), chain, 0, 0.12, 0);
    }

    var fx = new THREE.Group();
    rig.fxShield = new THREE.Mesh(new THREE.SphereGeometry(0.92, 10, 8), shieldMat);
    rig.fxShield.position.y = 1.05;
    rig.fxShield.visible = false;
    fx.add(rig.fxShield);
    rig.fxMagnet = new THREE.Mesh(horseGeo, magnetMat);
    rig.fxMagnet.position.set(0, 1.72, -0.2);
    rig.fxMagnet.visible = false;
    fx.add(rig.fxMagnet);
    rig.fxBadge = new THREE.Mesh(badgeGeo, badgeMat);
    rig.fxBadge.position.set(0, 1.15, -0.28);
    rig.fxBadge.visible = false;
    fx.add(rig.fxBadge);
    rig.fxWings = new THREE.Group();
    addMesh(rig.fxWings, new THREE.BoxGeometry(0.55, 0.08, 0.28), wingMat, -0.55, 1.15, -0.15);
    addMesh(rig.fxWings, new THREE.BoxGeometry(0.55, 0.08, 0.28), wingMat, 0.55, 1.15, -0.15);
    rig.fxWings.visible = false;
    fx.add(rig.fxWings);
    rig.fxSprings = new THREE.Group();
    addMesh(rig.fxSprings, new THREE.BoxGeometry(0.16, 0.08, 0.26), springMat, -0.12, 0.12, -0.12);
    addMesh(rig.fxSprings, new THREE.BoxGeometry(0.16, 0.08, 0.26), springMat, 0.12, 0.12, -0.12);
    rig.fxSprings.visible = false;
    fx.add(rig.fxSprings);
    rig.root.add(fx);
    rig.root.userData.rig = rig;
    scene.add(rig.root);
    rigs[legend.id] = rig;
    return rig;
  }

  function tryLoad(id, rig) {
    if (!loader) return;
    loader.load('assets/models/' + id + '.glb', function (gltf) {
      var model = gltf.scene;
      var box = new THREE.Box3().setFromObject(model);
      var height = Math.max(0.001, box.max.y - box.min.y);
      var scale = 1.75 / height;
      model.scale.setScalar(scale);
      model.position.y = -box.min.y * scale;
      var tris = 0;
      model.traverse(function (obj) {
        if (obj.isMesh) {
          obj.castShadow = true;
          if (obj.geometry && obj.geometry.index) tris += obj.geometry.index.count / 3;
        }
        var name = (obj.name || '').toLowerCase();
        if (obj.isBone && (name.indexOf('arm') !== -1 || name.indexOf('leg') !== -1 || name.indexOf('upleg') !== -1)) {
          rig.bones.push(obj);
        }
      });
      if (tris > 80000) console.warn(id + '.glb is very heavy (' + Math.round(tris) + ' triangles). Decimate it under about 5MB for phones.');
      rig.bob.visible = false;
      rig.root.add(model);
      rig.model = model;
      if (gltf.animations && gltf.animations.length) {
        rig.mixer = new THREE.AnimationMixer(model);
        var clip = THREE.AnimationClip.findByName(gltf.animations, 'Run') || gltf.animations[0];
        rig.mixer.clipAction(clip).play();
      }
    }, undefined, function () { /* procedural stand-in stays */ });
  }

  function makeDanfo(long) {
    var group = new THREE.Group();
    var len = long ? 7.4 : 3.6;
    var body = addMesh(group, shared.busBody, shared.yellow, 0, 1.05, -len / 2);
    body.scale.set(1, 1, len / 3.6);
    body.castShadow = true;
    var stripe = addMesh(group, shared.busStripe, shared.black, 0, 1.18, -len / 2);
    stripe.scale.set(1, 1, len / 3.6);
    var rack = addMesh(group, shared.rack, shared.black, 0, 1.92, -len / 2);
    rack.scale.set(1, 1, (len - 0.5) / 3.2);
    addMesh(group, shared.window, shared.glass, 0, 1.48, -len * 0.35);
    addMesh(group, shared.window, shared.glass, 0, 1.48, -len * 0.7);
    addMesh(group, shared.wheel, shared.rubber, -0.72, 0.3, -0.55);
    addMesh(group, shared.wheel, shared.rubber, 0.72, 0.3, -0.55);
    addMesh(group, shared.wheel, shared.rubber, -0.72, 0.3, -len + 0.55);
    addMesh(group, shared.wheel, shared.rubber, 0.72, 0.3, -len + 0.55);
    addMesh(group, shared.lampGeo, shared.tail, -0.42, 0.72, 0.06);
    addMesh(group, shared.lampGeo, shared.tail, 0.42, 0.72, 0.06);
    addMesh(group, shared.lampGeo, shared.lamp, -0.42, 0.72, -len - 0.02);
    addMesh(group, shared.lampGeo, shared.lamp, 0.42, 0.72, -len - 0.02);
    if (long) {
      var wedge = addMesh(group, shared.wedge, shared.black, 0, 0.95, -0.2);
      wedge.rotation.x = -0.62;
    }
    group.userData.kind = long ? 'ramp' : 'danfo';
    group.visible = false;
    scene.add(group);
    return group;
  }

  function makeSimple(kind) {
    var group = new THREE.Group();
    if (kind === 'keke') {
      addMesh(group, shared.kekeBody, shared.yellow, 0, 0.62, -1.05);
      addMesh(group, shared.kekeCanopy, shared.green, 0, 1.35, -0.85);
      addMesh(group, shared.kekeCabin, shared.kekeGlass, 0, 1.05, -0.7);
      addMesh(group, shared.wheel, shared.rubber, -0.62, 0.28, -0.45);
      addMesh(group, shared.wheel, shared.rubber, 0.62, 0.28, -0.45);
      addMesh(group, shared.wheel, shared.rubber, 0, 0.28, -1.85);
      addMesh(group, shared.lampGeo, shared.lamp, 0, 0.55, -2.05);
    } else if (kind === 'okada') {
      group.scale.setScalar(1.25);
      addMesh(group, shared.bikeFrame, shared.yellow, 0, 0.62, -0.7);
      addMesh(group, shared.bikeWheel, shared.rubber, 0, 0.32, 0.15);
      addMesh(group, shared.bikeWheel, shared.rubber, 0, 0.32, -1.45);
      addMesh(group, shared.rider, shared.riderMat, 0, 0.95, -0.55);
      addMesh(group, shared.helmet, shared.black, 0, 1.28, -0.55);
      addMesh(group, shared.lampGeo, shared.lamp, 0, 0.7, -1.7);
    } else if (kind === 'generator') {
      addMesh(group, new THREE.BoxGeometry(0.9, 0.7, 0.7), mat(0x3f4d46, 0.6, 0.2), 0, 0.4, -0.3);
      addMesh(group, new THREE.BoxGeometry(0.22, 0.28, 0.22), mat(0xff5a36, 0.45, 0.15), 0.28, 0.85, -0.2);
    } else if (kind === 'barrier') {
      var bar = addMesh(group, new THREE.BoxGeometry(1.4, 0.28, 0.18), mat(0xf5c400, 0.45, 0.1), 0, 0.32, 0);
      bar.material = mat(0xffffff, 0.4, 0.05, canvasTex(128, 32, function (ctx, w, h) {
        for (var i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 ? '#111' : '#f5c400';
          ctx.fillRect(i * 16, 0, 16, h);
        }
      }));
    } else if (kind === 'cone') {
      addMesh(group, new THREE.ConeGeometry(0.22, 0.55, 8), mat(0xf97316, 0.45, 0.05), 0, 0.28, 0);
    } else if (kind === 'pothole') {
      var hole = addMesh(group, new THREE.CircleGeometry(0.55, 16), mat(0x0b1020, 0.9, 0), 0, 0.02, 0);
      hole.rotation.x = -Math.PI / 2;
      hole.castShadow = false;
    } else if (kind === 'bridge') {
      addMesh(group, new THREE.BoxGeometry(0.12, 1.6, 0.12), mat(0x334155, 0.5, 0.2), -0.7, 0.8, 0);
      addMesh(group, new THREE.BoxGeometry(0.12, 1.6, 0.12), mat(0x334155, 0.5, 0.2), 0.7, 0.8, 0);
      var sign = addMesh(group, new THREE.BoxGeometry(1.8, 0.42, 0.08), mat(0xffffff, 0.4, 0.1), 0, 1.55, 0);
      sign.material = mat(0xffffff, 0.4, 0.05, canvasTex(256, 64, function (ctx, w, h) {
        paintSign(ctx, w, h, Math.random() > 0.5 ? 'THIRD MAINLAND' : 'OSHODI-IKEJA');
      }));
    }
    group.visible = false;
    scene.add(group);
    return group;
  }

  function makeBoard(wide) {
    var group = new THREE.Group();
    var w = wide ? 6.6 : 6.2;
    var h = wide ? 1.7 : 3.5;
    var y = h / 2 + 1.35;
    addMesh(group, new THREE.BoxGeometry(w + 0.28, h + 0.28, 0.16), shared.frameMat, 0, y, 0);
    var face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), (wide ? bannerMat : boardMat).clone());
    face.position.set(0, y, 0.1);
    group.add(face);
    addMesh(group, shared.post, shared.frameMat, -w * 0.32, 1.15, 0);
    addMesh(group, shared.post, shared.frameMat, w * 0.32, 1.15, 0);
    group.userData.face = face;
    group.userData.seen = 0;
    group.userData.counted = false;
    group.userData.format = wide ? 'banner-4x1' : 'billboard-16x9';
    scene.add(group);
    return group;
  }

  function applyAd(board) {
    var slot = window.NLR.ads ? window.NLR.ads.pick(board.userData.format) : null;
    var face = board.userData.face;
    board.userData.ad = slot || { id: 'placeholder', alt: 'Your brand here', link: '' };
    board.userData.seen = 0;
    board.userData.counted = false;
    var fallback = board.userData.format === 'banner-4x1' ? bannerMat.map : boardMat.map;
    if (!slot || !slot.image) {
      face.material.map = fallback;
      face.material.needsUpdate = true;
      return;
    }
    if (texCache[slot.image]) {
      face.material.map = texCache[slot.image];
      face.material.needsUpdate = true;
      return;
    }
    new THREE.TextureLoader().load(slot.image, function (tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
      texCache[slot.image] = tex;
      face.material.map = tex;
      face.material.needsUpdate = true;
    });
  }

  function buildWorld() {
    shieldMat = new THREE.MeshLambertMaterial({ color: 0x22c55e, transparent: true, opacity: 0.34, depthWrite: false });
    horseGeo = new THREE.TorusGeometry(0.16, 0.045, 6, 10, Math.PI * 1.35);
    magnetMat = new THREE.MeshLambertMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.35 });
    badgeGeo = new THREE.CircleGeometry(0.16, 12);
    badgeMat = new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, function (ctx, w, h) {
      ctx.fillStyle = '#ffd026';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b08';
      ctx.font = '700 72px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2×', w / 2, h / 2 + 4);
    }), side: THREE.DoubleSide });
    wingMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.25 });
    springMat = new THREE.MeshLambertMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.4 });
    shared = {
      yellow: mat(0xffffff, 0.5, 0, canvasTex(256, 128, paintDanfo)),
      black: mat(0x111827, 0.65, 0.05),
      rubber: mat(0x1c1917, 0.85, 0),
      glass: mat(0x1e3a5f, 0.25, 0.1),
      green: mat(0x15803d, 0.5, 0.02),
      kekeGlass: mat(0xdbeafe, 0.35, 0.05),
      riderMat: mat(0x8d5a3c, 0.6, 0),
      frameMat: mat(0xf8fafc, 0.45, 0.08),
      busBody: new THREE.BoxGeometry(1.55, 1.45, 3.6),
      busStripe: new THREE.BoxGeometry(1.6, 0.2, 3.6),
      rack: new THREE.BoxGeometry(1.35, 0.1, 3.2),
      window: new THREE.BoxGeometry(1.2, 0.42, 0.9),
      wedge: new THREE.BoxGeometry(1.4, 0.12, 1.7),
      wheel: new THREE.CylinderGeometry(0.3, 0.3, 0.16, 8),
      lampGeo: new THREE.SphereGeometry(0.09, 8, 6),
      kekeBody: new THREE.BoxGeometry(1.25, 0.55, 2.15),
      kekeCanopy: new THREE.BoxGeometry(1.35, 0.12, 1.45),
      kekeCabin: new THREE.BoxGeometry(1.15, 0.55, 1.15),
      bikeFrame: new THREE.BoxGeometry(0.28, 0.32, 1.7),
      bikeWheel: new THREE.TorusGeometry(0.34, 0.07, 6, 10),
      rider: new THREE.BoxGeometry(0.36, 0.48, 0.28),
      helmet: new THREE.SphereGeometry(0.18, 8, 6),
      post: new THREE.CylinderGeometry(0.07, 0.07, 2.3, 6)
    };
    shared.wheel.rotateZ(Math.PI / 2);
    shared.lamp = mat(0xfff6d0, 0.4, 0);
    shared.lamp.emissive = new THREE.Color(0xfff4c4);
    shared.lamp.emissiveIntensity = 0.65;
    shared.tail = mat(0xdc2626, 0.45, 0);
    shared.tail.emissive = new THREE.Color(0xb91c1c);
    shared.tail.emissiveIntensity = 0.55;
    roadMat = mat(0xffffff, 0.9, 0, canvasTex(128, 512, paintRoad, 20));
    var road = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 180), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.z = -50;
    road.receiveShadow = true;
    scene.add(road);
    var kerbMat = mat(0xe7e0d4, 0.92, 0);
    var kerbL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 180), kerbMat);
    kerbL.position.set(-3.7, 0.08, -50);
    kerbL.receiveShadow = true;
    scene.add(kerbL);
    var kerbR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 180), kerbMat);
    kerbR.position.set(3.7, 0.08, -50);
    kerbR.receiveShadow = true;
    scene.add(kerbR);
    var shoulder = new THREE.Mesh(new THREE.PlaneGeometry(28, 180), mat(0x3a3228, 0.95, 0));
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.y = -0.02;
    shoulder.position.z = -50;
    shoulder.receiveShadow = true;
    scene.add(shoulder);

    var sky = new THREE.Mesh(new THREE.SphereGeometry(90, 16, 12), skyMat);
    sky.material.side = THREE.BackSide;
    sky.material.fog = false;
    scene.add(sky);
    skyMat.userData.sky = sky;

    var buildingGeo = new THREE.BoxGeometry(1, 1, 1);
    var buildingMat = mat(0x1e293b, 0.8, 0.05);
    var buildings = new THREE.InstancedMesh(buildingGeo, buildingMat, 18);
    buildings.castShadow = false;
    buildings.receiveShadow = true;
    scene.add(buildings);
    buildingsMesh = buildings;
    buildings.userData.bases = [];
    for (var i = 0; i < 18; i++) buildings.userData.bases.push({ base: 8 + i * 8, side: i % 2 === 0 ? -1 : 1, h: 3 + (i % 5) * 1.3, w: 2.2 + (i % 3) });
    var palm = new THREE.Group();
    addMesh(palm, new THREE.CylinderGeometry(0.08, 0.12, 2.4, 6), mat(0x6b4423, 0.8, 0), 0, 1.2, 0);
    addMesh(palm, new THREE.SphereGeometry(0.55, 8, 6), mat(0x008751, 0.7, 0), 0, 2.5, 0);
    for (var p = 0; p < 10; p++) {
      var copy = palm.clone(true);
      copy.userData.base = 6 + p * 12;
      copy.userData.side = p % 2 === 0 ? -1 : 1;
      scene.add(copy);
      billboards.push(copy);
      copy.userData.kind = 'palm';
    }

    var stallNames = ['MAMA PUT', 'SUYA SPOT', 'LAGOS TAILOR', 'PHARMACY', 'ANKARA HUB'];
    for (var s = 0; s < stallNames.length; s++) {
      var stall = new THREE.Group();
      addMesh(stall, new THREE.BoxGeometry(1.6, 1.1, 1.2), mat(0xfff7ed, 0.6, 0.02), 0, 0.7, 0);
      var label = addMesh(stall, new THREE.PlaneGeometry(1.4, 0.36), mat(0xffffff, 0.5, 0), 0, 1.15, 0.61);
      label.material = mat(0xffffff, 0.5, 0, canvasTex(256, 64, function (ctx, w, h) {
        ctx.fillStyle = '#008751';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffd026';
        ctx.font = '700 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(stallNames[s], w / 2, h / 2);
      }));
      stall.userData.base = 14 + s * 18;
      stall.userData.side = s % 2 === 0 ? -1 : 1;
      stall.userData.kind = 'stall';
      scene.add(stall);
      billboards.push(stall);
    }

    var personGeo = new THREE.CapsuleGeometry(0.16, 0.5, 3, 6);
    var people = new THREE.InstancedMesh(personGeo, mat(0x8d5a3c, 0.6, 0), 12);
    people.userData.bases = [];
    for (var n = 0; n < 12; n++) people.userData.bases.push({ base: 10 + n * 9, side: n % 2 ? 1 : -1 });
    scene.add(people);
    peopleMesh = people;

    ['danfo', 'ramp', 'keke', 'okada', 'generator', 'barrier', 'cone', 'pothole', 'bridge'].forEach(function (kind) {
      obstaclePools[kind] = [];
      for (var k = 0; k < 5; k++) {
        obstaclePools[kind].push(kind === 'danfo' || kind === 'ramp' ? makeDanfo(kind === 'ramp') : makeSimple(kind));
      }
    });

    for (var b = 0; b < 4; b++) {
      var board = makeBoard(false);
      board.userData.base = 20 + b * 28;
      board.userData.side = b % 2 === 0 ? -1 : 1;
      applyAd(board);
      banners.push(board);
      billboards.push(board);
    }
    for (var c = 0; c < 3; c++) {
      var banner = makeBoard(true);
      banner.userData.base = 30 + c * 34;
      banner.userData.side = c % 2 === 0 ? 1 : -1;
      applyAd(banner);
      banners.push(banner);
      billboards.push(banner);
    }

    poolCursor = { danfo: 0, ramp: 0, keke: 0, okada: 0, generator: 0, barrier: 0, cone: 0, pothole: 0, bridge: 0 };
    pickupCount = { naira: 0, jollof: 0, pmagnet: 0, pshield: 0, pdouble: 0, pspring: 0, pglider: 0 };
    var coinMat = mat(0xffd026, 0.4, 0);
    coinMat.emissive = new THREE.Color(0xffd026);
    coinMat.emissiveIntensity = 0.45;
    var jollofMat = new THREE.MeshLambertMaterial({ color: 0xff5a36, emissive: 0xc2410c, emissiveIntensity: 0.35 });
    var shieldPick = new THREE.MeshLambertMaterial({ color: 0x22c55e, emissive: 0x166534, emissiveIntensity: 0.45, transparent: true, opacity: 0.8 });
    var springPick = new THREE.MeshLambertMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.4 });
    var kiteMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.35 });
    function picks(geo, material) {
      var mesh = new THREE.InstancedMesh(geo, material, 16);
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    }
    pickupMeshes = {
      naira: picks(new THREE.TorusGeometry(0.22, 0.07, 6, 12), coinMat),
      jollof: picks(new THREE.SphereGeometry(0.22, 8, 6), jollofMat),
      pmagnet: picks(horseGeo, magnetMat),
      pshield: picks(new THREE.SphereGeometry(0.28, 8, 6), shieldPick),
      pdouble: picks(new THREE.CircleGeometry(0.24, 12), badgeMat),
      pspring: picks(new THREE.BoxGeometry(0.42, 0.12, 0.22), springPick),
      pglider: picks(new THREE.OctahedronGeometry(0.28, 0), kiteMat)
    };

    window.NLR.LEGENDS.forEach(buildRunner);
  }

  function applyBiome(index) {
    if (index === lastBiome) return;
    lastBiome = index;
    var biome = BIOMES[index] || BIOMES[0];
    fog.color.setHex(biome.fog);
    fog.near = biome.near;
    fog.far = biome.far;
    skyColor.set(biome.skyTop);
    sun.color.setHex(biome.sun);
    hemi.color.setHex(biome.hemi);
    hemi.groundColor.setHex(biome.ground);
    if (skyMat.userData.sky) {
      skyMat.map = paintSky(biome);
      skyMat.needsUpdate = true;
    }
  }

  function pose(rig, snap, legendId) {
    var playing = snap.phase === 'play' || snap.phase === 'count' || snap.phase === 'pause' || snap.phase === 'over';
    var show = playing ? snap.legend && snap.legend.id === legendId : presentation.legendId === legendId;
    rig.root.visible = !!show;
    if (!show) return;
    var lane = playing ? snap.laneT : 1;
    var x = (lane - 1) * LANE;
    var y = 0;
    if (snap.riding) y = 2.15;
    else if (snap.gliderT > 0) y = 2.6;
    else y = (snap.jumpH || 0) * 1.65;
    if (snap.sliding) y = Math.max(y, 0.15);
    rig.root.position.set(x, y, 0);
    var rate = playing ? 8 + (snap.speed || 0) * 0.05 : 7;
    var phase = reduce ? 0 : clockTime * rate;
    if (rig.mixer && playing && !snap.sliding && !(snap.jumpH > 0.2)) {
      rig.mixer.update(0.016);
    }
    if (rig.bob.visible !== false && rig.legL) {
      var swing = snap.sliding || snap.jumpH > 0.2 || reduce ? 0.2 : Math.sin(phase);
      rig.legL.rotation.x = swing * 0.9;
      rig.legR.rotation.x = -swing * 0.9;
      rig.armL.rotation.x = -swing * 0.7;
      rig.armR.rotation.x = swing * 0.7;
      rig.bob.position.y = snap.jumpH > 0.05 || snap.sliding ? 0 : Math.abs(Math.sin(phase * 2)) * 0.05;
      rig.torso.scale.y = snap.sliding ? 0.72 : 1;
    } else if (rig.model && !rig.mixer) {
      rig.model.position.y = (rig.model.userData.baseY || rig.model.position.y);
      if (!reduce && !snap.sliding) rig.model.rotation.z = Math.sin(phase) * 0.04;
    }
    for (var b = 0; b < rig.bones.length; b++) {
      var bone = rig.bones[b];
      if (bone.userData.baseX == null) bone.userData.baseX = bone.rotation.x;
      var dir = (bone.name || '').toLowerCase().indexOf('left') !== -1 ? 1 : -1;
      bone.rotation.x = bone.userData.baseX + Math.sin(phase) * 0.45 * dir;
    }
    rig.root.rotation.x = snap.sliding ? 1.05 : 0;
    rig.root.rotation.z = reduce ? 0 : (snap.lane - snap.laneT) * 0.18;
    if (snap.phase === 'over') rig.root.rotation.z = 0.7;
    var away = Math.PI;
    if (presentation.screen === 'select' && !playing) away += Math.sin(clockTime * 0.5) * 0.35;
    rig.root.rotation.y = away;
    if (rig.fxShield) {
      rig.fxShield.visible = playing && !!snap.shieldOn;
      rig.fxMagnet.visible = playing && (snap.magnetT > 0 || (snap.legend && snap.legend.power === 'magnet'));
      rig.fxBadge.visible = playing && (snap.doubleT > 0 || (snap.legend && snap.legend.power === 'double'));
      rig.fxWings.visible = playing && snap.gliderT > 0;
      rig.fxSprings.visible = playing && snap.springT > 0;
    }
  }

  function wrapProp(obj, span) {
    obj.userData.z = -obj.userData.base + scroll;
    if (obj.userData.z > 16) {
      obj.userData.base += span;
      obj.userData.z -= span;
      return true;
    }
    return false;
  }

  function render(snap, dt) {
    if (!ready) return;
    clockTime += dt || 0;
    scroll = snap.scroll || 0;
    applyBiome(snap.biome || 0);
    if (roadMat.map) roadMat.map.offset.y = scroll * 0.012;

    var playing = snap.phase === 'play' || snap.phase === 'count' || snap.phase === 'pause' || snap.phase === 'over';
    var ids = window.NLR.LEGENDS;
    for (var r = 0; r < ids.length; r++) {
      if (rigs[ids[r].id]) pose(rigs[ids[r].id], snap, ids[r].id);
    }

    var active = snap.legend && rigs[snap.legend.id] ? rigs[snap.legend.id].root.position : _v.set(0, 0, 0);
    var roof = playing && snap.riding ? 1 : 0;
    var glide = playing && snap.gliderT > 0 ? 1 : 0;
    var camX = playing ? active.x * 0.55 : 0;
    var camY = playing ? 3.2 + roof * 2.35 + glide * 1.5 : 2.35;
    var camZ = playing ? 6.15 + roof * 2.6 + glide * 1.2 : 4.4;
    camera.position.x += (camX - camera.position.x) * 0.12;
    camera.position.y += (camY - camera.position.y) * 0.08;
    camera.position.z += (camZ - camera.position.z) * 0.08;
    _look.set(playing ? active.x * 0.25 : 0, (playing ? 1.2 : 1.05) + roof * 1.7 + glide * 1.1, playing ? -11 : -2);
    camera.lookAt(_look);

    var kind;
    poolCursor.danfo = 0;
    poolCursor.ramp = 0;
    poolCursor.keke = 0;
    poolCursor.okada = 0;
    poolCursor.generator = 0;
    poolCursor.barrier = 0;
    poolCursor.cone = 0;
    poolCursor.pothole = 0;
    poolCursor.bridge = 0;
    var list = snap.obstacles || [];
    for (var i = 0; i < list.length; i++) {
      var ob = list[i];
      kind = obstaclePools[ob.kind] ? ob.kind : 'danfo';
      var pool = obstaclePools[kind];
      var mesh = pool[poolCursor[kind]++];
      if (!mesh) continue;
      mesh.visible = true;
      mesh.position.set((ob.lane - 1) * LANE, ob.kind === 'pothole' ? 0.03 : 0, -ob.z);
    }
    for (kind in obstaclePools) {
      for (var h = poolCursor[kind]; h < obstaclePools[kind].length; h++) obstaclePools[kind][h].visible = false;
    }

    var picks = snap.pickups || [];
    pickupCount.naira = 0;
    pickupCount.jollof = 0;
    pickupCount.pmagnet = 0;
    pickupCount.pshield = 0;
    pickupCount.pdouble = 0;
    pickupCount.pspring = 0;
    pickupCount.pglider = 0;
    for (var p = 0; p < picks.length; p++) {
      if (picks[p].got) continue;
      var pk = pickupMeshes[picks[p].kind] ? picks[p].kind : 'naira';
      var pi = pickupCount[pk];
      if (pi >= 16) continue;
      pickupCount[pk] = pi + 1;
      _scl.set(1, 1, 1);
      _euler.set(pk === 'pdouble' || pk === 'naira' ? Math.PI / 2 : 0, clockTime * 2 + p, 0);
      _quat.setFromEuler(_euler);
      _v.set((picks[p].lane - 1) * LANE, 0.95 + Math.sin(clockTime * 4 + p) * 0.08, -picks[p].z);
      _mat.compose(_v, _quat, _scl);
      pickupMeshes[pk].setMatrixAt(pi, _mat);
    }
    for (var pn = 0; pn < PICK_KINDS.length; pn++) {
      var pmesh = pickupMeshes[PICK_KINDS[pn]];
      pmesh.count = pickupCount[PICK_KINDS[pn]];
      if (pmesh.count) pmesh.instanceMatrix.needsUpdate = true;
    }

    for (var u = 0; u < billboards.length; u++) {
      var prop = billboards[u];
      var recycled = wrapProp(prop, prop.userData.kind === 'palm' || prop.userData.kind === 'stall' ? 120 : 110);
      var side = prop.userData.side || 1;
      var x = side * (prop.userData.format ? 4.15 : (prop.userData.kind === 'stall' ? 4.15 : 4.6));
      prop.position.set(x, 0, prop.userData.z);
      if (prop.userData.format) {
        prop.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        if (recycled) applyAd(prop);
        if (prop.userData.z < 3 && prop.userData.z > -20) {
          prop.userData.seen += dt || 0;
          if (!prop.userData.counted && prop.userData.seen > 1 && window.NLR.ads) {
            prop.userData.counted = true;
            window.NLR.ads.impression(prop.userData.ad && prop.userData.ad.id);
          }
        }
      }
    }

    if (buildingsMesh) {
      var bases = buildingsMesh.userData.bases;
      for (var b = 0; b < bases.length; b++) {
        var item = bases[b];
        var z = -item.base + scroll;
        if (z > 18) {
          item.base += 150;
          z -= 150;
        }
        _scl.set(item.w, item.h, 2.4);
        _quat.identity();
        _v.set(item.side * (6.5 + item.w * 0.3), item.h / 2, z);
        _mat.compose(_v, _quat, _scl);
        buildingsMesh.setMatrixAt(b, _mat);
      }
      buildingsMesh.instanceMatrix.needsUpdate = true;
    }
    if (peopleMesh) {
      var folks = peopleMesh.userData.bases;
      for (var f = 0; f < folks.length; f++) {
        var person = folks[f];
        var pz = -person.base + scroll * 1.05;
        if (pz > 14) {
          person.base += 110;
          pz -= 110;
        }
        _scl.set(1, 1, 1);
        _quat.identity();
        _v.set(person.side * 3.55, 0.55, pz);
        _mat.compose(_v, _quat, _scl);
        peopleMesh.setMatrixAt(f, _mat);
      }
      peopleMesh.instanceMatrix.needsUpdate = true;
    }

    sun.position.set(camera.position.x - 8, 14, 8);
    sun.target.position.set(camera.position.x, 0, -8);
    sun.target.updateMatrixWorld();
    renderer.render(scene, camera);
  }

  function tap(clientX, clientY) {
    if (!ready) return false;
    var rect = renderer.domElement.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _ray.setFromCamera(_ndc, camera);
    var faces = [];
    for (var i = 0; i < banners.length; i++) faces.push(banners[i].userData.face);
    var hits = _ray.intersectObjects(faces, false);
    if (!hits.length) return false;
    var ad = hits[0].object.parent.userData.ad;
    if (window.NLR.ads) window.NLR.ads.tap(ad);
    return true;
  }

  function init(container) {
    THREE = window.THREE;
    if (!THREE || !container) return;
    _v = new THREE.Vector3();
    _look = new THREE.Vector3();
    _ray = new THREE.Raycaster();
    _ndc = new THREE.Vector2();
    _quat = new THREE.Quaternion();
    _mat = new THREE.Matrix4();
    _scl = new THREE.Vector3(1, 1, 1);
    _euler = new THREE.Euler();
    try {
      reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (err) { reduce = false; }
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    skyColor = new THREE.Color(BIOMES[0].skyTop);
    scene.background = skyColor;
    fog = new THREE.Fog(BIOMES[0].fog, BIOMES[0].near, BIOMES[0].far);
    scene.fog = fog;
    camera = new THREE.PerspectiveCamera(58, 1, 0.1, 140);
    camera.position.set(0, 3.2, 6.15);
    hemi = new THREE.HemisphereLight(0xfff4e0, 0xc4b49a, 1.25);
    scene.add(hemi);
    scene.add(new THREE.AmbientLight(0xfff8ee, 0.55));
    sun = new THREE.DirectionalLight(0xffc56b, 1.55);
    sun.position.set(-8, 16, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    scene.add(sun);
    scene.add(sun.target);
    skyMat = new THREE.MeshBasicMaterial({ map: paintSky(BIOMES[0]) });
    boardMat = mat(0xffffff, 0.55, 0.05, canvasTex(512, 288, paintPlaceholder));
    bannerMat = mat(0xffffff, 0.55, 0.05, canvasTex(512, 128, paintPlaceholder));

    loader = new window.GLTFLoader();
    if (window.DRACOLoader) {
      var draco = new window.DRACOLoader();
      draco.setDecoderPath('js/vendor/addons/libs/draco/gltf/');
      loader.setDRACOLoader(draco);
    }
    if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);

    buildWorld();
    if (window.NLR.ads && window.NLR.ads.load) {
      window.NLR.ads.load().then(function () {
        for (var i = 0; i < banners.length; i++) applyAd(banners[i]);
      });
    }
    loadListedModels();
    ready = true;
    window.addEventListener('resize', resize);
    resize();
  }

  function resize() {
    if (!renderer || !camera) return;
    var parent = renderer.domElement.parentElement;
    var w = parent ? parent.clientWidth : window.innerWidth;
    var h = parent ? parent.clientHeight : window.innerHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
  }

  function loadListedModels() {
    fetch('assets/models/manifest.json').then(function (res) {
      if (!res.ok) return { files: [] };
      return res.json();
    }).then(function (data) {
      var files = (data && data.files) || [];
      var allow = {};
      for (var i = 0; i < files.length; i++) allow[files[i]] = true;
      var legends = window.NLR.LEGENDS || [];
      for (var n = 0; n < legends.length; n++) {
        if (allow[legends[n].id + '.glb'] && rigs[legends[n].id]) tryLoad(legends[n].id, rigs[legends[n].id]);
      }
    }).catch(function () {});
  }

  function setPresentation(screen, legendId) {
    presentation.screen = screen;
    if (legendId) presentation.legendId = legendId;
  }

  function biomeName(index) {
    return (BIOMES[index] || BIOMES[0]).name;
  }

  window.NLR = window.NLR || {};
  window.NLR.scene = {
    init: init,
    render: render,
    tap: tap,
    setPresentation: setPresentation,
    biomeName: biomeName
  };
})();
