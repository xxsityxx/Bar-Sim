// Bar-Sim — 3D renderer prototype (Three.js). Draws the same shift state as draw.js:
// gameplay stays in shift.js in 2D layout pixels; X()/Z() map those to world units on the floor.
// The HUD, tickets, panels and pop-ups are still drawn by draw.js on a 2D canvas over the top.
'use strict';

const R3D = (() => {
  const X = x => (x - 640) / 100, Z = y => (y - 300) / 100;
  const COUNTER_H = 0.62, BAR_H = 0.74, WELL_H = 0.5; // back bar, bar top and underbar heights
  const U = 0.0105; // glassware profile units → world units
  const TAU = Math.PI * 2;

  let renderer, scene, camera, sun, sirenA, sirenB;
  let builtFor = null, lastTime = 0;
  let stationViews = new Map(), people = new Map(), brawls = new Map(), updaters = [], spills = [], highlights = [];
  const v3 = new THREE.Vector3();

  // ——— Materials & shared geometry ——————————————————————————————————
  const gradient = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
  gradient.minFilter = gradient.magFilter = THREE.NearestFilter; gradient.needsUpdate = true;
  const matCache = new Map(), geoCache = new Map();
  const toon = c => {
    if (!matCache.has(c)) matCache.set(c, new THREE.MeshToonMaterial({ color: new THREE.Color(c), gradientMap: gradient }));
    return matCache.get(c);
  };
  const geo = (key, make) => { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); };
  const box = (w, h, d) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
  const sphere = r => geo(`s${r}`, () => new THREE.SphereGeometry(r, 18, 14));
  const capsule = (r, l) => geo(`c${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 5, 12));
  const cyl = (a, b, h, n = 18) => geo(`y${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
  const torus = (r, t) => geo(`t${r},${t}`, () => new THREE.TorusGeometry(r, t, 8, 20));

  // Cartoon outline: an inflated back-face copy of the mesh, same thickness at any size.
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1d1420, side: THREE.BackSide });
  outlineMat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.012;');
  };
  function mesh(g, color, { outline = true, shadow = true, pos, scale, rot, mat } = {}) {
    const m = new THREE.Mesh(g, mat || toon(color));
    m.castShadow = shadow; m.receiveShadow = true;
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (scale) m.scale.set(scale[0], scale[1], scale[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (outline) { const o = new THREE.Mesh(g, outlineMat); o.name = 'outline'; m.add(o); }
    return m;
  }
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };

  // ——— Blender models ——————————————————————————————————————————————————
  // Built by the scripts in game/blender and exported to models/models.json (see blender/export.py).
  // Each model carries a smooth "outline" normal per vertex so its cartoon outline has no cracks.
  let MODELS = null;
  const modelsReady = fetch('models/models.json').then(r => r.json()).then(j => { MODELS = j.models; })
    .catch(e => console.error('Could not load models/models.json', e));
  const outlineMatB = new THREE.MeshBasicMaterial({ color: 0x1d1420, side: THREE.BackSide });
  outlineMatB.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 outline;')
      .replace('#include <begin_vertex>', 'vec3 transformed = position + outline * 0.012;');
  };
  function b64(s, T) {
    const bin = atob(s), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new T(u.buffer);
  }
  function modelGeo(name) {
    return geo(`model:${name}`, () => {
      const m = MODELS[name];
      if (!m) throw new Error(`No model "${name}" in models.json`);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(b64(m.position, Float32Array), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(b64(m.normal, Float32Array), 3));
      g.setAttribute('outline', new THREE.BufferAttribute(b64(m.outline, Float32Array), 3));
      g.setIndex(new THREE.BufferAttribute(b64(m.index, m.index32 ? Uint32Array : Uint16Array), 1));
      // Box-mapped UVs (grain runs along X or Z) so wood textures wrap the counters.
      const P = g.attributes.position.array, N = g.attributes.normal.array, uv = new Float32Array(P.length / 3 * 2);
      for (let i = 0, j = 0; i < P.length; i += 3, j += 2) {
        const ax = Math.abs(N[i]), ay = Math.abs(N[i + 1]), az = Math.abs(N[i + 2]);
        const [u, v] = ay >= ax && ay >= az ? [P[i], P[i + 2]] : az >= ax ? [P[i], P[i + 1]] : [P[i + 2], P[i + 1]];
        uv[j] = u * 0.3; uv[j + 1] = v * 1.2;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      m.groups.forEach(([start, count], i) => g.addGroup(start, count, i));
      g.computeBoundingSphere();
      return g;
    });
  }
  // Many copies of a model in one draw per material; only its "body" material takes each copy's colour.
  function instancedAsset(name, matrices, colors) {
    const m = MODELS[name], base = modelGeo(name);
    return m.groups.map(([start, count], i) => {
      const g = new THREE.BufferGeometry();
      for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
      g.setIndex(base.index); g.setDrawRange(start, count);
      const body = m.materials[i].name === 'body';
      const im = new THREE.InstancedMesh(g, toon(body ? '#ffffff' : m.materials[i].color), matrices.length);
      matrices.forEach((x, j) => { im.setMatrixAt(j, x); if (body) im.setColorAt(j, colors[j]); });
      im.name = name; im.userData.first = i === 0;
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
      return im;
    });
  }
  // A Blender model as a mesh. `roles` recolours materials by name (a colour or a material).
  function asset(name, { roles = {}, outline = true, shadow = true, pos, rot, scale } = {}) {
    const m = MODELS[name];
    const mats = m.materials.map(mt => {
      const r = roles[mt.name];
      if (r && r.isMaterial) return r;
      if (r) return toon(r);
      return mt.name === 'glass' ? glassMat : toon(mt.color);
    });
    const o = new THREE.Mesh(modelGeo(name), mats);
    o.castShadow = shadow; o.receiveShadow = true;
    if (outline) { const l = new THREE.Mesh(o.geometry, outlineMatB); l.name = 'outline'; o.add(l); }
    if (pos) o.position.set(pos[0], pos[1], pos[2]);
    if (rot) o.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) o.scale.set(scale[0], scale[1], scale[2]);
    o.name = name; o.sockets = m.sockets;
    return o;
  }

  function woodTexture(base, seed, w = 1024, h = 256) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    woodGrain(c.getContext('2d'), 0, 0, w, h, base, seed);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const woodMat = (base, seed) => new THREE.MeshToonMaterial({ map: woodTexture(base, seed), gradientMap: gradient });

  // ——— Glassware ———————————————————————————————————————————————————
  // Bowl profiles as [radius, height] in the same units as the 2D glass shapes. blender/glass.py builds
  // the glass models from a copy of these, so change both together.
  const PROFILES = {
    shot: { bowl: [[5.5, 1], [7, 14]] }, rocks: { bowl: [[10.5, 2], [12, 20]] }, highball: { bowl: [[7.5, 2], [8.5, 36]] },
    coupe: { bowl: [[0.5, 18], [9, 20], [14, 25], [15, 27]], stem: 18 }, martini: { bowl: [[0.5, 15], [16, 32]], stem: 15 },
    flute: { bowl: [[0.5, 14], [5, 18], [6, 38]], stem: 14 }, wine: { bowl: [[0.5, 13], [10, 18], [11, 26], [9, 34]], stem: 13 },
    mule: { bowl: [[11, 1], [11, 24]], metal: '#c9743c' }, tin: { bowl: [[8, 1], [10, 34]], metal: '#b9c4cc' }, mixglass: { bowl: [[11, 1], [12, 28]] },
  };
  const glassMat = new THREE.MeshPhongMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, shininess: 90 });

  function liquidGeo(type, frac) {
    const step = Math.max(1, Math.round(frac * 8));
    return geo(`liq${type}${step}`, () => {
      const b = PROFILES[type].bowl, top = b[b.length - 1][1], bot = b[0][1], level = bot + (top - bot) * step / 8;
      const pts = [[0.05, bot + 0.3]];
      for (let i = 0; i < b.length; i++) {
        if (b[i][1] <= level) pts.push([Math.max(0.1, b[i][0] - 0.8), b[i][1] + 0.3]);
        else {
          const [r0, y0] = b[i - 1], [r1, y1] = b[i], k = (level - y0) / (y1 - y0);
          pts.push([r0 + (r1 - r0) * k - 0.8, level]); break;
        }
      }
      pts.push([0.05, level]);
      return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.01, r) * U, y * U)), 20);
    });
  }

  // Garnishes are Blender models whose origin is where they sit on the rim (salt is the rim ring).
  function garnishMesh(id) {
    return id === 'salt_rim' ? null : asset('garnish_' + id, { shadow: false, outline: false });
  }

  // A glass, tin or mixing glass; update() mirrors its contents, ice, garnish and frost state.
  function makeVessel(type) {
    const p = PROFILES[type], g = new THREE.Group();
    const top = p.bowl[p.bowl.length - 1], topY = top[1] * U, topR = top[0] * U;
    // Glass, tin or copper mug from Blender, built on the same profile as the liquid inside it.
    g.add(p.metal ? asset('glass_' + type) : asset('glass_' + type, { outline: false, shadow: false }));
    const liqMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: gradient, transparent: !p.metal, opacity: 0.92 });
    const liquid = new THREE.Mesh(liquidGeo(p.metal ? 'rocks' : type, 1), liqMat); g.add(liquid);
    if (p.metal) { liquid.geometry = cyl(topR * 0.92, topR * 0.92, 0.004); liquid.position.y = topY - 0.02; }
    const iceBits = [];
    const span = (top[1] - p.bowl[0][1]) * U, ib = p.bowl[0][1] * U, iceR = Math.max(0.02, topR * 0.45);
    for (let i = 0; i < 4; i++) {
      const c = mesh(box(0.05, 0.05, 0.05), '#f2fbff', { outline: false, shadow: false, pos: [Math.cos(i * 1.7) * iceR, ib + span * (0.3 + 0.17 * i), Math.sin(i * 1.7) * iceR], rot: [i, i * 2, 0] });
      c.visible = false; g.add(c); iceBits.push(c);
    }
    const saltRim = mesh(torus(topR, 0.012), '#ffffff', { rot: [Math.PI / 2, 0, 0], pos: [0, topY, 0], outline: false, shadow: false }); saltRim.visible = false; g.add(saltRim);
    const spoon = mesh(cyl(0.007, 0.007, 0.42, 6), '#d8dde2', { pos: [0, topY, 0], shadow: false, outline: false }); spoon.visible = false; g.add(spoon);
    // Frost shell grows up the tin / mixing glass while mixing — same progress cue as 2D.
    let frost = null, sparkles = [], drips = [];
    if (type === 'tin' || type === 'mixglass') {
      const b = p.bowl;
      frost = new THREE.Mesh(new THREE.CylinderGeometry((b[1][0] + 0.8) * U, (b[0][0] + 0.8) * U, (b[1][1] - b[0][1]) * U, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      frost.position.y = (b[0][1] + b[1][1]) / 2 * U; frost.visible = false; g.add(frost);
      for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(sphere(0.022), new THREE.MeshBasicMaterial({ color: 0x7df9ff })); s.visible = false; g.add(s); sparkles.push(s); }
      for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(sphere(0.016), new THREE.MeshBasicMaterial({ color: 0x5aa0ff })); d.visible = false; g.add(d); drips.push(d); }
    }
    let garnishKey = '', garnishGroup = group(g);
    g.update = (item, t) => {
      const amt = total(item), frac = clamp(amt / capOf(item), 0, 1);
      liquid.visible = amt > 0.01;
      if (liquid.visible) {
        liqMat.color.set(mixColor(item));
        if (!p.metal) liquid.geometry = liquidGeo(type, frac);
      }
      iceBits.forEach((c, i) => { c.visible = !p.metal && !!item.ice; });
      const key = (item.garnish || []).join();
      if (key !== garnishKey) {
        garnishKey = key;
        garnishGroup.clear();
        saltRim.visible = (item.garnish || []).includes('salt_rim');
        (item.garnish || []).forEach((id, i) => {
          const m = garnishMesh(id); if (!m) return;
          const a = 0.6 + i * 1.5;
          m.position.set(Math.cos(a) * topR, topY, Math.sin(a) * topR);
          garnishGroup.add(m);
        });
      }
      if (frost) {
        const k = item.ice ? clamp(item.progress || 0, 0, 1) : 0;
        frost.visible = k > 0;
        frost.scale.y = Math.max(0.001, k);
        frost.position.y = p.bowl[0][1] * U + (p.bowl[1][1] - p.bowl[0][1]) * U * k / 2;
        frost.material.color.set(item.watery ? 0x78aff0 : 0xf2fbff);
        const ready = !!item.method && !item.watery && !item.warm;
        sparkles.forEach((s, i) => {
          s.visible = ready;
          if (ready) { const a = t * 3 + i * 1.25; s.position.set(Math.cos(a) * 0.17, topY * 0.5 + Math.sin(a * 1.6) * 0.17, Math.sin(a) * 0.17); s.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(t * 8 + i))); }
        });
        drips.forEach((d, i) => {
          d.visible = !!item.watery;
          if (item.watery) { const f = ((t * 1.4 + i * 0.25) % 1); d.position.set(Math.cos(i * 1.6) * topR, -f * 0.3, Math.sin(i * 1.6) * topR); }
        });
        spoon.visible = type === 'mixglass' && !!item.stirring;
        if (spoon.visible) { spoon.position.x = Math.cos(t * 11) * topR * 0.4; spoon.position.z = Math.sin(t * 11) * topR * 0.4; }
      }
    };
    return g;
  }

  // Supply crates the barback carries: Blender models side by side.
  function makeSupply(list) {
    const g = new THREE.Group();
    list.forEach((sp, i) => {
      const name = { ice: 'sup_ice', garnish: 'sup_garnish', mixers: 'sup_mixers' }[sp] || 'sup_bottles';
      g.add(asset(name, { pos: [(i - (list.length - 1) / 2) * 0.3, 0, 0] }));
    });
    return g;
  }

  function makeDirty(list) {
    const g = new THREE.Group();
    list.slice(0, 5).forEach((type, i) => {
      const v = makeVessel(type);
      v.update({ kind: 'glass', type, contents: {}, garnish: [] }, 0);
      v.position.set((i % 3 - 1) * 0.11, Math.floor(i / 3) * 0.12, (i % 2) * 0.05);
      v.scale.setScalar(0.8);
      g.add(v);
      g.add(mesh(sphere(0.022), '#8c6e50', { pos: [(i % 3 - 1) * 0.11, 0.03, (i % 2) * 0.05 + 0.04], shadow: false, outline: false, scale: [1, 0.4, 1] }));
    });
    return g;
  }

  // Keep a holder's child in sync with a game item (glass, tin, dirty stack, supplies, or nothing).
  function syncItem(holder, item, t) {
    let key = '';
    if (item) key = item.kind === 'glass' ? `glass:${item.type}` : item.kind === 'dirty' ? `dirty:${item.list.join()}` : item.kind === 'supply' ? `supply:${item.list.join()}` : item.kind;
    if (holder.itemKey !== key) {
      holder.clear();
      holder.itemKey = key;
      holder.itemView = null;
      if (item) {
        holder.itemView = item.kind === 'dirty' ? makeDirty(item.list) : item.kind === 'supply' ? makeSupply(item.list) : makeVessel(item.kind === 'glass' ? item.type : item.kind);
        holder.add(holder.itemView);
      }
    }
    if (holder.itemView && holder.itemView.update) holder.itemView.update(item, t);
  }

  // ——— Characters ———————————————————————————————————————————————————
  const HEAD_R = 0.27;

  // Reuses drawFace from characters.js: the 2D face (eyes, brows, mouth, facial hair, makeup)
  // is painted to a texture and wrapped round the front of the head.
  function faceTexture(look, expr, drunk) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.translate(128, 122); x.scale(6.8, 7.4);
    const L = Object.assign({}, look, { skinColor: optColor('skin', look.skin) });
    drawFace(x, L, 'front', 0, 0, expr, { seed: 0, drunk }, 0);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    return t;
  }

  // Hats and accessories are Blender models (blender/chars.py, blender/extras.py).
  function buildAccessories(head, chest, look, capColor) {
    const h = look.head === 'none' && capColor ? 'cap' : look.head;
    const add = (parent, name, roles) => parent.add(asset(name, { roles, shadow: false }));
    if (h === 'cap') add(head, 'hat_cap', { cap: capColor || '#2d3142' });
    else if (h === 'fedora' || h === 'police') add(head, 'hat_' + h);
    else if (h === 'headband' || h === 'flower') add(head, 'acc_' + h);
    if (look.eyes === 'round' || look.eyes === 'square') head.add(asset('acc_glasses_' + look.eyes, { shadow: false, outline: false }));
    if (look.ears && look.ears !== 'none') head.add(asset('acc_ears_' + look.ears, { shadow: false, outline: false }));
    if (look.neck === 'bowtie' || look.neck === 'scarf') add(chest, 'acc_' + look.neck);
  }

  // Body parts, outfits, heads and hair are Blender models (blender/chars.py), each hung on its joint
  // in this rig and recoloured for the person: skin, hair, shirt, pants, apron.
  function buildPerson(look, opts = {}) {
    const outfit = LOOK_OPTIONS.outfit.find(o => o.id === look.outfit) || LOOK_OPTIONS.outfit[0];
    const kind = opts.outfit || 'bartender', cop = kind === 'cop';
    const shirt = cop ? '#2b4a8c' : kind === 'guest' ? (opts.shirt || outfit.shirt) : kind === 'barback' ? '#5b6168' : outfit.shirt;
    const pants = cop ? '#1b2440' : opts.pants || PANTS, skin = optColor('skin', look.skin);
    const roles = {
      skin, shirt, pants, hem: CUFF, leather: LEATHER,
      shirtCuff: shade(shirt === '#f4efe6' ? '#e3dccd' : shirt, 0.05),
      apron: outfit.apron, pocket: shade(outfit.apron, 0.05),
      hair: optColor('hairColor', look.hairColor),
    };
    const root = new THREE.Group(), rig = group(root), body = group(rig);
    const v = { root, rig, body, look, faces: {}, facing: opts.facing || 0, drunk: false };
    const part = (name, parent) => { const m = asset(name, { roles }); parent.add(m); return m; };

    const leg = side => {
      const hip = group(body, side * 0.085, 0.38, 0), knee = group(hip, 0, -0.18, 0);
      part('ch_thigh', hip); part('ch_shin', knee);
      return { hip, knee };
    };
    v.legA = leg(-1); v.legB = leg(1);
    part(`ch_torso_${kind}`, body);
    const chest = group(body, 0, 0.74, 0.12);
    const arm = side => {
      const sh = group(body, side * 0.2, 0.7, 0), el = group(sh, 0, -0.16, 0);
      part('ch_upperarm', sh); part('ch_forearm', el);
      return { sh, el };
    };
    v.armA = arm(-1); v.armB = arm(1);

    const head = group(body, 0, 1.0, 0.01);
    part('ch_head', head);
    v.head = head;
    const faceGeo = geo('faceshell', () => new THREE.SphereGeometry(HEAD_R * 1.012, 24, 16, Math.PI / 2 - 1.134, 2.268, Math.PI / 2 - 0.96, 1.92));
    v.faceMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const face = new THREE.Mesh(faceGeo, v.faceMat); face.scale.x = 1.04; face.renderOrder = 4; head.add(face);
    if (MODELS['hair_' + look.hairStyle]) part('hair_' + look.hairStyle, head);
    buildAccessories(head, chest, look, opts.cap);

    v.hold = group(body);
    return v;
  }

  function setFace(v, expr, drunk) {
    const key = expr + (drunk ? '!' : '');
    if (v.faceKey === key) return;
    v.faceKey = key;
    if (!v.faces[key]) v.faces[key] = faceTexture(v.look, expr, drunk);
    v.faceMat.map = v.faces[key]; v.faceMat.needsUpdate = true;
  }
  // Fades a bartender's body (never what they're holding) so they don't hide the well they're using.
  function setFade(v, target, dt) {
    v.fade = v.fade == null ? 1 : v.fade + (target - v.fade) * Math.min(1, dt * 10);
    if (!v.fadeParts) {
      if (target === 1 && v.fade > 0.985) return;
      const clones = new Map(), depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
      v.fadeParts = []; v.fadeOutlines = []; v.fadeDepth = [];
      const walk = o => {
        if (o === v.hold) return;
        if (o.isMesh && o.name === 'outline') v.fadeOutlines.push(o);
        else if (o.isMesh && o.material !== v.faceMat) {
          const cl = m => { if (!clones.has(m)) { const c = m.clone(); c.transparent = true; c.depthWrite = true; clones.set(m, c); } return clones.get(m); };
          v.fadeParts.push({ m: o, base: o.material, clone: Array.isArray(o.material) ? o.material.map(cl) : cl(o.material) });
        }
        o.children.forEach(walk);
      };
      walk(v.rig);
      v.fadeParts.forEach(p => {
        // Depth-only twin drawn first, so only the outermost surface shows: one clean ghost, not layers.
        const twin = new THREE.Mesh(p.m.geometry, depthMat); twin.renderOrder = 2; twin.visible = false;
        v.fadeDepth.push(twin); p.m.add(twin);
      });
      v.fadeClones = [...clones.values()];
    }
    const faded = v.fade < 0.985;
    v.fadeClones.forEach(c => { c.opacity = v.fade; });
    v.fadeParts.forEach(p => { p.m.material = faded ? p.clone : p.base; p.m.renderOrder = faded ? 3 : 0; });
    v.fadeDepth.forEach(t => { t.visible = faded; });
    v.fadeOutlines.forEach(o => { o.visible = !faded; });
    v.faceMat.opacity = v.fade;
  }

  function disposePerson(v) { Object.values(v.faces).forEach(t => t.dispose()); v.faceMat.dispose(); (v.fadeClones || []).forEach(c => c.dispose()); scene.remove(v.root); }

  // Pose → joint angles. Rotating a hanging limb by −x swings it forward; +z on the +x arm swings it out.
  function applyPose(v, pose, t, walk, moving, dt) {
    const k = Math.min(1, dt * 16), a = v.armA, b = v.armB;
    const set = (j, x, z, el) => {
      j.sh.rotation.x += (x - j.sh.rotation.x) * k; j.sh.rotation.z += (z - j.sh.rotation.z) * k;
      j.el.rotation.x += (el - j.el.rotation.x) * k;
    };
    const sw = moving ? Math.sin(walk) : 0;
    let hold = null;
    if (pose === 'shake') {
      const s = Math.sin(t * 30);
      set(a, -2.1, 0.35, -1.2); set(b, -2.3 + s * 0.2, 0.1, -0.9 + s * 0.3);
      hold = [0.33, 1.02 + s * 0.09, 0.2, 0, 0, -0.4 + s * 0.1];
    } else if (pose === 'stir') {
      const s = t * 11;
      set(a, -1.1, -0.3, -1.0); set(b, -1.5 + Math.sin(s) * 0.08, 0.3 + Math.cos(s) * 0.08, -0.9);
      hold = [0.02, 0.52, 0.32, 0, 0, 0];
    } else if (pose === 'carry' || pose === 'pour') {
      const up = pose === 'pour' ? -0.25 : 0;
      set(a, -1.05 + up, -0.45, -1.0); set(b, -1.05 + up, 0.45, -1.0);
      hold = [0, 0.5 - up * 0.3, 0.34 - up * 0.2, 0, 0, 0];
    } else if (pose === 'lean') {
      set(a, -1.25, -0.15, -0.5); set(b, -1.25, 0.15, -0.5);
    } else if (pose === 'hold') {
      set(a, -1.25, -0.15, -0.5); set(b, -0.8, 0.2, -1.3);
      hold = [0.2, 0.62, 0.26, 0, 0, 0];
    } else if (pose === 'sip') {
      set(a, -1.25, -0.15, -0.5); set(b, -1.7, 0.15, -1.9);
      hold = [0.13, 0.86, 0.3, -0.6, 0, 0];
    } else if (pose === 'setdown') {
      set(a, -1.25, -0.15, -0.5); set(b, -1.45, 0.1, -0.3);
      hold = [0.2, BAR_H, 0.46, 0, 0, 0];
    } else {
      set(a, -sw * 0.7, -0.07, -0.25 - Math.max(0, sw) * 0.5);
      set(b, sw * 0.7, 0.07, -0.25 - Math.max(0, -sw) * 0.5);
    }
    if (hold) { v.hold.position.set(hold[0], hold[1], hold[2]); v.hold.rotation.set(hold[3], hold[4], hold[5]); }
    v.hold.visible = !!hold;
    // Legs: hip swings forward (−x); the knee only ever folds backward (+x).
    const leg = (l, s) => { l.hip.rotation.x = -s * 0.65; l.knee.rotation.x = Math.max(0, -s) * 0.9 + (moving ? 0.1 : 0); };
    leg(v.legA, sw); leg(v.legB, -sw);
    v.body.position.y = moving ? Math.abs(Math.sin(walk)) * 0.03 : Math.sin(t * 2 + v.facing) * 0.004;
  }

  function faceToward(v, target, dt) {
    let d = target - v.facing;
    while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
    v.facing += d * Math.min(1, dt * 14);
    v.root.rotation.y = v.facing;
  }

  // ——— The bar ——————————————————————————————————————————————————————
  function addBox(w, h, d, x, y, z, color, o = {}) { const m = mesh(box(w, h, d), color, Object.assign({ pos: [x, y, z] }, o)); scene.add(m); return m; }

  function buildRoom(S) {
    const P = S.venue.pal;
    scene.background = new THREE.Color(shade(P.wall, -0.25));
    const wallZ = -6.7;

    // Far wall of the room, behind the guests, with the bar's name up in lights.
    scene.add(asset('back_wall', { roles: { wall: P.wall, wainscot: shade(P.counter, 0.05), trim: shade(P.counter, -0.2) }, pos: [0, 0, wallZ + 0.1], shadow: false }));
    const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 160;
    const sx = sc.getContext('2d');
    sx.fillStyle = shade(P.counter, -0.1); sx.fillRect(0, 0, 1024, 160);
    text(sx, S.venue.name.toUpperCase(), 512, 84, { size: 92, color: P.accent, outline: '#000' });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.69), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) }));
    sign.position.set(0, 2.75, wallZ + 0.18); scene.add(sign);
    // Tables in the room behind the guests.
    const tableRoles = { tableTop: woodMat(P.top, 23), stool: shade(P.accent, -0.2) };
    [-4.6, -1.6, 1.6, 4.6].forEach(x => scene.add(asset('table_set', { roles: tableRoles, pos: [x, 0, -5.15] })));

    // Counters from Blender: the guests' bar, the underbar the wells sit in, the back counter, side returns.
    const wood = { barTop: woodMat(P.top, 41), backTop: woodMat(P.top, 3), barDie: woodMat(P.counter, 9), barPanel: shade(P.counter, 0.08) };
    const span = (y0, y1) => [Z(y1) - Z(y0), (Z(y0) + Z(y1)) / 2];
    const [fd, fz] = span(BAR_Y0, WELL_Y0), [ud, uz] = span(WELL_Y0, LANE_Y0), [wd, wz] = span(LANE_Y1, BACK_Y1), [ld, lz] = span(LANE_Y0, LANE_Y1);
    // The counter models are as long as the full bar (13.4); the compact bar uses them shortened.
    const len = (FLOOR.x1 - FLOOR.x0) / 100 + 1.8, k = len / 13.4;
    scene.add(asset('bar_counter', { roles: wood, pos: [0, 0, fz], scale: [k, 1, 1] }));
    addBox(len, WELL_H, ud, 0, WELL_H / 2, uz, P.counter, { mat: wood.barDie });
    scene.add(asset('back_counter', { roles: wood, pos: [0, 0, wz], scale: [k, 1, 1] }));
    scene.add(asset('side_return', { roles: wood, pos: [X(FLOOR.x0) - 0.3, 0, lz] }));
    scene.add(asset('side_return', { roles: wood, pos: [X(FLOOR.x1) + 0.3, 0, lz], rot: [0, Math.PI, 0] }));

    // Liquor bottles along the back counter's riser.
    const riserZ = Z(BACK_Y1) - 0.11;
    const cols = ['#c0712a', '#e3f1f6', '#c8102e', '#3d8e93', '#6b3a16', '#f26a1b', '#d4af37', '#7a2617', '#9ad35a'];
    const shapes = ['decor_tall', 'decor_square', 'decor_round', 'decor_squat', 'decor_slim'], placed = shapes.map(() => ({ m: [], c: [] }));
    for (let i = 0; i < (S.compact ? 0 : 62); i++) {   // a phone goes without: they would hide the station names
      const h = 0.85 + hash(i) * 0.3, row = placed[i % shapes.length];
      row.m.push(new THREE.Matrix4().makeScale(1, h, 1).setPosition(-6.25 + i * 0.205, COUNTER_H + 0.06, riserZ));
      row.c.push(new THREE.Color(cols[i * 5 % 9]));
    }
    if (!S.compact) shapes.forEach((name, i) => instancedAsset(name, placed[i].m, placed[i].c).forEach(m => scene.add(m)));

    // Stainless: a well unit per bartender, and a steel run under each back-bar station.
    S.wellSpans.forEach(sp => scene.add(asset('well_body', { pos: [X((sp.x0 + sp.x1) / 2), 0, WELL_Z], rot: [0, Math.PI, 0] })));
    S.stations.filter(s => s.y >= LANE_Y1 && s.type !== 'counter').forEach(s => {
      scene.add(asset('steel_run', { pos: [X(s.x + s.w / 2), COUNTER_H, BACK_Z], scale: [s.w / 100 - 0.02, 1, 1] }));
    });

    // A coloured strip marks each well, in its bartender's colour once claimed.
    S.wellSpans.forEach((sp, i) => {
      const owner = S.stations.find(s => s.type === 'pos' && s.well === i).owner;
      addBox((sp.x1 - sp.x0) / 100 - 0.04, 0.012, 0.05, X((sp.x0 + sp.x1) / 2), WELL_H + SLAB_H + 0.004, Z(LANE_Y0) - 0.04, owner != null ? PLAYER_COLORS[owner] : '#77706a', { outline: false, shadow: false });
    });

    // Floors.
    const plane = (w, d, x, z, c, map) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), map ? new THREE.MeshToonMaterial({ map, gradientMap: gradient }) : toon(c));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; scene.add(m); return m;
    };
    const laneTex = woodTexture(P.floor, 11); laneTex.repeat.set(4, 2);
    const lane = (FLOOR.x1 - FLOOR.x0) / 100;
    plane(lane + 0.4, ld + 0.1, 0, lz, P.floor, laneTex);
    scene.add(asset('lane_mat', { pos: [0, 0.002, lz], scale: [lane / 11.6, 1, 1], shadow: false }));
    const guestTex = woodTexture(P.guest, 15); guestTex.repeat.set(4, 3);
    plane(30, 5, 0, wallZ + 2.5, P.guest, guestTex);
    plane(30, 8, 0, Z(BACK_Y1) + 4, shade(P.counter, -0.15));

    // Spill pool + target highlights.
    spills = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(geo('spill', () => new THREE.CircleGeometry(0.28, 16)), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.6 }));
      s.rotation.x = -Math.PI / 2; s.position.y = 0.012; s.scale.set(1, 0.6, 1); s.visible = false; scene.add(s); spills.push(s);
    }
    highlights = PLAYER_COLORS.map(c => {
      const h = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity: 0.4, depthWrite: false }));
      h.visible = false; scene.add(h); return h;
    });
  }

  // Modelled on real underbar cocktail stations: one continuous stainless unit, ice bin in the middle.
  // Wells sit under the bar top on the guest side of the lane; everything else is on the back bar.
  const WELL_DEPTH = 0.72, SLAB_H = 0.03;
  const BACK_Z = Z(LANE_Y1) + 0.06 + WELL_DEPTH / 2, WELL_Z = (Z(WELL_Y0) + Z(LANE_Y0)) / 2;
  const isWell = s => s.y >= WELL_Y0 && s.y + s.h <= LANE_Y0;
  const stationZ = s => (s.y >= LANE_Y1 && s.type !== 'counter' ? BACK_Z : isWell(s) ? WELL_Z : Z(s.y + s.h / 2));
  const stationY = s => (s.type === 'mat' ? BAR_H : isWell(s) ? WELL_H + SLAB_H : s.y >= LANE_Y1 && s.type !== 'counter' ? COUNTER_H + SLAB_H : COUNTER_H);
  const flat = (w, h, d, c, x, y, z, o = {}) => mesh(box(w, h, d), c, Object.assign({ pos: [x, y, z], outline: false, shadow: false }, o));


  function buildStation(S, s) {
    const g = group(scene, X(s.x + s.w / 2), stationY(s), stationZ(s));
    if (isWell(s)) g.rotation.y = Math.PI; // everything in a well faces the bartender, who stands on the camera side
    const view = { holder: group(g), update: null };
    const w = s.w / 100 - 0.03, d = WELL_DEPTH - 0.05;
    const well = S.wells[s.well];
    const glassView = type => { const v = makeVessel(type); v.update({ kind: 'glass', type, contents: {}, garnish: [] }, 0); return v; };
    const add = m => { g.add(m); return m; };
    switch (s.type) {
      case 'mat': {
        add(asset('bar_mat', { roles: { mat: S.venue.pal.mat }, shadow: false, scale: [s.w / 100, 1, 1] }));
        view.holder.position.y = 0.024; break;
      }
      case 'counter': {
        add(asset('counter_spot', { roles: { spot: shade(S.venue.pal.top, 0.1) }, shadow: false }));
        view.holder.position.y = 0.02; break;
      }
      case 'stock': {
        const P = S.venue.pal;
        scene.add(asset('stock_door', { roles: { barDie: woodMat(P.counter, 9), barPanel: shade(P.counter, 0.08) }, pos: [X(s.x + 58), 0, Z(s.y + s.h / 2)], rot: [0, Math.PI, 0] }));
        break;
      }
      case 'ice': {
        // Ice bin from Blender; the heap of cubes drops as the well runs low.
        add(asset('sec_ice'));
        const cubes = [];
        for (let i = 0; i < 24; i++) {
          const c = asset('ice_cube', { outline: false, shadow: false, pos: [-w / 2 + 0.07 + (i % 4) * ((w * 0.72 - 0.07) / 4), 0.035 + (i % 2) * 0.014, -d / 2 + 0.07 + Math.floor(i / 4) * ((d - 0.14) / 6)], rot: [i * 0.3, i, i * 0.5] });
          add(c); cubes.push(c);
        }
        view.update = () => { const n = Math.ceil(well.ice / ICE_MAX * cubes.length); cubes.forEach((c, i) => { c.visible = i < n; }); };
        break;
      }
      case 'bottles': {
        // Stepped liquor rack from Blender, with a bottle per spirit on the menu.
        const ids = S.vs.ings.filter(id => INGREDIENTS[id].station === 'bottles');
        const tiers = 3, dz = d / tiers, perTier = Math.ceil(ids.length / tiers);
        add(asset('sec_liquor'));
        const dx = Math.min(0.12, (w - 0.02) / perTier);
        const fills = ids.map((id, i) => {
          const ing = INGREDIENTS[id], t = Math.floor(i / perTier), col = i % perTier;
          const r = Math.min(0.042, dx * 0.44), h = 0.2;
          const b = group(g, (col - (perTier - 1) / 2) * dx, 0.025 + t * 0.055, -d / 2 + dz * (t + 0.5));
          const fill = new THREE.Mesh(cyl(r * 0.92, r * 0.92, 1, 10), toon(ing.color)); fill.castShadow = true; b.add(fill);
          b.add(asset('bottle_liquor', { scale: [r / 0.042, 1, r / 0.042], shadow: false }));
          return { id, ing, fill, h };
        });
        view.update = () => fills.forEach(f => {
          const k = Math.max(0.01, clamp(well.ings[f.id] / f.ing.bottle, 0, 1));
          f.fill.scale.y = f.h * k; f.fill.position.y = f.h * k / 2;
        });
        break;
      }
      case 'mixers': {
        // Insulated bottle well of juices and syrups in squeeze bottles.
        const ids = S.vs.ings.filter(id => INGREDIENTS[id].station === 'mixers');
        add(asset('sec_juice'));
        const rows = 2, cols = Math.max(1, Math.ceil(ids.length / rows));
        const dx = Math.min(0.12, (w - 0.06) / cols);
        const fills = ids.map((id, i) => {
          const ing = INGREDIENTS[id], col = i % cols, row = Math.floor(i / cols);
          const r = Math.min(0.04, dx * 0.44), h = 0.15;
          const b = group(g, (col - (cols - 1) / 2) * dx, 0.029, (row - 0.5) * (d * 0.46));
          const fill = new THREE.Mesh(cyl(r * 0.92, r * 0.92, 1, 10), toon(ing.color)); fill.castShadow = true; b.add(fill);
          b.add(asset('bottle_juice', { scale: [r / 0.04, 1, r / 0.04], shadow: false }));
          return { id, ing, fill, h };
        });
        view.update = () => fills.forEach(f => {
          const k = Math.max(0.01, clamp(well.ings[f.id] / f.ing.bottle, 0, 1));
          f.fill.scale.y = f.h * k; f.fill.position.y = f.h * k / 2;
        });
        break;
      }
      case 'gun': {
        // Soda gun in its holster; each keypad button takes the colour of a line on the menu.
        const ids = S.vs.ings.filter(id => INGREDIENTS[id].station === 'gun');
        const roles = {};
        for (let i = 0; i < 5; i++) roles['btn' + i] = ids[i] ? INGREDIENTS[ids[i]].color : '#555a60';
        add(asset('sec_gun', { roles }));
        break;
      }
      case 'garnish': {
        // Garnish station from Blender (board, knife, caddy); the inserts show what's left of each garnish.
        const boardD = 0.15, gs = S.vs.garnishes, cols = 3;
        add(asset('garnish'));
        const cz = boardD / 2, cd = d - boardD - 0.02;
        const rows = Math.max(1, Math.ceil(gs.length / cols)), dx = (w - 0.03) / cols, dz = (cd - 0.03) / rows;
        const piles = gs.map((id, i) => {
          const px = (i % cols - (cols - 1) / 2) * dx, pz = cz - cd / 2 + 0.015 + dz * (Math.floor(i / cols) + 0.5);
          add(flat(dx - 0.012, 0.008, dz - 0.012, '#e8eaec', px, 0.052, pz));
          const r = Math.min(0.03, dx * 0.24, dz * 0.28);
          const a = mesh(sphere(r), GARNISHES[id].color, { pos: [px - r * 0.7, 0.066, pz], outline: false, shadow: false });
          const b = mesh(sphere(r), GARNISHES[id].color, { pos: [px + r * 0.7, 0.066, pz], outline: false, shadow: false });
          add(a); add(b);
          return { id, a, b };
        });
        view.update = () => piles.forEach(p => { const n = S.garnish[p.id]; p.a.visible = n > 0; p.b.visible = n > GARNISH_STOCK / 2; });
        break;
      }
      case 'mix': {
        // Bar mat and tool caddy from Blender, with a tin and a mixing glass on their spots.
        const m = add(asset('sec_tools'));
        const tin = makeVessel('tin'), mg = makeVessel('mixglass');
        tin.position.fromArray(m.sockets.tin); mg.position.fromArray(m.sockets.mixglass);
        tin.scale.setScalar(0.72); mg.scale.setScalar(0.72); g.add(tin, mg);
        tin.update(newTool('tin'), 0); mg.update(newTool('mixglass'), 0);
        break;
      }
      case 'pos': {
        // Terminal from Blender, its base in its bartender's colour; the screen flashes when they have drinks to ring in.
        const owner = s.owner != null ? S.players[s.owner] : null;
        const screenMat = new THREE.MeshBasicMaterial({ color: 0x5ad1ff });
        add(asset('pos', { roles: { owner: owner ? owner.color : '#2b2b33', screen: screenMat } }));
        view.update = t => {
          const n = owner ? owner.unrung.length : S.players.reduce((a, p) => a + p.unrung.length, 0);
          screenMat.color.set(n && Math.floor(t * 3) % 2 ? 0xffd166 : 0x5ad1ff);
        };
        break;
      }
      case 'glassrack': {
        // Drainboard and peg mat from Blender, with the clean glasses standing on it.
        add(asset('glass_rack'));
        const cols = 3, items = S.vs.glasses.map((type, i) => {
          const v = glassView(type);
          v.position.set((i % cols - 1) * (w / cols), 0.022, -d / 2 + 0.11 + Math.floor(i / cols) * 0.22);
          v.scale.setScalar(0.78); g.add(v);
          return { type, v };
        });
        view.update = () => items.forEach(it => { it.v.visible = S.glasses[it.type] > 0; });
        break;
      }
      case 'sink': {
        add(asset('sink'));
        break;
      }
      case 'washer': {
        // Glasswasher from Blender; its light goes green while it's running.
        const m = add(asset('washer'));
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x555555 });
        const led = new THREE.Mesh(sphere(0.018), ledMat); led.position.fromArray(m.sockets.led); g.add(led);
        view.update = () => ledMat.color.set(S.washer.length ? 0x77ff77 : 0x555555);
        break;
      }
    }
    return view;
  }

  // ——— Scene lifecycle ————————————————————————————————————————————————
  function init() {
    const canvas = document.getElementById('game3d');
    const low = typeof TouchUI !== 'undefined' && TouchUI.low;   // a phone or tablet: lighter graphics
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 80);
  }

  function resize() {
    const c = document.getElementById('game');
    const w = c.clientWidth, h = c.clientHeight;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) renderer.setSize(w, h, true);
  }

  // Fits the view to the canvas. The full bar keeps its fixed framing; the compact bar (phones) is zoomed until it fills the space
  // between the scoreboard and the bottom of the screen, and between the left edge and the strip kept clear for the buttons.
  let viewZoom = 1, framed = '';
  function frameCamera(S) {
    camera.clearViewOffset(); camera.zoom = 1; camera.aspect = W / H; viewZoom = 1;
    camera.updateProjectionMatrix();
    const gutter = S.compact ? TouchUI.gutter : 0;
    framed = [W, gutter, S.compact].join();
    if (!S.compact) return;
    const end = (FLOOR.x1 - FLOOR.x0) / 200 + 0.92;                       // half the length of the bar top
    const front = project(end, COUNTER_H + 0.1, Z(BACK_Y1)), bottom = project(0, COUNTER_H - 0.12, Z(BACK_Y1) + 0.05), top = project(0, 1.62, Z(GUEST_Y));
    const head = hudHeight() + 40 * K() + 6;                              // the scoreboard and the order tickets above the guests
    const room = { x0: 6, x1: W - gutter, y0: head, y1: H };
    const width = (front.x - W / 2) * 2, height = bottom.y - top.y;
    const z = Math.min((room.x1 - room.x0) / width, (room.y1 - room.y0) / height, 2.4);
    // After zooming by z about the middle of the canvas, slide the picture so the bar sits in the middle of its space.
    const midX = (room.x0 + room.x1) / 2, topY = H / 2 + (top.y - H / 2) * z, botY = H / 2 + (bottom.y - H / 2) * z;
    const slack = (room.y1 - room.y0) - (botY - topY);
    camera.zoom = viewZoom = z;
    camera.setViewOffset(W, H, W / 2 - midX, topY - (room.y0 + slack / 2), W, H);
  }

  function buildScene(S) {
    scene = new THREE.Scene();
    stationViews = new Map(); people.forEach(v => Object.values(v.faces).forEach(t => t.dispose())); people = new Map(); brawls = new Map();
    // Overcooked-style tilted camera, framed on the bar.
    camera.position.set(0, 14.0, 6.6);
    camera.lookAt(0, 0.1, -1.9);
    camera.updateMatrixWorld();
    frameCamera(S);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7f78, 0.72));
    sun = new THREE.DirectionalLight(0xfff2dd, 0.62);
    sun.position.set(-3, 9, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(...(typeof TouchUI !== 'undefined' && TouchUI.low ? [1024, 1024] : [2048, 2048]));
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 26 });
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.025; // stops blotchy self-shadowing on round heads
    scene.add(sun);
    sirenA = new THREE.PointLight(0xff2840, 0, 16); sirenA.position.set(-5, 3, 1);
    sirenB = new THREE.PointLight(0x2860ff, 0, 16); sirenB.position.set(5, 3, 1);
    scene.add(sirenA, sirenB);

    buildRoom(S);
    for (const s of S.stations) stationViews.set(s, buildStation(S, s));
    builtFor = S;
  }

  function personFor(key, make) {
    let v = people.get(key);
    if (!v) { v = make(); scene.add(v.root); people.set(key, v); }
    v.used = true;
    return v;
  }

  function syncPlayers(S, t, dt) {
    for (const p of S.players) {
      const barback = p.role === 'barback';
      const v = personFor(p, () => buildPerson(p.ai ? AI_BARBACK_LOOK : Looks.cached(p.idx), { outfit: barback ? 'barback' : 'bartender', cap: barback ? (p.ai ? '#3a3a44' : p.color) : null }));
      v.root.position.set(X(p.x), 0, Z(p.y));
      const inCloud = S.copEvents.some(e => e.p === p && e.phase === 'brawl');
      v.root.visible = !inCloud;
      let pose = 'idle';
      if (p.mixing) pose = p.held && p.held.kind === 'tin' ? 'shake' : 'stir';
      else if (p.pour) pose = 'pour';
      else if (p.held) pose = 'carry';
      if (p.held && p.held.kind === 'mixglass') p.held.stirring = pose === 'stir';
      faceToward(v, pose === 'shake' || pose === 'stir' ? 0 : Math.atan2(p.fx, p.fy), dt);
      const moving = Math.hypot(p.vx, p.vy) > 5;
      applyPose(v, pose, t, p.walk * 1.4, moving, dt);
      setFace(v, playerExpression(p), false);
      syncItem(v.hold, p.stun > 0 ? null : p.held, t);
      v.head.rotation.x = -0.18;
      setFade(v, p.y < LANE_Y0 + PLAYER_R + 40 ? 0.65 : 1, dt);
      // Knocked down: tip over backwards around the feet.
      const down = p.stun > 0 ? Math.min(1, (1.7 - p.stun) * 6) : 0;
      v.rig.rotation.x = -Math.PI / 2 * down; v.rig.position.y = 0.16 * down;
    }
  }

  const guestExpr = c => ({ happy: 'happy', angry: 'frustrated', annoyed: 'annoyed' }[c.mood] || 'neutral');

  function syncGuests(S, t, dt) {
    for (const c of S.customers) {
      if (!c) continue;
      const v = personFor(c, () => buildPerson(c.look || (c.look = randomLook()), { outfit: 'guest', shirt: c.shirt, pants: c.pants || '#3d405b' }));
      const mat = S.stations.find(s => s.type === 'mat' && s.seat === c.seat);
      // Guests walk up from the back of the room, growing in from the far wall.
      let off = 0, grow = 1;
      if (c.state === 'arriving') { const k = c.t / c.enterT; off = (1 - k) * 3.3; grow = Math.min(1, k * 4); }
      if (c.state === 'leaving') { const k = c.t / 1.2; off = k * 3.3; grow = Math.min(1, (1 - k) * 4); }
      const sway = c.drunk ? Math.sin(c.sway * 2.2) * 0.07 : 0;
      v.root.position.set(X(mat.x + mat.w / 2) + sway, 0, Z(GUEST_Y) - off);
      v.root.scale.setScalar(Math.max(0.001, grow));
      const walking = c.state === 'arriving' || c.state === 'leaving';
      let pose = 'lean', held = null;
      if (c.state === 'drinking' && c.glass) {
        const left = clamp(1 - c.t / c.drinkTime, 0.05, 1);
        held = Object.assign({}, c.glass, { contents: Object.fromEntries(Object.entries(c.glass.contents).map(([k, a]) => [k, a * left])) });
        pose = Math.sin(c.t * 1.4) > 0.6 ? 'sip' : 'hold';
      } else if (c.state === 'returning' && c.glass) {
        held = Object.assign({}, c.glass, { contents: {} });
        pose = 'setdown';
      }
      if (walking) pose = 'idle';
      // Guests face the bar, which from up here also means facing the camera.
      faceToward(v, c.state === 'leaving' ? Math.PI : ((c.seat % 2) ? 0.18 : -0.18), dt);
      applyPose(v, pose, t, c.t * 9, walking, dt);
      setFace(v, guestExpr(c), c.drunk);
      syncItem(v.hold, held, t);
      v.head.rotation.x = -0.32;
    }
  }

  function syncCops(S, t, dt) {
    for (const e of S.copEvents) {
      for (const c of e.cops) {
        const v = personFor(c, () => buildPerson(c.look, { outfit: 'cop' }));
        v.root.visible = e.phase !== 'brawl';
        v.root.position.set(X(c.x), 0, Z(c.y));
        faceToward(v, Math.atan2(c.fx || 1, c.fy || 0), dt);
        applyPose(v, 'idle', t, c.walk * 1.2, true, dt);
        setFace(v, e.phase === 'enter' ? 'frustrated' : 'happy', false);
      }
      let b = brawls.get(e);
      if (e.phase === 'brawl') {
        if (!b) { b = buildBrawl(); brawls.set(e, b); scene.add(b.g); }
        b.g.visible = true;
        b.g.position.set(X(e.x), 0, Z(e.y));
        b.puffs.forEach((m, i) => { const s = m.userData.r * (1 + Math.sin(t * 18 + i * 1.7) * 0.1); m.scale.setScalar(s); m.position.y = m.userData.y + Math.sin(t * 14 + i) * 0.05; });
        b.limbs.forEach((l, i) => { l.rotation.y = t * 5 + i * 1.05; l.rotation.z = Math.PI / 2 + Math.sin(t * 13 + i) * 0.5; });
        b.hat.position.set(Math.sin(t * 7) * 0.45, 1.25 + Math.abs(Math.sin(t * 9)) * 0.2, Math.cos(t * 5) * 0.2); b.hat.rotation.z = Math.sin(t * 11) * 0.5;
      } else if (b) { scene.remove(b.g); brawls.delete(e); }
    }
    brawls.forEach((b, e) => { if (!S.copEvents.includes(e)) { scene.remove(b.g); brawls.delete(e); } });
    const on = S.copEvents.length ? Math.floor(t * 6) % 2 : -1;
    sirenA.intensity = on === 1 ? 2.2 : 0; sirenB.intensity = on === 0 ? 2.2 : 0;
  }

  function buildBrawl() {
    const g = new THREE.Group(), puffs = [], limbs = [];
    [[0, 0.6, 0, 0.52], [-0.42, 0.45, 0.1, 0.36], [0.42, 0.42, 0.1, 0.38], [-0.22, 0.95, -0.05, 0.34], [0.26, 0.97, 0, 0.36], [0, 0.35, 0.3, 0.36], [-0.55, 0.72, -0.1, 0.25], [0.56, 0.72, -0.1, 0.26]].forEach(([x, y, z, r], i) => {
      const m = mesh(sphere(1), i % 2 ? '#e9e4da' : '#f7f3ea', { pos: [x, y, z], shadow: i === 0, outline: true });
      m.userData = { r, y }; puffs.push(m); g.add(m);
    });
    for (let i = 0; i < 6; i++) {
      const l = group(g, 0, 0.62, 0);
      l.add(mesh(capsule(0.06, 0.68), i % 3 === 0 ? '#f4efe6' : '#2b4a8c', { pos: [0, 0.5, 0], shadow: false }));
      l.add(i % 2 ? mesh(sphere(0.075), '#f6c49b', { pos: [0, 0.92, 0], shadow: false }) : mesh(box(0.12, 0.09, 0.2), '#23232a', { pos: [0, 0.92, 0], shadow: false }));
      limbs.push(l);
    }
    const hat = group(g);
    hat.add(mesh(cyl(0.24, 0.19, 0.13, 14), '#22355f', {}));
    hat.add(mesh(cyl(0.15, 0.15, 0.025, 14), '#111111', { pos: [0, -0.06, 0.14], scale: [1, 1, 0.7] }));
    return { g, puffs, limbs, hat };
  }

  function syncEffects(S, t) {
    spills.forEach((m, i) => {
      const s = S.spills[i];
      m.visible = !!s && s.y > LANE_Y0 && s.y < LANE_Y1;
      if (m.visible) { m.position.x = X(s.x); m.position.z = Z(s.y); m.material.color.set(s.c); m.material.opacity = Math.min(0.65, s.t / 2); }
    });
    highlights.forEach(h => { h.visible = false; });
    for (const p of S.players) {
      if (p.ai || !p.target || p.stun > 0 || p.arrest) continue;
      const s = p.target, h = highlights[p.idx % 4];
      h.visible = true;
      h.scale.set(s.w / 100 - 0.03, 1, isWell(s) || (s.y >= LANE_Y1 && s.type !== 'counter') ? WELL_DEPTH : s.h / 100 - 0.04);
      h.position.set(X(s.x + s.w / 2), stationY(s) + 0.03, stationZ(s));
      h.material.opacity = 0.3 + 0.12 * Math.sin(t * 6);
    }
  }

  // ——— 2D overlay: same HUD and panels as the 2D game, placed by projecting world points ————
  function project(x, y, z) {
    v3.set(x, y, z).project(camera);
    return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H };
  }

  function drawOverlay(ctx, S, t) {
    ctx.clearRect(0, 0, W, H);
    UIHits.panel = null;
    const k = K();
    const labelZ = Z(LANE_Y1) + 0.08 + WELL_DEPTH + 0.05;
    // A plaque on the front of the counter under each well says whose it is. (Not on a phone: that front is
    // off the screen, and the POS label says it.)
    if (!S.compact) S.wellSpans.forEach((sp, i) => {
      const owner = S.players.find(p => p.well === i);
      const q = project(X((sp.x0 + sp.x1) / 2), COUNTER_H * 0.45, Z(BACK_Y1));
      const label = owner ? `WELL ${i + 1} · ${owner.name}` : `WELL ${i + 1}`;
      ctx.font = `bold ${13 * k}px ${FONT}`;
      const pw = ctx.measureText(label).width + 22 * k;
      rr(ctx, q.x - pw / 2, q.y - 12 * k, pw, 24 * k, 7 * k); ink(ctx, owner ? owner.color : '#55504c', 2.5);
      text(ctx, label, q.x, q.y, { size: 13, outline: 'rgba(0,0,0,0.45)' });
    });
    for (const s of S.stations) {
      if ((s.y >= LANE_Y1 && s.type !== 'counter') || isWell(s)) {
        const q = isWell(s) ? project(X(s.x + s.w / 2), WELL_H, Z(WELL_Y0) + 0.14) : project(X(s.x + s.w / 2), COUNTER_H, labelZ);
        const owner = s.type === 'pos' && s.owner != null ? S.players[s.owner] : null;
        text(ctx, owner ? `${owner.name} POS` : s.label, q.x, q.y, { size: 10, color: owner ? owner.color : '#fff6e0', max: S.compact ? s.w * viewZoom : s.w + 14 });
        if (stationWarn(S, s) && Math.floor(t * 3) % 2) {
          const w = project(X(s.x + s.w / 2), stationY(s) + 0.35, stationZ(s));
          circle(ctx, w.x, w.y, 10); ink(ctx, '#e63946', 2);
          text(ctx, '!', w.x, w.y, { size: 14, outline: null });
        }
        if (s.type === 'pos') {
          const n = owner ? owner.unrung.length : S.players.reduce((a, p) => a + p.unrung.length, 0);
          if (n) { const a = project(X(s.x + s.w / 2), COUNTER_H + 0.42, stationZ(s)); text(ctx, `RING ${n}`, a.x, a.y, { size: 11, color: '#ffd166' }); }
        }
        if (s.type === 'washer' && S.washer.length) {
          const a = project(X(s.x + s.w / 2), COUNTER_H + 0.62, stationZ(s));
          text(ctx, `${S.washer.reduce((n, b) => n + b.list.length, 0)} · ${Math.ceil(S.washer[0].t)}s`, a.x, a.y, { size: 12, color: '#9df' });
        }
      }
      if (s.type === 'stock') { const q = project(X(s.x + 60), 1.85, Z(s.y + s.h / 2)); text(ctx, 'STOCK', q.x + 10, q.y, { size: 11, color: '#bff5c4' }); }
    }
    for (const p of S.players) drawLabels3D(ctx, S, p, t);
    for (const e of S.copEvents) if (e.phase === 'brawl') {
      const q = project(X(e.x), 1.75, Z(e.y));
      for (let k = 0; k < 4; k++) { const a = t * 6 + k * 1.6; text(ctx, '★', q.x + Math.cos(a) * 46, q.y + 8 + Math.sin(a) * 9, { size: 16, color: '#ffd166' }); }
      ctx.beginPath(); ctx.arc(q.x, q.y - 14, 11, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - e.t / COP_BRAWL)); ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 4; ctx.stroke();
      text(ctx, e.p.name, q.x, q.y - 36, { size: 12, color: e.p.color });
    }
    // Order tickets float above each guest's head.
    const special = S.compact && S.cfg.mode === 'training' ? specGuest(S) : null;   // the guest whose recipe is on the scoreboard
    const seatGap = S.compact ? project(0.01 * (S.stations.find(s => s.id === 'mat1').x - S.stations.find(s => s.id === 'mat0').x), 1.62, Z(GUEST_Y)).x - project(0, 1.62, Z(GUEST_Y)).x : 0;
    for (const c of S.customers) {
      if (!c) continue;
      const mat = S.stations.find(s => s.type === 'mat' && s.seat === c.seat);
      const q = project(X(mat.x + mat.w / 2), 1.62, Z(GUEST_Y));
      if (S.compact) {
        if (c.state === 'waiting' || c.state === 'drinking') drawSmallTicket(ctx, S, c, q.x, t, q.y - 2, seatGap - 6, c === special);
        if (c.bubble) { const h = project(X(mat.x + mat.w / 2), 0.9, Z(GUEST_Y) + 0.2); bubble(ctx, c.bubble.text, h.x, h.y, '#fff', '#222', 11); }
        continue;
      }
      const tall = S.cfg.mode === 'training' && c.state === 'waiting';
      const ty = Math.max(hudHeight() + 20, q.y - (tall ? 72 : 36) * k - 2);
      if (c.state === 'waiting' || c.state === 'drinking') drawTicket(ctx, S, c, q.x, t, ty);
      if (c.bubble) { const h = project(X(mat.x + mat.w / 2), 0.9, Z(GUEST_Y) + 0.2); bubble(ctx, c.bubble.text, h.x, h.y, '#fff', '#222', 11); }
    }
    // Across-the-bar prompt: what the guest button would do for the guest in front of each player.
    const KEYS = ['Q', '/'], PROMPT = { serve: 'SERVE', clear: 'CLEAR GLASS', id: 'CHECK ID', cutoff: 'CUT OFF' };
    for (const p of S.players) {
      if (p.ai || !p.guest || p.arrest || p.stun > 0) continue;
      const act = guestAct(S, p, p.guest);
      if (!act) continue;
      const q = project(X(p.guest.x + p.guest.w / 2), BAR_H, Z(p.guest.y + p.guest.h / 2));
      const label = k > 1 ? PROMPT[act] : `${KEYS[p.idx] || 'X'}  ${PROMPT[act]}`;
      ctx.font = `bold ${12 * k}px ${FONT}`;
      const pw = ctx.measureText(label).width + 16 * k;
      rr(ctx, q.x - pw / 2, q.y - 10 * k, pw, 20 * k, 6 * k); ink(ctx, p.color, 2);
      text(ctx, label, q.x, q.y, { size: 12, outline: 'rgba(0,0,0,0.45)' });
    }
    for (const p of S.players) {
      if (!p.panel) continue;
      const q = project(X(p.x), 0, Z(p.y));
      const sp = S.wellSpans[p.panel.station.well], edge = x => project(X(x), WELL_H, Z(WELL_Y0)).x;
      drawPanel(ctx, S, Object.assign(Object.create(p), { x: q.x, y: q.y, span: sp ? { x0: edge(sp.x0), x1: edge(sp.x1) } : null }));
    }
    for (const f of S.floaters) {
      const q = project(X(f.x), COUNTER_H, Z(f.y));
      ctx.globalAlpha = clamp(f.t, 0, 1);
      text(ctx, f.text, q.x, q.y, { size: 14, color: f.color });
      ctx.globalAlpha = 1;
    }
    drawHUD(ctx, S, t);
    drawBanner(ctx, S);
  }

  function drawLabels3D(ctx, S, p, t) {
    if (S.copEvents.some(e => e.p === p && e.phase === 'brawl')) return;
    const q = project(X(p.x), 1.52, Z(p.y)), feet = project(X(p.x), 0, Z(p.y));
    const label = p.ai ? (S.compact ? 'BARBACK' : 'BARBACK (AI)') : p.name;
    const k = K();
    ctx.font = `bold ${11 * k}px ${FONT}`;
    const tw = ctx.measureText(label).width + 14 * k;
    rr(ctx, q.x - tw / 2, q.y - 16 * k, tw, 16 * k, 8 * k); ink(ctx, p.ai ? '#555' : p.color, 2);
    text(ctx, label, q.x, q.y - 8 * k, { size: 11, outline: null });
    if (p.unrung.length) {
      ctx.save(); ctx.translate(q.x + tw / 2 + 26 * k, q.y - 8 * k); const s = (1 + Math.sin(t * 8) * 0.08) * k; ctx.scale(s, s);
      rr(ctx, -22, -9, 44, 18, 5); ink(ctx, '#ffd166', 2);
      _noK++; text(ctx, `RING ${p.unrung.length}`, 0, 0, { size: 10, color: '#3a2500', outline: null }); _noK--;
      ctx.restore();
    }
    if (p.stamina < 1) {
      rr(ctx, feet.x - 20 * k, feet.y + 8, 40 * k, 6 * k, 3 * k); ink(ctx, 'rgba(0,0,0,0.5)', 1.5);
      rr(ctx, feet.x - 20 * k, feet.y + 8, 40 * k * p.stamina, 6 * k, 3 * k); ctx.fillStyle = p.stamina > 0.25 ? '#d4ff3a' : '#f55'; ctx.fill();
    }
    if (p.stun > 0) for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.1; text(ctx, '★', feet.x + Math.cos(a) * 22, feet.y - 30 + Math.sin(a) * 7, { size: 14, color: '#ffd166' }); }
    if (p.ring > 0) text(ctx, '$', q.x + 22, q.y + 10 - (0.6 - p.ring) * 40, { size: 18, color: '#8f8' });
    if (p.msg) bubble(ctx, p.msg.text, q.x, q.y - 22, '#fff', '#222');
  }

  // ——— Character creator preview ————————————————————————————————————
  // One offscreen renderer; each frame is copied onto whichever 2D canvas asks for it, so the
  // creator can rebuild its DOM freely without burning through WebGL contexts.
  const pv = { W: 720, H: 840 };
  function initPreview() {
    pv.canvas = document.createElement('canvas');
    pv.renderer = new THREE.WebGLRenderer({ canvas: pv.canvas, antialias: true });
    pv.renderer.setSize(pv.W, pv.H, false);
    pv.renderer.shadowMap.enabled = true;
    pv.scene = new THREE.Scene();
    pv.scene.background = new THREE.Color('#efe6d6');
    pv.scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8f88, 0.8));
    const d = new THREE.DirectionalLight(0xfff2dd, 0.55);
    d.position.set(-2, 5, 4); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); d.shadow.normalBias = 0.025;
    Object.assign(d.shadow.camera, { left: -2, right: 2, top: 2.5, bottom: -1, near: 0.5, far: 12 });
    pv.scene.add(d);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), toon('#e4d8c3'));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; pv.scene.add(floor);
    pv.camera = new THREE.PerspectiveCamera(26, pv.W / pv.H, 0.1, 30);
    pv.camera.position.set(0, 1.2, 3.9);
    pv.camera.lookAt(0, 0.7, 0);
  }

  // Draws `look` turned to `angle` (0 = facing the viewer) into ctx at (x, y, w, h).
  function renderPreview(ctx, look, { angle = 0, expr = 'neutral', t = 0, x = 0, y = 0, w = pv.W, h = pv.H } = {}) {
    if (!MODELS) return;
    if (!pv.renderer) initPreview();
    const key = JSON.stringify(look);
    if (pv.key !== key) {
      if (pv.person) { Object.values(pv.person.faces).forEach(f => f.dispose()); pv.person.faceMat.dispose(); pv.scene.remove(pv.person.root); }
      pv.person = buildPerson(look, { outfit: 'bartender' });
      pv.scene.add(pv.person.root);
      pv.key = key;
    }
    const v = pv.person;
    v.root.rotation.y = angle;
    applyPose(v, 'idle', t, 0, false, 1);
    setFace(v, expr, false);
    pv.renderer.render(pv.scene, pv.camera);
    ctx.drawImage(pv.canvas, x, y, w, h);
  }

  // ——— Frame ———————————————————————————————————————————————————————
  function frame(ctx, S, t) {
    if (!MODELS) { ctx.clearRect(0, 0, W, H); text(ctx, 'Loading…', W / 2, H / 2, { size: 28 }); return; }
    if (!renderer) init();
    resize();
    if (builtFor !== S) { buildScene(S); lastTime = t; }
    else if (framed !== [W, S.compact ? TouchUI.gutter : 0, S.compact].join()) frameCamera(S);   // the phone was turned or resized
    const dt = Math.min(0.05, Math.max(0, t - lastTime));
    lastTime = t;
    people.forEach(v => { v.used = false; });
    syncPlayers(S, t, dt); syncGuests(S, t, dt); syncCops(S, t, dt); syncEffects(S, t);
    people.forEach((v, key) => { if (!v.used) { disposePerson(v); people.delete(key); } });
    stationViews.forEach((view, s) => {
      if (view.update) view.update(t);
      if (s.type === 'counter' || s.type === 'mat') syncItem(view.holder, s.slot, t);
    });
    renderer.render(scene, camera);
    drawOverlay(ctx, S, t);
  }


  // Where every Blender model sits in the current scene, for blender/preview.py: run
  // R3D.saveLayout() in the browser console during a shift and the server writes models/layout.json.
  function layout() {
    const out = [], m4 = new THREE.Matrix4(), shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const push = (name, mat) => out.push({ n: name, m: mat.elements.map(v => +v.toFixed(4)) });
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.isMesh || !MODELS[o.name] || !shown(o)) return;
      if (o.isInstancedMesh) {
        if (!o.userData.first) return;
        for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, m4); push(o.name, m4.premultiply(o.matrixWorld)); }
      } else push(o.name, o.matrixWorld);
    });
    return out;
  }
  // ——— Touch: what is under a finger? ——————————————————————————————————
  // The floor point under a spot on the canvas, in the game's own 2D coordinates (the 3D view is a tilted camera, so a tap on a tall
  // thing lands on the floor behind it).
  function floorAt(cx, cy) {
    if (!camera) return null;
    camera.updateMatrixWorld();
    const v = new THREE.Vector3(cx / W * 2 - 1, 1 - cy / H * 2, 0.5).unproject(camera);
    const d = v.sub(camera.position);
    if (Math.abs(d.y) < 1e-6) return null;
    const t = -camera.position.y / d.y;
    if (t <= 0) return null;
    return { x: (camera.position.x + d.x * t) * 100 + 640, y: (camera.position.z + d.z * t) * 100 + 300 };
  }
  // The nearest thing worth walking to: a station (walk there and use it), a guest's spot (walk there and do the Guest action), or
  // just the floor. Taps on the bar or the wells land on the floor *behind* them, so this looks at where things are drawn instead.
  const LANE_MIN = LANE_Y0 + PLAYER_R, LANE_MAX = LANE_Y1 - PLAYER_R;
  function pick(cx, cy, S) {
    let best = null, bestD = S.compact ? 46 * viewZoom : 64;
    const inX = x => clamp(x, FLOOR.x0 + PLAYER_R, FLOOR.x1 - PLAYER_R);
    const consider = (q, hit) => { const d = Math.hypot(q.x - cx, q.y - cy); if (d < bestD) { bestD = d; best = hit; } };
    for (const s of S.stations) {
      if (s.type === 'mat') {
        const q = project(X(s.x + s.w / 2), 1.1, Z(GUEST_Y));
        consider(q, { x: inX(s.x + s.w / 2), y: LANE_MIN, use: 'alt' });
      } else if (s.type !== 'counter') {
        const q = project(X(s.x + s.w / 2), COUNTER_H + 0.1, stationZ(s));
        const cy2 = s.y + s.h / 2;
        consider(q, { x: inX(s.x + s.w / 2), y: cy2 < LANE_Y0 ? LANE_MIN : cy2 > LANE_Y1 ? LANE_MAX : clamp(cy2, LANE_MIN, LANE_MAX), use: 'act' });
      }
    }
    if (best) return best;
    const g = floorAt(cx, cy);
    return g ? { x: inX(g.x), y: clamp(g.y, LANE_MIN, LANE_MAX), use: null } : null;
  }
  const saveLayout = () => fetch('layout', { method: 'POST', body: JSON.stringify({ models: layout() }) }).then(r => r.ok);
  return { frame, renderPreview, ready: modelsReady, loaded: () => !!MODELS, floorAt, pick, camera: () => camera, layout, saveLayout, stats: () => renderer && ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, size: renderer.getSize(new THREE.Vector2()).toArray(), dpr: renderer.getPixelRatio() }) };
})();

// Without WebGL the game simply keeps drawing with the 2D renderer.
const HAS_WEBGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();
if (HAS_WEBGL) window.renderShift = (ctx, S, t) => R3D.frame(ctx, S, t);
