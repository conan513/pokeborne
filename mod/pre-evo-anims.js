/* global window, performance */
/**
 * Pokeborne — Per-Species Procedural Idle & Locomotion Animator
 * Gives every static pre-evolution / evolution GLB its own custom,
 * personality-matched idle animation (shared between the 3D character select
 * preview and live in-game hero rendering!).
 *
 * Strictly lives in mod/ — zero edits to public/.
 */
import { Wr as Quaternion, ro as Vector3 } from './assets/three.core-Dp-eO7LC.js';

(function () {
  'use strict';

  const _qTmp = new Quaternion();
  const _qParentInv = new Quaternion();
  const _qCharWorld = new Quaternion();
  const _axisWorld = new Vector3();
  const _axisLocal = new Vector3();
  const AX_X = new Vector3(1, 0, 0);
  const AX_Y = new Vector3(0, 1, 0);
  const AX_Z = new Vector3(0, 0, 1);

  // Map model base name or hero id -> species slug
  const ALIAS = {
    bulbizarre: 'bulbasaur',
    brasegali: 'torchic',
    forgelina: 'tinkatink',
    lucario: 'riolu',
    amphinobi: 'froakie',
    sarmurai: 'wimpod',
    cizayox: 'scyther',
  };

  function collectBones(scene) {
    const map = {};
    const list = [];
    scene.traverse((o) => {
      if (!o?.name) return;
      const clean = o.name.replace(/\./g, '');
      const entry = { o, name: o.name, low: o.name.toLowerCase(), rest: o.quaternion.clone(), restPos: o.position.clone() };
      map[o.name] = entry;
      map[entry.low] = entry;
      map[clean] = entry;
      map[clean.toLowerCase()] = entry;
      list.push(entry);
    });
    return { map, list };
  }

  function findBones(list, regex) {
    return list.filter((b) => regex.test(b.name));
  }

  function applyRot(entry, axis, angle) {
    if (!entry?.o?.parent || Math.abs(angle) < 1e-4) return;
    entry.o.parent.updateWorldMatrix(true, false);
    entry.o.parent.getWorldQuaternion(_qParentInv).invert();
    _axisWorld.copy(axis).applyQuaternion(_qCharWorld);
    _axisLocal.copy(_axisWorld).applyQuaternion(_qParentInv).normalize();
    _qTmp.setFromAxisAngle(_axisLocal, angle);
    entry.o.quaternion.premultiply(_qTmp);
  }

  function applyRotMany(arr, axis, angle) {
    for (let i = 0; i < arr.length; i++) applyRot(arr[i], axis, angle);
  }

  function resetAll(entries) {
    for (let i = 0; i < entries.length; i++) {
      entries[i].o.quaternion.copy(entries[i].rest);
    }
  }

  const TINKATUFF_HIDE_LODS = new Set([
    'Object_10', 'Object_11', 'Object_13', 'Object_14',
    'Object_19', 'Object_20', 'Object_22', 'Object_23',
    'Object_27', 'Object_31', 'Object_33',
  ]);

  // Build species-specific idle + walk/attack animator
  function createAnimator(rawSlug, scene) {
    const slug = ALIAS[rawSlug] || rawSlug;
    // Strip duplicate LOD1/LOD2 meshes on Tinkatuff so only crisp LOD0 renders!
    if (slug === 'tinkatuff') {
      scene.traverse((o) => {
        if (o?.isMesh && TINKATUFF_HIDE_LODS.has(o.name)) {
          o.visible = false;
        }
      });
    }
    const { map, list } = collectBones(scene);
    const get = (n) => map[n] || map[n.toLowerCase()] || map[n.replace(/\./g, '').toLowerCase()] || null;
    const many = (re) => findBones(list, re);

    // Track only the bones we actually touch (fast zero-overhead reset!)
    const baseY = scene.position.y;
    const touchedSet = new Set();
    const reg = (b) => { if (b) touchedSet.add(b); return b; };
    const regMany = (arr) => { for (const b of arr) touchedSet.add(b); return arr; };

    // Shared bone lookups (handles standard, ValveBiped & Tinkatuff naming)
    const b = {
      hips: reg(get('Hips') || get('hips_88') || get('Hips_066') || get('ValveBiped.Bip01_Pelvis_256')),
      waist: reg(get('Waist') || get('waist_96') || get('Waist_067') || get('bip_waist_258')),
      spine1: reg(get('Spine1') || get('Spine') || get('spine_01_72') || get('Spine_046') || get('ValveBiped.Bip01_Spine_249')),
      spine2: reg(get('Spine2') || get('spine_02_71')),
      neck: reg(get('Neck') || get('Neck1')),
      head: reg(get('Head') || get('head_42') || get('Head_030') || get('ValveBiped.Bip01_Head_225')),
      jaw: reg(get('Jaw') || get('RootJaw') || get('RootJaw_04') || get('bip_jaw_220') || get('lower_jaw_01_8')),
      lEar: reg(get('LEar')),
      rEar: reg(get('REar')),
      lArm: regMany(many(/^(LArm|ValveBiped\.?Bip01_L_Upperarm|left_arm_01)/i)),
      rArm: regMany(many(/^(RArm|ValveBiped\.?Bip01_R_Upperarm|right_arm_01)/i)),
      lFore: regMany(many(/^(LForeArm|ValveBiped\.?Bip01_L_Forearm|left_arm_02)/i)),
      rFore: regMany(many(/^(RForeArm|ValveBiped\.?Bip01_R_Forearm|right_arm_02)/i)),
      lLeg: regMany(many(/^(LThigh|LThigh[ABC]|ValveBiped\.?Bip01_L_Thigh|left_leg_01)/i)),
      rLeg: regMany(many(/^(RThigh|RThigh[ABC]|ValveBiped\.?Bip01_R_Thigh|right_leg_01)/i)),
      lKnee: regMany(many(/^(LLeg|LLeg[ABC]|ValveBiped\.?Bip01_L_Calf|left_leg_02)/i)),
      rKnee: regMany(many(/^(RLeg|RLeg[ABC]|ValveBiped\.?Bip01_R_Calf|right_leg_02)/i)),
      tails: regMany(many(/^(Tail\d|LTail|RTail)/i)),
      feelers: regMany(many(/feeler/i)),
      skirts: regMany(many(/skirt/i)),
      lFingers: regMany(many(/^left_(thumb|index|middle)_0[12]_/i)),
      rFingers: regMany(many(/^right_(thumb|index|middle)_0[12]_/i)),
      // Torchic-specific ruff tufts, 3-feather flame crest & ankles (no LArm/RArm bones in torchic.glb!)
      lRuff: regMany(many(/^LFeeler[ABC]$/i)),
      rRuff: regMany(many(/^RFeeler[ABC]$/i)),
      cRuff: regMany(many(/^FeelerA?$/i)),
      crestMid: regMany(many(/^Hair[12]$/i)),
      crestL: regMany(many(/^LHair[12]$/i)),
      crestR: regMany(many(/^RHair[12]$/i)),
      lFoot: reg(get('LFoot')),
      rFoot: reg(get('RFoot')),
      weapon: reg(
        slug === 'tinkatink' ? get('bip_feeler_c_257') :
        slug === 'tinkatuff' ? get('feeler_a_01_95') :
        null
      ),
    };

    // Bring Tinkatink's rattle-hammer into her LEFT hand (matches official artwork!)
    // waist local: +X = up, -Y = left (+X char), +Z = forward
    if (slug === 'tinkatink' && b.weapon) {
      b.weapon.o.position.set(0.032, -0.128, 0.035);
      b.weapon.restPos.copy(b.weapon.o.position);
    } else if (slug === 'tinkatuff' && b.weapon) {
      // Handle butt at her RIGHT fist side (+Y waist, +Z slightly in front) so shaft locks right inside BOTH spaced fists!
      b.weapon.o.position.set(0.06, 0.30, 0.19);
      b.weapon.restPos.copy(b.weapon.o.position);
    }

    function curlHand(arr, angle) {
      for (let i = 0; i < arr.length; i++) {
        arr[i].o.quaternion.copy(arr[i].rest);
        _qTmp.setFromAxisAngle(AX_Y, angle);
        arr[i].o.quaternion.multiply(_qTmp);
      }
    }

    const touched = [...touchedSet];
    let walkPhase = 0;

    // Helper: swing Tinkatink / Tinkatuff weapon bone directly (never lost in feeler sway!)
    function swingWeapon(pitchA, rollA, yawA = 0) {
      if (!b.weapon) return;
      b.weapon.o.quaternion.copy(b.weapon.rest);
      if (Math.abs(pitchA) > 1e-4) applyRot(b.weapon, AX_X, pitchA);
      if (Math.abs(rollA) > 1e-4) applyRot(b.weapon, AX_Z, rollA);
      if (Math.abs(yawA) > 1e-4) applyRot(b.weapon, AX_Y, yawA);
    }

    // Scratch math objects for zero-GC analytical 2-bone arm IK
    const _ikS = new Vector3();
    const _ikE = new Vector3();
    const _ikH = new Vector3();
    const _ikST = new Vector3();
    const _ikDir = new Vector3();
    const _ikPole = new Vector3();
    const _ikBend = new Vector3();
    const _ikEdes = new Vector3();
    const _ikCur = new Vector3();
    const _ikDes = new Vector3();
    const _ikQ1 = new Quaternion();
    const _ikQ2 = new Quaternion();
    const _ikQp = new Quaternion();
    const _ikRGrip = new Vector3();
    const _ikLGrip = new Vector3();
    const _ikMid = new Vector3();
    const _ikOff = new Vector3();
    const _ikShL = new Vector3();
    const _ikShR = new Vector3();
    const _ikShMid = new Vector3();
    const _ikTo = new Vector3();
    const _ikPull = new Vector3();
    const _ikPoleR = new Vector3(-0.65, -0.7, -0.35);
    const _ikPoleL = new Vector3(0.65, -0.7, -0.35);
    const _ikFallbackUp = new Vector3(0, -1, 0);

    // Grip anchor points in feeler_a_01_95 local space (verified from tinkatuff.glb mesh vertices!)
    // Shaft runs along local +X: butt ≈ -0.15, collar ≈ +0.38, head center ≈ +0.91
    const TK_R_GRIP_LOCAL = new Vector3(-0.02, 0.0, -0.01);
    const TK_L_GRIP_LOCAL = new Vector3(0.14, 0.0, -0.01);
    const TK_MID_GRIP_LOCAL = new Vector3(0.06, 0.0, -0.01);

    // Exact 2-bone analytical IK solver (world-space, immune to T-pose Euler order quirks)
    function solveArmIK(upperEntry, foreEntry, handEntry, targetWorld, poleDirChar) {
      if (!upperEntry?.o || !foreEntry?.o || !handEntry?.o) return;
      const u = upperEntry.o;
      const f = foreEntry.o;
      const h = handEntry.o;

      u.parent.updateWorldMatrix(true, true);
      u.getWorldPosition(_ikS);
      f.getWorldPosition(_ikE);
      h.getWorldPosition(_ikH);

      const L1 = _ikS.distanceTo(_ikE);
      const L2 = _ikE.distanceTo(_ikH);
      if (L1 < 1e-5 || L2 < 1e-5) return;

      _ikST.subVectors(targetWorld, _ikS);
      const rawDist = _ikST.length();
      if (rawDist < 1e-5) return;
      const minD = Math.abs(L1 - L2) + 1e-4;
      const maxD = (L1 + L2) * 0.995;
      const d = Math.max(minD, Math.min(maxD, rawDist));

      _ikDir.copy(_ikST).divideScalar(rawDist);

      // Compute elbow bend direction perpendicular to shoulder->target using character-space pole vector
      _ikPole.copy(poleDirChar).applyQuaternion(_qCharWorld);
      const dot = _ikPole.dot(_ikDir);
      _ikBend.copy(_ikPole).addScaledVector(_ikDir, -dot);
      if (_ikBend.lengthSq() < 1e-6) _ikBend.copy(_ikFallbackUp).applyQuaternion(_qCharWorld);
      _ikBend.normalize();

      const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
      const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
      _ikEdes.copy(_ikS).addScaledVector(_ikDir, cosA * L1).addScaledVector(_ikBend, sinA * L1);

      // Step 1: Rotate upper arm so (E - S) points at (E_des - S)
      _ikCur.subVectors(_ikE, _ikS).normalize();
      _ikDes.subVectors(_ikEdes, _ikS).normalize();
      _ikQ1.setFromUnitVectors(_ikCur, _ikDes);
      u.getWorldQuaternion(_ikQ2);
      _ikQ2.premultiply(_ikQ1);
      u.parent.getWorldQuaternion(_ikQp).invert();
      u.quaternion.copy(_ikQp).multiply(_ikQ2);
      u.updateWorldMatrix(true, true);

      // Step 2: Rotate forearm so (H - E) points at (targetWorld - E)
      f.getWorldPosition(_ikE);
      h.getWorldPosition(_ikH);
      _ikCur.subVectors(_ikH, _ikE).normalize();
      _ikDes.subVectors(targetWorld, _ikE);
      if (_ikDes.lengthSq() > 1e-8) {
        _ikDes.normalize();
        _ikQ1.setFromUnitVectors(_ikCur, _ikDes);
        f.getWorldQuaternion(_ikQ2);
        _ikQ2.premultiply(_ikQ1);
        f.parent.getWorldQuaternion(_ikQp).invert();
        f.quaternion.copy(_ikQp).multiply(_ikQ2);
        f.updateWorldMatrix(true, true);
      }
    }

    // Place Tinkatuff's hammer by its TWO-HAND GRIP CENTER (waist-local), clamp reach,
    // lock BOTH hands rigidly onto the shaft with 2-bone IK, and curl fingers into fists!
    function lockTinkatuffTwoHands(midX, midY, midZ, pitchA, rollA, yawA) {
      if (!b.weapon || !b.lArm[0] || !b.rArm[0] || !b.lFore[0] || !b.rFore[0]) return;
      const w = b.weapon.o;
      const lHand = get('left_hand_43');
      const rHand = get('right_hand_57');
      if (!lHand || !rHand) return;

      // 1. Set weapon rotation first
      swingWeapon(pitchA, rollA, yawA);

      // 2. Compute exact pivot position so TK_MID_GRIP_LOCAL sits at (midX, midY, midZ) in waist local space
      _ikOff.copy(TK_MID_GRIP_LOCAL).applyQuaternion(w.quaternion);
      w.position.set(midX - _ikOff.x, midY - _ikOff.y, midZ - _ikOff.z);
      scene.updateMatrixWorld(true);

      // 3. Measure live world shoulder positions & clamp hammer if either grip exceeds arm reach
      const uL = b.lArm[0].o;
      const uR = b.rArm[0].o;
      const fL = b.lFore[0].o;
      uL.getWorldPosition(_ikShL);
      uR.getWorldPosition(_ikShR);
      fL.getWorldPosition(_ikE);
      lHand.o.getWorldPosition(_ikH);
      const maxReach = (_ikShL.distanceTo(_ikE) + _ikE.distanceTo(_ikH)) * 0.96;

      w.localToWorld(_ikRGrip.copy(TK_R_GRIP_LOCAL));
      w.localToWorld(_ikLGrip.copy(TK_L_GRIP_LOCAL));

      // Gentle reach pull toward shoulder midpoint if hammer swung past full arm stretch
      const dR = _ikShR.distanceTo(_ikRGrip);
      const dL = _ikShL.distanceTo(_ikLGrip);
      const worst = Math.max(dR, dL);
      if (worst > maxReach && worst > 1e-5) {
        _ikShMid.copy(_ikShL).add(_ikShR).multiplyScalar(0.5);
        _ikMid.copy(_ikRGrip).add(_ikLGrip).multiplyScalar(0.5);
        _ikTo.subVectors(_ikShMid, _ikMid);
        const toLen = _ikTo.length();
        const pull = Math.min(0.85, (worst - maxReach) / Math.max(1e-5, toLen));
        if (pull > 0) {
          // NOTE: use separate _ikPull vector (never alias _ikTo with copy(_ikMid) before addScaledVector!)
          _ikPull.copy(_ikMid).addScaledVector(_ikTo, pull);
          w.parent.worldToLocal(_ikPull);
          _ikOff.copy(TK_MID_GRIP_LOCAL).applyQuaternion(w.quaternion);
          w.position.set(_ikPull.x - _ikOff.x, _ikPull.y - _ikOff.y, _ikPull.z - _ikOff.z);
          scene.updateMatrixWorld(true);
          w.localToWorld(_ikRGrip.copy(TK_R_GRIP_LOCAL));
          w.localToWorld(_ikLGrip.copy(TK_L_GRIP_LOCAL));
        }
      }

      // 4. Solve exact 2-bone IK for BOTH arms — zero gap between fists and hammer shaft!
      solveArmIK(b.rArm[0], b.rFore[0], rHand, _ikRGrip, _ikPoleR);
      solveArmIK(b.lArm[0], b.lFore[0], lHand, _ikLGrip, _ikPoleL);

      // 5. Keep all fingers curled tightly around the shaft!
      curlHand(b.lFingers, 1.15);
      curlHand(b.rFingers, -1.15);
    }

    const CRY_DUR = {
      torchic: 0.95,
      combusken: 1.05,
      riolu: 1.05,
      tinkatink: 1.0,
      tinkatuff: 1.15,
      froakie: 0.95,
      frogadier: 1.0,
      wimpod: 0.90,
      scyther: 1.10,
      ivysaur: 1.05,
      venusaur: 1.25,
    };

    // Individual personality-matched battle cry / selection roar animations!
    function poseCryMotion(u) {
      const dur = CRY_DUR[slug] || 1.0;
      const env = Math.sin(u * Math.PI); // smooth 0 -> 1 -> 0
      const build = u < 0.25 ? Math.sin((u / 0.25) * Math.PI * 0.5) : 1;
      const roar = u >= 0.20 && u < 0.78 ? Math.sin(((u - 0.20) / 0.58) * Math.PI) : 0;
      const vib = Math.sin(u * Math.PI * 10);
      let hop = 0, pitch = 0, yaw = 0, roll = 0;

      switch (slug) {
        case 'torchic': {
          // Grounded battle chirp! Feet stay planted — crouch anticipation -> proud chest puff & wide beak!
          const crouch = u < 0.20 ? Math.sin((u / 0.20) * Math.PI) : 0;
          hop = 0;
          pitch = 0.20 * crouch - 0.24 * roar;
          roll = Math.sin(u * Math.PI * 4) * 0.06 * roar;
          applyRot(b.spine1, AX_X, 0.24 * crouch - 0.22 * roar);
          applyRot(b.spine2, AX_X, -0.14 * roar);
          applyRot(b.head, AX_X, -0.10 * crouch - 0.34 * roar);
          applyRot(b.jaw, AX_X, 0.62 * (0.35 + 0.65 * Math.abs(vib)) * roar);
          applyRotMany(b.lLeg, AX_X, -0.22 * crouch);
          applyRotMany(b.rLeg, AX_X, -0.22 * crouch);
          applyRotMany(b.lRuff, AX_Z, -(0.48 + 0.22 * Math.abs(vib)) * roar);
          applyRotMany(b.rRuff, AX_Z, (0.48 + 0.22 * Math.abs(vib)) * roar);
          applyRotMany(b.cRuff, AX_X, -0.25 * roar);
          applyRotMany(b.crestMid, AX_X, -0.36 * roar + vib * 0.12 * env);
          applyRotMany(b.crestL, AX_Z, -0.32 * roar);
          applyRotMany(b.crestR, AX_Z, 0.32 * roar);
          for (let i = 0; i < b.tails.length; i++) {
            applyRot(b.tails[i], AX_X, -0.30 * roar + vib * 0.26 * env);
          }
          break;
        }
        case 'combusken': {
          // Fiery boxer shout! Throws head back, pumps fists & knee!
          hop = Math.sin(u * Math.PI) * 0.22;
          pitch = -0.24 * roar;
          applyRot(b.spine1, AX_X, -0.26 * roar);
          applyRot(b.head, AX_X, -0.22 * roar);
          applyRot(b.jaw, AX_X, 0.48 * roar);
          applyRotMany(b.rArm, AX_X, -1.35 * roar);
          applyRotMany(b.lArm, AX_X, -1.05 * roar);
          applyRotMany(b.lLeg, AX_X, -0.55 * roar);
          applyRotMany(b.lKnee, AX_X, 0.65 * roar);
          break;
        }
        case 'riolu': {
          // Focused aura roar! Brief power crouch -> chest-out martial flare!
          const crouch = u < 0.28 ? Math.sin((u / 0.28) * Math.PI) : 0;
          hop = Math.max(0, 0.16 * roar - 0.08 * crouch);
          pitch = 0.24 * crouch - 0.26 * roar;
          applyRot(b.spine1, AX_X, 0.28 * crouch - 0.28 * roar);
          applyRot(b.head, AX_X, -0.22 * roar);
          applyRot(b.jaw, AX_X, 0.36 * roar);
          applyRotMany(b.lArm, AX_Z, -0.68 * roar);
          applyRotMany(b.rArm, AX_Z, 0.68 * roar);
          applyRotMany(b.lArm, AX_X, -0.45 * roar);
          applyRotMany(b.rArm, AX_X, -0.45 * roar);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, Math.sin(u * 18 + i) * 0.16 * roar);
          applyRot(b.lEar, AX_Z, 0.22 * roar);
          applyRot(b.rEar, AX_Z, -0.22 * roar);
          break;
        }
        case 'tinkatink': {
          // Proud rattle-shake hop! Raises hammer high & shakes left-right!
          hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.20 * env;
          pitch = -0.18 * roar;
          applyRot(b.spine1, AX_X, -0.18 * roar);
          applyRot(b.head, AX_X, -0.24 * roar);
          applyRot(b.head, AX_Z, vib * 0.12 * env);
          applyRot(b.jaw, AX_X, 0.44 * roar);
          applyRotMany(b.lArm, AX_Z, 0.55 * env);
          applyRotMany(b.lArm, AX_X, -1.15 * roar);
          applyRotMany(b.rArm, AX_Z, 0.58 - 0.35 * roar);
          swingWeapon(-0.95 * roar, -0.35 + vib * 0.26 * env, -0.12);
          break;
        }
        case 'tinkatuff': {
          // Fierce two-handed hammer-hoist roar! BOTH hands locked via 2-bone IK!
          hop = Math.sin(u * Math.PI) * 0.22;
          pitch = -0.24 * roar;
          applyRot(b.spine1, AX_X, -0.26 * roar);
          applyRot(b.head, AX_X, -0.22 * roar);
          applyRot(b.jaw, AX_X, 0.48 * roar);
          for (let i = 0; i < b.skirts.length; i++) applyRot(b.skirts[i], AX_Z, Math.sin(u * 14 + i) * 0.14 * env);
          lockTinkatuffTwoHands(
            0.055 + 0.085 * roar,
            0.0,
            0.115 - 0.03 * roar,
            0.16 - 0.85 * roar,
            -1.26 + 0.22 * roar + vib * 0.08 * roar,
            0.08
          );
          break;
        }
        case 'froakie': {
          // Springy ninja croak hop! Puffed stance + scarf ripple!
          hop = Math.sin(u * Math.PI) * 0.32;
          pitch = -0.20 * roar;
          applyRot(b.spine1, AX_X, -0.22 * roar);
          applyRot(b.head, AX_X, -0.22 * roar);
          applyRot(b.jaw, AX_X, 0.42 * roar);
          applyRotMany(b.lArm, AX_Z, -0.55 * roar);
          applyRotMany(b.rArm, AX_Z, 0.55 * roar);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, Math.sin(u * 16 + i * 0.6) * 0.18 * env);
          break;
        }
        case 'frogadier': {
          // Sharp shinobi battle pose! Low whip twist + flaring bubble scarf!
          hop = Math.sin(u * Math.PI) * 0.26;
          yaw = Math.sin(u * Math.PI * 2) * 0.28;
          pitch = 0.14 * build - 0.22 * roar;
          applyRot(b.spine1, AX_X, -0.18 * roar);
          applyRot(b.head, AX_X, -0.18 * roar);
          applyRotMany(b.lArm, AX_X, -0.75 * roar);
          applyRotMany(b.rArm, AX_X, 0.55 * roar);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, Math.sin(u * 16 + i * 0.5) * 0.22 * env);
          break;
        }
        case 'wimpod': {
          // Startled brave bug hiss! Skittish hop + wild antennae & tail flare!
          hop = Math.abs(Math.sin(u * Math.PI * 2)) * 0.16 * env;
          roll = vib * 0.08 * env;
          applyRot(b.spine1, AX_X, -0.22 * roar);
          applyRot(b.head, AX_X, -0.18 * roar);
          for (let i = 0; i < b.lLeg.length; i++) applyRot(b.lLeg[i], AX_X, Math.sin(u * 26 + i) * 0.18 * env);
          for (let i = 0; i < b.rLeg.length; i++) applyRot(b.rLeg[i], AX_X, -Math.sin(u * 26 + i) * 0.18 * env);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, (i % 2 ? -1 : 1) * 0.28 * roar);
          for (let i = 0; i < b.tails.length; i++) applyRot(b.tails[i], AX_X, 0.22 * roar + vib * 0.12 * env);
          break;
        }
        case 'scyther': {
          // Fierce mantis screech! Scythes flared wide, wings buzzing furiously!
          const buzz = Math.sin(u * Math.PI * 28) * 0.16 * env;
          hop = Math.sin(u * Math.PI) * 0.20;
          pitch = -0.26 * roar;
          applyRot(b.spine1, AX_X, -0.24 * roar);
          applyRot(b.head, AX_X, -0.28 * roar);
          applyRot(b.jaw, AX_X, 0.50 * roar);
          applyRotMany(b.lArm, AX_Z, -0.78 * roar);
          applyRotMany(b.rArm, AX_Z, 0.78 * roar);
          applyRotMany(b.lArm, AX_X, -0.95 * roar);
          applyRotMany(b.rArm, AX_X, -0.95 * roar);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, (i % 2 ? -1 : 1) * (0.28 * roar + buzz));
          break;
        }
        case 'ivysaur': {
          // Sturdy quadruped bark! Rears chest, bulb leaves flare, jaw wide!
          hop = Math.sin(u * Math.PI) * 0.12;
          pitch = -0.22 * roar;
          applyRot(b.spine2, AX_X, -0.18 * roar);
          applyRot(b.head, AX_X, -0.26 * roar);
          applyRot(b.jaw, AX_X, 0.50 * roar);
          applyRot(b.lEar, AX_Z, 0.18 * roar);
          applyRot(b.rEar, AX_Z, -0.18 * roar);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, Math.sin(u * 14 + i) * 0.18 * roar);
          break;
        }
        case 'venusaur': {
          // Earth-shaking titan roar! Deep inhale -> massive chest heave & palm shake!
          const crouch = u < 0.26 ? Math.sin((u / 0.26) * Math.PI) : 0;
          hop = Math.max(0, 0.10 * roar);
          pitch = 0.14 * crouch - 0.22 * roar;
          applyRot(b.spine2, AX_X, 0.14 * crouch - 0.22 * roar);
          applyRot(b.head, AX_X, -0.30 * roar);
          applyRot(b.jaw, AX_X, 0.58 * roar);
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, vib * 0.16 * roar);
          break;
        }
        default: {
          hop = Math.sin(u * Math.PI) * 0.15;
          pitch = -0.18 * roar;
          applyRot(b.jaw, AX_X, 0.4 * roar);
          break;
        }
      }
      return { bob: hop, hop, pitch, yaw, roll, dur };
    }

    // Active choreographed attack animation state (driven by stage-moves.js)
    function poseAttackMotion(atk, nowSec) {
      if (!atk) return { bob: 0, pitch: 0, yaw: 0, roll: 0, hop: 0 };
      const u = Math.min(1, atk.t / Math.max(0.08, atk.dur));
      const step = atk.comboStep ?? 0; // 0 = Opener, 1 = Reverse/Cross, 2 = Finisher!
      // Smooth windup (0..0.24), snappy strike (0.24..0.62), follow-through & recover (0.62..1)
      const wind = u < 0.24 ? Math.sin((u / 0.24) * Math.PI * 0.5) : 0;
      const strike = u >= 0.24 && u < 0.64 ? Math.sin(((u - 0.24) / 0.40) * Math.PI) : 0;
      const easeOut = 1 - Math.pow(1 - u, 3);
      const pulse = Math.sin(u * Math.PI);
      let bob = 0, pitch = 0, yaw = 0, roll = 0, hop = 0;

      // Dedicated TWO-HANDED IK-LOCKED hammer choreography for Tinkatuff!
      if (slug === 'tinkatuff' && b.weapon) {
        let mX = 0.055, mY = 0.0, mZ = 0.115;
        let wP = 0.16, wR = -1.24, wY = 0.08;

        if (atk.style === 'spin') {
          // Brutal Swing: HUGE 360° two-handed horizontal hammer tornado!
          yaw = -easeOut * Math.PI * 2.0;
          pitch = 0.14 * pulse;
          hop = Math.sin(u * Math.PI) * 0.46;
          applyRot(b.spine1, AX_X, 0.16 * pulse);
          mX = 0.075; mY = 0.0; mZ = 0.135;
          wP = 0.12; wR = -1.48; wY = 0.0;
        } else if (atk.style === 'dash') {
          // Skitter Smack: forward two-handed hammer battering-ram charge!
          pitch = -0.18 * wind + 0.42 * strike;
          hop = 0.22 * strike;
          applyRot(b.spine1, AX_X, 0.34 * strike);
          mX = 0.065; mY = 0.0; mZ = 0.14 + 0.03 * strike;
          wP = 0.42 * strike; wR = -1.22; wY = 0.20;
        } else if (atk.isLight && step === 0) {
          // Light Hit 1: Two-handed right-to-left sweeping hammer cleave!
          yaw = -0.55 * wind + 0.80 * easeOut * (1 - Math.max(0, u - 0.72) / 0.28);
          pitch = 0.10 * strike;
          hop = 0.14 * strike;
          applyRot(b.spine1, AX_Y, 0.35 * strike);
          mX = 0.06; mY = 0.03 * wind - 0.04 * strike; mZ = 0.125;
          wP = 0.16 + 0.22 * strike; wR = -1.24 + 0.42 * wind - 0.32 * strike; wY = 0.25 * strike;
        } else if (atk.isLight && step === 1) {
          // Light Hit 2: Two-handed rising left-to-right reverse uppercut swing!
          yaw = 0.60 * wind - 0.88 * easeOut * (1 - Math.max(0, u - 0.72) / 0.28);
          pitch = 0.10 * wind - 0.22 * strike;
          hop = 0.26 * strike;
          applyRot(b.spine1, AX_Y, -0.38 * strike);
          mX = 0.055 + 0.05 * strike; mY = -0.03 * wind + 0.03 * strike; mZ = 0.12;
          wP = -0.15 - 0.62 * strike; wR = -1.08 + 0.45 * strike; wY = -0.25 * strike;
        } else if (atk.isLight && step === 2) {
          // Light Hit 3: Full 360° two-handed horizontal whirl!
          yaw = -easeOut * Math.PI * 2.0;
          pitch = 0.14 * pulse;
          hop = Math.sin(u * Math.PI) * 0.34;
          applyRot(b.spine1, AX_X, 0.18 * pulse);
          mX = 0.070; mY = 0.0; mZ = 0.13;
          wP = 0.14; wR = -1.46; wY = 0.0;
        } else if (atk.isLight && step === 3) {
          // Light Hit 4: Two-handed golf-drive uppercut launcher!
          hop = Math.sin(u * Math.PI) * 0.48;
          pitch = 0.24 * wind - 0.34 * strike;
          applyRot(b.spine1, AX_X, 0.24 * wind - 0.32 * strike);
          applyRot(b.jaw, AX_X, 0.32 * strike);
          mX = 0.035 + 0.11 * strike; mY = 0.0; mZ = 0.13 - 0.02 * strike;
          wP = 0.55 * wind - 0.95 * strike; wR = -1.10; wY = 0.0;
        } else {
          // Light Hit 5 FINISHER & Play Rough / Overhead Slam: BIG two-handed overhead smash!
          hop = 0.34 * wind + Math.max(0, 0.20 * strike);
          pitch = -0.36 * wind + 0.50 * strike;
          const lift = -1.55 * wind + 0.62 * strike;
          applyRot(b.spine1, AX_X, -0.28 * wind + 0.44 * strike);
          applyRot(b.jaw, AX_X, 0.42 * strike);
          mX = 0.08 + 0.085 * wind - 0.040 * strike;
          mY = 0.0;
          mZ = 0.075 + 0.055 * strike;
          wP = 0.15 + lift * 0.80; wR = -1.16 + 0.24 * wind; wY = 0.05;
        }
        for (let i = 0; i < b.skirts.length; i++) {
          applyRot(b.skirts[i], AX_Z, Math.sin(u * Math.PI * 2 + i) * 0.14);
        }
        lockTinkatuffTwoHands(mX, mY, mZ, wP, wR, wY);
        return { bob, pitch, yaw, roll, hop };
      }

      // Tinkatink wields & swings her rattle-hammer visibly on attacks!
      if (b.weapon) {
        if (atk.style === 'spin') {
          swingWeapon(0.65 * pulse, -0.45 * pulse, -easeOut * Math.PI * 2.0);
        } else if (atk.style === 'chop' || atk.style === 'slash' || atk.style === 'xscissor') {
          swingWeapon(-1.35 * wind + 1.45 * strike, (step === 1 ? 0.55 : -0.35) * strike, 0.25 * strike);
        } else if (atk.style === 'cast' || atk.style === 'buff') {
          swingWeapon(-0.85 * wind + 0.55 * strike, -0.25 * pulse, Math.sin(u * Math.PI * 2) * 0.4);
        } else {
          swingWeapon(-0.95 * wind + 1.15 * strike, 0.2 * strike, 0);
        }
      }

      // Dedicated PER-SPECIES 5-hit Light Attack choreography (every Pokémon feels unique!)
      if (atk.isLight) {
        if (slug === 'torchic') {
          // Torchic has NO arms — animate real legs, feet, beak, head, tail, 3-feather crest & neck ruff tufts!
          const flutter = Math.sin(u * Math.PI * 10);
          if (step === 0) {
            // 1: Right-talon snap scratch + torso lean + ruff flare
            hop = 0.16 * strike; pitch = -0.16 * wind + 0.22 * strike; yaw = -0.28 * wind + 0.38 * strike; roll = -0.12 * strike;
            applyRotMany(b.rLeg, AX_X, 0.25 * wind - 1.35 * strike);
            applyRotMany(b.rKnee, AX_X, 0.35 * wind + 0.18 * strike);
            applyRot(b.rFoot, AX_X, -0.35 * strike);
            applyRotMany(b.lLeg, AX_X, 0.28 * strike);
            applyRot(b.spine1, AX_X, 0.18 * strike);
            applyRot(b.head, AX_X, 0.26 * strike);
            applyRot(b.jaw, AX_X, 0.32 * strike);
            applyRotMany(b.lRuff, AX_Z, -0.45 * strike);
            applyRotMany(b.rRuff, AX_Z, 0.32 * strike);
            applyRotMany(b.crestMid, AX_X, -0.28 * strike);
            applyRotMany(b.tails, AX_X, 0.35 * strike);
          } else if (step === 1) {
            // 2: Left-talon reverse cross scratch + snappy hop
            hop = 0.24 * strike; pitch = -0.14 * wind + 0.20 * strike; yaw = 0.34 * wind - 0.48 * strike; roll = 0.16 * strike;
            applyRotMany(b.lLeg, AX_X, 0.28 * wind - 1.45 * strike);
            applyRotMany(b.lKnee, AX_X, 0.38 * wind + 0.20 * strike);
            applyRot(b.lFoot, AX_X, -0.40 * strike);
            applyRotMany(b.rLeg, AX_X, 0.30 * strike);
            applyRot(b.spine1, AX_X, 0.20 * strike);
            applyRot(b.head, AX_X, 0.30 * strike);
            applyRot(b.jaw, AX_X, 0.38 * strike);
            applyRotMany(b.rRuff, AX_Z, 0.50 * strike);
            applyRotMany(b.lRuff, AX_Z, -0.36 * strike);
            applyRotMany(b.crestL, AX_Z, -0.28 * strike);
            applyRotMany(b.crestR, AX_Z, 0.28 * strike);
            applyRotMany(b.tails, AX_Z, -0.35 * strike);
          } else if (step === 2) {
            // 3: Frantic 360° ruff-flapping chick cyclone spin!
            yaw = easeOut * Math.PI * 2.0; hop = 0.42 * pulse; pitch = 0.22 * pulse;
            applyRotMany(b.lRuff, AX_Z, -(0.48 + 0.32 * flutter) * pulse);
            applyRotMany(b.rRuff, AX_Z, (0.48 + 0.32 * flutter) * pulse);
            applyRotMany(b.cRuff, AX_X, -0.32 * pulse);
            applyRotMany(b.lLeg, AX_X, -0.55 * pulse);
            applyRotMany(b.rLeg, AX_X, 0.45 * pulse);
            applyRotMany(b.crestMid, AX_X, -0.42 * pulse);
            applyRotMany(b.crestL, AX_Z, -0.36 * pulse);
            applyRotMany(b.crestR, AX_Z, 0.36 * pulse);
            applyRot(b.jaw, AX_X, 0.40 * pulse);
            applyRotMany(b.tails, AX_X, -0.35 * pulse);
          } else if (step === 3) {
            // 4: Rising double-talon sky launcher!
            hop = Math.sin(u * Math.PI) * 0.68; pitch = 0.16 * wind - 0.38 * strike;
            applyRotMany(b.lLeg, AX_X, -1.30 * strike);
            applyRotMany(b.rLeg, AX_X, -1.30 * strike);
            applyRotMany(b.lKnee, AX_X, 0.55 * strike);
            applyRotMany(b.rKnee, AX_X, 0.55 * strike);
            applyRot(b.spine1, AX_X, -0.26 * strike);
            applyRot(b.head, AX_X, -0.28 * strike);
            applyRot(b.jaw, AX_X, 0.48 * strike);
            applyRotMany(b.lRuff, AX_Z, -0.62 * strike);
            applyRotMany(b.rRuff, AX_Z, 0.62 * strike);
            applyRotMany(b.crestMid, AX_X, -0.45 * strike);
            applyRotMany(b.tails, AX_X, 0.42 * strike);
          } else {
            // 5 FINISHER: High fluttering leap + blazing beak-and-talon dive-slam!
            const rise = u < 0.42 ? Math.sin((u / 0.42) * Math.PI * 0.5) : 0;
            const dive = u >= 0.42 ? Math.sin(((u - 0.42) / 0.58) * Math.PI) : 0;
            hop = Math.sin(u * Math.PI) * 1.05;
            pitch = -0.50 * rise + 0.86 * dive;
            applyRot(b.spine1, AX_X, -0.26 * rise + 0.44 * dive);
            applyRot(b.head, AX_X, -0.25 * rise + 0.36 * dive);
            applyRot(b.jaw, AX_X, 0.58 * (rise * 0.4 + dive));
            applyRotMany(b.lLeg, AX_X, -0.95 * rise + 0.35 * dive);
            applyRotMany(b.rLeg, AX_X, -0.95 * rise + 0.35 * dive);
            applyRotMany(b.lRuff, AX_Z, -(0.55 + 0.35 * flutter) * pulse);
            applyRotMany(b.rRuff, AX_Z, (0.55 + 0.35 * flutter) * pulse);
            applyRotMany(b.crestMid, AX_X, -0.52 * dive - 0.25 * rise);
            applyRotMany(b.crestL, AX_Z, -0.40 * dive);
            applyRotMany(b.crestR, AX_Z, 0.40 * dive);
            applyRotMany(b.tails, AX_X, -0.45 * dive);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'combusken') {
          // Double Kick: martial-arts leg-only combo chain!
          if (step === 0) {
            pitch = -0.22 * strike; yaw = 0.28 * strike; hop = 0.18 * strike;
            applyRotMany(b.rLeg, AX_X, -1.35 * strike); applyRotMany(b.rArm, AX_X, -0.8 * strike);
          } else if (step === 1) {
            yaw = -easeOut * Math.PI * 1.1; roll = 0.26 * pulse; hop = 0.30 * pulse;
            applyRotMany(b.lLeg, AX_X, -1.50 * strike); applyRotMany(b.lArm, AX_X, 0.5 * strike);
          } else if (step === 2) {
            // 3: 360° tornado hurricane kick!
            yaw = easeOut * Math.PI * 2.0; roll = -0.32 * pulse; hop = 0.46 * pulse;
            applyRotMany(b.rLeg, AX_X, -1.40 * strike); applyRotMany(b.rLeg, AX_Z, 0.52 * strike);
          } else if (step === 3) {
            // 4: explosive rising knee/sky kick!
            hop = Math.sin(u * Math.PI) * 0.72; pitch = -0.38 * strike;
            applyRotMany(b.lLeg, AX_X, -1.65 * strike); applyRotMany(b.lKnee, AX_X, 0.7 * strike);
            applyRotMany(b.rArm, AX_X, -1.4 * strike);
          } else {
            // 5 FINISHER: flying double-foot dropkick meteor stomp!
            hop = Math.sin(u * Math.PI) * 1.05; pitch = -0.62 * strike;
            applyRotMany(b.lLeg, AX_X, -1.65 * strike); applyRotMany(b.rLeg, AX_X, -1.65 * strike);
            applyRot(b.jaw, AX_X, 0.5 * strike);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'riolu') {
          // Quick Attack: crisp shinobi-boxer aura palm & jab blitz!
          if (step === 0) {
            pitch = 0.26 * strike; yaw = -0.32 * wind + 0.48 * strike; hop = 0.12 * strike;
            applyRotMany(b.rArm, AX_X, -1.65 * strike); applyRotMany(b.lArm, AX_X, 0.5 * strike);
          } else if (step === 1) {
            pitch = 0.24 * strike; yaw = 0.36 * wind - 0.55 * strike; hop = 0.18 * strike;
            applyRotMany(b.lArm, AX_X, -1.75 * strike); applyRotMany(b.rArm, AX_X, 0.55 * strike);
          } else if (step === 2) {
            // 3: rapid aura-dash 360° feint spin!
            yaw = -easeOut * Math.PI * 2.0; pitch = 0.30 * pulse; hop = 0.26 * pulse;
            applyRotMany(b.lArm, AX_X, -1.2 * pulse); applyRotMany(b.rArm, AX_X, -1.2 * pulse);
          } else if (step === 3) {
            // 4: rising aura uppercut palm!
            hop = Math.sin(u * Math.PI) * 0.62; pitch = 0.20 * wind - 0.36 * strike;
            applyRotMany(b.rArm, AX_X, -2.15 * strike); applyRotMany(b.rFore, AX_X, -0.35 * strike);
          } else {
            // 5 FINISHER: bullet-lunge two-palm aura blast!
            hop = 0.28 * wind + 0.42 * strike;
            pitch = -0.22 * wind + 0.46 * strike;
            applyRotMany(b.lArm, AX_X, -1.75 * strike); applyRotMany(b.rArm, AX_X, -1.75 * strike);
            applyRot(b.spine1, AX_X, 0.38 * strike); applyRot(b.jaw, AX_X, 0.42 * strike);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'charcadet') {
          // Flame Charge: knightly blazing dash-slash & ember wheel!
          if (step === 0) {
            pitch = 0.34 * strike; yaw = -0.55 * wind + 0.72 * strike; hop = 0.14 * strike;
            applyRotMany(b.rArm, AX_X, -1.55 * strike); applyRot(b.spine1, AX_Y, 0.38 * strike);
          } else if (step === 1) {
            pitch = 0.28 * strike; yaw = 0.62 * wind - 0.85 * strike; hop = 0.22 * strike;
            applyRotMany(b.lArm, AX_X, -1.65 * strike); applyRot(b.spine1, AX_Y, -0.42 * strike);
          } else if (step === 2) {
            // 3: blazing flame wheel 360° roll-spin!
            yaw = easeOut * Math.PI * 2.0; pitch = 0.38 * pulse; hop = 0.38 * pulse;
            applyRotMany(b.lArm, AX_X, -1.0 * pulse); applyRotMany(b.rArm, AX_X, -1.0 * pulse);
          } else if (step === 3) {
            // 4: rising knight's fire upper-cleave!
            hop = Math.sin(u * Math.PI) * 0.64; pitch = 0.22 * wind - 0.42 * strike;
            applyRotMany(b.rArm, AX_X, -2.0 * strike); applyRotMany(b.lArm, AX_X, -1.7 * strike);
          } else {
            // 5 FINISHER: blazing meteor shoulder-charge slam!
            hop = Math.sin(u * Math.PI) * 0.92; pitch = -0.32 * wind + 0.64 * strike;
            applyRot(b.spine1, AX_X, 0.52 * strike); applyRot(b.jaw, AX_X, 0.46 * strike);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'wimpod') {
          // Skitter Smack: low frantic skittering bug sweeps & cyclone!
          const jitter = Math.sin(u * 38) * 0.22 * pulse;
          for (let i = 0; i < b.lLeg.length; i++) applyRot(b.lLeg[i], AX_X, jitter * (i % 2 ? 1 : -1));
          for (let i = 0; i < b.rLeg.length; i++) applyRot(b.rLeg[i], AX_X, -jitter * (i % 2 ? 1 : -1));
          if (step === 0) {
            yaw = 0.30 * wind - easeOut * Math.PI * 0.95; roll = -0.22 * pulse; hop = 0.08 * pulse;
          } else if (step === 1) {
            yaw = -0.30 * wind + easeOut * Math.PI * 0.95; roll = 0.22 * pulse; hop = 0.12 * pulse;
          } else if (step === 2) {
            // 3: frantic 360° ground bug-spin!
            yaw = -easeOut * Math.PI * 2.0; pitch = 0.18 * pulse; hop = 0.20 * pulse;
          } else if (step === 3) {
            // 4: popping startled upward dash-snap!
            hop = Math.sin(u * Math.PI) * 0.52; pitch = -0.34 * strike; yaw = easeOut * Math.PI * 1.4;
          } else {
            // 5 FINISHER: mega 3-turn skitter tornado!
            yaw = -easeOut * Math.PI * 3.0; pitch = 0.26 * pulse; hop = Math.sin(u * Math.PI) * 0.72;
          }
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, (i % 2 ? -1 : 1) * 0.32 * pulse);
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'tinkatink') {
          // Astonish: mischievous baby rattle-hammer spook-combo!
          if (step === 0) {
            hop = 0.18 * strike; pitch = 0.18 * strike; yaw = -0.35 * wind + 0.52 * strike;
            applyRotMany(b.lArm, AX_X, -1.2 * strike);
          } else if (step === 1) {
            hop = 0.30 * strike; roll = Math.sin(u * Math.PI * 2) * 0.26;
            applyRotMany(b.rArm, AX_Z, 0.85 * strike); applyRotMany(b.lArm, AX_Z, -0.85 * strike);
            applyRot(b.jaw, AX_X, 0.40 * strike);
          } else if (step === 2) {
            // 3: dizzy rattle-hammer spin!
            yaw = easeOut * Math.PI * 2.0; hop = 0.32 * pulse;
          } else if (step === 3) {
            // 4: sneaky jump-scare "BOO!" upper bop!
            hop = Math.sin(u * Math.PI) * 0.65; pitch = -0.35 * strike;
            applyRotMany(b.lArm, AX_X, -1.9 * strike); applyRot(b.jaw, AX_X, 0.52 * strike);
          } else {
            // 5 FINISHER: giant jumping overhead spook-bonk!
            hop = Math.sin(u * Math.PI) * 0.96; pitch = -0.46 * wind + 0.62 * strike;
            applyRotMany(b.lArm, AX_X, -2.1 * wind + 0.45 * strike);
            applyRot(b.jaw, AX_X, 0.55 * strike);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'froakie') {
          // Pound: springy acrobatic frog hops & palm slaps!
          if (step === 0) {
            hop = 0.26 * strike; pitch = 0.22 * strike; yaw = -0.35 * wind + 0.48 * strike;
            applyRotMany(b.rArm, AX_X, -1.35 * strike);
          } else if (step === 1) {
            hop = 0.34 * strike; pitch = 0.16 * strike; yaw = 0.40 * wind - 0.55 * strike;
            applyRotMany(b.lArm, AX_X, -1.45 * strike);
          } else if (step === 2) {
            // 3: nimble frog-flip 360°!
            hop = Math.sin(u * Math.PI) * 0.58; yaw = -easeOut * Math.PI * 2.0; pitch = 0.22 * pulse;
          } else if (step === 3) {
            // 4: spring-loaded rising frog upper-slap!
            hop = Math.sin(u * Math.PI) * 0.78; pitch = -0.36 * strike;
            applyRotMany(b.lArm, AX_X, -1.7 * strike); applyRotMany(b.rArm, AX_X, -1.7 * strike);
          } else {
            // 5 FINISHER: high-arc diving belly-flop splash slam!
            hop = Math.sin(u * Math.PI) * 1.15;
            pitch = u < 0.42 ? -0.52 * Math.sin((u / 0.42) * Math.PI * 0.5) : 0.72 * Math.sin(((u - 0.42) / 0.58) * Math.PI);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'frogadier') {
          // Quick Attack: sleek low-slung shinobi zig-zag dash combo!
          if (step === 0) {
            pitch = 0.38 * strike; yaw = 0.42 * strike; hop = 0.14 * strike;
            applyRotMany(b.rArm, AX_X, -1.4 * strike); applyRotMany(b.lArm, AX_X, 0.7 * strike);
          } else if (step === 1) {
            pitch = 0.34 * strike; yaw = -0.58 * strike; roll = -0.24 * strike; hop = 0.20 * strike;
            applyRotMany(b.lArm, AX_X, -1.55 * strike); applyRotMany(b.rArm, AX_X, 0.75 * strike);
          } else if (step === 2) {
            // 3: vanishing 360° shuriken spin!
            yaw = easeOut * Math.PI * 2.0; pitch = 0.28 * pulse; hop = 0.34 * pulse;
          } else if (step === 3) {
            // 4: aerial crescent uppercut leap!
            hop = Math.sin(u * Math.PI) * 0.76; pitch = -0.38 * strike; yaw = easeOut * Math.PI * 0.85;
            applyRotMany(b.rArm, AX_X, -1.9 * strike);
          } else {
            // 5 FINISHER: supersonic downward ninja plunge!
            hop = Math.sin(u * Math.PI) * 1.08;
            pitch = u < 0.38 ? -0.48 * Math.sin((u / 0.38) * Math.PI * 0.5) : 0.82 * Math.sin(((u - 0.38) / 0.62) * Math.PI);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        if (slug === 'scyther') {
          // Quick Attack: razor-fast twin-scythe mantis buzzsaw combo!
          const buzz = Math.sin(u * 40) * 0.18 * pulse;
          for (let i = 0; i < b.feelers.length; i++) applyRot(b.feelers[i], AX_Z, (i % 2 ? -1 : 1) * (0.25 * pulse + buzz));
          if (step === 0) {
            pitch = 0.24 * strike; yaw = -0.78 * wind + 0.96 * strike; hop = 0.16 * strike;
            applyRotMany(b.rArm, AX_X, -1.75 * strike); applyRot(b.spine1, AX_Y, 0.45 * strike);
          } else if (step === 1) {
            pitch = -0.18 * strike; yaw = 0.82 * wind - 1.06 * strike; hop = 0.26 * strike;
            applyRotMany(b.lArm, AX_X, -1.85 * strike); applyRot(b.spine1, AX_Y, -0.48 * strike);
          } else if (step === 2) {
            // 3: 360° twin-scythe buzzsaw whirl!
            yaw = -easeOut * Math.PI * 2.0; pitch = 0.18 * pulse; hop = 0.42 * pulse;
            applyRotMany(b.lArm, AX_Z, -1.05 * pulse); applyRotMany(b.rArm, AX_Z, 1.05 * pulse);
          } else if (step === 3) {
            // 4: wing-assisted rising scythe launcher!
            hop = Math.sin(u * Math.PI) * 0.72; pitch = -0.36 * strike;
            applyRotMany(b.lArm, AX_X, -2.1 * strike); applyRotMany(b.rArm, AX_X, -2.1 * strike);
          } else {
            // 5 FINISHER: leaping crossed X-Scissor guillotine!
            hop = Math.sin(u * Math.PI) * 1.02; pitch = -0.44 * wind + 0.60 * strike;
            applyRotMany(b.lArm, AX_X, -1.95 * strike); applyRotMany(b.rArm, AX_X, -1.95 * strike);
            applyRotMany(b.lArm, AX_Z, -0.8 * wind + 1.0 * strike); applyRotMany(b.rArm, AX_Z, 0.8 * wind - 1.0 * strike);
            applyRot(b.jaw, AX_X, 0.50 * strike);
          }
          return { bob, pitch, yaw, roll, hop };
        }
        // Fallback generic 5-hit combo
        if (step === 0) {
          pitch = -0.16 * wind + 0.28 * strike; yaw = -0.78 * wind + 0.92 * easeOut; hop = 0.12 * strike;
          applyRotMany(b.rArm, AX_X, -1.55 * strike);
        } else if (step === 1) {
          pitch = 0.16 * wind - 0.30 * strike; yaw = 0.85 * wind - 1.12 * easeOut; hop = 0.26 * strike;
          applyRotMany(b.lArm, AX_X, -1.75 * strike);
        } else if (step === 2) {
          yaw = -easeOut * Math.PI * 2.0; pitch = 0.16 * pulse; hop = 0.36 * pulse;
        } else if (step === 3) {
          pitch = 0.26 * wind - 0.42 * strike; hop = Math.sin(u * Math.PI) * 0.56;
          applyRotMany(b.lArm, AX_X, -2.0 * strike); applyRotMany(b.rArm, AX_X, -2.0 * strike);
        } else {
          hop = Math.sin(u * Math.PI) * 0.96; pitch = -0.42 * wind + 0.58 * strike;
          applyRotMany(b.lArm, AX_X, -1.9 * strike); applyRotMany(b.rArm, AX_X, -1.9 * strike);
        }
        return { bob, pitch, yaw, roll, hop };
      }

      // Dedicated Torchic non-light moves (Double Kick, Flame Charge, Flamethrower) using real bones!
      if (slug === 'torchic') {
        const flut = Math.sin(u * Math.PI * 10);
        if (atk.style === 'kick') {
          const first = u < 0.5;
          const k = first ? Math.sin((u / 0.5) * Math.PI) : Math.sin(((u - 0.5) / 0.5) * Math.PI);
          hop = 0.34 * k; pitch = -0.28 * k; yaw = (first ? 0.34 : -0.34) * k; roll = (first ? -0.14 : 0.14) * k;
          applyRotMany(first ? b.rLeg : b.lLeg, AX_X, -1.55 * k);
          applyRotMany(first ? b.rKnee : b.lKnee, AX_X, 0.25 * k);
          applyRot(first ? b.rFoot : b.lFoot, AX_X, -0.42 * k);
          applyRotMany(first ? b.lLeg : b.rLeg, AX_X, 0.42 * k);
          applyRot(b.spine1, AX_X, -0.30 * k);
          applyRot(b.head, AX_X, 0.18 * k);
          applyRot(b.jaw, AX_X, 0.35 * k);
          applyRotMany(b.lRuff, AX_Z, -0.45 * k);
          applyRotMany(b.rRuff, AX_Z, 0.45 * k);
          applyRotMany(b.crestMid, AX_X, -0.32 * k);
          return { bob, pitch, yaw, roll, hop };
        }
        if (atk.style === 'dash') {
          hop = 0.26 * strike; pitch = -0.22 * wind + 0.54 * strike;
          applyRot(b.spine1, AX_X, -0.18 * wind + 0.46 * strike);
          applyRot(b.head, AX_X, -0.22 * wind + 0.28 * strike);
          applyRot(b.jaw, AX_X, 0.38 * strike);
          applyRotMany(b.lRuff, AX_Z, -(0.52 + 0.26 * flut) * strike);
          applyRotMany(b.rRuff, AX_Z, (0.52 + 0.26 * flut) * strike);
          applyRotMany(b.crestMid, AX_X, -0.58 * strike);
          applyRotMany(b.crestL, AX_Z, -0.32 * strike);
          applyRotMany(b.crestR, AX_Z, 0.32 * strike);
          applyRotMany(b.tails, AX_X, -0.48 * strike);
          applyRotMany(b.lLeg, AX_X, 0.58 * strike);
          applyRotMany(b.rLeg, AX_X, -0.48 * strike);
          return { bob, pitch, yaw, roll, hop };
        }
        if (atk.style === 'stream') {
          // Dramatic inhale -> wide-beak roaring Flamethrower recoil!
          hop = 0.12 * strike;
          pitch = -0.38 * wind + 0.32 * strike;
          applyRot(b.spine1, AX_X, -0.34 * wind + 0.28 * strike);
          applyRot(b.head, AX_X, -0.24 * wind + 0.22 * strike);
          applyRot(b.jaw, AX_X, 0.68 * (wind * 0.25 + strike) + Math.sin(u * 40) * 0.08 * strike);
          applyRotMany(b.lRuff, AX_Z, -(0.45 + 0.25 * flut) * (wind + strike));
          applyRotMany(b.rRuff, AX_Z, (0.45 + 0.25 * flut) * (wind + strike));
          applyRotMany(b.crestMid, AX_X, -0.48 * (wind + strike));
          applyRotMany(b.tails, AX_X, -0.35 * strike + flut * 0.14 * strike);
          return { bob, pitch, yaw, roll, hop };
        }
      }

      switch (atk.style) {
        case 'kick': {
          // Double Kick: alternating high left & right leg snaps!
          const first = u < 0.5;
          const k = first ? Math.sin((u / 0.5) * Math.PI) : Math.sin(((u - 0.5) / 0.5) * Math.PI);
          pitch = -0.24 * k;
          hop = 0.28 * k;
          yaw = (first ? 0.28 : -0.28) * k;
          applyRotMany(first ? b.rLeg : b.lLeg, AX_X, -1.35 * k);
          applyRotMany(first ? b.rKnee : b.lKnee, AX_X, 0.25 * k);
          applyRotMany(first ? b.lLeg : b.rLeg, AX_X, 0.35 * k);
          applyRot(b.spine1, AX_X, -0.32 * k);
          applyRotMany(b.lArm, AX_X, 0.5 * k);
          applyRotMany(b.rArm, AX_X, -0.6 * k);
          break;
        }
        case 'uppercut': {
          // Sky Uppercut / Force Palm: deep crouch coil -> explosive rising leap!
          pitch = -0.35 * wind + 0.22 * strike;
          hop = -0.14 * wind + 0.62 * strike;
          yaw = -0.55 * wind + 0.65 * strike;
          applyRot(b.spine1, AX_X, 0.25 * wind - 0.28 * strike);
          applyRotMany(b.rArm, AX_X, 0.65 * wind - 2.25 * strike);
          applyRotMany(b.rFore, AX_X, -0.55 * wind - 0.2 * strike);
          applyRotMany(b.lArm, AX_X, -0.5 * strike);
          applyRot(b.jaw, AX_X, 0.38 * strike);
          break;
        }
        case 'xscissor': {
          // Crossed twin-blade X-Scissor slash!
          const swing = u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : Math.sin(((u - 0.5) / 0.5) * Math.PI);
          pitch = -0.22 * wind + 0.36 * strike;
          yaw = -0.7 * wind + (u < 0.5 ? 0.55 : -0.55) * swing;
          hop = 0.24 * strike;
          applyRotMany(b.lArm, AX_X, -1.55 * strike);
          applyRotMany(b.rArm, AX_X, -1.55 * strike);
          applyRotMany(b.lArm, AX_Z, -0.65 * wind + 0.85 * swing);
          applyRotMany(b.rArm, AX_Z, 0.65 * wind - 0.85 * swing);
          applyRot(b.jaw, AX_X, 0.34 * strike);
          break;
        }
        case 'slash': {
          // Sweeping claw / wing / play rough / feint slash!
          const side = atk.side || 1;
          pitch = -0.18 * wind + 0.30 * strike;
          yaw = -0.85 * side * wind + 1.05 * side * easeOut * (1 - Math.max(0, u - 0.72) / 0.28);
          roll = 0.18 * side * strike;
          hop = 0.18 * strike;
          applyRotMany(b.rArm, AX_X, -1.45 * (strike + wind * 0.4));
          applyRotMany(b.lArm, AX_X, -1.05 * (strike + wind * 0.2));
          applyRotMany(b.rFore, AX_Z, -0.45 * side * strike);
          applyRot(b.spine1, AX_Y, 0.42 * side * strike);
          applyRot(b.jaw, AX_X, 0.28 * strike);
          break;
        }
        case 'spin': {
          // 360° whirlwind body spin (Brutal Swing, Struggle Bug, Clear Smog)
          yaw = easeOut * Math.PI * 2.0;
          pitch = 0.16 * pulse;
          hop = 0.26 * pulse;
          applyRotMany(b.lArm, AX_Z, -0.95 * pulse);
          applyRotMany(b.rArm, AX_Z, 0.95 * pulse);
          applyRot(b.jaw, AX_X, 0.26 * pulse);
          break;
        }
        case 'peck': {
          // Sharp forward beak/head dive poke (Peck, Bug Bite, Pound)
          pitch = -0.26 * wind + 0.56 * strike;
          hop = 0.14 * strike;
          applyRot(b.spine1, AX_X, -0.25 * wind + 0.48 * strike);
          applyRot(b.head, AX_X, -0.22 * wind + 0.35 * strike);
          applyRot(b.jaw, AX_X, 0.42 * strike);
          applyRotMany(b.lArm, AX_X, 0.45 * strike);
          applyRotMany(b.rArm, AX_X, 0.45 * strike);
          break;
        }
        case 'bounce': {
          // High parabolic aerial leap (Bounce / Aerial Ace)
          hop = Math.sin(u * Math.PI) * 1.45;
          pitch = u < 0.5 ? -0.4 * Math.sin(u * Math.PI) : 0.62 * Math.sin((u - 0.5) * Math.PI);
          applyRotMany(b.lLeg, AX_X, -0.55 * pulse);
          applyRotMany(b.rLeg, AX_X, -0.55 * pulse);
          applyRotMany(b.lArm, AX_Z, -0.8 * pulse);
          applyRotMany(b.rArm, AX_Z, 0.8 * pulse);
          break;
        }
        case 'dash': {
          // Razor-sharp horizontal lunge dash (Quick Attack, Flame Charge, Take Down, Reversal)
          pitch = -0.22 * wind + 0.46 * strike;
          hop = 0.22 * strike;
          applyRot(b.spine1, AX_X, 0.42 * strike);
          applyRotMany(b.lArm, AX_X, 0.62 * strike);
          applyRotMany(b.rArm, AX_X, 0.62 * strike);
          applyRotMany(b.lLeg, AX_X, 0.55 * strike);
          applyRotMany(b.rLeg, AX_X, -0.45 * strike);
          applyRot(b.jaw, AX_X, 0.32 * strike);
          break;
        }
        case 'beam': {
          // Solar Beam: dramatic charge coil -> explosive blast recoil!
          pitch = -0.42 * wind + 0.34 * strike;
          hop = 0.16 * strike;
          applyRot(b.spine1, AX_X, -0.3 * wind + 0.28 * strike);
          applyRot(b.jaw, AX_X, 0.48 * (strike + wind * 0.4));
          applyRotMany(b.lArm, AX_Z, -0.65 * (strike + wind));
          applyRotMany(b.rArm, AX_Z, 0.65 * (strike + wind));
          break;
        }
        case 'cast': {
          // Projectile / wave cast: inhale rear-up -> thrust burst forward!
          pitch = -0.24 * wind + 0.26 * strike;
          hop = 0.10 * strike;
          applyRot(b.spine1, AX_X, -0.2 * wind + 0.22 * strike);
          applyRot(b.head, AX_X, -0.18 * wind + 0.2 * strike);
          applyRot(b.jaw, AX_X, 0.38 * strike);
          applyRotMany(b.lArm, AX_X, -0.85 * strike);
          applyRotMany(b.rArm, AX_X, -0.85 * strike);
          break;
        }
        case 'buff': {
          // Bulk Up / Synthesis / Detect / Leer: proud chest roar & flex!
          pitch = -0.26 * pulse;
          hop = 0.20 * Math.sin(u * Math.PI);
          applyRot(b.spine1, AX_X, -0.22 * pulse);
          applyRot(b.jaw, AX_X, 0.36 * pulse);
          applyRotMany(b.lArm, AX_Z, -0.75 * pulse);
          applyRotMany(b.rArm, AX_Z, 0.75 * pulse);
          applyRotMany(b.lFore, AX_X, -0.65 * pulse);
          applyRotMany(b.rFore, AX_X, -0.65 * pulse);
          break;
        }
        case 'chop': {
          // Brick Break / Liquidation: raise high overhead -> vicious downward cleave!
          pitch = -0.44 * wind + 0.56 * strike;
          hop = 0.38 * wind - 0.08 * strike;
          yaw = -0.35 * wind + 0.42 * strike;
          applyRot(b.spine1, AX_X, -0.32 * wind + 0.45 * strike);
          applyRotMany(b.rArm, AX_X, -2.35 * wind + 0.35 * strike);
          applyRotMany(b.lArm, AX_X, -2.1 * wind + 0.30 * strike);
          applyRotMany(b.rFore, AX_X, -0.25 * wind);
          applyRot(b.jaw, AX_X, 0.42 * strike);
          break;
        }
        case 'curl': {
          // Defense Curl: tuck tightly into a compact defensive ball!
          pitch = 0.58 * pulse;
          bob = -0.14 * pulse;
          applyRot(b.spine1, AX_X, 0.65 * pulse);
          applyRot(b.head, AX_X, 0.52 * pulse);
          applyRotMany(b.lArm, AX_X, -0.95 * pulse);
          applyRotMany(b.rArm, AX_X, -0.95 * pulse);
          applyRotMany(b.lLeg, AX_X, -0.75 * pulse);
          applyRotMany(b.rLeg, AX_X, -0.75 * pulse);
          break;
        }
        case 'dance': {
          // Swords Dance: elegant rising twin-spin with flared arms!
          yaw = easeOut * Math.PI * 4.0;
          hop = Math.sin(u * Math.PI) * 0.45;
          pitch = -0.18 * pulse;
          applyRotMany(b.lArm, AX_Z, -1.25 * pulse);
          applyRotMany(b.rArm, AX_Z, 1.25 * pulse);
          applyRot(b.spine1, AX_X, -0.18 * pulse);
          applyRot(b.jaw, AX_X, 0.25 * pulse);
          break;
        }
        case 'wisp': {
          // Will-O-Wisp: mystical conjuring spiral gesture!
          yaw = Math.sin(u * Math.PI * 2) * 0.55;
          pitch = -0.18 * wind + 0.16 * strike;
          hop = 0.18 * pulse;
          applyRotMany(b.lArm, AX_X, -1.1 * pulse);
          applyRotMany(b.rArm, AX_X, -1.1 * pulse);
          applyRotMany(b.lArm, AX_Z, -0.65 * Math.sin(u * Math.PI * 2));
          applyRotMany(b.rArm, AX_Z, 0.65 * Math.sin(u * Math.PI * 2));
          applyRot(b.jaw, AX_X, 0.28 * strike);
          break;
        }
        case 'stream': {
          // Flamethrower: wide braced stance + roaring continuous exhale!
          pitch = -0.26 * wind + 0.12 * strike;
          bob = -0.06 * pulse;
          applyRot(b.spine1, AX_X, -0.22 * wind + 0.18 * strike);
          applyRot(b.head, AX_X, -0.12 * wind + 0.12 * strike);
          applyRot(b.jaw, AX_X, 0.52 * (strike + 0.35 * pulse));
          applyRotMany(b.lArm, AX_Z, -0.45 * pulse);
          applyRotMany(b.rArm, AX_Z, 0.45 * pulse);
          break;
        }
        default: {
          pitch = 0.28 * strike;
          hop = 0.16 * strike;
          applyRot(b.spine1, AX_X, 0.26 * strike);
          applyRotMany(b.lArm, AX_X, -0.75 * strike);
          applyRotMany(b.rArm, AX_X, -0.75 * strike);
          break;
        }
      }
      return { bob, pitch, yaw, roll, hop };
    }

    // Species-tuned idle functions (all operate in world-oriented local character space)
    function poseSpeciesIdle(t) {
      let bob = 0;
      switch (slug) {
        case 'torchic': {
          // Grounded chick idle: feet stay planted! Gentle breathing, curious head tilts, chirp, crest & ruff sway!
          const br = Math.sin(t * 2.4);
          const chirp = Math.pow(Math.max(0, Math.sin(t * 1.45)), 14);
          const look = Math.sin(t * 1.15);
          bob = 0;
          applyRot(b.spine1, AX_X, br * 0.045);
          applyRot(b.spine2, AX_Z, Math.sin(t * 1.6) * 0.055);
          applyRot(b.head, AX_Z, Math.sin(t * 1.4) * 0.13);
          applyRot(b.head, AX_Y, look * 0.18);
          applyRot(b.head, AX_X, -br * 0.04 - chirp * 0.14);
          applyRot(b.jaw, AX_X, chirp * 0.34);
          applyRotMany(b.lRuff, AX_Z, -(0.08 + br * 0.06 + chirp * 0.16));
          applyRotMany(b.rRuff, AX_Z, (0.08 + br * 0.06 + chirp * 0.16));
          applyRotMany(b.cRuff, AX_X, br * 0.05);
          applyRotMany(b.crestMid, AX_X, Math.sin(t * 2.4 - 0.7) * 0.11 - chirp * 0.16);
          applyRotMany(b.crestL, AX_Z, Math.sin(t * 2.2 - 0.6) * 0.09);
          applyRotMany(b.crestR, AX_Z, -Math.sin(t * 2.2 - 0.6) * 0.09);
          for (let i = 0; i < b.tails.length; i++) {
            applyRot(b.tails[i], AX_X, Math.sin(t * 5.2 + i * 0.6) * 0.16);
          }
          break;
        }
        case 'combusken': {
          // Alert boxer fighting stance sway, poised arms & rhythmic shoulder bounce!
          const s = Math.sin(t * 4.8);
          const jab = Math.pow(Math.max(0, Math.sin(t * 1.2)), 10);
          bob = Math.abs(s) * 0.036;
          applyRot(b.spine1, AX_X, 0.08 + s * 0.04);
          applyRot(b.spine1, AX_Y, Math.sin(t * 2.4) * 0.10);
          applyRotMany(b.lArm, AX_X, -0.38 - jab * 0.45);
          applyRotMany(b.rArm, AX_X, -0.30 + s * 0.09);
          applyRotMany(b.lFore, AX_X, -0.35 + jab * 0.35);
          applyRotMany(b.rFore, AX_X, -0.45);
          applyRot(b.head, AX_Y, -Math.sin(t * 2.4) * 0.08);
          applyRot(b.head, AX_X, -0.05 + Math.sin(t * 4.8) * 0.04);
          for (const tl of b.tails) applyRot(tl, AX_Z, Math.sin(t * 4.8) * 0.12);
          break;
        }
        case 'riolu': {
          // Focused martial artist breathing, ready guard arms, swaying aura dreadlocks & ear twitch!
          const br = Math.sin(t * 2.8);
          const twitch = Math.pow(Math.max(0, Math.sin(t * 1.1)), 20);
          bob = Math.sin(t * 2.8) * 0.018;
          applyRot(b.spine1, AX_X, 0.04 + br * 0.035);
          applyRot(b.spine2, AX_Y, Math.sin(t * 1.4) * 0.06);
          applyRotMany(b.lArm, AX_X, -0.26 + br * 0.05);
          applyRotMany(b.rArm, AX_X, -0.20 - br * 0.05);
          applyRotMany(b.lFore, AX_X, -0.28);
          applyRotMany(b.rFore, AX_X, -0.24);
          applyRot(b.head, AX_X, -br * 0.045);
          applyRot(b.lEar, AX_Z, twitch * 0.18 + Math.sin(t * 2.8) * 0.04);
          applyRot(b.rEar, AX_Z, -twitch * 0.14 - Math.sin(t * 2.8) * 0.04);
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 2.5 + i * 0.65) * 0.085);
          }
          for (let i = 0; i < b.tails.length; i++) {
            applyRot(b.tails[i], AX_Z, Math.sin(t * 3.0 + i * 0.5) * 0.11);
          }
          break;
        }
        case 'tinkatink': {
          // Official artwork idle pose: grounded feet, LEFT hand raised holding rattle-hammer
          // tilted outward-up, RIGHT arm relaxed down-outward, curious slight head tilt!
          const sw = Math.sin(t * 2.6);
          const br = Math.sin(t * 2.1);
          bob = 0;
          applyRot(b.spine1, AX_Z, sw * 0.045);
          applyRot(b.spine1, AX_X, -0.04 + br * 0.03);
          applyRot(b.head, AX_Z, 0.11 - sw * 0.06);
          applyRot(b.head, AX_X, -0.06 + br * 0.03);
          applyRot(b.head, AX_Y, Math.sin(t * 1.2) * 0.08);
          // LEFT arm (+X) raised out & slightly forward holding the hammer handle!
          applyRotMany(b.lArm, AX_Z, 0.20 + sw * 0.06);
          applyRotMany(b.lArm, AX_X, -0.26 + br * 0.05);
          applyRotMany(b.lFore, AX_X, -0.20);
          // RIGHT arm (-X) relaxed downward & slightly outward
          applyRotMany(b.rArm, AX_Z, 0.62 - sw * 0.05);
          applyRotMany(b.rArm, AX_X, -0.10 + br * 0.04);
          applyRotMany(b.rFore, AX_X, -0.18);
          for (let i = 0; i < b.feelers.length; i++) {
            if (b.feelers[i] === b.weapon) continue;
            applyRot(b.feelers[i], AX_X, Math.sin(t * 3.8 + i) * 0.12);
          }
          // Hammer tilted diagonally outward & upward to the left, matching the artwork!
          swingWeapon(0.14 + br * 0.07, -0.44 + sw * 0.07, -0.12);
          break;
        }
        case 'tinkatuff': {
          // Official artwork two-handed FIST grip via analytical 2-bone IK!
          // Legs grounded, torso & hair sway gently; IK keeps BOTH hands locked to shaft!
          const br = Math.sin(t * 2.3);
          const sw = Math.sin(t * 1.7);
          bob = 0;
          applyRot(b.spine1, AX_X, 0.05 + br * 0.03);
          applyRot(b.spine2, AX_Z, sw * 0.035);
          applyRot(b.head, AX_Z, -sw * 0.055);
          applyRot(b.head, AX_X, -0.05 + br * 0.025);
          for (let i = 0; i < b.skirts.length; i++) {
            applyRot(b.skirts[i], AX_Z, Math.sin(t * 2.6 + i * 1.2) * 0.065);
          }
          for (let i = 0; i < b.feelers.length; i++) {
            const fn = b.feelers[i].low;
            if (b.feelers[i] === b.weapon || /^feeler_[abcd]/.test(fn)) continue;
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 3.1 + i * 0.7) * 0.09);
          }
          // Lock hammer across front & solve 2-bone IK for BOTH hands (also re-solved after walk/run!)
          lockTinkatuffTwoHands(0.055 + br * 0.008, sw * 0.008, 0.115, 0.16 + br * 0.05, -1.26 + sw * 0.04, 0.08);
          break;
        }
        case 'froakie': {
          // Crouched ninja frog breathing pulse, rippling bubble scarf & nimble glances!
          const br = Math.sin(t * 3.2);
          const look = Math.sin(t * 1.15);
          bob = Math.sin(t * 3.2) * 0.024;
          applyRot(b.spine1, AX_X, 0.06 + br * 0.055);
          applyRot(b.head, AX_Y, look * 0.16);
          applyRot(b.head, AX_X, -br * 0.05);
          applyRotMany(b.lArm, AX_X, -0.14 + br * 0.06);
          applyRotMany(b.rArm, AX_X, -0.14 - br * 0.06);
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 3.6 + i * 0.45) * 0.075);
          }
          break;
        }
        case 'frogadier': {
          // Sleek shinobi low stance, sharp head scan & flowing bubble scarf!
          const br = Math.sin(t * 2.7);
          const scan = Math.sin(t * 0.95);
          bob = Math.sin(t * 2.7) * 0.018;
          applyRot(b.spine1, AX_X, 0.08 + br * 0.035);
          applyRot(b.spine2, AX_Y, scan * 0.08);
          applyRot(b.head, AX_Y, scan * 0.18);
          applyRotMany(b.lArm, AX_X, -0.22 + br * 0.05);
          applyRotMany(b.rArm, AX_X, 0.12 - br * 0.05);
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 3.4 + i * 0.55) * 0.095);
          }
          break;
        }
        case 'wimpod': {
          // Skittish bug shiver, rapid antennae twitch & tail fan ripple!
          const shiv = Math.sin(t * 11.0) * 0.015;
          const br = Math.sin(t * 4.5);
          bob = Math.abs(Math.sin(t * 5.2)) * 0.016;
          applyRot(b.spine1, AX_X, br * 0.045 + shiv);
          applyRot(b.head, AX_Y, Math.sin(t * 2.8) * 0.10 + shiv * 2);
          for (let i = 0; i < b.lLeg.length; i++) {
            applyRot(b.lLeg[i], AX_X, Math.sin(t * 9.0 + i * 1.1) * 0.055);
          }
          for (let i = 0; i < b.rLeg.length; i++) {
            applyRot(b.rLeg[i], AX_X, -Math.sin(t * 9.0 + i * 1.1) * 0.055);
          }
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 8.2 + i * 0.6) * 0.14);
          }
          for (let i = 0; i < b.tails.length; i++) {
            applyRot(b.tails[i], AX_X, Math.sin(t * 5.5 + i * 0.8) * 0.09);
          }
          break;
        }
        case 'scyther': {
          // Predator mantis poise, buzzing wings & menacing swaying scythe arms!
          const br = Math.sin(t * 2.6);
          const buzz = Math.sin(t * 24.0) * 0.045;
          bob = Math.sin(t * 2.6) * 0.022;
          applyRot(b.spine1, AX_X, 0.06 + br * 0.035);
          applyRot(b.spine1, AX_Y, Math.sin(t * 1.5) * 0.08);
          applyRotMany(b.lArm, AX_X, -0.25 + Math.sin(t * 2.6) * 0.08);
          applyRotMany(b.rArm, AX_X, -0.18 - Math.sin(t * 2.6) * 0.08);
          applyRotMany(b.lFore, AX_Z, -0.12 + Math.sin(t * 2.6) * 0.07);
          applyRotMany(b.rFore, AX_Z, 0.12 - Math.sin(t * 2.6) * 0.07);
          applyRot(b.head, AX_Y, -Math.sin(t * 1.5) * 0.12);
          applyRot(b.head, AX_X, Math.sin(t * 2.6) * 0.05);
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, (i % 2 ? -1 : 1) * (0.04 + buzz));
          }
          break;
        }
        case 'ivysaur': {
          // Sturdy quadruped breathing & blooming petal sway!
          const br = Math.sin(t * 2.4);
          bob = br * 0.015;
          applyRot(b.spine2, AX_X, br * 0.04);
          applyRot(b.head, AX_X, -br * 0.05);
          applyRot(b.jaw, AX_X, Math.max(0, br) * 0.08);
          applyRot(b.lEar, AX_Z, Math.sin(t * 2.2) * 0.05);
          applyRot(b.rEar, AX_Z, -Math.sin(t * 2.2) * 0.05);
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 2.9 + i * 0.5) * 0.075);
          }
          break;
        }
        case 'venusaur': {
          // Regal heavy chest heave & slow breeze ripple across palm fronds!
          const br = Math.sin(t * 1.9);
          bob = br * 0.018;
          applyRot(b.spine2, AX_X, br * 0.038);
          applyRot(b.head, AX_X, -br * 0.045);
          applyRot(b.jaw, AX_X, Math.max(0, br) * 0.09);
          for (let i = 0; i < b.feelers.length; i++) {
            applyRot(b.feelers[i], AX_Z, Math.sin(t * 2.2 + i * 0.4) * 0.065);
          }
          break;
        }
        default: {
          const br = Math.sin(t * 2.6);
          bob = br * 0.018;
          applyRot(b.spine1, AX_X, br * 0.035);
          applyRot(b.head, AX_X, -br * 0.04);
          break;
        }
      }
      return bob;
    }

    return function update(dt, speed = 0, isAttack = false, nowSec = performance.now() / 1000) {
      resetAll(touched);

      if (scene.parent) {
        scene.parent.updateWorldMatrix(true, false);
        scene.parent.getWorldQuaternion(_qCharWorld);
      } else {
        _qCharWorld.identity();
      }

      // Apply personality-matched idle motion first
      let bob = poseSpeciesIdle(nowSec);

      // Layer locomotion stride & attack swing on top when moving/fighting in-game
      const moving = speed > 0.25;
      if (moving) {
        walkPhase += dt * (5.6 + Math.min(8, speed * 1.2));
        const stride = Math.min(0.62, 0.22 + speed * 0.055);
        const sw = Math.sin(walkPhase) * stride;
        const opp = -sw;
        const isQuad = slug === 'ivysaur' || slug === 'venusaur';
        if (isQuad) {
          applyRotMany(b.lArm, AX_X, sw * 0.85);
          applyRotMany(b.rLeg, AX_X, sw * 0.85);
          applyRotMany(b.rArm, AX_X, opp * 0.85);
          applyRotMany(b.lLeg, AX_X, opp * 0.85);
        } else {
          applyRotMany(b.lLeg, AX_X, sw);
          applyRotMany(b.rLeg, AX_X, opp);
          if (slug !== 'tinkatuff') {
            applyRotMany(b.lArm, AX_X, opp * 0.65);
            applyRotMany(b.rArm, AX_X, sw * 0.65);
          }
        }
        applyRotMany(b.lKnee, AX_X, Math.max(0, -sw) * 0.55);
        applyRotMany(b.rKnee, AX_X, Math.max(0, -opp) * 0.55);
        bob = Math.abs(Math.sin(walkPhase)) * 0.085;
        // Torchic energetic waddling chick sprint (forward lean, ruff flutter, trailing flame crest & foot flick!)
        if (slug === 'torchic' && !(isAttack && typeof isAttack === 'object')) {
          const spK = Math.min(1, speed / 7);
          const waddle = Math.sin(walkPhase);
          const flut = Math.sin(walkPhase * 2);
          bob = Math.abs(waddle) * 0.022;
          applyRot(b.spine1, AX_X, 0.14 + 0.24 * spK);
          applyRot(b.spine2, AX_Z, waddle * 0.14);
          applyRot(b.head, AX_X, -0.10 - 0.12 * spK + Math.abs(waddle) * 0.08);
          applyRot(b.head, AX_Z, -waddle * 0.09);
          applyRot(b.lFoot, AX_X, Math.max(0, sw) * 0.45);
          applyRot(b.rFoot, AX_X, Math.max(0, opp) * 0.45);
          applyRotMany(b.lRuff, AX_Z, -(0.22 + 0.20 * flut) * (0.5 + 0.5 * spK));
          applyRotMany(b.rRuff, AX_Z, (0.22 + 0.20 * flut) * (0.5 + 0.5 * spK));
          applyRotMany(b.crestMid, AX_X, -0.22 - 0.24 * spK + flut * 0.08);
          applyRotMany(b.crestL, AX_Z, -0.18 * spK + waddle * 0.08);
          applyRotMany(b.crestR, AX_Z, 0.18 * spK + waddle * 0.08);
          for (let i = 0; i < b.tails.length; i++) {
            applyRot(b.tails[i], AX_X, -0.18 - 0.18 * spK + flut * 0.12);
          }
        }
        // Tinkatuff carries the giant hammer firmly with BOTH hands while running/walking!
        if (slug === 'tinkatuff' && b.weapon && !(isAttack && typeof isAttack === 'object')) {
          const carrySway = Math.sin(walkPhase) * 0.10;
          const carryBob = Math.abs(Math.sin(walkPhase)) * 0.015;
          applyRot(b.spine1, AX_X, 0.16 + carryBob * 2.0);
          applyRot(b.spine1, AX_Y, -carrySway * 0.7);
          lockTinkatuffTwoHands(0.060 + carryBob, -carrySway * 0.08, 0.125, 0.24 + carryBob, -1.26 + carrySway, 0.10);
        }
      }

      if (isAttack && typeof isAttack === 'object') {
        if (isAttack.cry) {
          return poseCryMotion(Math.min(1, isAttack.t / Math.max(0.1, isAttack.dur)));
        }
        const m = poseAttackMotion(isAttack, nowSec);
        return m;
      }
      if (isAttack) {
        applyRot(b.spine1, AX_X, 0.16);
        applyRotMany(b.lArm, AX_X, -0.65);
        applyRotMany(b.rArm, AX_X, -0.25);
        applyRot(b.jaw, AX_X, 0.30);
      }

      // Apply subtle vertical bounce directly to preview/hero scene Y when caller doesn't override
      return bob;
    };
  }

  window.__pbCreatePreEvoAnimator = createAnimator;
  window.__pbAttachPreviewAnim = function attachPreviewAnim(slug, mon) {
    if (!mon?.scene || !slug) return;
    const anim = createAnimator(slug, mon.scene);
    mon.scene.userData._pbSlug = slug;
    mon.scene.userData._pbBaseY = mon.scene.position.y;
    mon.scene.userData._pbBaseRot = mon.scene.rotation.clone();
    mon.scene.userData._pbPreviewAnim = anim;
    mon.scene.userData._pbCry = null;
  };
  const CRY_DURATIONS = {
    torchic: 0.95, combusken: 1.05, riolu: 1.05, tinkatink: 1.0, tinkatuff: 1.15,
    froakie: 0.95, frogadier: 1.0, wimpod: 0.90, scyther: 1.10, ivysaur: 1.05, venusaur: 1.25,
  };
  window.__pbTriggerPreviewCry = function triggerPreviewCry(mon) {
    const ud = mon?.scene?.userData;
    if (!ud?._pbPreviewAnim) return 0;
    const dur = CRY_DURATIONS[ud._pbSlug] || 1.0;
    ud._pbCry = { cry: true, t: 0, dur };
    return dur;
  };
  window.__pbTickPreviewAnim = function tickPreviewAnim(mon, dt) {
    const ud = mon?.scene?.userData;
    const anim = ud?._pbPreviewAnim;
    if (!anim) return;
    let cryArg = false;
    if (ud._pbCry) {
      ud._pbCry.t += dt;
      if (ud._pbCry.t >= ud._pbCry.dur) {
        ud._pbCry = null;
      } else {
        cryArg = ud._pbCry;
      }
    }
    const res = anim(dt, 0, cryArg, performance.now() / 1000);
    if (res && typeof res === 'object') {
      mon.scene.position.y = (ud._pbBaseY || 0) + (res.hop || 0);
      if (ud._pbBaseRot) {
        mon.scene.rotation.order = 'YXZ';
        mon.scene.rotation.set(
          ud._pbBaseRot.x + (res.pitch || 0),
          ud._pbBaseRot.y + (res.yaw || 0),
          ud._pbBaseRot.z + (res.roll || 0)
        );
      }
    } else {
      mon.scene.position.y = (ud._pbBaseY || 0) + (res || 0);
      if (ud._pbBaseRot) mon.scene.rotation.copy(ud._pbBaseRot);
    }
  };

  console.log('[Pokeborne Pre-Evo Anims] Loaded 11 individual species animations.');
})();
