/* Three.js Lagos street. Vehicles, buildings, road and Macaulay are Blender GLBs.
   The other legends reuse that rig with recolored materials and simple accessories. */
(function () {
  'use strict';

  var THREE = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var sun = null;
  var hemi = null;
  var ambient = null;
  var fog = null;
  var loaded = false;
  var clips = [];
  var templates = {};
  var pools = {};
  var poolCursor = {};
  var roads = [];
  var buildings = [];
  var gantries = [];
  var roadsides = [];
  var customLegends = {};
  var adTexCache = {};
  var AD_SIZES = { 'banner-4x1': [2048, 512], 'billboard-16x9': [1280, 720] };
  var AD_FIRST = 60;
  var AD_GAP = 80;
  var AD_SEE = 170;
  var GANTRY_SX = 1.45;
  var GANTRY_SY = 1.1;
  var traffic = [];
  var rigs = {};
  var adFaces = [];
  var presentation = { screen: 'menu', legendId: 'macaulay' };
  var lastNight = null;
  var shadowsOn = true;
  var frameSum = 0;
  var frameCount = 0;
  var slowStreak = 0;
  var renderScale = 1;
  var lastScroll = 0;
  var skyColor = null;
  var brandTex = {};
  var lampTex = null;
  var ankaraTex = null;
  var props = [];
  var sparks = [];
  var speedLines = null;
  var tier = 'high';
  var coinTex = null;
  var badgeTex = null;
  var LANE = 3.4;
  var TILE = 16;

  var BIOMES = [
    { fog: 0x7eb6d6, sun: 0xffc56b, hemi: 0xfff6e4, ground: 0xc4b49a, sky: 0x7eb6d6, near: 80, far: 250, night: false, hemiI: 1.05, sunI: 1.75, name: 'Lagos Golden Hour' },
    { fog: 0x8aa888, sun: 0xffe0b0, hemi: 0xfff3e0, ground: 0xb7aa96, sky: 0x8aa888, near: 72, far: 240, night: false, hemiI: 1, sunI: 1.55, name: 'Abeokuta Olumo Rock' },
    { fog: 0xe7dcc4, sun: 0xfff6df, hemi: 0xfffaf2, ground: 0xd9d0c0, sky: 0xe7dcc4, near: 64, far: 230, night: false, hemiI: 1.1, sunI: 1.4, name: 'Zazzau Harmattan' },
    { fog: 0x070b16, sun: 0xfff3d0, hemi: 0x9bb6d4, ground: 0x1a120c, sky: 0x070b16, near: 36, far: 180, night: true, hemiI: 0.38, sunI: 0.42, name: 'Lagos Neon Night' }
  ];

  var LOOKS = {
    macaulay: { suit: 0xd6c28f, waist: 0xe6d9b4, lapel: 0xc4b17f, tie: 0xc1121f, hair: 0xe4e4df },
    moremi: { suit: 0x9b1c1c, waist: 0xc1121f, lapel: 0xd4a017, tie: 0xd4a017, hair: 0x1c120c, crown: true },
    funmilayo: { suit: 0x0f766e, waist: 0x115e59, lapel: 0x1d4ed8, tie: 0xd4a017, hair: 0xd4a017, gele: true },
    amina: { suit: 0x1e3a8a, waist: 0x172554, lapel: 0xd4a017, tie: 0xd4a017, hair: 0x1e3a8a, turban: true },
    jaja: { suit: 0x172554, waist: 0x0f172a, lapel: 0xd4a017, tie: 0xb42318, hair: 0x111111, cap: true }
  };

  var _look = null;
  var _cam = null;

  function sheetTex(w, h, draw) {
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function cloneSkinned(source) {
    var clone = source.clone(true);
    var byName = {};
    clone.traverse(function (obj) {
      if (obj.isBone) byName[obj.name] = obj;
    });
    clone.traverse(function (obj) {
      if (obj.isSkinnedMesh && obj.skeleton) {
        var bones = [];
        for (var i = 0; i < obj.skeleton.bones.length; i++) {
          bones.push(byName[obj.skeleton.bones[i].name]);
        }
        obj.skeleton = new THREE.Skeleton(bones, obj.skeleton.boneInverses);
        obj.bind(obj.skeleton, obj.bindMatrix);
      }
    });
    return clone;
  }

  function paintLook(root, look) {
    root.traverse(function (obj) {
      if (!obj.isMesh || !obj.material) return;
      var mat = obj.material.clone();
      obj.material = mat;
      obj.castShadow = true;
      obj.receiveShadow = true;
      var name = mat.name || '';
      if (name === 'suit_cream') mat.color.setHex(look.suit);
      else if (name === 'waistcoat') mat.color.setHex(look.waist);
      else if (name === 'lapel_cream') mat.color.setHex(look.lapel);
      else if (name === 'bowtie_red') mat.color.setHex(look.tie);
      else if (name === 'hair_white') mat.color.setHex(look.hair);
    });
  }

  function addAccessory(bone, mesh) {
    if (!bone) return;
    mesh.castShadow = true;
    bone.add(mesh);
  }

  function dress(root, id) {
    var look = LOOKS[id] || LOOKS.macaulay;
    paintLook(root, look);
    var head = null;
    var hips = null;
    var chest = null;
    root.traverse(function (obj) {
      if (!obj.isBone) return;
      if (obj.name === 'head') head = obj;
      if (obj.name === 'hips') hips = obj;
      if (obj.name === 'chest') chest = obj;
    });
    if (!head) return;
    var gold = new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.75, roughness: 0.28 });
    var coral = new THREE.MeshStandardMaterial({ color: 0xc4261a, roughness: 0.35, emissive: 0x5a100c, emissiveIntensity: 0.15 });
    if (look.crown) {
      var crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.72, 8), gold);
      crown.position.set(0, 0.55, 0);
      addAccessory(head, crown);
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), coral);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.22, 0);
      addAccessory(head, band);
      var neck = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 6, 14), coral);
      neck.rotation.x = Math.PI / 2;
      neck.position.set(0, -0.12, 0.04);
      addAccessory(chest || head, neck);
      var skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.48, 0.7, 10), new THREE.MeshStandardMaterial({ color: 0x9b1c1c, roughness: 0.55 }));
      skirt.position.set(0, -0.2, 0);
      addAccessory(hips || chest, skirt);
    }
    if (look.gele) {
      var gele = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), gold);
      gele.scale.set(1.7, 0.72, 1.35);
      gele.position.set(0, 0.28, 0);
      addAccessory(head, gele);
      var cloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.16), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 }));
      cloth.position.set(0, 0.12, 0.12);
      addAccessory(head, cloth);
      var pearlMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, emissive: 0x888888, emissiveIntensity: 0.15 });
      var pearls = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 6, 14), pearlMat);
      pearls.rotation.x = Math.PI / 2;
      pearls.position.set(0, -0.1, 0.05);
      addAccessory(chest || head, pearls);
      var dress = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, 0.85, 10), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 }));
      dress.position.set(0, -0.25, 0);
      addAccessory(hips || chest, dress);
    }
    if (look.turban) {
      var helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.35, roughness: 0.4 }));
      helm.scale.set(1.15, 0.85, 1.2);
      helm.position.set(0, 0.2, 0);
      addAccessory(head, helm);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 12), gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.08, 0);
      addAccessory(head, ring);
      var sash = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.08), gold);
      sash.position.set(0.05, 0.05, 0.16);
      sash.rotation.z = 0.5;
      addAccessory(chest || head, sash);
    }
    if (look.cap) {
      var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45 }));
      cap.position.set(0, 0.22, 0);
      addAccessory(head, cap);
      var feather = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.42, 5), gold);
      feather.position.set(0.12, 0.48, 0);
      feather.rotation.z = -0.4;
      addAccessory(head, feather);
      var chain = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 14), gold);
      chain.rotation.x = Math.PI / 2;
      chain.position.set(0, -0.12, 0.05);
      addAccessory(chest || head, chain);
      var wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.62, 10), new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.55 }));
      wrap.position.set(0, -0.15, 0);
      addAccessory(hips || chest, wrap);
    }
  }

  /* Which of the four moves a clip is, from whatever the exporter called it. */
  function clipRole(name) {
    var n = (name || '').toLowerCase();
    if (/slide|roll|crouch|dive|duck/.test(n)) return 'Slide';
    if (/jump|leap|hop/.test(n)) return 'Jump';
    if (/run|sprint|jog/.test(n)) return 'Run';
    if (/idle|stand|breath|rest/.test(n)) return 'Idle';
    return '';
  }

  /* Keep a clip on the spot: the game moves the runner, the clip only moves the limbs. */
  function inPlace(clip) {
    for (var i = 0; i < clip.tracks.length; i++) {
      var track = clip.tracks[i];
      if (!/\.position$/.test(track.name)) continue;
      var v = track.values;
      for (var k = 3; k < v.length; k += 3) {
        v[k] = v[0];
        v[k + 2] = v[2];
      }
    }
    return clip;
  }

  /* A legend with its own model (see assets/models/legends/README.md). Any size and
     any facing comes in; it leaves standing on the road, centred, at the asked height. */
  function makeCustomRig(id, pack) {
    var cfg = pack.cfg || {};
    var model = pack.scene;
    var holder = new THREE.Group();
    var pose = new THREE.Group();
    model.traverse(function (obj) {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.isSkinnedMesh) obj.frustumCulled = false;
      /* The camera sees the runner's back, away from the sun: let the costume
         glow a little with its own colours so it never reads as a silhouette. */
      var mat = obj.material;
      if (mat && mat.map && mat.emissive && !mat.emissiveMap) {
        mat.emissive.set(0xffffff);
        mat.emissiveMap = mat.map;
        mat.emissiveIntensity = cfg.glow === undefined ? 0.3 : cfg.glow;
        mat.needsUpdate = true;
      }
    });
    model.rotation.y = (cfg.yaw || 0) * Math.PI / 180;
    model.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(model);
    var tall = box.max.y - box.min.y;
    var fit = cfg.scale || (tall > 0 ? (cfg.height || 1.8) / tall : 1);
    model.scale.multiplyScalar(fit);
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    model.position.x -= (box.min.x + box.max.x) / 2;
    model.position.z -= (box.min.z + box.max.z) / 2;
    model.position.y -= box.min.y - (cfg.lift || 0);
    pose.add(model);
    holder.add(pose);

    var mixer = new THREE.AnimationMixer(model);
    var found = {};
    var own = pack.animations || [];
    var i;
    for (i = 0; i < own.length; i++) {
      var role = clipRole(own[i].name);
      if (role && !found[role]) found[role] = own[i];
    }
    if (own.length === 1 && !clipRole(own[0].name)) found.Run = own[0];
    /* Clips borrowed from another legend on the same skeleton: turns only, so the
       borrower keeps its own proportions. */
    var lent = pack.borrowed || [];
    for (i = 0; i < lent.length; i++) {
      var lentRole = clipRole(lent[i].name);
      if (!lentRole || found[lentRole]) continue;
      var copy = lent[i].clone();
      copy.tracks = copy.tracks.filter(function (track) { return /\.quaternion$/.test(track.name); });
      found[lentRole] = copy;
    }
    for (var key in pack.clips) found[key] = pack.clips[key];
    var actions = {};
    for (var name in found) {
      var action = mixer.clipAction(inPlace(found[name]));
      if (name === 'Jump' || name === 'Slide') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      actions[name] = action;
    }
    var first = actions.Idle ? 'Idle' : '';
    if (first) actions.Idle.play();
    var scales = { macaulay: 1, moremi: 0.9, funmilayo: 0.88, amina: 1.06, jaja: 1.14 };
    holder.scale.setScalar(cfg.height ? 1 : (scales[id] || 1));
    holder.visible = false;
    scene.add(holder);
    rigs[id] = { root: holder, mixer: mixer, actions: actions, current: first, rootBone: null, bind: new THREE.Vector3(), custom: true, pose: pose };
  }

  function makeRig(id) {
    if (customLegends[id]) {
      makeCustomRig(id, customLegends[id]);
      return;
    }
    var root = cloneSkinned(templates.macaulay_rigged);
    dress(root, id);
    var mixer = new THREE.AnimationMixer(root);
    var actions = {};
    var names = ['Idle', 'Run', 'Jump', 'Slide'];
    for (var i = 0; i < names.length; i++) {
      var clip = THREE.AnimationClip.findByName(clips, names[i]);
      if (!clip) continue;
      var action = mixer.clipAction(clip);
      if (names[i] === 'Jump' || names[i] === 'Slide') {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      actions[names[i]] = action;
    }
    if (actions.Idle) actions.Idle.play();
    var rootBone = null;
    root.traverse(function (obj) {
      if (obj.isBone && obj.name === 'root') rootBone = obj;
    });
    var bind = rootBone ? rootBone.position.clone() : new THREE.Vector3();
    var rig = { root: root, mixer: mixer, actions: actions, current: 'Idle', rootBone: rootBone, bind: bind };
    var scales = { macaulay: 1, moremi: 0.9, funmilayo: 0.88, amina: 1.06, jaja: 1.14 };
    root.scale.setScalar(scales[id] || 1);
    if (id === 'funmilayo' && ankaraTex) {
      root.traverse(function (obj) {
        if (!obj.isMesh || !obj.material) return;
        var n = obj.material.name || '';
        if (n === 'suit_cream' || n === 'waistcoat' || n === 'lapel_cream') {
          obj.material.map = ankaraTex;
          obj.material.color.setHex(0xffffff);
        }
      });
    }
    root.visible = false;
    scene.add(root);
    rigs[id] = rig;
  }

  function playClip(rig, name) {
    if (!rig || rig.current === name || !rig.actions[name]) return;
    var next = rig.actions[name];
    var prev = rig.actions[rig.current];
    next.reset().fadeIn(0.12).play();
    if (prev) prev.fadeOut(0.12);
    rig.current = name;
  }

  function boxTemplate(color, w, h, d) {
    var mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: color, roughness: 0.6 })
    );
    var group = new THREE.Group();
    mesh.position.y = h / 2;
    mesh.castShadow = true;
    group.add(mesh);
    return group;
  }

  function makeProcedural() {
    templates.generator = boxTemplate(0x3f4d46, 0.9, 0.7, 0.7);
    var tank = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), new THREE.MeshStandardMaterial({ color: 0xff5a36 }));
    tank.position.set(0.28, 0.85, 0);
    templates.generator.add(tank);
    templates.barrier = boxTemplate(0xf5c400, 1.6, 0.35, 0.18);
    templates.barrier.children[0].position.y = 0.35;
    templates.cone = new THREE.Group();
    var cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
    cone.position.y = 0.3;
    cone.castShadow = true;
    templates.cone.add(cone);
    templates.pothole = new THREE.Group();
    var hole = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 1 }));
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = 0.03;
    templates.pothole.add(hole);
    templates.bridge = boxTemplate(0xe5e7eb, 2.2, 0.35, 0.12);
    templates.bridge.children[0].position.y = 2.15;
    var postL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 0.1), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    postL.position.set(-1, 1.05, 0);
    var postR = postL.clone();
    postR.position.x = 1;
    templates.bridge.add(postL);
    templates.bridge.add(postR);
  }

  function headlight(group, z) {
    var mat = new THREE.MeshBasicMaterial({
      map: lampTex,
      color: 0xfff3c4,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    var beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8), mat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(0, 0.12, z - 3.4);
    beam.visible = false;
    beam.userData.lamp = true;
    group.add(beam);
  }

  function tagLights(group) {
    group.traverse(function (obj) {
      if (!obj.isMesh || !obj.material) return;
      var name = (obj.material.name || '') + ' ' + obj.name;
      if (/tail|amber|lamp/i.test(name)) obj.userData.lampMesh = true;
    });
  }

  function poolFrom(key, count, setup) {
    var arr = [];
    poolCursor[key] = 0;
    for (var i = 0; i < count; i++) {
      var group = templates[key].clone(true);
      group.traverse(function (obj) {
        if (obj.isMesh) {
          obj.castShadow = key !== 'road_tile_3lane';
          obj.receiveShadow = true;
          if (obj.name === 'ad_face') {
            /* The model's own panel becomes a bright surround. The ad itself is a
               separate unlit 4:1 panel in front of it, so it reads at any hour. */
            obj.material = new THREE.MeshBasicMaterial({ color: 0xffd026, side: THREE.DoubleSide, toneMapped: false });
            obj.castShadow = false;
          }
        }
      });
      if (setup) setup(group);
      group.visible = false;
      scene.add(group);
      arr.push(group);
    }
    pools[key] = arr;
  }

  function buildWorld() {
    makeProcedural();
    var rampSrc = templates.danfo.clone(true);
    var wedge = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.1, 1.7),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 })
    );
    wedge.position.set(0, 0.85, 1.5);
    wedge.rotation.x = -0.55;
    wedge.castShadow = true;
    rampSrc.add(wedge);
    rampSrc.traverse(function (obj) {
      if (!obj.isMesh) return;
      var n = (obj.name || '').toLowerCase();
      if (/cloth|cardboard|mattress|rope|bag/.test(n)) {
        obj.scale.y *= 0.22;
        obj.position.y = 2.15;
      }
    });
    var deck = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.08, 18),
      new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.5, metalness: 0.08 })
    );
    deck.position.set(0, 2.58, -7);
    deck.receiveShadow = true;
    rampSrc.add(deck);
    templates.ramp = rampSrc;

    poolFrom('danfo', 6, function (g) { headlight(g, -3.2); tagLights(g); });
    poolFrom('ramp', 4, function (g) { headlight(g, -3.2); tagLights(g); });
    poolFrom('keke', 4, function (g) { headlight(g, -2.1); tagLights(g); });
    poolFrom('okada', 4, function (g) { headlight(g, -1.6); tagLights(g); });
    poolFrom('generator', 4);
    poolFrom('barrier', 4);
    poolFrom('cone', 6);
    poolFrom('pothole', 4);
    poolFrom('bridge', 3);
    poolFrom('billboard_gantry', 4, function (g) {
      /* Model panel is 8 x 3.2 at y 5.8-9. Scaled, the 4:1 ad is 11.6m x 2.9m. */
      g.scale.set(GANTRY_SX, GANTRY_SY, 1);
      var face = adPanel(8, 2.9 / GANTRY_SY, 'banner-4x1');
      face.position.set(0, 7.4, 0.26);
      g.add(face);
      g.userData.face = face;
      g.userData.format = 'banner-4x1';
      adFaces.push(face);
    });
    for (var r = 0; r < 4; r++) {
      var stand = makeRoadsideBoard(r % 2 ? 1 : -1);
      stand.visible = false;
      scene.add(stand);
      stand.userData.home = AD_FIRST + AD_GAP / 2 + r * AD_GAP;
      stand.userData.origin = stand.userData.home;
      stand.userData.seen = 0;
      stand.userData.counted = false;
      stand.userData.ad = { id: 'placeholder', alt: 'Your brand here', link: '' };
      roadsides.push(stand);
      adFaces.push(stand.userData.face);
    }
    poolFrom('building_shopfront', 4);
    poolFrom('building_kiosk', 4);
    poolFrom('building_apartment', 3);
    poolFrom('road_tile_3lane', 16);

    var lineup = ['building_shopfront', 'building_kiosk', 'building_apartment', 'building_shopfront', 'building_kiosk', 'building_shopfront', 'building_kiosk', 'building_apartment'];
    var used = { building_shopfront: 0, building_kiosk: 0, building_apartment: 0 };
    var i;
    for (i = 0; i < lineup.length; i++) {
      var kind = lineup[i];
      var mesh = pools[kind][used[kind]++];
      if (!mesh) continue;
      var origin = 6 + i * 12;
      buildings.push({ mesh: mesh, home: origin, origin: origin, side: i % 2 ? 1 : -1 });
      varyBuilding(mesh, i + 1);
    }
    for (i = 0; i < pools.road_tile_3lane.length; i++) {
      var roadOrigin = i * TILE;
      roads.push({ mesh: pools.road_tile_3lane[i], home: roadOrigin, origin: roadOrigin });
      varyRoad(pools.road_tile_3lane[i], i);
    }
    for (i = 0; i < pools.billboard_gantry.length; i++) {
      var board = pools.billboard_gantry[i];
      board.userData.home = AD_FIRST + i * AD_GAP;
      board.userData.origin = board.userData.home;
      board.userData.seen = 0;
      board.userData.counted = false;
      board.userData.ad = { id: 'placeholder', alt: 'Your brand here', link: '' };
      gantries.push(board);
    }
    for (i = 0; i < 3; i++) {
      var bus = templates.danfo.clone(true);
      bus.rotation.y = Math.PI / 2;
      bus.traverse(function (obj) { if (obj.isMesh) obj.castShadow = true; });
      scene.add(bus);
      traffic.push({ mesh: bus, home: 10 + i * 26, origin: 10 + i * 26, side: i % 2 ? 1 : -1 });
    }
    var legends = window.NLR.LEGENDS || [];
    for (i = 0; i < legends.length; i++) makeRig(legends[i].id);
    var decor = tier === 'low' ? 4 : 8;
    var stallNames = ['MAMA PUT', 'SUYA', 'TAILOR', 'POS'];
    for (i = 0; i < decor; i++) {
      addProp(makePalm(), 12 + i * 14, i % 2 ? 1 : -1);
      if (i % 2 === 0) addProp(makeStall(stallNames[(i / 2) % stallNames.length]), 18 + i * 16, i % 2 ? -1 : 1);
      var wire = new THREE.Mesh(new THREE.BoxGeometry(12, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: 0x1f2937 }));
      wire.position.y = 5.2;
      addProp(wire, 9 + i * 18, 0);
    }
    assignAds();
  }

  function assignAds() {
    var i;
    for (i = 0; i < gantries.length; i++) applyAd(gantries[i]);
    for (i = 0; i < roadsides.length; i++) applyAd(roadsides[i]);
  }

  /* Sharp at a distance and at a slant: mipmaps plus the best anisotropy on offer. */
  function crisp(tex) {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 4;
    tex.needsUpdate = true;
    return tex;
  }

  function drawPlaceholder(ctx, w, h) {
    var wide = w / h > 3;
    var pad = Math.round(h * 0.07);
    ctx.fillStyle = '#ffd026';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#06301f';
    ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var headline = 'YOUR BRAND HERE';
    var size = wide ? h * 0.46 : h * 0.2;
    ctx.font = '700 ' + Math.round(size) + 'px Fredoka, "Plus Jakarta Sans", sans-serif';
    var room = w - pad * 6;
    var measured = ctx.measureText(headline).width;
    if (measured > room) {
      size = size * room / measured;
      ctx.font = '700 ' + Math.round(size) + 'px Fredoka, "Plus Jakarta Sans", sans-serif';
    }
    ctx.fillStyle = '#ffd026';
    ctx.fillText(headline, w / 2, wide ? h * 0.44 : h * 0.42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 ' + Math.round(wide ? h * 0.15 : h * 0.085) + 'px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ADVERTISE ON NAIJA LEGENDS RUSH', w / 2, wide ? h * 0.78 : h * 0.62);
  }

  function placeholderTex(format) {
    if (brandTex[format]) return brandTex[format];
    var size = AD_SIZES[format] || AD_SIZES['billboard-16x9'];
    var tex = crisp(sheetTex(size[0], size[1], drawPlaceholder));
    brandTex[format] = tex;
    /* Redraw once the game fonts are in, so the first board is not in a fallback face. */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        var canvas = tex.image;
        drawPlaceholder(canvas.getContext('2d'), canvas.width, canvas.height);
        tex.needsUpdate = true;
      });
    }
    return tex;
  }

  /* An unlit panel: no shading, no fog, no tone mapping. The artwork shows as supplied. */
  function adPanel(w, h, format) {
    var mat = new THREE.MeshBasicMaterial({ map: placeholderTex(format), toneMapped: false, fog: false });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.name = 'ad_panel';
    return mesh;
  }

  /* A 16:9 board on a single column, leaning over the kerb and turned to the road. */
  function makeRoadsideBoard(side) {
    var g = new THREE.Group();
    var steel = new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.6, metalness: 0.5 });
    var dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
    var W = 8;
    var H = 4.5;
    var base = 6.3;
    var column = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, base + H * 0.6, 14), steel);
    column.position.set(0, (base + H * 0.6) / 2, -0.45);
    column.castShadow = tier !== 'low';
    g.add(column);
    var foot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.5, 1.3), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 }));
    foot.position.set(0, 0.25, -0.45);
    g.add(foot);
    var head = new THREE.Group();
    head.position.set(-side * 1.7, base + H / 2, 0);
    head.rotation.y = -side * 0.3;
    var frame = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, H + 0.5, 0.36), dark);
    frame.position.z = -0.2;
    frame.castShadow = tier !== 'low';
    head.add(frame);
    var trim = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.22, H + 0.22), new THREE.MeshBasicMaterial({ color: 0xffd026, toneMapped: false }));
    trim.position.z = -0.015;
    head.add(trim);
    var face = adPanel(W, H, 'billboard-16x9');
    head.add(face);
    var walk = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.1, 0.8), steel);
    walk.position.set(0, -H / 2 - 0.3, 0.3);
    head.add(walk);
    for (var i = 0; i < 4; i++) {
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.1), steel);
      arm.position.set(-W / 2 + 1 + i * (W - 2) / 3, H / 2 + 0.3, 0.4);
      head.add(arm);
      var lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }));
      lamp.position.set(arm.position.x, H / 2 + 0.26, 0.95);
      head.add(lamp);
    }
    g.add(head);
    g.userData.face = face;
    g.userData.side = side;
    g.userData.format = 'billboard-16x9';
    return g;
  }

  /* Fit any artwork to the board without stretching it: scale to cover, crop the rest. */
  function coverTex(img, format) {
    var size = AD_SIZES[format] || AD_SIZES['billboard-16x9'];
    return crisp(sheetTex(size[0], size[1], function (ctx, w, h) {
      var scale = Math.max(w / img.width, h / img.height);
      var dw = img.width * scale;
      var dh = img.height * scale;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }));
  }

  function applyAd(board) {
    var format = board.userData.format || 'billboard-16x9';
    var slot = window.NLR.ads ? window.NLR.ads.pick(format) : null;
    var ad = slot || { id: 'placeholder', alt: 'Your brand here', link: '' };
    board.userData.ad = ad;
    board.userData.seen = 0;
    board.userData.counted = false;
    var face = board.userData.face;
    if (!face) return;
    if (!ad.image) {
      face.material.map = placeholderTex(format);
      face.material.needsUpdate = true;
      return;
    }
    var cached = adTexCache[format + '|' + ad.image];
    if (cached) {
      face.material.map = cached;
      face.material.needsUpdate = true;
      return;
    }
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () {
      var tex;
      try {
        tex = coverTex(img, format);
      } catch (err) {
        return;
      }
      adTexCache[format + '|' + ad.image] = tex;
      if (board.userData.ad !== ad) return;
      face.material.map = tex;
      face.material.needsUpdate = true;
    };
    img.onerror = function () {
      face.material.map = placeholderTex(format);
      face.material.needsUpdate = true;
    };
    img.src = ad.image;
  }

  function placeAdUnit(board, scroll) {
    var span = AD_GAP * 4;
    var gz = -board.userData.home + scroll;
    var wrapped = false;
    while (gz > 14) {
      board.userData.home += span;
      gz -= span;
      wrapped = true;
    }
    board.userData.z = -gz;
    board.visible = -gz < AD_SEE;
    if (wrapped) applyAd(board);
    return gz;
  }

  function take(kind) {
    var pool = pools[kind] || pools.danfo;
    var key = pools[kind] ? kind : 'danfo';
    var index = poolCursor[key]++;
    if (index >= pool.length) return null;
    return pool[index];
  }

  function resetCursors() {
    var key;
    for (key in poolCursor) poolCursor[key] = 0;
  }

  function hideRest() {
    var key;
    for (key in pools) {
      var pool = pools[key];
      if (key.indexOf('building') === 0 || key === 'road_tile_3lane' || key === 'billboard_gantry') continue;
      for (var i = poolCursor[key]; i < pool.length; i++) pool[i].visible = false;
    }
  }

  function wrapHome(item, span, limit) {
    var z = -item.home + (item.scroll || 0);
    if (z > limit) {
      item.home += span;
      return true;
    }
    return false;
  }

  function resetScenery() {
    var i;
    for (i = 0; i < roads.length; i++) roads[i].home = roads[i].origin;
    for (i = 0; i < buildings.length; i++) buildings[i].home = buildings[i].origin;
    for (i = 0; i < traffic.length; i++) traffic[i].home = traffic[i].origin;
    for (i = 0; i < props.length; i++) props[i].home = props[i].origin;
    for (i = 0; i < gantries.length; i++) {
      gantries[i].userData.home = gantries[i].userData.origin;
      gantries[i].userData.seen = 0;
      gantries[i].userData.counted = false;
    }
    for (i = 0; i < roadsides.length; i++) {
      roadsides[i].userData.home = roadsides[i].userData.origin;
      roadsides[i].userData.seen = 0;
      roadsides[i].userData.counted = false;
    }
  }

  function varyRoad(mesh, seed) {
    mesh.traverse(function (obj) {
      if (!obj.isMesh || !obj.material || obj.userData.varied) return;
      obj.material = obj.material.clone();
      obj.userData.varied = true;
      if (obj.material.map) {
        obj.material.map = obj.material.map.clone();
        obj.material.map.wrapS = THREE.ClampToEdgeWrapping;
        obj.material.map.wrapT = THREE.RepeatWrapping;
        obj.material.map.offset.set(0, (seed * 0.37) % 1);
        obj.material.map.needsUpdate = true;
      }
    });
  }

  function signTexture(label, bg) {
    return sheetTex(256, 64, function (ctx, w, h) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fff8e4';
      ctx.font = '700 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, w / 2, h / 2);
    });
  }

  function varyBuilding(mesh, seed) {
    var labels = ['MAMA PUT', 'SUYA SPOT', 'TAILOR', 'PHARMACY', 'ANKARA', 'POS SHOP'];
    var colors = ['#b42318', '#0f766e', '#1d4ed8', '#b45309', '#7c2d12', '#0f172a'];
    var tints = [0xc4a574, 0x2a8f8a, 0xc45c3e, 0xf4f1e8, 0x7f9cb3];
    var tint = new THREE.Color(tints[seed % tints.length]);
    mesh.traverse(function (obj) {
      if (!obj.isMesh || !obj.material || obj.userData.varied) return;
      obj.material = obj.material.clone();
      obj.userData.varied = true;
      obj.material.color.lerp(tint, 0.72);
      obj.castShadow = true;
    });
    var sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.7),
      new THREE.MeshBasicMaterial({ map: signTexture(labels[seed % labels.length], colors[seed % colors.length]), side: THREE.DoubleSide })
    );
    sign.position.set(0, 3.4, -3.2);
    mesh.add(sign);
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x2c3138 }));
    pole.position.set(1.4, 2.1, -2.4);
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c2 }));
    bulb.position.set(1.4, 4.3, -2.4);
    var glow = new THREE.Mesh(new THREE.CircleGeometry(2.4, 14), new THREE.MeshBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: 0.45, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(1.4, 0.08, -2.4);
    pole.userData.lamp = true;
    bulb.userData.lamp = true;
    glow.userData.lamp = true;
    pole.visible = bulb.visible = glow.visible = false;
    mesh.add(pole);
    mesh.add(bulb);
    mesh.add(glow);
  }

  function sparkAt(x, y, z) {
    for (var i = 0; i < sparks.length; i++) {
      if (sparks[i].userData.life > 0) continue;
      sparks[i].visible = true;
      sparks[i].position.set(x + ((i % 3) - 1) * 0.15, y, z);
      sparks[i].userData.life = 0.32;
      sparks[i].userData.vx = (i % 5 - 2) * 1.1;
      return;
    }
  }

  function makePalm() {
    var g = new THREE.Group();
    var trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 3, 6), new THREE.MeshStandardMaterial({ color: 0x6b4a2e }));
    trunk.position.y = 1.5;
    trunk.castShadow = tier !== 'low';
    g.add(trunk);
    var leaf = new THREE.MeshStandardMaterial({ color: 0x166534 });
    for (var i = 0; i < 5; i++) {
      var frond = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.3, 5), leaf);
      frond.position.set(Math.cos(i * 1.2) * 0.35, 3.1, Math.sin(i * 1.2) * 0.35);
      frond.rotation.z = i % 2 ? 0.9 : -0.9;
      g.add(frond);
    }
    return g;
  }

  function makeStall(label) {
    var g = new THREE.Group();
    var box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.2), new THREE.MeshStandardMaterial({ color: 0xc45c3e }));
    box.position.y = 0.7;
    box.castShadow = tier !== 'low';
    g.add(box);
    var sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.4),
      new THREE.MeshBasicMaterial({ map: signTexture(label, '#0f766e'), side: THREE.DoubleSide })
    );
    sign.position.set(0, 1.55, 0.62);
    g.add(sign);
    return g;
  }

  function addProp(mesh, home, side) {
    mesh.visible = false;
    scene.add(mesh);
    props.push({ mesh: mesh, home: home, origin: home, side: side, y: mesh.position.y });
  }

  function placeScenery(scroll, night) {
    var i;
    for (i = 0; i < roads.length; i++) {
      var road = roads[i];
      var z = -road.home + scroll;
      if (z > TILE) {
        road.home += TILE * roads.length;
        z -= TILE * roads.length;
      }
      road.mesh.visible = true;
      road.mesh.position.set(0, 0, z);
    }
    for (i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      b.scroll = scroll;
      var bz = -b.home + scroll;
      if (bz > 20) {
        var span = 12 * buildings.length;
        b.home += span;
        bz -= span;
      }
      b.mesh.visible = bz < 12 && bz > -220;
      b.mesh.position.set(b.side * 12.5, 0, bz);
      b.mesh.rotation.y = b.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    for (i = 0; i < traffic.length; i++) {
      var car = traffic[i];
      car.scroll = scroll;
      var cz = -car.home + scroll;
      if (cz > 18) {
        car.home += 26 * traffic.length;
        cz -= 26 * traffic.length;
      }
      car.mesh.visible = true;
      car.mesh.position.set(car.side * 6.6, 0, cz);
      car.mesh.rotation.y = car.side > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    for (i = 0; i < props.length; i++) {
      var prop = props[i];
      var pz = -prop.home + scroll;
      if (pz > 16) {
        prop.home += 14 * Math.max(4, props.length);
        pz -= 14 * Math.max(4, props.length);
      }
      prop.mesh.visible = pz < 10 && pz > -160;
      prop.mesh.position.set(prop.side ? prop.side * 7.4 : 0, prop.y || 0, pz);
    }
    for (i = 0; i < gantries.length; i++) {
      var board = gantries[i];
      board.position.set(0, 0, placeAdUnit(board, scroll));
    }
    for (i = 0; i < roadsides.length; i++) {
      var stand = roadsides[i];
      stand.position.set(stand.userData.side * 8.3, 0, placeAdUnit(stand, scroll));
    }
  }

  function setLamps(root, night) {
    root.traverse(function (obj) {
      if (obj.userData && obj.userData.lamp) obj.visible = night;
      if (obj.userData && obj.userData.lampMesh && obj.material) {
        if (!obj.material.emissive) obj.material.emissive = new THREE.Color(0xff2200);
        obj.material.emissiveIntensity = night ? 6 : 0.45;
        if (night) obj.material.emissive.setHex(0xff3b1a);
      }
    });
  }

  function applyBiome(index) {
    var biome = BIOMES[index] || BIOMES[0];
    fog.color.setHex(biome.fog);
    fog.near = biome.near;
    fog.far = biome.far;
    if (!skyColor) skyColor = new THREE.Color();
    skyColor.setHex(biome.sky);
    scene.background = skyColor;
    sun.color.setHex(biome.sun);
    sun.intensity = biome.sunI;
    hemi.color.setHex(biome.hemi);
    hemi.groundColor.setHex(biome.ground);
    hemi.intensity = biome.hemiI;
    ambient.intensity = biome.night ? 0.08 : 0.28;
    if (lastNight !== biome.night) {
      lastNight = biome.night;
      var key;
      for (key in pools) {
        if (key === 'danfo' || key === 'ramp' || key === 'keke' || key === 'okada') {
          for (var i = 0; i < pools[key].length; i++) setLamps(pools[key][i], biome.night);
        }
      }
      for (var t = 0; t < traffic.length; t++) setLamps(traffic[t].mesh, biome.night);
      for (var b = 0; b < buildings.length; b++) setLamps(buildings[b].mesh, biome.night);
    }
    return biome;
  }

  function poseRig(rig, snap, playing) {
    if (!rig) return;
    var name = 'Idle';
    if (playing) {
      if (snap.sliding) name = 'Slide';
      else if ((snap.jumpH || 0) > 0.12 && !snap.riding) name = 'Jump';
      else name = 'Run';
    }
    if (snap.reduceMotion) name = 'Idle';
    if (rig.custom) {
      /* A model with no clip for a move still shows it: a bounce to run, a squash to slide. */
      var t = snap.time || 0;
      var pose = rig.pose;
      pose.position.y = 0;
      pose.rotation.set(0, 0, 0);
      pose.scale.set(1, 1, 1);
      if (name === 'Slide' && !rig.actions.Slide) {
        pose.scale.y = 0.5;
        pose.rotation.x = 0.3;
      } else if (name !== 'Idle' && !rig.actions.Run) {
        pose.position.y = Math.abs(Math.sin(t * 11)) * 0.1;
        pose.rotation.z = Math.sin(t * 11) * 0.06;
        pose.rotation.x = -0.14;
      }
      if (!rig.actions[name]) {
        if (name !== 'Idle' && rig.actions.Run) name = 'Run';
        else if (rig.actions.Idle) name = 'Idle';
        else if (name === 'Idle') {
          /* No idle clip: hold the current frame while standing. */
          return;
        }
      }
    }
    playClip(rig, name);
    rig.mixer.update(snap.reduceMotion ? 0 : 0.016);
    if (rig.rootBone) rig.rootBone.position.copy(rig.bind);
  }

  function render(snap, dt) {
    if (!renderer) return;
    var step = dt || 0;
    if (step > 0 && step < 0.08) {
      frameSum += step;
      frameCount += 1;
      if (step > 0.026) slowStreak += 1;
      else slowStreak = Math.max(0, slowStreak - 1);
      if (frameCount > 40 && slowStreak > 18 && renderScale > 0.55) {
        renderScale = Math.max(0.55, renderScale - 0.15);
        slowStreak = 0;
        resize();
      }
      if (shadowsOn && frameCount === 120 && frameSum / 120 > 0.03) {
        shadowsOn = false;
        sun.castShadow = false;
        renderer.shadowMap.enabled = false;
      }
    }
    if (loaded && (snap.scroll || 0) + 0.5 < lastScroll) resetScenery();
    lastScroll = snap.scroll || 0;
    if (!loaded) {
      renderer.render(scene, camera);
      return;
    }
    var biome = applyBiome(snap.biome || 0);
    var playing = snap.phase === 'play' || snap.phase === 'count' || snap.phase === 'pause' || snap.phase === 'over';
    var scroll = snap.scroll || 0;
    resetCursors();
    placeScenery(scroll, biome.night);

    var list = snap.obstacles || [];
    var i;
    for (i = 0; i < list.length; i++) {
      var ob = list[i];
      if (ob.z < -2 || ob.z > 70) continue;
      var mesh = take(ob.kind);
      if (!mesh) continue;
      mesh.visible = true;
      mesh.position.set((ob.lane - 1) * LANE, ob.kind === 'pothole' ? 0.02 : 0, -ob.z);
      mesh.rotation.y = 0;
    }
    var picks = snap.pickups || [];
    for (i = 0; i < picks.length; i++) {
      var pick = picks[i];
      if (pick.got || pick.z < -1 || pick.z > 55) continue;
      var token = take(pick.kind);
      if (!token) continue;
      token.visible = true;
      var bob = snap.reduceMotion ? 0 : Math.sin((snap.time || 0) * 4 + pick.z) * 0.28;
      token.position.set((pick.lane - 1) * LANE, 1.35 + bob, -pick.z);
      token.rotation.y += step * 2.4;
      token.scale.setScalar(1.65);
    }
    hideRest();

    var showId = playing && snap.legend ? snap.legend.id : presentation.legendId;
    var ids = window.NLR.LEGENDS || [];
    var active = null;
    for (i = 0; i < ids.length; i++) {
      var rig = rigs[ids[i].id];
      if (!rig) continue;
      var on = ids[i].id === showId;
      rig.root.visible = on;
      if (!on) continue;
      active = rig;
      var lane = playing ? snap.laneT : 1;
      var y = 0;
      if (playing && snap.riding) y = 2.78;
      else if (playing && snap.gliderT > 0) y = 2.8;
      else if (playing) y = (snap.jumpH || 0) * 1.7;
      rig.root.position.set((lane - 1) * LANE, y, playing ? 0 : -2);
      var face = 0;
      if (!playing && presentation.screen === 'select') face = Math.sin((snap.time || 0) * 0.5) * 0.6 + Math.PI;
      rig.root.rotation.y = face;
      rig.shadow.position.set(rig.root.position.x, 0.04, rig.root.position.z);
      rig.shadow.visible = y < 2.2;
      poseRig(rig, snap, playing);
    }

    var focusX = active ? active.root.position.x : 0;
    var roof = playing && snap.riding ? 1 : 0;
    var glide = playing && snap.gliderT > 0 ? 1 : 0;
    var camX = focusX * 0.65;
    var camY = (playing ? 3.9 : 3.2) + roof * 2.4 + glide * 1.6;
    var camZ = (playing ? 7.2 : 6.4) + roof * 2.2;
    camera.position.x += (camX - camera.position.x) * 0.12;
    camera.position.y += (camY - camera.position.y) * 0.1;
    camera.position.z += (camZ - camera.position.z) * 0.1;
    _look.set(focusX * 0.25, (playing ? 1.35 : 1.2) + roof * 1.8 + glide * 1.2, playing ? -12 : -6);
    camera.lookAt(_look);
    if (!snap.reduceMotion) {
      var sway = Math.sin((snap.time || 0) * 1.3) * 0.05;
      var tilt = ((snap.lane || 1) - (snap.laneT || 1)) * 0.12;
      var sh = snap.shake || 0;
      camera.position.x += sway + Math.sin((snap.time || 0) * 42) * sh * 0.55;
      camera.position.y += Math.cos((snap.time || 0) * 36) * sh * 0.28;
      camera.rotateZ(tilt);
    }
    if (speedLines) {
      var fast = playing && (snap.speed || 0) > 40 && !snap.reduceMotion;
      speedLines.visible = !!fast;
    }
    var evs = snap.events || [];
    for (i = 0; i < evs.length; i++) {
      if (evs[i].type === 'coin' || evs[i].type === 'jollof') sparkAt((evs[i].lane - 1) * LANE, 1.2, -evs[i].z);
    }
    if (evs.length) evs.length = 0;
    for (i = 0; i < sparks.length; i++) {
      if (sparks[i].userData.life <= 0) continue;
      sparks[i].userData.life -= step;
      sparks[i].position.y += step * 1.4;
      sparks[i].position.x += sparks[i].userData.vx * step;
      if (sparks[i].userData.life <= 0) sparks[i].visible = false;
    }
    sun.position.set(camera.position.x - 12, 18, camera.position.z + 6);
    sun.target.position.set(focusX, 0, -8);
    sun.target.updateMatrixWorld();

    if (window.NLR.ads) {
      var units = gantries.concat(roadsides);
      for (i = 0; i < units.length; i++) {
        var board = units[i];
        var ahead = board.userData.z;
        /* Counted while the artwork is large enough on screen to be read. */
        if (snap.phase === 'play' && board.visible && ahead > 6 && ahead < 70) {
          board.userData.seen += step;
          if (!board.userData.counted && board.userData.seen > 1) {
            board.userData.counted = true;
            window.NLR.ads.impression(board.userData.ad && board.userData.ad.id);
          }
        }
      }
    }
    renderer.render(scene, camera);
  }

  function tap(clientX, clientY) {
    if (!loaded || !renderer) return false;
    var rect = renderer.domElement.getBoundingClientRect();
    var x = ((clientX - rect.left) / rect.width) * 2 - 1;
    var y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _cam.set(x, y);
    _ray.setFromCamera(_cam, camera);
    var hits = _ray.intersectObjects(adFaces, false);
    if (!hits.length) return false;
    var node = hits[0].object;
    while (node && !node.userData.ad) node = node.parent;
    if (node && window.NLR.ads) window.NLR.ads.tap(node.userData.ad);
    return !!node;
  }

  var _ray = null;

  function pixelRatio() {
    var mem = navigator.deviceMemory || 8;
    var cores = navigator.hardwareConcurrency || 8;
    var cap = (mem <= 4 || cores <= 4) ? 1.5 : 2;
    return Math.min(cap, window.devicePixelRatio || 1) * renderScale;
  }

  function resize() {
    if (!renderer || !camera) return;
    var parent = renderer.domElement.parentElement;
    var w = parent ? parent.clientWidth : window.innerWidth;
    var h = parent ? parent.clientHeight : window.innerHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(w, h, false);
  }

  function loadModels() {
    var loader = new window.GLTFLoader();
    var files = ['danfo', 'keke', 'okada', 'billboard_gantry', 'building_shopfront', 'building_kiosk', 'building_apartment', 'road_tile_3lane', 'macaulay_rigged'];
    var done = 0;
    return Promise.all([loadLegendPacks(loader)].concat(files.map(function (id) {
      return new Promise(function (resolve) {
        loader.load('assets/models/' + id + '.glb', function (gltf) {
          templates[id] = gltf.scene;
          if (id === 'macaulay_rigged') clips = gltf.animations || [];
          done += 1;
          var fill = document.getElementById('boot-fill');
          if (fill) fill.style.width = Math.round(done / files.length * 100) + '%';
          resolve();
        }, undefined, function () {
          done += 1;
          resolve();
        });
      });
    })));
  }

  function loadGlb(loader, url) {
    return new Promise(function (resolve) {
      loader.load(url, resolve, undefined, function () { resolve(null); });
    });
  }

  /* Legends listed in assets/models/legends/manifest.json get their own model.
     A missing manifest, a bad entry or a failed download leaves the stand-in in place. */
  function loadLegendPacks(loader) {
    var dir = 'assets/models/legends/';
    return fetch(dir + 'manifest.json', { cache: 'no-cache' }).then(function (res) {
      return res.ok ? res.json() : {};
    }).then(function (data) {
      var list = (data && data.legends) || {};
      return Promise.all(Object.keys(list).map(function (id) {
        var cfg = list[id] || {};
        if (!cfg.model) return null;
        var clipFiles = cfg.clips || {};
        var roles = Object.keys(clipFiles);
        var lender = cfg.animations ? loadGlb(loader, dir + cfg.animations) : Promise.resolve(null);
        return Promise.all([loadGlb(loader, dir + cfg.model), lender].concat(roles.map(function (role) {
          return loadGlb(loader, dir + clipFiles[role]);
        }))).then(function (parts) {
          if (!parts[0]) return;
          var borrowed = (parts[1] && parts[1].animations) || [];
          parts.splice(1, 1);
          var clips = {};
          for (var i = 0; i < roles.length; i++) {
            var extra = parts[i + 1];
            if (extra && extra.animations && extra.animations[0]) clips[roles[i]] = extra.animations[0];
          }
          customLegends[id] = { scene: parts[0].scene, animations: parts[0].animations || [], clips: clips, borrowed: borrowed, cfg: cfg };
        });
      }));
    }).catch(function () {});
  }

  function makeToken(kind) {
    var mat;
    var mesh;
    if (kind === 'naira') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0xffd84a, metalness: 0.45, roughness: 0.22, map: coinTex, emissive: 0xffb000, emissiveIntensity: 0.85 }));
      mesh.rotation.x = Math.PI / 2;
    } else if (kind === 'jollof') {
      mesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), new THREE.MeshStandardMaterial({ color: 0xff6a2a, roughness: 0.4, emissive: 0xff3b00, emissiveIntensity: 0.7 }));
    } else if (kind === 'pmagnet') {
      mesh = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 8, 18, Math.PI * 1.35), new THREE.MeshStandardMaterial({ color: 0xff2d2d, metalness: 0.35, roughness: 0.3, emissive: 0xff1a1a, emissiveIntensity: 0.8 }));
    } else if (kind === 'pshield') {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.25, emissive: 0x16a34a, emissiveIntensity: 0.85 }));
    } else if (kind === 'pdouble') {
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.1, 24), new THREE.MeshStandardMaterial({ color: 0xffe14a, metalness: 0.4, roughness: 0.25, map: badgeTex, emissive: 0xffc400, emissiveIntensity: 0.8 }));
      mesh.rotation.x = Math.PI / 2;
    } else if (kind === 'pspring') {
      mesh = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 16), new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff5a00, emissiveIntensity: 0.85 }));
    } else {
      mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0x38d0ff, emissive: 0x00b4ff, emissiveIntensity: 0.9 }));
    }
    var group = new THREE.Group();
    var glow = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 20), new THREE.MeshBasicMaterial({ color: mesh.material.emissive || mesh.material.color, transparent: true, opacity: 0.95 }));
    glow.rotation.x = Math.PI / 2;
    group.add(glow);
    group.add(mesh);
    return group;
  }

  function init(container) {
    if (!container || !window.THREE || !window.GLTFLoader) return;
    THREE = window.THREE;
    _look = new THREE.Vector3();
    _cam = new THREE.Vector2();
    _ray = new THREE.Raycaster();
    var mem = navigator.deviceMemory || 8;
    var cores = navigator.hardwareConcurrency || 8;
    tier = (mem <= 4 || cores <= 4) ? 'low' : 'high';
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    } catch (err) {
      var fail = document.getElementById('webgl-fail');
      if (fail) fail.classList.remove('hidden');
      return;
    }
    renderer.domElement.addEventListener('webglcontextlost', function (event) {
      event.preventDefault();
      var note = document.getElementById('webgl-fail');
      if (note) note.classList.remove('hidden');
    });
    renderer.domElement.addEventListener('webglcontextrestored', function () {
      var note = document.getElementById('webgl-fail');
      if (note) note.classList.add('hidden');
    });
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = tier !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    fog = new THREE.Fog(BIOMES[0].fog, BIOMES[0].near, BIOMES[0].far);
    scene.fog = fog;
    scene.background = fog.color;
    camera = new THREE.PerspectiveCamera(52, 1, 0.1, 320);
    camera.position.set(0, 3.9, 7.2);
    hemi = new THREE.HemisphereLight(0xfff1d0, 0xc4b49a, 0.9);
    scene.add(hemi);
    ambient = new THREE.AmbientLight(0xfff8ee, 0.28);
    scene.add(ambient);
    sun = new THREE.DirectionalLight(0xffc56b, 1.65);
    sun.position.set(-12, 18, 10);
    sun.castShadow = tier !== 'low';
    if (tier === 'low') shadowsOn = false;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 40;
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0004;
    scene.add(sun);
    scene.add(sun.target);

    ankaraTex = sheetTex(128, 128, function (ctx, w, h) {
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(0, 0, w, h);
      var row;
      var col;
      for (row = 0; row < 6; row++) {
        for (col = 0; col < 6; col++) {
          ctx.fillStyle = (row + col) % 2 ? '#1d4ed8' : '#34d399';
          ctx.beginPath();
          ctx.ellipse(12 + col * 20, 12 + row * 20, 6, 8, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
    lampTex = (function () {
      var canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      var g = canvas.getContext('2d');
      var grad = g.createRadialGradient(64, 64, 0, 64, 64, 62);
      grad.addColorStop(0, 'rgba(255,255,255,0.95)');
      grad.addColorStop(0.28, 'rgba(255,255,255,0.4)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      var tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })();
    coinTex = sheetTex(128, 128, function (ctx, w, h) {
      ctx.fillStyle = '#f5c400';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.font = '700 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('₦', 64, 70);
    });
    badgeTex = sheetTex(128, 128, function (ctx, w, h) {
      ctx.fillStyle = '#ffd026';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.font = '700 54px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('2×', 64, 70);
    });

    var shadowTex = sheetTex(128, 128, function (ctx) {
      var g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      g.addColorStop(0, 'rgba(0,0,0,0.28)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.08)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    var shadowGeo = new THREE.CircleGeometry(0.42, 16);
    var shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.85 });

    resize();
    window.addEventListener('resize', resize);
    var adsJob = window.NLR.ads ? window.NLR.ads.load() : Promise.resolve();
    Promise.all([adsJob, loadModels()]).then(function () {
      buildWorld();
      var ids = window.NLR.LEGENDS || [];
      for (var i = 0; i < ids.length; i++) {
        var rig = rigs[ids[i].id];
        if (!rig) continue;
        var disc = new THREE.Mesh(shadowGeo, shadowMat);
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.04;
        scene.add(disc);
        rig.shadow = disc;
      }
      var kinds = ['naira', 'jollof', 'pmagnet', 'pshield', 'pdouble', 'pspring', 'pglider'];
      for (var k = 0; k < kinds.length; k++) {
        templates[kinds[k]] = makeToken(kinds[k]);
        poolFrom(kinds[k], 8);
      }
      for (var s = 0; s < 12; s++) {
        var bit = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffd026 }));
        bit.visible = false;
        bit.userData.life = 0;
        bit.userData.vx = 0;
        scene.add(bit);
        sparks.push(bit);
      }
      speedLines = new THREE.Group();
      for (var n = 0; n < 6; n++) {
        var streak = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }));
        streak.position.set((n - 2.5) * 0.35, (n % 3) * 0.25 - 0.2, -2.2 - n * 0.15);
        speedLines.add(streak);
      }
      speedLines.visible = false;
      camera.add(speedLines);
      scene.add(camera);
      loaded = true;
      var boot = document.getElementById('boot');
      if (boot) boot.classList.add('hidden');
    }).catch(function () {
      loaded = false;
      var note = document.getElementById('webgl-fail');
      if (note) note.classList.remove('hidden');
    });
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
    biomeName: biomeName,
    ready: function () { return loaded; }
  };
})();
