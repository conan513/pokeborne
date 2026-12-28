/* global window, document, Audio */
/**
 * Pokeborne — Playable Bulbasaur (Bulbizarre) Hero Engine
 * Uses the real Pokemon-3D-api Bulbasaur GLB (decompressed from Draco to plain GLB)
 * with its 9 embedded skeletal animations PLUS articulated 3D vine whip VFX,
 * slash arcs, leaf bursts, Leaf Guard shield ring, and parabolic Sludge Bomb orb!
 */
import {
  A as BufferAttribute,
  j as BufferGeometry,
  L as CanvasTexture,
  Wr as Quaternion,
  ar as Mesh,
  qt as Group,
  or as MeshBasicMaterial,
  mr as MeshStandardMaterial,
  ro as Vector3,
  pa as SphereGeometry,
  La as TorusGeometry,
  jr as PlaneGeometry,
} from './assets/three.core-Dp-eO7LC.js';

(function () {
  'use strict';

  const CLIPS = {
    idle: 'model_skeleton|001aidle',
    walk: 'model_skeleton|001walk',
    run: 'model_skeleton|001run',
    jumpS: 'model_skeleton|001jump_s',
    jumpL: 'model_skeleton|001jump_l',
    jumpE: 'model_skeleton|001jump_e',
    fightB: 'model_skeleton|001fight_b',
    fightD: 'model_skeleton|001fight_d',
    ko: 'model_skeleton|001ko',
  };

  const CFG = {
    walkSpeed: 5.4,
    sprintSpeed: 8.2,
    guardSpeed: 2.4,
    accel: 15,
    turnRate: 12,
    dodgeCharges: 2,
    dodgeRecharge: 1.45,
    dodgeDist: 4.2,
    dodgeDur: 0.32,
    dodgeInv: 0.24,
    parryWindow: 0.22,
    guardRange: 10.0,
    heavyChargeMax: 0.95,
  };

  const COMBO = [
    {
      nom: 'Vine Lash R',
      dmg: 9, range: 3.0, arc: 130, lunge: 3.4,
      wind: 0.20, dur: 0.56, cancel: 0.38, kb: 5, speed: 2.0,
      color: 0x58e86b, vineMode: 'right', vineReach: 3.1,
    },
    {
      nom: 'Vine Lash L',
      dmg: 11, range: 3.2, arc: 145, lunge: 3.0,
      wind: 0.22, dur: 0.60, cancel: 0.42, kb: 6, speed: 1.9,
      color: 0x3ad65b, vineMode: 'left', vineReach: 3.4,
    },
    {
      nom: 'Double Vine Whip',
      dmg: 19, range: 3.5, arc: 175, lunge: 3.6,
      wind: 0.26, dur: 0.68, cancel: 0.50, kb: 11, speed: 1.7,
      strong: true, color: 0xa2ff68, vineMode: 'both', vineReach: 3.8,
    },
  ];

  // Stage definitions for live 3D evolution (Bulbasaur -> Ivysaur Lv.16 -> Venusaur Lv.32)
  const STAGE_META = {
    bulbasaur: {
      name: 'Bulbasaur',
      glb: 'assets/characters/bulbizarre.glb',
      portrait: 'assets/portraits/bulbizarre.png',
      cry: 'assets/audio/cry_bulbizarre.ogg',
      height: 1.25,
      vineOrigin: [0.23, 0.56, 0.06],
      vineScale: 1.0,
      outline: 0.015,
    },
    ivysaur: {
      name: 'Ivysaur',
      glb: 'assets/characters/ivysaur.glb',
      portrait: 'assets/portraits/ivysaur.png',
      cry: 'assets/audio/cry_ivysaur.ogg',
      height: 1.62,
      vineOrigin: [0.30, 0.80, 0.08],
      vineScale: 1.22,
      outline: 0.018,
    },
    venusaur: {
      name: 'Venusaur',
      glb: 'assets/characters/venusaur.glb',
      portrait: 'assets/portraits/venusaur.png',
      cry: 'assets/audio/cry_venusaur.ogg',
      height: 2.18,
      vineOrigin: [0.42, 1.12, 0.10],
      vineScale: 1.48,
      outline: 0.022,
    },
  };

  let savedUrFn = null;
  let savedFrFn = null;
  let currentCryUrl = STAGE_META.bulbasaur.cry;
  let currentVineOrigin = STAGE_META.bulbasaur.vineOrigin;
  let currentVineScale = 1.0;

  // Lightweight audio helper (reuses existing Pokeborne SFX + active stage cry)
  function playCry(vol = 0.45, rate = 1.0, url = currentCryUrl) {
    try {
      const a = new Audio(url);
      a.volume = Math.max(0, Math.min(1, vol));
      a.playbackRate = rate;
      a.play().catch(() => {});
    } catch {}
  }

  // Build procedural quadruped rig for static GLBs (Ivysaur & Venusaur)
  // Rotates bones around the character's local +X (lateral pitch) axis in parent bone space.
  const _qTmp = new Quaternion();
  const _qParentInv = new Quaternion();
  const _qCharWorld = new Quaternion();
  const _axisWorld = new Vector3();
  const _axisLocal = new Vector3();
  const _axisX = new Vector3(1, 0, 0);
  const _axisZ = new Vector3(0, 0, 1);

  function buildQuadrupedRig(scene) {
    const bones = {};
    const feelers = [];
    scene.traverse((o) => {
      if (!o?.name) return;
      if (/^(Hips|Spine1|Spine2|Neck1|Head|Jaw|LThigh|RThigh|LLeg|RLeg|LArm|RArm|LForeArm|RForeArm)$/.test(o.name)) {
        bones[o.name] = { o, rest: o.quaternion.clone() };
      } else if (/Feeler/i.test(o.name) && /1$/.test(o.name)) {
        feelers.push({ o, rest: o.quaternion.clone(), phase: feelers.length * 1.15 });
      }
    });

    function applyAxisAngle(entry, charAxis, angle) {
      if (!entry || !entry.o || !entry.o.parent) return;
      entry.o.quaternion.copy(entry.rest);
      if (Math.abs(angle) < 1e-4) return;
      entry.o.parent.updateWorldMatrix(true, false);
      entry.o.parent.getWorldQuaternion(_qParentInv).invert();
      _axisWorld.copy(charAxis).applyQuaternion(_qCharWorld);
      _axisLocal.copy(_axisWorld).applyQuaternion(_qParentInv).normalize();
      _qTmp.setFromAxisAngle(_axisLocal, angle);
      entry.o.quaternion.premultiply(_qTmp);
    }

    let walkPhase = 0;
    return function updateRig(dt, st, now) {
      // Restore rest pose before applying fresh frame angles
      for (const k of Object.keys(bones)) bones[k].o.quaternion.copy(bones[k].rest);
      for (const f of feelers) f.o.quaternion.copy(f.rest);

      // Rotate character axes by L.root (ignoring bodyPitch/Twist) so gait stays forward at any yaw
      if (scene.parent) {
        scene.parent.updateWorldMatrix(true, false);
        scene.parent.getWorldQuaternion(_qCharWorld);
      } else {
        _qCharWorld.identity();
      }

      const spd = st.vit || 0;
      const isMoving = spd > 0.2 && (st.mode === 'libre' || st.mode === 'garde');
      if (isMoving) walkPhase += dt * (4.2 + spd * 1.15);

      const stride = isMoving ? Math.min(0.48, 0.14 + spd * 0.048) : 0;
      const swingA = Math.sin(walkPhase) * stride;
      const swingB = -swingA;
      const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * 0.06 : 0;

      // Diagonal quadruped trot: Front-Left + Back-Right move together!
      applyAxisAngle(bones.LArm, _axisX, swingA);
      applyAxisAngle(bones.RThigh, _axisX, swingA * 0.9);
      applyAxisAngle(bones.RArm, _axisX, swingB);
      applyAxisAngle(bones.LThigh, _axisX, swingB * 0.9);

      // Subtle knee/elbow bend on lift
      applyAxisAngle(bones.LForeArm, _axisX, Math.max(0, -swingA) * 0.55);
      applyAxisAngle(bones.RForeArm, _axisX, Math.max(0, -swingB) * 0.55);
      applyAxisAngle(bones.LLeg, _axisX, Math.max(0, -swingB) * 0.5);
      applyAxisAngle(bones.RLeg, _axisX, Math.max(0, -swingA) * 0.5);

      // Breathing & expressive head/jaw motion
      const breath = Math.sin(now * 2.6) * 0.035;
      const jawOpen =
        st.mode === 'coup' ? 0.34 :
        st.mode === 'charge' ? 0.22 :
        st.mode === 'touche' ? 0.30 :
        st.mode === 'pose' ? 0.28 :
        Math.max(0, Math.sin(now * 2.6)) * 0.06;

      applyAxisAngle(bones.Spine2, _axisX, breath + bob * 0.5);
      applyAxisAngle(bones.Head, _axisX, -breath * 1.2 + (st.mode === 'charge' ? -0.18 : 0));
      applyAxisAngle(bones.Jaw, _axisX, jawOpen);

      // Gentle breeze sway in Ivysaur's leaves & Venusaur's palm flower fronds
      const swayK = isMoving ? 0.14 : 0.065;
      for (const f of feelers) {
        applyAxisAngle(f, _axisZ, Math.sin(now * 3.1 + f.phase) * swayK);
      }
    };
  }
  function playGameSfx(name, opts = {}) {
    try {
      window.__pbPlay?.(name, opts);
    } catch {}
  }

  function wrapAngle(a) {
    return Math.atan2(Math.sin(a), Math.cos(a));
  }

  // Reusable scratch vectors (zero GC per frame)
  const _tan = new Vector3();
  const _norm = new Vector3();
  const _binorm = new Vector3();
  const _refUp = new Vector3(0, 1, 0);
  const _refAlt = new Vector3(1, 0, 0);

  // Procedural anime vine bark + folded-leaf bud tip texture (u along length, v around tube)
  function makeVineTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');

    // Lengthwise olive-moss gradient (brighter along middle, deeper at base & bud tip)
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0.0, '#445c20');
    g.addColorStop(0.14, '#5e7e2d');
    g.addColorStop(0.75, '#729436');
    g.addColorStop(0.84, '#526f24');
    g.addColorStop(1.0, '#425b1d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);

    // Subtle cel-shaded lengthwise highlight & shaded underside bands
    const band = ctx.createLinearGradient(0, 0, 0, 128);
    band.addColorStop(0.0, 'rgba(20, 32, 8, 0.30)');
    band.addColorStop(0.28, 'rgba(195, 232, 115, 0.32)');
    band.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    band.addColorStop(0.82, 'rgba(22, 34, 8, 0.32)');
    band.addColorStop(1.0, 'rgba(20, 32, 8, 0.30)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, 256, 128);

    // Botanical longitudinal ridges / plant veins
    ctx.strokeStyle = 'rgba(32, 46, 12, 0.28)';
    ctx.lineWidth = 2;
    for (let y = 12; y < 128; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 32; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.05 + y) * 2.5);
      }
      ctx.stroke();
    }

    // Subtle darker speckles along vine stem
    ctx.fillStyle = 'rgba(35, 52, 14, 0.28)';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 47) % 210;
      const sy = (i * 29) % 128;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.5, 2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iconic folded-leaf crease lines at the bulbous bud tip (u = 0.84..0.99)
    ctx.strokeStyle = '#18240a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const cy of [28, 64, 100]) {
      ctx.beginPath();
      ctx.moveTo(214, cy);
      ctx.quadraticCurveTo(234, cy - 4, 249, cy + 1);
      ctx.stroke();
    }
    // Crisp specular highlight dot on bud tip
    ctx.fillStyle = 'rgba(218, 248, 140, 0.48)';
    ctx.beginPath();
    ctx.ellipse(229, 44, 10, 4, -0.15, 0, Math.PI * 2);
    ctx.fill();

    const tex = new CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Stylized leaf texture for burst particles & guard petals
  function makeLeafTexture() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = '#5eb034';
    ctx.strokeStyle = '#1a300b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(8, 52);
    ctx.quadraticCurveTo(10, 14, 56, 10);
    ctx.quadraticCurveTo(52, 48, 8, 52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#bfff7e';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, 47);
    ctx.quadraticCurveTo(32, 30, 50, 16);
    ctx.stroke();
    const tex = new CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Smooth continuous anime-style Bulbasaur vine mesh (textured olive-green + crisp dark outline + live swoosh trail!)
  function createAnimeVineMesh(side, fxGroup, vineMat, outlineMat, trailMat) {
    const RINGS = 30;
    const RADIAL = 10;
    const vertCount = (RINGS + 1) * (RADIAL + 1);
    const triCount = RINGS * RADIAL * 2;
    const indices = new Uint16Array(triCount * 3);
    let idx = 0;
    for (let i = 0; i < RINGS; i++) {
      for (let j = 0; j < RADIAL; j++) {
        const a = i * (RADIAL + 1) + j;
        const b = (i + 1) * (RADIAL + 1) + j;
        const c = (i + 1) * (RADIAL + 1) + (j + 1);
        const d = i * (RADIAL + 1) + (j + 1);
        // OUTWARD winding matching (_binorm = _tan x _norm)!
        indices[idx++] = a; indices[idx++] = d; indices[idx++] = b;
        indices[idx++] = b; indices[idx++] = d; indices[idx++] = c;
      }
    }

    const posArr = new Float32Array(vertCount * 3);
    const nrmArr = new Float32Array(vertCount * 3);
    const uvArr = new Float32Array(vertCount * 2);
    const outPosArr = new Float32Array(vertCount * 3);

    for (let i = 0; i <= RINGS; i++) {
      const u = i / RINGS;
      for (let j = 0; j <= RADIAL; j++) {
        const ui = (i * (RADIAL + 1) + j) * 2;
        uvArr[ui] = u;
        uvArr[ui + 1] = j / RADIAL;
      }
    }

    const geo = new BufferGeometry();
    const posAttr = new BufferAttribute(posArr, 3);
    const nrmAttr = new BufferAttribute(nrmArr, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('normal', nrmAttr);
    geo.setAttribute('uv', new BufferAttribute(uvArr, 2));
    geo.setIndex(new BufferAttribute(indices, 1));

    const outGeo = new BufferGeometry();
    const outPosAttr = new BufferAttribute(outPosArr, 3);
    outGeo.setAttribute('position', outPosAttr);
    outGeo.setIndex(new BufferAttribute(indices, 1));

    const grp = new Group();
    grp.visible = false;
    const fillMesh = new Mesh(geo, vineMat);
    fillMesh.frustumCulled = false;
    const outlineMesh = new Mesh(outGeo, outlineMat);
    outlineMesh.frustumCulled = false;
    grp.add(fillMesh, outlineMesh);
    fxGroup.add(grp);

    // Anime whip-tip motion trail ribbon
    const TRAIL_LEN = 10;
    const trailPos = new Float32Array(TRAIL_LEN * 2 * 3);
    const trailUv = new Float32Array(TRAIL_LEN * 2 * 2);
    const trailIdx = [];
    for (let i = 0; i < TRAIL_LEN - 1; i++) {
      const t0 = i * 2;
      trailIdx.push(t0, t0 + 1, t0 + 2, t0 + 1, t0 + 3, t0 + 2);
    }
    for (let i = 0; i < TRAIL_LEN; i++) {
      const u = i / (TRAIL_LEN - 1);
      trailUv[i * 4] = u; trailUv[i * 4 + 1] = 0;
      trailUv[i * 4 + 2] = u; trailUv[i * 4 + 3] = 1;
    }
    const trailGeo = new BufferGeometry();
    const trailPosAttr = new BufferAttribute(trailPos, 3);
    trailGeo.setAttribute('position', trailPosAttr);
    trailGeo.setAttribute('uv', new BufferAttribute(trailUv, 2));
    trailGeo.setIndex(trailIdx);
    const trailMesh = new Mesh(trailGeo, trailMat);
    trailMesh.frustumCulled = false;
    trailMesh.visible = false;
    fxGroup.add(trailMesh);
    const histOuter = Array.from({ length: TRAIL_LEN }, () => new Vector3());
    const histInner = Array.from({ length: TRAIL_LEN }, () => new Vector3());
    let trailActive = false;

    const pts = Array.from({ length: RINGS + 1 }, () => new Vector3());

    // Sleek anime silhouette: slender stem -> elegant oval bud tip
    function radiusProfile(u, thickness) {
      let r = 0.036 - 0.009 * Math.sin(u * Math.PI * 0.9);
      if (u > 0.83) {
        const t = (u - 0.83) / 0.17;
        const bulge = Math.sin(t * Math.PI);
        r = r * (1 - 0.32 * t) + bulge * 0.036;
        if (t > 0.80) {
          const cap = (1 - t) / 0.20;
          r *= Math.max(0.14, Math.sin(cap * Math.PI * 0.5));
        }
      }
      return r * thickness;
    }

    function updateGeometry(thickness, outlineWidth, recordTrail) {
      for (let i = 0; i <= RINGS; i++) {
        const u = i / RINGS;
        const p = pts[i];
        if (i === 0) _tan.subVectors(pts[1], pts[0]);
        else if (i === RINGS) _tan.subVectors(pts[RINGS], pts[RINGS - 1]);
        else _tan.subVectors(pts[i + 1], pts[i - 1]);
        if (_tan.lengthSq() < 1e-8) _tan.set(0, 0, 1);
        _tan.normalize();

        const ref = Math.abs(_tan.y) > 0.9 ? _refAlt : _refUp;
        if (i === 0) {
          _binorm.crossVectors(_tan, ref).normalize();
          _norm.crossVectors(_binorm, _tan).normalize();
        } else {
          const dot = _norm.dot(_tan);
          _norm.addScaledVector(_tan, -dot);
          if (_norm.lengthSq() < 1e-8) _norm.crossVectors(_refUp, _tan);
          _norm.normalize();
          _binorm.crossVectors(_tan, _norm).normalize();
        }

        const rFill = radiusProfile(u, thickness);
        const rOut = rFill + outlineWidth;

        for (let j = 0; j <= RADIAL; j++) {
          const ang = (j / RADIAL) * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const nx = _norm.x * ca + _binorm.x * sa;
          const ny = _norm.y * ca + _binorm.y * sa;
          const nz = _norm.z * ca + _binorm.z * sa;
          const v = (i * (RADIAL + 1) + j) * 3;
          posArr[v] = p.x + nx * rFill;
          posArr[v + 1] = p.y + ny * rFill;
          posArr[v + 2] = p.z + nz * rFill;
          nrmArr[v] = nx;
          nrmArr[v + 1] = ny;
          nrmArr[v + 2] = nz;
          outPosArr[v] = p.x + nx * rOut;
          outPosArr[v + 1] = p.y + ny * rOut;
          outPosArr[v + 2] = p.z + nz * rOut;
        }
      }
      posAttr.needsUpdate = true;
      nrmAttr.needsUpdate = true;
      outPosAttr.needsUpdate = true;

      if (recordTrail) {
        const tipP = pts[RINGS];
        const midP = pts[Math.floor(RINGS * 0.68)];
        if (!trailActive) {
          for (let i = 0; i < TRAIL_LEN; i++) {
            histOuter[i].copy(tipP);
            histInner[i].copy(midP);
          }
          trailActive = true;
        } else {
          for (let i = TRAIL_LEN - 1; i > 0; i--) {
            histOuter[i].copy(histOuter[i - 1]);
            histInner[i].copy(histInner[i - 1]);
          }
          histOuter[0].copy(tipP);
          histInner[0].copy(midP);
        }
        for (let i = 0; i < TRAIL_LEN; i++) {
          const o = i * 6;
          trailPos[o] = histOuter[i].x;
          trailPos[o + 1] = histOuter[i].y;
          trailPos[o + 2] = histOuter[i].z;
          trailPos[o + 3] = histInner[i].x;
          trailPos[o + 4] = histInner[i].y;
          trailPos[o + 5] = histInner[i].z;
        }
        trailPosAttr.needsUpdate = true;
        trailMesh.visible = true;
      } else {
        trailActive = false;
        trailMesh.visible = false;
      }
    }

    function hideTrail() {
      trailActive = false;
      trailMesh.visible = false;
    }

    return { side, grp, pts, RINGS, updateGeometry, hideTrail };
  }

  // Create articulated anime-style 3D Vine Whip rig attached to L.root (local space: +Z forward, +Y up)
  function createBulbVfx(root) {
    const fxGroup = new Group();
    fxGroup.name = 'bulbizarre_vfx';
    root.add(fxGroup);

    const vineTex = makeVineTexture();
    const leafTex = makeLeafTexture();

    // Rich textured cel-shaded olive-moss vine material
    const vineMat = new MeshStandardMaterial({
      color: 0xffffff,
      map: vineTex,
      emissive: 0x3b5218,
      emissiveMap: vineTex,
      emissiveIntensity: 0.55,
      roughness: 0.55,
      metalness: 0.0,
    });
    const outlineMat = new MeshBasicMaterial({
      color: 0x141d08,
      side: 1, // BackSide inverted hull!
    });

    // Soft bright lime swoosh ribbon trailing behind the whipping vine tip
    const trailCanvas = document.createElement('canvas');
    trailCanvas.width = 64;
    trailCanvas.height = 16;
    const tctx = trailCanvas.getContext('2d');
    const tg = tctx.createLinearGradient(0, 0, 64, 0);
    tg.addColorStop(0.0, 'rgba(215, 255, 140, 0.72)');
    tg.addColorStop(0.35, 'rgba(130, 235, 95, 0.45)');
    tg.addColorStop(1.0, 'rgba(80, 190, 60, 0.0)');
    tctx.fillStyle = tg;
    tctx.fillRect(0, 0, 64, 16);
    const trailTex = new CanvasTexture(trailCanvas);
    const trailMat = new MeshBasicMaterial({
      map: trailTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: 2,
      blending: 2,
    });

    const vineL = createAnimeVineMesh(-1, fxGroup, vineMat, outlineMat, trailMat);
    const vineR = createAnimeVineMesh(1, fxGroup, vineMat, outlineMat, trailMat);

    // Subtle crisp green/white motion arc
    const slashGeo = new TorusGeometry(1, 0.042, 6, 32, Math.PI * 0.88);
    slashGeo.rotateX(Math.PI / 2);
    const slashMat = new MeshBasicMaterial({
      color: 0xdcf7a0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: 2,
      blending: 2,
    });
    const slashA = new Mesh(slashGeo, slashMat);
    slashA.frustumCulled = false;
    slashA.visible = false;
    fxGroup.add(slashA);

    const slashMat2 = slashMat.clone();
    const slashB = new Mesh(slashGeo, slashMat2);
    slashB.frustumCulled = false;
    slashB.visible = false;
    fxGroup.add(slashB);

    // Shockwave ring (heavy slam / parry / sludge impact)
    const waveGeo = new TorusGeometry(1, 0.08, 6, 32);
    waveGeo.rotateX(Math.PI / 2);
    const waveMat = new MeshBasicMaterial({
      color: 0xaaff66,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: 2,
      blending: 2,
    });
    const wave = new Mesh(waveGeo, waveMat);
    wave.frustumCulled = false;
    wave.visible = false;
    fxGroup.add(wave);

    // Leaf Guard shield ring (orbits gently while holding Shift)
    const shieldGeo = new TorusGeometry(0.95, 0.055, 6, 28);
    shieldGeo.rotateX(Math.PI / 2);
    const shieldMat = new MeshBasicMaterial({
      color: 0x52ff7a,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: 2,
      blending: 2,
    });
    const shield = new Mesh(shieldGeo, shieldMat);
    shield.position.set(0, 0.65, 0);
    shield.visible = false;
    fxGroup.add(shield);

    // 4 floating leaf petals orbiting the Leaf Guard shield
    const leafGeo = new PlaneGeometry(0.32, 0.32);
    const leafMat = new MeshBasicMaterial({
      map: leafTex,
      transparent: true,
      opacity: 0.95,
      side: 2,
      depthWrite: false,
    });
    const shieldLeaves = [];
    for (let i = 0; i < 4; i++) {
      const lm = new Mesh(leafGeo, leafMat.clone());
      shield.add(lm);
      shieldLeaves.push(lm);
    }

    // Burst leaf/sludge particle pool (zero GC!)
    const PART_COUNT = 24;
    const partGeo = new PlaneGeometry(0.28, 0.28);
    const parts = [];
    for (let i = 0; i < PART_COUNT; i++) {
      const mat = new MeshBasicMaterial({
        map: leafTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: 2,
        depthWrite: false,
      });
      const m = new Mesh(partGeo, mat);
      m.visible = false;
      m.frustumCulled = false;
      fxGroup.add(m);
      parts.push({ m, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4, rx: 0, ry: 0, world: false });
    }

    // World-space Sludge Bomb orb & Poison AoE dome (re-parented lazily to L.root.parent)
    const worldGroup = new Group();
    worldGroup.name = 'bulbizarre_world_vfx';
    const orbGeo = new SphereGeometry(0.42, 12, 10);
    const orbMat = new MeshBasicMaterial({
      color: 0xc84dff,
      transparent: true,
      opacity: 0.95,
    });
    const orb = new Mesh(orbGeo, orbMat);
    orb.visible = false;
    worldGroup.add(orb);

    const domeGeo = new SphereGeometry(1, 16, 12);
    const domeMat = new MeshBasicMaterial({
      color: 0xb142ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: 2,
      blending: 2,
    });
    const dome = new Mesh(domeGeo, domeMat);
    dome.visible = false;
    worldGroup.add(dome);

    const pWave = new Mesh(waveGeo, new MeshBasicMaterial({
      color: 0xd973ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: 2,
      blending: 2,
    }));
    pWave.visible = false;
    worldGroup.add(pWave);

    function ensureWorldParent() {
      if (root.parent && worldGroup.parent !== root.parent) {
        root.parent.add(worldGroup);
      }
    }

    let waveT = 0, waveDur = 0.35, waveMaxR = 3.5;
    let slashT = 0, slashDur = 0.25, slashMode = 'right', slashR = 3.2;
    let bomb = null; // { t, dur, sx, sy, sz, tx, ty, tz }
    let domeT = 0, domeDur = 0.65, domeR = 4.6;

    function spawnBurst(x, y, z, count, color, speed = 5.5, upward = 2.8) {
      let spawned = 0;
      for (let i = 0; i < parts.length && spawned < count; i++) {
        const p = parts[i];
        if (p.life > 0) continue;
        p.life = p.maxLife = 0.28 + Math.random() * 0.26;
        p.m.visible = true;
        p.m.position.set(x, y, z);
        p.m.scale.setScalar(0.8 + Math.random() * 0.9);
        p.mat.color.setHex(color);
        p.mat.opacity = 1;
        const ang = Math.random() * Math.PI * 2;
        const spd = speed * (0.45 + Math.random() * 0.75);
        p.vx = Math.cos(ang) * spd;
        p.vz = Math.sin(ang) * spd;
        p.vy = upward * (0.4 + Math.random() * 0.9);
        p.rx = (Math.random() - 0.5) * 14;
        p.ry = (Math.random() - 0.5) * 14;
        spawned++;
      }
    }

    function triggerWave(maxR = 3.4, color = 0xa6ff66, dur = 0.34, y = 0.25) {
      waveT = dur;
      waveDur = dur;
      waveMaxR = maxR;
      waveMat.color.setHex(color);
      wave.position.set(0, y, 0.35);
      wave.visible = true;
    }

    function triggerSlash(mode, radius, color, dur = 0.24) {
      slashMode = mode;
      slashR = radius;
      slashT = slashDur = dur;
      slashMat.color.setHex(color);
      slashMat2.color.setHex(color);
      slashA.visible = true;
      slashB.visible = mode === 'both' || mode === 'whip';
    }

    function launchBomb(sx, sy, sz, tx, ty, tz, radius) {
      ensureWorldParent();
      bomb = { t: 0, dur: 0.22, sx, sy, sz, tx, ty, tz };
      domeR = radius;
      orb.position.set(sx, sy, sz);
      orb.visible = true;
    }

    function explodeBomb(tx, ty, tz, radius) {
      ensureWorldParent();
      domeT = domeDur = 0.68;
      domeR = radius;
      dome.position.set(tx, ty + 0.35, tz);
      dome.visible = true;
      pWave.position.set(tx, ty + 0.2, tz);
      pWave.visible = true;
      spawnBurst(0, 1.0, 2.2, 16, 0xd06bff, 7.2, 4.2);
    }

    // Smooth serpentine S-curve with traveling whip wave emerging from under Bulbasaur's bulb
    function poseVine(vine, { reach, sweepAng, liftY, waveAmp, waveFreq = 2.0, phase = 0, thickness = 1.0, spread = 0.65, active = true, trail = false }) {
      if (!active || reach < 0.12) {
        vine.grp.visible = false;
        vine.hideTrail();
        return;
      }
      vine.grp.visible = true;
      const side = vine.side;
      // Emerges from under the current evolution stage's bulb / bud / flower!
      const bx = side * currentVineOrigin[0];
      const by = currentVineOrigin[1];
      const bz = currentVineOrigin[2];
      const pts = vine.pts;
      const RINGS = vine.RINGS;
      const sc = currentVineScale;

      const sinA = Math.sin(sweepAng);
      const cosA = Math.cos(sweepAng);

      for (let i = 0; i <= RINGS; i++) {
        const u = i / RINGS;
        const r = u * reach * (0.85 + sc * 0.15);
        const sCurve = Math.sin(u * Math.PI * waveFreq - phase) * waveAmp * sc * Math.pow(u, 0.68) * side;
        const outFan = Math.sin(u * Math.PI * 0.72) * spread * sc * side;
        const yWave = Math.sin(u * Math.PI * 1.9 - phase * 0.8) * waveAmp * 0.42 * sc + Math.pow(u, 0.92) * liftY * sc;
        const x = bx + sinA * r + cosA * sCurve + outFan;
        const z = bz + cosA * r - sinA * sCurve;
        const y = Math.max(0.14, by + yWave);
        pts[i].set(x, y, z);
      }

      vine.updateGeometry(thickness * (0.9 + sc * 0.12), 0.014 * Math.max(0.85, thickness), trail);
    }

    let chargeSparkT = 0;
    function updateVinesForState(st, now, dt) {
      if (st.mode === 'charge') {
        const k = Math.min(1, st.charge / CFG.heavyChargeMax);
        const sway = Math.sin(now * 8.5) * (0.14 + k * 0.14);
        vineMat.emissive.setHex(k >= 0.75 ? 0x998e20 : 0x45631b);
        vineMat.emissiveIntensity = 0.55 + k * 0.35;
        poseVine(vineR, {
          reach: 1.55 + k * 0.85, sweepAng: 0.78 + sway * 0.22,
          liftY: 1.2 + k * 0.4, waveAmp: 0.52 + k * 0.14, waveFreq: 2.15,
          phase: -now * 5.2, thickness: 0.98 + k * 0.12, spread: 0.68, active: true, trail: false,
        });
        poseVine(vineL, {
          reach: 1.55 + k * 0.85, sweepAng: -0.78 - sway * 0.22,
          liftY: 1.2 + k * 0.4, waveAmp: 0.52 + k * 0.14, waveFreq: 2.15,
          phase: -now * 5.2 + 0.6, thickness: 0.98 + k * 0.12, spread: 0.68, active: true, trail: false,
        });
        chargeSparkT -= dt;
        if (chargeSparkT <= 0) {
          chargeSparkT = 0.12;
          spawnBurst(0, 0.95, 0, 1, k >= 0.75 ? 0xffe855 : 0x9eff72, 2.6, 2.4);
        }
        return;
      }

      if (st.mode === 'garde') {
        const sway = now * 3.8;
        vineMat.emissive.setHex(0x3b5218);
        vineMat.emissiveIntensity = 0.52;
        poseVine(vineR, {
          reach: 1.25, sweepAng: 0.62, liftY: 0.86, waveAmp: 0.38, waveFreq: 2.1,
          phase: sway, thickness: 0.9, spread: 0.56, active: true, trail: false,
        });
        poseVine(vineL, {
          reach: 1.25, sweepAng: -0.62, liftY: 0.86, waveAmp: 0.38, waveFreq: 2.1,
          phase: sway + 0.8, thickness: 0.9, spread: 0.56, active: true, trail: false,
        });
        return;
      }

      if (st.mode === 'coup' && st.coup) {
        const c = st.coup;
        if (c.aoe) {
          const p = Math.min(1, st.t / Math.max(0.05, c.dur));
          const ext = Math.sin(p * Math.PI) * 1.4;
          vineMat.emissive.setHex(0x6d309e);
          vineMat.emissiveIntensity = 0.65;
          poseVine(vineL, { reach: ext, sweepAng: -0.95, liftY: 1.0, waveAmp: 0.42, waveFreq: 2.0, phase: p * 6, thickness: 0.92, spread: 0.55, active: p < 0.85, trail: false });
          poseVine(vineR, { reach: ext, sweepAng: 0.95, liftY: 1.0, waveAmp: 0.42, waveFreq: 2.0, phase: p * 6, thickness: 0.92, spread: 0.55, active: p < 0.85, trail: false });
          return;
        }

        vineMat.emissive.setHex(c.strong ? 0x5c7f22 : 0x45601c);
        vineMat.emissiveIntensity = c.strong ? 0.72 : 0.55;

        const p = Math.min(1, st.t / Math.max(0.05, c.dur));
        const windP = c.wind / Math.max(0.05, c.dur);
        const vm = c.vineMode || 'both';

        let ext = 0;
        let sweep = 0;
        let waveAmp = 0.52;
        let phase = 0;
        let lift = 0.6;
        let spread = 0.5;
        let showTrail = false;

        if (p < windP) {
          const u = p / Math.max(0.01, windP);
          ext = 0.95 + u * 1.0;
          sweep = -1.3 * (0.65 + u * 0.35);
          waveAmp = 0.56;
          phase = u * 1.5;
          lift = 1.05;
          spread = 0.62;
        } else {
          const u = (p - windP) / Math.max(0.01, 1 - windP);
          const snap = Math.min(1, u / 0.24);
          const retract = u > 0.62 ? Math.max(0, 1 - (u - 0.62) / 0.38) : 1;
          ext = (c.vineReach || c.range || 3.8) * (0.55 + 0.45 * Math.sin(snap * Math.PI * 0.5)) * retract;
          sweep = -1.3 + Math.pow(Math.min(1, u / 0.58), 0.65) * 2.65;
          waveAmp = (0.48 + 0.22 * Math.sin(u * Math.PI)) * (1 - u * 0.35);
          phase = 1.5 + u * 7.8;
          lift = c.strong ? 0.58 - u * 0.42 : 0.35 + Math.sin(u * Math.PI) * 0.32;
          spread = 0.32 * retract;
          showTrail = u < 0.78;
        }

        const thick = c.strong ? 1.15 : 0.98;
        if (vm === 'slam') {
          // HEAVY: Overhead vertical twin-vine SLAM straight down onto the ground in front!
          const isWind = p < windP;
          const u = isWind ? p / Math.max(0.01, windP) : (p - windP) / Math.max(0.01, 1 - windP);
          const slamDown = isWind ? 0 : Math.pow(Math.min(1, u / 0.28), 2.1);
          const retractS = !isWind && u > 0.65 ? Math.max(0, 1 - (u - 0.65) / 0.35) : 1;
          const extS = (isWind ? 2.2 + u * 0.6 : (c.vineReach || 4.8) * (0.65 + 0.35 * slamDown)) * retractS;
          const liftS = isWind ? 2.6 + u * 0.5 : 2.9 * (1 - slamDown) - 0.38 * slamDown;
          const waveS = isWind ? 0.45 : 0.16 * (1 - slamDown);
          vineMat.emissive.setHex(0xaa8c18);
          vineMat.emissiveIntensity = 0.78;
          poseVine(vineR, { reach: extS, sweepAng: 0.16, liftY: liftS, waveAmp: waveS, waveFreq: 1.5, phase: isWind ? -now * 6 : u * 3, thickness: 1.32, spread: isWind ? 0.55 : 0.18, active: true, trail: !isWind && u < 0.72 });
          poseVine(vineL, { reach: extS, sweepAng: -0.16, liftY: liftS, waveAmp: waveS, waveFreq: 1.5, phase: isWind ? -now * 6 + 0.5 : u * 3, thickness: 1.32, spread: isWind ? 0.55 : 0.18, active: true, trail: !isWind && u < 0.72 });
        } else if (vm === 'cyclone') {
          // Q SKILL: Full 360° horizontal spinning dual-vine cyclone tornado!
          const spin = p * Math.PI * 2.8;
          const retractC = p > 0.75 ? Math.max(0, 1 - (p - 0.75) / 0.25) : Math.min(1, p / 0.15);
          const extC = (c.vineReach || 5.4) * retractC;
          vineMat.emissive.setHex(0x2d9435);
          vineMat.emissiveIntensity = 0.72;
          poseVine(vineR, { reach: extC, sweepAng: spin, liftY: 0.12, waveAmp: 0.34, waveFreq: 2.3, phase: p * 12, thickness: 1.08, spread: 0.18, active: true, trail: p < 0.88 });
          poseVine(vineL, { reach: extC, sweepAng: spin + Math.PI, liftY: 0.18, waveAmp: 0.34, waveFreq: 2.3, phase: p * 12 + 0.8, thickness: 1.08, spread: 0.18, active: true, trail: p < 0.88 });
        } else if (vm === 'right') {
          poseVine(vineR, { reach: ext, sweepAng: -sweep, liftY: lift, waveAmp, waveFreq: 2.1, phase, thickness: thick, spread, active: true, trail: showTrail });
          poseVine(vineL, { reach: 0, sweepAng: 0, liftY: 0, waveAmp: 0, active: false });
        } else if (vm === 'left') {
          poseVine(vineL, { reach: ext, sweepAng: sweep, liftY: lift, waveAmp, waveFreq: 2.1, phase, thickness: thick, spread, active: true, trail: showTrail });
          poseVine(vineR, { reach: 0, sweepAng: 0, liftY: 0, waveAmp: 0, active: false });
        } else {
          poseVine(vineR, { reach: ext, sweepAng: -sweep * 0.76 + 0.22, liftY: lift + 0.16, waveAmp, waveFreq: 2.2, phase, thickness: thick, spread, active: true, trail: showTrail });
          poseVine(vineL, { reach: ext, sweepAng: sweep * 0.76 - 0.22, liftY: lift - 0.05, waveAmp, waveFreq: 2.2, phase: phase + 0.55, thickness: thick, spread, active: true, trail: showTrail });
        }
        return;
      }

      // Normal idle / walk / run: vines tucked smoothly under the bulb
      vineL.grp.visible = false;
      vineR.grp.visible = false;
      vineL.hideTrail();
      vineR.hideTrail();
    }

    function update(dt, st, now) {
      updateVinesForState(st, now, dt);

      // Update slash ribbons
      if (slashT > 0) {
        slashT = Math.max(0, slashT - dt);
        const u = 1 - slashT / slashDur;
        const opa = (1 - u) * 0.88;
        slashMat.opacity = opa;
        slashMat2.opacity = opa * 0.85;
        const r = slashR * (0.45 + u * 0.65);
        if (slashMode === 'slam') {
          // Vertical overhead golden slam arcs!
          slashA.position.set(0.32, 0.95, 0.65);
          slashA.scale.set(r * 0.85, 1, r * 0.85);
          slashA.rotation.set(0.1, 0, Math.PI * 0.48);
          slashB.visible = true;
          slashB.position.set(-0.32, 0.95, 0.65);
          slashB.scale.set(r * 0.85, 1, r * 0.85);
          slashB.rotation.set(0.1, 0, -Math.PI * 0.48);
        } else if (slashMode === 'cyclone') {
          // Full 360° high-speed spinning horizontal tornado rings!
          slashA.position.set(0, 0.68, 0);
          slashA.scale.set(r * 1.15, 1, r * 1.15);
          slashA.rotation.set(0, u * Math.PI * 4.5, 0);
          slashB.visible = true;
          slashB.position.set(0, 0.86, 0);
          slashB.scale.set(r * 1.25, 1, r * 1.25);
          slashB.rotation.set(0, u * Math.PI * 4.5 + Math.PI, 0);
        } else {
          slashA.position.set(0, 0.72, 0.35);
          slashA.scale.set(r, 1, r);
          slashA.rotation.set(0.18, (slashMode === 'left' ? -1 : 1) * (-0.9 + u * 1.4), 0.12 * (slashMode === 'left' ? -1 : 1));
          if (slashB.visible) {
            slashB.position.set(0, 0.88, 0.35);
            slashB.scale.set(r * 1.05, 1, r * 1.05);
            slashB.rotation.set(-0.22, 0.9 - u * 1.4, -0.15);
          }
        }
      } else {
        slashA.visible = false;
        slashB.visible = false;
      }

      // Update ground shockwave ring
      if (waveT > 0) {
        waveT = Math.max(0, waveT - dt);
        const u = 1 - waveT / waveDur;
        wave.scale.setScalar(0.3 + u * waveMaxR);
        waveMat.opacity = (1 - u) * 0.9;
      } else {
        wave.visible = false;
      }

      // Update Leaf Guard shield
      if (st.mode === 'garde') {
        shield.visible = true;
        shield.rotation.y += dt * (st.t <= CFG.parryWindow ? 6.5 : 2.6);
        const col = st.paradeT > 0 ? 0xffe454 : st.t <= CFG.parryWindow ? 0x9eff7a : 0x45e06b;
        shieldMat.color.setHex(col);
        shieldMat.opacity = st.paradeT > 0 ? 0.92 : st.t <= CFG.parryWindow ? 0.65 : 0.38;
        shield.scale.setScalar(st.paradeT > 0 ? 1.28 : 1.0 + Math.sin(now * 6) * 0.04);
        for (let i = 0; i < shieldLeaves.length; i++) {
          const ang = (i / shieldLeaves.length) * Math.PI * 2;
          const lm = shieldLeaves[i];
          lm.position.set(Math.cos(ang) * 0.95, 0.08 * Math.sin(now * 5 + i), Math.sin(ang) * 0.95);
          lm.rotation.set(0.3, -ang, 0.25);
          lm.material.color.setHex(col);
        }
      } else {
        shield.visible = false;
      }

      // Update parabolic Sludge Bomb projectile
      if (bomb) {
        bomb.t += dt;
        const u = Math.min(1, bomb.t / bomb.dur);
        const x = bomb.sx + (bomb.tx - bomb.sx) * u;
        const z = bomb.sz + (bomb.tz - bomb.sz) * u;
        const y = bomb.sy + (bomb.ty - bomb.sy) * u + Math.sin(u * Math.PI) * 2.1;
        orb.position.set(x, y, z);
        orb.scale.setScalar(0.85 + Math.sin(u * 25) * 0.14);
        if (u >= 1) {
          orb.visible = false;
          explodeBomb(bomb.tx, bomb.ty, bomb.tz, domeR);
          bomb = null;
        }
      }

      // Update Poison AoE dome & expanding ring
      if (domeT > 0) {
        domeT = Math.max(0, domeT - dt);
        const u = 1 - domeT / domeDur;
        dome.scale.setScalar(0.4 + u * domeR * 0.72);
        domeMat.opacity = Math.pow(1 - u, 1.4) * 0.42;
        pWave.scale.setScalar(0.5 + u * domeR);
        pWave.material.opacity = (1 - u) * 0.88;
      } else {
        dome.visible = false;
        pWave.visible = false;
      }

      // Update leaf/sludge burst particles
      for (const p of parts) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.m.visible = false;
          continue;
        }
        p.m.position.x += p.vx * dt;
        p.m.position.y += p.vy * dt;
        p.m.position.z += p.vz * dt;
        p.vy -= 9.5 * dt;
        p.m.rotation.x += p.rx * dt;
        p.m.rotation.y += p.ry * dt;
        p.mat.opacity = Math.max(0, p.life / p.maxLife);
      }
    }

    function clear() {
      vineL.grp.visible = false;
      vineR.grp.visible = false;
      vineL.hideTrail();
      vineR.hideTrail();
      slashA.visible = slashB.visible = wave.visible = shield.visible = false;
      orb.visible = dome.visible = pWave.visible = false;
      bomb = null;
      domeT = waveT = slashT = 0;
      for (const p of parts) {
        p.life = 0;
        p.m.visible = false;
      }
    }

    return { update, spawnBurst, triggerWave, triggerSlash, launchBomb, clear };
  }

  // Loader called by mobs-CSkD45_y.js (Y$ and e1)
  window.__pbLoadBulbizarre = async function loadBulbizarre(buf, profil, urFn, frFn) {
    if (urFn) savedUrFn = urFn;
    if (frFn) savedFrFn = frFn;
    const r = await urFn(buf, profil?.taille || STAGE_META.bulbasaur.height);
    try {
      frFn?.(r.mon.scene, STAGE_META.bulbasaur.outline);
    } catch {}
    r.mon.scene.traverse((obj) => {
      if (obj.isSkinnedMesh || obj.isMesh) obj.frustumCulled = false;
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m.map && 'flipY' in m.map) m.needsUpdate = true;
          if (m.emissive && m.userData?.bbOrig === undefined) m.userData.bbOrig = true;
        }
      }
    });
    return r;
  };

  // Playable hero controller called by mobs-CSkD45_y.js (Z$)
  window.__pbCreateBulbizarre = function createBulbizarre(L, ctx) {
    const P = ctx.P;
    const S = ctx.S;
    const heroPos = () => ctx.HERO.position;
    let mon = L.mon;
    let modelScene = mon.scene;
    let baseSceneScale = modelScene.scale.clone();
    let baseSceneY = modelScene.position.y;
    let clips = mon.clips || {};
    const vfx = createBulbVfx(L.root);

    // Multi-stage live 3D evolution registry (all mounted cleanly inside L.root)
    const stageEntries = {
      bulbasaur: {
        slug: 'bulbasaur',
        mon: L.mon,
        scene: L.mon.scene,
        baseScale: L.mon.scene.scale.clone(),
        baseY: L.mon.scene.position.y,
        clips: L.mon.clips || {},
        updateRig: null, // uses real embedded skeletal animations!
      },
    };
    const stagePromises = {};
    let activeSlug = 'bulbasaur';
    let evoAnim = null; // { targetSlug, t, dur, swapped, popScale }

    function updateHudIdentity(slug) {
      const meta = STAGE_META[slug] || STAGE_META.bulbasaur;
      currentCryUrl = meta.cry;
      currentVineOrigin = meta.vineOrigin;
      currentVineScale = meta.vineScale;
      try {
        const pName = document.getElementById('pName');
        if (pName) pName.textContent = meta.name;
        const medalImg = document.querySelector('#medal img');
        if (medalImg) medalImg.src = meta.portrait;
      } catch {}
    }

    async function ensureStageLoaded(slug) {
      if (stageEntries[slug]) return stageEntries[slug];
      const meta = STAGE_META[slug];
      if (!meta || !savedUrFn) return null;
      if (!stagePromises[slug]) {
        stagePromises[slug] = (async () => {
          try {
            const res = await fetch(meta.glb);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const buf = await res.arrayBuffer();
            const extra = await savedUrFn(buf, meta.height);
            // Reparent loaded scene directly into L.root and remove temporary wrapper
            const wrapper = extra.root;
            const sc = extra.mon.scene;
            sc.visible = false;
            try { savedFrFn?.(sc, meta.outline); } catch {}
            sc.traverse((obj) => {
              if (obj.isSkinnedMesh || obj.isMesh) obj.frustumCulled = false;
              if (obj.material) {
                for (const m of [].concat(obj.material)) {
                  if (m.map && 'flipY' in m.map) m.needsUpdate = true;
                  if (m.emissive && m.userData?.bbOrig === undefined) m.userData.bbOrig = true;
                }
              }
            });
            L.root.add(sc);
            if (wrapper && wrapper.parent) wrapper.parent.remove(wrapper);
            const entry = {
              slug,
              mon: extra.mon,
              scene: sc,
              baseScale: sc.scale.clone(),
              baseY: sc.position.y,
              clips: extra.mon.clips || {},
              isPreEvoAnim: !!window.__pbCreatePreEvoAnimator,
              updateRig: window.__pbCreatePreEvoAnimator
                ? window.__pbCreatePreEvoAnimator(slug, sc)
                : buildQuadrupedRig(sc),
            };
            stageEntries[slug] = entry;
            console.log(`[Bulbizarre Engine] Loaded evolution stage: ${meta.name}`);
            return entry;
          } catch (err) {
            console.warn(`[Bulbizarre Engine] Failed to load ${slug}:`, err);
            delete stagePromises[slug];
            return null;
          }
        })();
      }
      return stagePromises[slug];
    }

    function applyStageImmediate(slug) {
      const entry = stageEntries[slug];
      if (!entry) return false;
      for (const [k, e] of Object.entries(stageEntries)) {
        e.scene.visible = k === slug;
        if (k !== slug) e.mon.setEmissive(0, 0);
      }
      activeSlug = slug;
      mon = entry.mon;
      modelScene = entry.scene;
      baseSceneScale = entry.baseScale;
      baseSceneY = entry.baseY;
      clips = entry.clips;
      currentAction = null;
      st.loco = '';
      updateHudIdentity(slug);
      return true;
    }

    async function evolveToStage(slug, playFx = true) {
      if (!STAGE_META[slug]) return false;
      const entry = await ensureStageLoaded(slug);
      if (!entry) return false;
      if (!playFx) {
        if (activeSlug !== slug) applyStageImmediate(slug);
        return true;
      }
      if (activeSlug === slug && !evoAnim) return true;
      evoAnim = { targetSlug: slug, t: 0, dur: 1.25, swapped: false, popScale: 1, ringT: 0 };
      vfx.triggerWave(3.2, 0xffe866, 0.55, 0.45);
      vfx.spawnBurst(0, 0.9, 0, 14, 0xfff08a, 4.5, 3.8);
      return true;
    }

    // Expose Bulbasaur's combat context immediately for stage-moves.js
    window.__pbCombat = ctx;

    // Expose live evolution hooks for rpg-system.js
    window.__pbBulbEvolve = (slug, playFx = true) => evolveToStage(slug, playFx);
    window.__pbBulbSyncStage = (slug) => {
      if (!slug || !STAGE_META[slug]) return;
      if (evoAnim) {
        if (evoAnim.targetSlug === slug) return;
        evoAnim = null;
      }
      if (slug === activeSlug) return;
      evolveToStage(slug, false);
    };

    // Silently preload Ivysaur & Venusaur in background so evolution is instant!
    setTimeout(() => {
      ensureStageLoaded('ivysaur');
      ensureStageLoaded('venusaur');
    }, 1200);

    // Sync immediately if the current RPG run is already evolved (e.g. after room change)
    setTimeout(() => {
      try {
        const rpg = window.__pbRpg;
        const h = rpg?.db?.heroes?.bulbizarre;
        const idx = rpg?.run?.heroId === 'bulbizarre' ? rpg.run.stageIdx : 0;
        const slug = h?.evoChain?.[idx]?.slug;
        if (slug && slug !== activeSlug) evolveToStage(slug, false);
      } catch {}
    }, 350);

    const st = {
      x: 0, z: 0, y: 0, sol: 0, yaw: 0, cap0: 0,
      mode: 'libre', // libre | garde | esquive | coup | charge | touche | ko | pose
      nom: '', t: 0, seg: 0, vit: 0,
      combo: 0, comboT: 9, hitDone: false, coup: null,
      charge: 0, charges: CFG.dodgeCharges, rech: 0,
      edx: 0, edz: 1, loco: '',
      saut: false, sautVy: 0, enVol: false,
      tampon: '', tamponT: 0, sonne: 0, poseDur: 0,
      glowCol: 0, glowAmt: 0, sq: 0, sqv: 0,
      paradeT: 0,
      // Body procedural motion for punchy attack feel
      bodyPitch: 0, bodyTwist: 0, bodyHop: 0,
      get garde() { return this.mode === 'garde'; },
      get move() { return /^(coup|charge|esquive|exec)$/.test(this.mode) ? { idle: false } : null; },
    };

    let currentAction = null;
    let lastFace = null;
    let synced = false;

    setTimeout(() => playCry(0.32, 1.0), 250);

    function playClip(name, { loop = false, fade = 0.12, speed = 1, force = false, startAt = 0 } = {}) {
      if (!clips[name]) return null;
      if (!force && st.loco === name && currentAction) {
        currentAction.timeScale = speed;
        return currentAction;
      }
      const act = mon.play(name, { loop, fade });
      if (act) {
        act.timeScale = speed;
        act.time = startAt;
        currentAction = act;
        st.loco = name;
      }
      return act;
    }

    function flashGlow(hex, amt) {
      st.glowCol = hex;
      // Keep body tint subtle so Bulbasaur's turquoise skin & spots never wash out in bloom!
      st.glowAmt = Math.max(st.glowAmt, Math.min(0.18, amt));
    }

    function punchScale(v) {
      st.sqv += v;
    }

    function getTargets() {
      const p = heroPos();
      const out = [];
      for (const r of ctx.TARGETS || []) {
        if (!r || !r.alive || r.st === 'exec' || r.prop) continue;
        if (Math.abs((r.y || 0) - p.y) > 2.8) continue;
        out.push({ t: r, boss: false, x: r.x, y: r.y || 0, z: r.z, r: r.r || 0.5, h: r.h || 1.3 });
      }
      if (ctx.bossTargetable?.()) {
        out.push({ t: ctx.B, boss: true, x: ctx.B.x, y: 0, z: ctx.B.z, r: ctx.BR || 1.2, h: 2.8 });
      }
      return out;
    }

    function getNearestEnemy(maxDist = CFG.guardRange) {
      const p = heroPos();
      let best = null;
      let bd = maxDist;
      for (const tg of getTargets()) {
        const d = Math.hypot(tg.x - p.x, tg.z - p.z) - tg.r;
        if (d < bd) { bd = d; best = tg; }
      }
      return best;
    }

    function dealHit(tg, dmg, strong, kb, slot, nom, ctId) {
      ctx.H.fg = { slot, nom, ct: ctId };
      try {
        if (tg.boss) {
          ctx.dealBoss(dmg, ctx.chestB(), strong, strong ? 1.65 : 1.0);
        } else {
          ctx.dealMob(tg.t, dmg, strong, kb);
        }
      } finally {
        ctx.H.fg = null;
      }
    }

    function getProps() {
      const p = heroPos();
      const out = [];
      for (const r of ctx.TARGETS || []) {
        if (!r || !r.alive || !r.prop || typeof r.hit !== 'function') continue;
        if (Math.abs((r.y || 0) - p.y) > 2.8) continue;
        out.push({ t: r, x: r.x, y: r.y || 0, z: r.z, r: r.r || 0.6 });
      }
      return out;
    }

    function strikeArc({ range, arcDeg, dmg, strong = false, kb = 7, slot = 'leger', nom = '', ctId = null, color = 0x58e06c }) {
      const fx = Math.sin(st.yaw);
      const fz = Math.cos(st.yaw);
      const minDot = Math.cos((arcDeg * Math.PI) / 360);
      let hits = 0;
      for (const tg of getTargets()) {
        const dx = tg.x - st.x;
        const dz = tg.z - st.z;
        const dist = Math.hypot(dx, dz);
        if (dist - tg.r > range) continue;
        const dot = dist > 0.25 ? (dx * fx + dz * fz) / dist : 1;
        if (dot < minDot && dist > tg.r + 0.9) continue;
        dealHit(tg, dmg, strong, kb, slot, nom, ctId);
        hits++;
      }
      for (const pr of getProps()) {
        const dx = pr.x - st.x;
        const dz = pr.z - st.z;
        const dist = Math.hypot(dx, dz);
        if (dist - pr.r > range) continue;
        const dot = dist > 0.25 ? (dx * fx + dz * fz) / dist : 1;
        if (dot < minDot && dist > pr.r + 0.9) continue;
        dealHit({ t: pr.t, boss: false }, dmg, strong, kb, slot, nom, ctId);
      }
      flashGlow(color, strong ? 0.65 : 0.35);
      vfx.spawnBurst(0, 0.85, Math.min(2.6, range * 0.55), strong ? 14 : 8, color, strong ? 6.5 : 4.5, strong ? 3.5 : 2.2);
      return hits;
    }

    function strikeCircle(cx, cz, radius, { dmg, strong = false, kb = 12, slot = 'ct', nom = '', ctId = null, color = 0xa855f7 }) {
      let hits = 0;
      for (const tg of getTargets()) {
        const dist = Math.hypot(tg.x - cx, tg.z - cz);
        if (dist - tg.r > radius) continue;
        dealHit(tg, dmg, strong, kb, slot, nom, ctId);
        hits++;
      }
      for (const pr of getProps()) {
        const dist = Math.hypot(pr.x - cx, pr.z - cz);
        if (dist - pr.r > radius) continue;
        dealHit({ t: pr.t, boss: false }, dmg, strong, kb, slot, nom, ctId);
      }
      flashGlow(color, 0.85);
      return hits;
    }

    function startLight() {
      st.tampon = '';
      // Route Bulbasaur / Ivysaur / Venusaur LMB to the exact stage move kit!
      const sm = window.__pbStageMoves;
      if (sm?.getActiveKit?.()) {
        const kit = sm.getActiveKit();
        const move = kit.moves[0];
        if (!sm.executeMove(0)) return;
        const near = getNearestEnemy(8.0);
        if (near) st.yaw = Math.atan2(near.x - st.x, near.z - st.z);
        st.mode = 'coup';
        st.t = 0;
        st.hitDone = true; // damage already handled by stage-moves.js
        st.coup = {
          nom: move.name, dmg: 0, range: move.range || 3.4, arc: 140, lunge: move.vine ? 2.6 : 0.8,
          wind: 0.14, dur: 0.42, cancel: 0.30, kb: 0, strong: false,
          slot: 'leger', ctId: null, color: move.color,
          vineMode: move.vine ? (st.combo++ % 2 === 0 ? 'right' : 'left') : null,
          vineReach: 3.4,
        };
        st.nom = move.name;
        playClip(CLIPS.fightB, { loop: false, fade: 0.05, speed: 2.0, force: true, startAt: 0.16 });
        punchScale(1.4);
        return;
      }
      if (st.comboT > 0.95) st.combo = 0;
      const step = COMBO[st.combo % COMBO.length];
      st.combo = (st.combo + 1) % COMBO.length;
      st.comboT = 0;

      const near = getNearestEnemy(6.0);
      if (near) st.yaw = Math.atan2(near.x - st.x, near.z - st.z);

      st.mode = 'coup';
      st.t = 0;
      st.hitDone = false;
      st.coup = { ...step, slot: 'leger', ctId: null };
      st.nom = step.nom;
      // Jump directly to active swing frames of fight_b for crisp responsiveness
      playClip(CLIPS.fightB, { loop: false, fade: 0.05, speed: step.speed, force: true, startAt: 0.16 });
      playGameSfx('ex_tk_main_fouet', { vol: step.strong ? 0.78 : 0.56, rate: step.strong ? 0.92 : 1.15 });
      punchScale(step.strong ? 2.4 : 1.35);
    }

    function startHeavyCharge() {
      st.tampon = '';
      st.mode = 'charge';
      st.t = 0;
      st.charge = 0;
      const sm = window.__pbStageMoves;
      const kit = sm?.getActiveKit?.();
      st.nom = kit?.moves?.[1]?.name || 'Solar Whip';
      const near = getNearestEnemy(9.0);
      if (near) st.yaw = Math.atan2(near.x - st.x, near.z - st.z);
      playClip(CLIPS.fightD, { loop: false, fade: 0.08, speed: 0.55, force: true, startAt: 0.1 });
      playGameSfx('ex_inf_plante', { vol: 0.45, rate: 0.95 });
    }

    function releaseHeavy() {
      const k = Math.min(1, st.charge / CFG.heavyChargeMax);
      const sm = window.__pbStageMoves;
      if (sm?.getActiveKit?.()) {
        const move = sm.getActiveKit().moves[1];
        sm.executeMove(1, { chargeK: k });
        st.mode = 'coup';
        st.t = 0;
        st.hitDone = true;
        st.coup = {
          nom: move.name, dmg: 0, range: (move.range || 4.0) * (1 + k * 0.4), arc: 150,
          lunge: move.kind === 'dash' ? 3.8 : 1.0,
          wind: 0.18, dur: 0.54, cancel: 0.38, kb: 0, strong: true,
          slot: 'lourd', ctId: null, color: k >= 0.78 ? 0xffe866 : move.color,
          vineMode: move.vine ? 'slam' : null,
          vineReach: 4.0 + k * 1.4,
        };
        st.nom = move.name;
        playClip(CLIPS.fightD, { loop: false, fade: 0.05, speed: 2.3, force: true, startAt: 0.62 });
        playCry(0.45, k >= 0.75 ? 0.88 : 1.0);
        punchScale(2.8 + k * 1.4);
        return;
      }
      const dmg = Math.round(22 + k * 26);
      const range = 3.6 + k * 1.2;
      st.mode = 'coup';
      st.t = 0;
      st.hitDone = false;
      st.coup = {
        nom: k >= 0.75 ? 'Solar Slam MAX' : 'Solar Slam',
        dmg, range, arc: 145, lunge: 3.5 + k * 2.0,
        wind: 0.18, dur: 0.64, cancel: 0.48, kb: 13 + k * 7,
        strong: true, slot: 'lourd', ctId: null,
        color: 0xffd84a,
        vineMode: 'slam', vineReach: range + 0.3,
      };
      st.nom = st.coup.nom;
      playClip(CLIPS.fightD, { loop: false, fade: 0.05, speed: 2.4, force: true, startAt: 0.65 });
      playCry(0.45, k >= 0.75 ? 0.88 : 1.0);
      playGameSfx('ex_inf_plante', { vol: 0.85, rate: 0.82 });
      punchScale(3.6);
    }

    function startDodge(move) {
      if (st.charges <= 0) return false;
      st.charges--;
      st.tampon = '';
      const ml = move ? Math.hypot(move.x, move.z) : 0;
      if (ml > 0.15) {
        st.edx = move.x / ml;
        st.edz = move.z / ml;
        st.yaw = Math.atan2(st.edx, st.edz);
      } else {
        st.edx = -Math.sin(st.yaw);
        st.edz = -Math.cos(st.yaw);
      }
      st.mode = 'esquive';
      st.t = 0;
      st.nom = 'Saut';
      playClip(CLIPS.jumpS, { loop: false, fade: 0.05, speed: 2.0, force: true });
      vfx.spawnBurst(0, 0.35, 0, 5, 0x70f078, 3.2, 2.0);
      punchScale(1.8);
      ctx.emit?.('dodge', {});
      ctx.rec?.('in', 'dodge');
      if (ctx.AI?.dodges) {
        ctx.AI.dodges.push(S.t);
        if (ctx.AI.dodges.length > 16) ctx.AI.dodges.shift();
      }
      return true;
    }

    function startCT(slot) {
      // Route Bulbasaur / Ivysaur / Venusaur Q (slot 0 -> kit 2) & E (slot 1 -> kit 3) to stage-moves.js!
      const sm = window.__pbStageMoves;
      if (sm?.getActiveKit?.()) {
        const kitIdx = slot === 1 ? 3 : 2;
        const kit = sm.getActiveKit();
        const move = kit.moves[kitIdx];
        if (!sm.executeMove(kitIdx)) return false;
        const near = getNearestEnemy(10.0);
        if (near) st.yaw = Math.atan2(near.x - st.x, near.z - st.z);
        st.tampon = '';
        st.mode = 'coup';
        st.t = 0;
        st.hitDone = true;
        st.coup = {
          nom: move.name, dmg: 0, range: move.range || 4.2, arc: 360, lunge: 0.8,
          wind: 0.18, dur: 0.52, cancel: 0.38, kb: 0, strong: true,
          slot: 'ct', ctId: null, color: move.color, aoe: move.kind !== 'beam',
        };
        st.nom = move.name;
        playClip(CLIPS.fightD, { loop: false, fade: 0.06, speed: 2.0, force: true, startAt: 0.55 });
        playCry(0.42, move.kind === 'beam' ? 0.85 : 1.0);
        punchScale(move.kind === 'beam' ? 3.4 : 2.2);
        return true;
      }
      const ct = ctx.BUILD?.ct?.[slot];
      if (!ct || (ct.cdT || 0) > 0) return false;
      const isPoison = ct.id === 'bombe_beurk_bb' || slot === 1;
      ct.cdT = ct.cd || (isPoison ? 18 : 7);

      const near = getNearestEnemy(isPoison ? 9.5 : 7.0);
      if (near) st.yaw = Math.atan2(near.x - st.x, near.z - st.z);

      st.tampon = '';
      st.mode = 'coup';
      st.t = 0;
      st.hitDone = false;

      if (!isPoison) {
        st.coup = {
          nom: 'Vine Cyclone',
          dmg: 28, range: 4.6, arc: 360, lunge: 1.5,
          wind: 0.14, dur: 0.68, cancel: 0.50, kb: 12,
          strong: true, slot: 'ct', ctId: ct.id,
          color: 0x3ef06b, aoe: false, vineMode: 'cyclone', vineReach: 4.6,
        };
        st.nom = 'Vine Cyclone';
        playClip(CLIPS.fightB, { loop: false, fade: 0.05, speed: 2.5, force: true, startAt: 0.16 });
        playGameSfx('ex_tk_main_fouet', { vol: 0.88, rate: 1.05 });
        playGameSfx('ex_inf_plante', { vol: 0.78, rate: 1.12 });
        vfx.spawnBurst(0, 0.75, 0, 14, 0x7eff72, 6.8, 2.5);
        ctx.pop?.('VINE CYCLONE!', '#62f078', { canal: 'ct' });
      } else {
        const cx = near ? near.x : st.x + Math.sin(st.yaw) * 3.8;
        const cz = near ? near.z : st.z + Math.cos(st.yaw) * 3.8;
        const cy = heroPos().y;
        st.coup = {
          nom: 'Sludge Bomb',
          dmg: 42, range: 4.6, arc: 360, lunge: 1.2,
          wind: 0.24, dur: 0.64, cancel: 0.44, kb: 14,
          strong: true, slot: 'ct', ctId: ct.id,
          color: 0xc055ff, aoe: true, cx, cz,
        };
        st.nom = 'Sludge Bomb';
        playClip(CLIPS.fightD, { loop: false, fade: 0.06, speed: 2.1, force: true, startAt: 0.6 });
        playCry(0.45, 0.95);
        playGameSfx('ex_inf_poison', { vol: 0.85, rate: 0.95 });
        playGameSfx('st_poison_g1', { vol: 0.75, rate: 1.0 });
        vfx.launchBomb(st.x, cy + 1.15, st.z, cx, cy, cz, 4.6);
        ctx.pop?.('SLUDGE BOMB!', '#cf7dff', { canal: 'ct' });
      }
      punchScale(2.8);
      return true;
    }

    function recevoir(_esquive, _dir, _src, dmg) {
      if (st.mode === 'esquive' && st.t < CFG.dodgeInv) return 'esquive';
      if (st.mode === 'garde') {
        if (st.t <= CFG.parryWindow) {
          st.paradeT = 0.6;
          flashGlow(0xf5e050, 0.95);
          vfx.triggerWave(3.2, 0xffe454, 0.3, 0.65);
          vfx.spawnBurst(0, 0.85, 0.8, 10, 0xffe454, 5.8, 3.0);
          punchScale(2.4);
          playCry(0.35, 1.18);
          return 'parade';
        }
        flashGlow(0x62e876, 0.45);
        vfx.spawnBurst(0, 0.75, 0.7, 5, 0x62e876, 3.5, 1.8);
        punchScale(-1.4);
        if (dmg && P) P.hp = Math.max(1, P.hp);
        return 'bloque';
      }
      return 'touche';
    }

    function forcer(mode, dur = 0.42) {
      st.tampon = '';
      if (mode === 'ko') {
        st.mode = 'ko'; st.t = 0; st.nom = 'K.-O.';
        playClip(CLIPS.ko, { loop: false, fade: 0.06, speed: 1.0, force: true });
      } else if (mode === 'touche') {
        if (st.mode === 'ko') return;
        // Visual recoil only — do NOT lock movement, dodge, guard, or skills
        st.bodyPitch = -0.22;
        flashGlow(0xff4444, 0.6);
        punchScale(-2.0);
      } else {
        st.mode = 'libre'; st.nom = ''; st.coup = null;
      }
    }

    function arreter() {
      st.coup = null; st.tampon = '';
      if (st.mode !== 'ko') st.mode = 'libre';
      st.nom = '';
      vfx.clear();
    }

    function step(dt, inp) {
      const move = inp.move || { x: 0, z: 0 };
      const ml = Math.min(1, Math.hypot(move.x, move.z));
      st.comboT += dt;
      st.paradeT = Math.max(0, st.paradeT - dt);
      st.glowAmt = Math.max(0, st.glowAmt - dt * 2.8);

      // Decay procedural body lunge/twist smoothly back to neutral
      st.bodyPitch += (0 - st.bodyPitch) * Math.min(1, dt * 14);
      st.bodyTwist += (0 - st.bodyTwist) * Math.min(1, dt * 14);
      st.bodyHop += (0 - st.bodyHop) * Math.min(1, dt * 14);

      if (st.charges < CFG.dodgeCharges) {
        st.rech += dt;
        if (st.rech >= CFG.dodgeRecharge) { st.rech = 0; st.charges++; }
      } else {
        st.rech = 0;
      }

      if (inp.firePressed) { st.tampon = 'leger'; st.tamponT = 0.25; }
      else if (inp.heavyPressed) { st.tampon = 'lourd'; st.tamponT = 0.25; }
      else if (inp.dash) { st.tampon = 'esquive'; st.tamponT = 0.25; }
      if (st.tamponT > 0) {
        st.tamponT -= dt;
        if (st.tamponT <= 0) st.tampon = '';
      }

      const guardTarget = () => getNearestEnemy(CFG.guardRange);

      if (st.mode === 'libre') {
        if (st.tampon === 'esquive' && startDodge(move)) {
          // entered dodge
        } else if (inp.guard && !st.saut) {
          st.mode = 'garde'; st.t = 0; st.nom = 'Garde';
          const lk = guardTarget();
          if (lk) st.yaw = Math.atan2(lk.x - st.x, lk.z - st.z);
          flashGlow(0x52e568, 0.3);
          playClip(ml > 0.15 ? CLIPS.walk : CLIPS.idle, { loop: true, fade: 0.12, speed: 1.0 });
        } else if (st.tampon === 'leger') {
          startLight();
        } else if (st.tampon === 'lourd') {
          startHeavyCharge();
        } else {
          const sprinting = !!(inp.sprint && ml > 0.5 && !st.saut);
          const targetSpd = ml > 0.12 ? (sprinting ? CFG.sprintSpeed : CFG.walkSpeed) * ml : 0;
          st.vit += (targetSpd - st.vit) * Math.min(1, dt * CFG.accel);
          if (ml > 0.12) {
            const want = Math.atan2(move.x, move.z);
            st.yaw += wrapAngle(want - st.yaw) * Math.min(1, dt * CFG.turnRate);
            st.x += (move.x / Math.hypot(move.x, move.z)) * st.vit * dt;
            st.z += (move.z / Math.hypot(move.x, move.z)) * st.vit * dt;
          }
          if (st.saut) {
            playClip(st.sautVy > 0 ? CLIPS.jumpS : CLIPS.jumpL, { loop: true, fade: 0.08, speed: 1.2 });
          } else if (st.vit > 3.6 && sprinting) {
            playClip(CLIPS.run, { loop: true, fade: 0.1, speed: Math.max(0.85, st.vit / 5.5) });
          } else if (st.vit > 0.25) {
            playClip(CLIPS.walk, { loop: true, fade: 0.12, speed: Math.max(0.9, st.vit / 3.2) });
          } else {
            playClip(CLIPS.idle, { loop: true, fade: 0.16, speed: 1.0 });
          }
          st.nom = '';
        }
      } else if (st.mode === 'garde') {
        st.t += dt;
        const lk = guardTarget();
        if (lk) {
          st.yaw += wrapAngle(Math.atan2(lk.x - st.x, lk.z - st.z) - st.yaw) * Math.min(1, dt * CFG.turnRate * 1.15);
        }
        const targetSpd = ml > 0.15 ? CFG.guardSpeed * ml : 0;
        st.vit += (targetSpd - st.vit) * Math.min(1, dt * CFG.accel);
        if (st.vit > 0.15 && ml > 0.15) {
          const dlen = Math.hypot(move.x, move.z) || 1;
          st.x += (move.x / dlen) * st.vit * dt;
          st.z += (move.z / dlen) * st.vit * dt;
          playClip(CLIPS.walk, { loop: true, fade: 0.14, speed: Math.max(0.9, st.vit / 2.2) });
        } else {
          playClip(CLIPS.idle, { loop: true, fade: 0.14, speed: 0.85 });
        }
        st.glowCol = 0x52e568;
        st.glowAmt = Math.max(st.glowAmt, st.t <= CFG.parryWindow ? 0.12 : 0.04);

        if (st.tampon === 'leger') startLight();
        else if (st.tampon === 'esquive' && startDodge(move)) { /* dodged */ }
        else if (!inp.guard) { st.mode = 'libre'; st.nom = ''; }
      } else if (st.mode === 'esquive') {
        st.t += dt;
        const spd = CFG.dodgeDist / CFG.dodgeDur;
        st.x += st.edx * spd * dt;
        st.z += st.edz * spd * dt;
        st.bodyHop = Math.sin((st.t / CFG.dodgeDur) * Math.PI) * 0.45;
        st.bodyPitch = 0.22;
        if (st.t >= CFG.dodgeDur) { st.mode = 'libre'; st.nom = ''; }
      } else if (st.mode === 'charge') {
        st.charge += dt;
        st.t += dt;
        const k = Math.min(1, st.charge / CFG.heavyChargeMax);
        st.glowCol = k >= 0.75 ? 0xf5e050 : 0x58e06c;
        st.glowAmt = Math.max(st.glowAmt, 0.05 + k * 0.14);
        st.bodyPitch = -0.18 - k * 0.12; // crouch back coiling vines
        const lk = getNearestEnemy(8.0);
        if (lk) st.yaw += wrapAngle(Math.atan2(lk.x - st.x, lk.z - st.z) - st.yaw) * Math.min(1, dt * 8);
        if (!inp.heavy || st.charge >= CFG.heavyChargeMax + 0.35) releaseHeavy();
      } else if (st.mode === 'coup') {
        const c = st.coup;
        st.t += dt;
        const p = c ? Math.min(1, st.t / Math.max(0.05, c.dur)) : 1;
        // Dynamic body swing/lunge matching the vine lash!
        if (c) {
          if (c.aoe) {
            st.bodyPitch = st.t < c.wind ? -0.25 : 0.16;
            st.bodyHop = st.t < c.wind ? 0.18 : 0;
          } else if (c.vineMode === 'slam') {
            // Heavy overhead slam: rear high into the air, then smash nose-down!
            st.bodyPitch = st.t < c.wind ? -0.45 : 0.48 * Math.max(0, 1 - (p - 0.25) * 1.4);
            st.bodyHop = st.t < c.wind ? 0.42 * (p / Math.max(0.05, c.wind / c.dur)) : Math.max(0, 0.38 * (1 - (st.t - c.wind) / 0.14));
          } else if (c.vineMode === 'cyclone') {
            // Q skill: full 360° spinning ninja whip cyclone!
            st.bodyTwist = p * Math.PI * 2.8;
            st.bodyPitch = 0.14;
            st.bodyHop = Math.sin(p * Math.PI) * 0.24;
          } else if (c.vineMode === 'right') {
            st.bodyTwist = st.t < c.wind ? -0.35 : 0.38 * (1 - p);
            st.bodyPitch = st.t < c.wind ? -0.12 : 0.24 * (1 - p);
          } else if (c.vineMode === 'left') {
            st.bodyTwist = st.t < c.wind ? 0.35 : -0.38 * (1 - p);
            st.bodyPitch = st.t < c.wind ? -0.12 : 0.24 * (1 - p);
          } else {
            st.bodyPitch = st.t < c.wind ? -0.22 : 0.32 * (1 - p);
            st.bodyHop = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.28;
          }
        }

        if (c && st.t < c.wind + 0.08 && c.lunge > 0) {
          const dx = Math.sin(st.yaw) * c.lunge * dt;
          const dz = Math.cos(st.yaw) * c.lunge * dt;
          const col = window.__pbCollide;
          if (col?.step) {
            const prev = { x: st.x, y: st.y, z: st.z };
            const next = { x: st.x + dx, y: st.y, z: st.z + dz };
            const ny = col.step(next, prev, 0.35, 0.55);
            st.x = next.x;
            st.z = next.z;
            if (typeof ny === 'number' && Number.isFinite(ny) && Math.abs(ny - prev.y) < 1.5) st.y = ny;
          } else {
            st.x += dx;
            st.z += dz;
          }
        }
        if (c && !st.hitDone && st.t >= c.wind) {
          st.hitDone = true;
          if (c.aoe) {
            strikeCircle(c.cx, c.cz, c.range, c);
          } else {
            strikeArc({
              range: c.range, arcDeg: c.arc, dmg: c.dmg,
              strong: !!c.strong, kb: c.kb, slot: c.slot,
              nom: c.nom, ctId: c.ctId, color: c.color,
            });
            vfx.triggerSlash(c.vineMode || 'both', Math.min(4.2, c.range * 0.8), c.color, c.vineMode === 'cyclone' ? 0.5 : c.strong ? 0.32 : 0.22);
            if (c.vineMode === 'slam') {
              vfx.triggerWave(c.range * 0.92, 0xffd84a, 0.42, 0.22);
              vfx.spawnBurst(0, 0.35, Math.min(3.0, c.range * 0.65), 16, 0xffe45a, 7.5, 4.5);
            } else if (c.vineMode === 'cyclone') {
              vfx.triggerWave(c.range * 1.0, 0x4cff78, 0.46, 0.28);
            } else if (c.strong) {
              vfx.triggerWave(c.range * 0.82, c.color, 0.34, 0.22);
            }
          }
        }
        if (c && st.t >= c.cancel && st.tampon === 'esquive' && startDodge(move)) {
          // cancelled into dodge
        } else if (c && st.t >= c.cancel && st.tampon === 'leger' && c.slot === 'leger') {
          startLight();
        } else if (!c || st.t >= c.dur) {
          st.mode = 'libre'; st.coup = null; st.nom = '';
        }
      } else if (st.mode === 'touche') {
        st.t += dt;
        st.bodyPitch = -0.22;
        if (st.t >= st.sonne) { st.mode = 'libre'; st.nom = ''; }
      } else if (st.mode === 'pose') {
        st.t += dt;
        if (st.poseDur > 0 && st.t >= st.poseDur) { st.mode = 'libre'; st.nom = ''; }
      }
    }

    function applyVisuals(dt) {
      const now = performance.now() / 1000;
      let evoPop = 1;
      let evoGlowCol = 0;
      let evoGlowAmt = 0;
      let evoHop = 0;

      if (evoAnim) {
        evoAnim.t += dt;
        const u = Math.min(1, evoAnim.t / evoAnim.dur);
        if (u < 0.52) {
          // Buildup: bright white-gold pulsing glow & rising anticipation!
          const k = u / 0.52;
          const pulse = 0.5 + 0.5 * Math.sin(u * 38);
          evoGlowCol = pulse > 0.5 ? 0xffffff : 0xffe45a;
          evoGlowAmt = 0.25 + k * 0.95 * (0.65 + 0.35 * pulse);
          evoPop = 1 + Math.sin(u * 28) * 0.06 * k;
          evoHop = Math.sin(k * Math.PI * 0.5) * 0.28;
          evoAnim.ringT -= dt;
          if (evoAnim.ringT <= 0) {
            evoAnim.ringT = 0.16;
            vfx.triggerWave(1.6 + k * 2.2, 0xffe866, 0.36, 0.35 + k * 0.6);
            vfx.spawnBurst(0, 0.65, 0, 3, 0xfff08a, 3.4, 3.2);
          }
        } else {
          if (!evoAnim.swapped) {
            evoAnim.swapped = true;
            const meta = STAGE_META[evoAnim.targetSlug];
            applyStageImmediate(evoAnim.targetSlug);
            vfx.triggerWave(4.6, 0xffffff, 0.55, 0.55);
            vfx.spawnBurst(0, 1.0, 0, 22, 0xffef78, 7.2, 4.8);
            punchScale(4.2);
            if (meta?.cry) playCry(0.65, 1.0, meta.cry);
          }
          const k = (u - 0.52) / 0.48;
          // Crisp bouncy pop-in: 0.72 -> 1.12 -> 1.0
          evoPop = 0.72 + 0.28 * k + Math.sin(k * Math.PI) * 0.18;
          evoGlowCol = 0xfff2a6;
          evoGlowAmt = Math.max(0, (1 - k) * 0.85);
          evoHop = Math.max(0, (1 - k) * 0.22);
        }
        if (u >= 1) evoAnim = null;
      }

      st.sqv += (-160 * st.sq - 14 * st.sqv) * dt;
      st.sq = Math.max(-0.14, Math.min(0.16, st.sq + st.sqv * dt));
      modelScene.scale.set(
        baseSceneScale.x * evoPop * (1 - st.sq * 0.45),
        baseSceneScale.y * evoPop * (1 + st.sq),
        baseSceneScale.z * evoPop * (1 - st.sq * 0.45)
      );
      modelScene.position.y = baseSceneY + st.bodyHop + evoHop;
      modelScene.rotation.order = 'YXZ';
      modelScene.rotation.set(st.bodyPitch, st.bodyTwist, 0);

      // Run procedural skeletal gait/breathing/attack anim for evolved static GLBs (Ivysaur / Venusaur)
      const curEntry = stageEntries[activeSlug];
      if (curEntry?.updateRig) {
        const atkState = window.__pbStageMoves?.getAttackAnimState?.() || null;
        if (curEntry.isPreEvoAnim) {
          const res = curEntry.updateRig(dt, st.vit || 0, atkState || st.mode === 'coup', now);
          if (res && typeof res === 'object') {
            modelScene.position.y = baseSceneY + st.bodyHop + evoHop + (res.hop || 0);
            modelScene.rotation.set(st.bodyPitch + (res.pitch || 0), st.bodyTwist + (res.yaw || 0), res.roll || 0);
          } else if (typeof res === 'number') {
            modelScene.position.y = baseSceneY + st.bodyHop + evoHop + res;
          }
        } else {
          curEntry.updateRig(dt, st, now);
        }
      }

      if (evoGlowAmt > 0.01) mon.setEmissive(evoGlowCol, evoGlowAmt);
      else if (st.glowAmt > 0.01) mon.setEmissive(st.glowCol, st.glowAmt);
      else mon.setEmissive(0, 0);
      vfx.update(dt, st, now);
    }

    const ms = {
      st, arreter, forcer, recevoir,
      get acte() { return currentAction; },
      paradeFenetre() { return { fenetre: CFG.parryWindow, retard: 0.08 }; },
    };

    const controle = (dt, inp) => {
      if (inp.ct >= 0 && st.mode !== 'ko' && st.mode !== 'touche') {
        startCT(inp.ct);
      }
      const p = heroPos();
      st.x = p.x; st.z = p.z; st.sol = p.y;
      const f = ctx.PS.face;
      if ((!lastFace || Math.abs(f.x - lastFace.x) > 0.001 || Math.abs(f.z - lastFace.z) > 0.001) && f.lengthSq() > 0.01) {
        st.yaw = Math.atan2(f.x, f.z);
      }
      step(dt, inp);
      if (st.mode === 'esquive' && st.t < CFG.dodgeInv && P) P.inv = true;
      p.x = st.x; p.z = st.z;
      ctx.H.yaw = st.yaw;
      ctx.PS.face.set(Math.sin(st.yaw), 0, Math.cos(st.yaw));
      lastFace = ctx.PS.face.clone();
      synced = true;
    };

    return {
      ms, L, controle,
      anim(dt, inp = {}) { if (!synced) controle(dt, inp); },
      executer() { return false; },
      get enExec() { return false; },
      poser(dt, yOff, visible) {
        if (!synced) playClip(CLIPS.idle, { loop: true, fade: 0.15 });
        synced = false;
        const p = heroPos();
        L.root.position.set(p.x, p.y + yOff, p.z);
        L.root.rotation.order = 'YXZ';
        L.root.rotation.set(0, st.yaw, 0);
        L.root.visible = visible;
        mon.update(dt);
        applyVisuals(dt);
        L.root.updateMatrixWorld(true);
        ctx.HERO.dashCharges = st.charges;
      },
      enVol(v) { st.enVol = !!v; },
      enSaut(v, vy = 0) { st.saut = !!v; st.sautVy = vy; },
      clip(name) {
        if (/dead|fall|down01_start/.test(name)) forcer('ko');
        else if (/down01_end|rise/.test(name)) { if (st.mode === 'ko' || st.mode === 'pose') forcer('libre'); }
        else if (/hit|damage/.test(name)) forcer('touche', 0.35);
        else if (/glad|win|buff|roar|victory/.test(name)) {
          st.mode = 'pose'; st.t = 0; st.poseDur = 1.4;
          playClip(CLIPS.fightB, { loop: false, fade: 0.08, speed: 1.4, force: true });
          playCry(0.4, 1.0);
        } else if (/idle|wait|battle/.test(name) && (st.mode === 'ko' || st.mode === 'pose')) forcer('libre');
      },
      etatNet() {
        return currentAction
          ? { anim: currentAction.getClip().name, at: currentAction.time, ts: currentAction.timeScale, lp: true }
          : { anim: CLIPS.idle, at: 0, ts: 1, lp: true };
      },
      medaille() { return { k: 0, pret: false, etat: 'normal', texte: '' }; },
      get menace() { return st.mode === 'charge' || (st.mode === 'coup' && !!st.coup?.strong); },
      phaseCoup() {
        if (st.mode === 'charge') return { t: 0, wind: Math.max(0, CFG.heavyChargeMax - st.charge) + 0.1 };
        if (st.mode === 'coup' && st.coup) return { t: st.t, wind: st.coup.wind };
        return null;
      },
      orienter(yaw) { st.yaw = st.cap0 = yaw; lastFace = null; },
      reinit() {
        arreter();
        st.charges = CFG.dodgeCharges; st.rech = 0; st.paradeT = 0;
        st.combo = 0; st.comboT = 9; st.glowAmt = 0;
        st.bodyPitch = st.bodyTwist = st.bodyHop = 0;
      },
      rendreEsquive() {
        if (st.charges >= CFG.dodgeCharges) return false;
        st.charges++; return true;
      },
      viderFx() {
        st.glowAmt = 0; mon.setEmissive(0, 0); vfx.clear();
      },
      kit() {
        return {
          id: 'bulbizarre', charges: st.charges, mode: st.mode,
          charge: st.mode === 'charge' ? st.charge : -1,
          coup: st.coup?.nom || '',
          ct: (ctx.BUILD?.ct || []).map((e) => e?.id || ''),
        };
      },
      get gigaton() { return false; },
      get action() { return st.mode === 'garde' ? 'garde' : st.mode === 'charge' ? 'charge' : st.coup?.nom || st.nom || ''; },
      get charge() { return st.mode === 'charge' ? st.charge : -1; },
      get armure() { return false; },
      reductionArmure: 1,
    };
  };
})();
