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
  var sun = null;
  var hemi = null;
  var fog = null;
  var skyMat = null;
  var roadMat = null;
  var lastBiome = -1;
  var ready = false;
  var LANE = 1.82;

  var _v = null;
  var _look = null;
  var _ray = null;
  var _ndc = null;
  var _quat = null;
  var _mat = null;
  var _scl = null;

  var BIOMES = [
    { fog: 0xc4844a, sun: 0xffb15a, skyTop: '#16324a', skyBot: '#ffb15a', hemi: 0xffe0b0, name: 'Lagos Golden Hour' },
    { fog: 0x8d8474, sun: 0xf0d2a0, skyTop: '#3d4a3a', skyBot: '#c4b49a', hemi: 0xe7d7b8, name: 'Abeokuta Olumo Rock' },
    { fog: 0xd9d2c3, sun: 0xfff1d0, skyTop: '#c8c2b4', skyBot: '#f3ead6', hemi: 0xf5efe2, name: 'Zazzau Harmattan' },
    { fog: 0x0b1c3a, sun: 0x7dd3fc, skyTop: '#020617', skyBot: '#12324a', hemi: 0x38bdf8, name: 'Lagos Neon Night' }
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
    mesh.castShadow = true;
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
    ctx.fillStyle = '#2a3038';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < 400; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.05) + ')';
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    ctx.fillStyle = '#ffd026';
    for (var y = 0; y < h; y += 48) {
      ctx.fillRect(w * 0.33, y, 6, 26);
      ctx.fillRect(w * 0.66, y, 6, 26);
    }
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

    rig.root.userData.rig = rig;
    scene.add(rig.root);
    rigs[legend.id] = rig;
    tryLoad(legend.id, rig);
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
    var paint = mat(0xffffff, 0.48, 0.08, canvasTex(256, 128, paintDanfo));
    var len = long ? 7.2 : 3.5;
    var body = addMesh(group, new THREE.BoxGeometry(1.5, 1.7, len), paint, 0, 1.15, -len / 2);
    body.castShadow = true;
    addMesh(group, new THREE.BoxGeometry(1.52, 0.16, len), mat(0x111827, 0.6, 0.1), 0, 1.25, -len / 2);
    var glass = mat(0x0ea5e9, 0.15, 0.4);
    addMesh(group, new THREE.BoxGeometry(1.2, 0.38, len * 0.7), glass, 0, 1.55, -len / 2);
    var wheel = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
    wheel.rotateZ(Math.PI / 2);
    var rubber = mat(0x111827, 0.7, 0.1);
    addMesh(group, wheel, rubber, -0.7, 0.28, -0.6);
    addMesh(group, wheel, rubber, 0.7, 0.28, -0.6);
    addMesh(group, wheel, rubber, -0.7, 0.28, -len + 0.6);
    addMesh(group, wheel, rubber, 0.7, 0.28, -len + 0.6);
    var lamp = mat(0xfff4c4, 0.3, 0.1);
    lamp.emissive = new THREE.Color(0xfff4c4);
    lamp.emissiveIntensity = 1.4;
    addMesh(group, new THREE.SphereGeometry(0.08, 8, 8), lamp, -0.4, 0.7, 0.05);
    addMesh(group, new THREE.SphereGeometry(0.08, 8, 8), lamp, 0.4, 0.7, 0.05);
    if (long) {
      var wedge = addMesh(group, new THREE.BoxGeometry(1.45, 0.18, 1.4), mat(0x111827, 0.5, 0.2), 0, 0.7, -0.2);
      wedge.rotation.x = -0.55;
    }
    group.userData.kind = long ? 'ramp' : 'danfo';
    group.visible = false;
    scene.add(group);
    return group;
  }

  function makeSimple(kind) {
    var group = new THREE.Group();
    if (kind === 'keke') {
      addMesh(group, new THREE.BoxGeometry(1.35, 1.15, 2.1), mat(0xf5c400, 0.45, 0.1), 0, 0.85, -1);
      addMesh(group, new THREE.BoxGeometry(1.2, 0.7, 1.1), mat(0x16a34a, 0.4, 0.05), 0, 1.15, -0.7);
      addMesh(group, new THREE.CylinderGeometry(0.26, 0.26, 0.16, 10), mat(0x111, 0.7, 0), 0.7, 0.26, -0.4).rotateZ(Math.PI / 2);
      addMesh(group, new THREE.CylinderGeometry(0.26, 0.26, 0.16, 10), mat(0x111, 0.7, 0), -0.7, 0.26, -0.4).rotateZ(Math.PI / 2);
    } else if (kind === 'okada') {
      addMesh(group, new THREE.BoxGeometry(0.35, 0.35, 1.5), mat(0xf5c400, 0.4, 0.2), 0, 0.55, -0.6);
      addMesh(group, new THREE.TorusGeometry(0.28, 0.06, 6, 10), mat(0x111, 0.6, 0.1), 0, 0.28, 0.1);
      addMesh(group, new THREE.TorusGeometry(0.28, 0.06, 6, 10), mat(0x111, 0.6, 0.1), 0, 0.28, -1.2);
      addMesh(group, new THREE.SphereGeometry(0.16, 10, 8), mat(0x8d5a3c, 0.55, 0), 0, 0.95, -0.5);
      addMesh(group, new THREE.BoxGeometry(0.28, 0.16, 0.28), mat(0x111827, 0.5, 0.1), 0, 1.12, -0.5);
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
    var w = wide ? 5.4 : 4.6;
    var h = wide ? 1.35 : 2.6;
    var frame = addMesh(group, new THREE.BoxGeometry(w + 0.18, h + 0.18, 0.12), mat(0xf8fafc, 0.4, 0.15), 0, h / 2 + 1.8, 0);
    frame.castShadow = true;
    var face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), (wide ? bannerMat : boardMat).clone());
    face.position.y = h / 2 + 1.8;
    face.position.z = 0.07;
    group.add(face);
    addMesh(group, new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), mat(0x334155, 0.5, 0.3), 0, 1.1, 0);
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
    roadMat = mat(0xffffff, 0.86, 0.02, canvasTex(128, 512, paintRoad, 24));
    var road = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 180), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.z = -50;
    road.receiveShadow = true;
    scene.add(road);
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

    var coinGeo = new THREE.TorusGeometry(0.22, 0.07, 8, 14);
    coins = new THREE.InstancedMesh(coinGeo, mat(0xffd026, 0.35, 0.65), 24);
    coins.material.emissive = new THREE.Color(0xffd026);
    coins.material.emissiveIntensity = 0.35;
    coins.count = 0;
    scene.add(coins);

    window.NLR.LEGENDS.forEach(buildRunner);
  }

  function applyBiome(index) {
    if (index === lastBiome) return;
    lastBiome = index;
    var biome = BIOMES[index] || BIOMES[0];
    fog.color.setHex(biome.fog);
    scene.background = fog.color;
    sun.color.setHex(biome.sun);
    hemi.color.setHex(biome.hemi);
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
    if (presentation.screen === 'select' && !playing) rig.root.rotation.y = Math.sin(clockTime * 0.6) * 0.4;
    else rig.root.rotation.y = 0;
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
    var camX = playing ? active.x * 0.55 : 0;
    var camY = playing ? 3.15 : 2.35;
    var camZ = playing ? 6.1 : 4.4;
    camera.position.x += (camX - camera.position.x) * 0.12;
    camera.position.y += (camY - camera.position.y) * 0.08;
    camera.position.z += (camZ - camera.position.z) * 0.08;
    _look.set(playing ? active.x * 0.25 : 0, playing ? 1.15 : 1.05, playing ? -11 : -2);
    camera.lookAt(_look);

    var kind;
    var cursor = {};
    for (kind in obstaclePools) cursor[kind] = 0;
    var list = snap.obstacles || [];
    for (var i = 0; i < list.length; i++) {
      var ob = list[i];
      kind = obstaclePools[ob.kind] ? ob.kind : 'danfo';
      var pool = obstaclePools[kind];
      var mesh = pool[cursor[kind]++];
      if (!mesh) continue;
      mesh.visible = true;
      mesh.position.set((ob.lane - 1) * LANE, ob.kind === 'pothole' ? 0.03 : 0, -ob.z);
    }
    for (kind in obstaclePools) {
      for (var h = cursor[kind]; h < obstaclePools[kind].length; h++) obstaclePools[kind][h].visible = false;
    }

    var picks = snap.pickups || [];
    var shown = 0;
    for (var p = 0; p < picks.length && shown < 24; p++) {
      if (picks[p].got) continue;
      _scl.set(1, 1, 1);
      _euler.set(Math.PI / 2, clockTime * 2 + p, 0);
      _quat.setFromEuler(_euler);
      _v.set((picks[p].lane - 1) * LANE, 0.85 + Math.sin(clockTime * 4 + p) * 0.08, -picks[p].z);
      _mat.compose(_v, _quat, _scl);
      coins.setMatrixAt(shown, _mat);
      shown += 1;
    }
    coins.count = shown;
    if (shown) coins.instanceMatrix.needsUpdate = true;

    for (var u = 0; u < billboards.length; u++) {
      var prop = billboards[u];
      var recycled = wrapProp(prop, prop.userData.kind === 'palm' || prop.userData.kind === 'stall' ? 120 : 110);
      var side = prop.userData.side || 1;
      var x = side * (prop.userData.format ? 5.6 : (prop.userData.kind === 'stall' ? 4.3 : 4.8));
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
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    fog = new THREE.Fog(BIOMES[0].fog, 16, 78);
    scene.fog = fog;
    camera = new THREE.PerspectiveCamera(58, 1, 0.1, 140);
    camera.position.set(0, 3.15, 6.1);
    hemi = new THREE.HemisphereLight(0xffe0b0, 0x3a2a1a, 0.85);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xffb15a, 1.45);
    sun.position.set(-8, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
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
    if (window.NLR.ads) window.NLR.ads.load();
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
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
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
