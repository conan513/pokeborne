/* global window, document, Audio, fetch, performance */
/**
 * Pokeborne — Universal Pre-Evolution & Live 3D Evolution Engine
 * Makes ALL heroes (except Bulbasaur, handled by bulbizarre-engine.js) start
 * from their 1st evolution form and evolve live in 3D with a 1.25s white-gold
 * flash, shockwave rings, particle burst, bouncy pop-in, cry, portrait & HUD sync.
 *
 * Strictly lives in mod/ — zero edits to public/.
 */
import {
  Wr as Quaternion,
  ar as Mesh,
  qt as Group,
  or as MeshBasicMaterial,
  ro as Vector3,
  La as TorusGeometry,
  jr as PlaneGeometry,
} from './assets/three.core-Dp-eO7LC.js';

(function () {
  'use strict';

  // Evolution stage metadata for every non-Bulbasaur hero
  // final: true means revert to the native vanilla k$.mon.scene with full animations & weapons
  const HERO_STAGES = {
    brasegali: {
      torchic:   { name: 'Torchic',   glb: 'assets/characters/torchic.glb',   portrait: 'assets/portraits/torchic.png',   cry: 'assets/audio/cry_torchic.ogg',   height: 0.92, outline: 0.015 },
      combusken: { name: 'Combusken', glb: 'assets/characters/combusken.glb', portrait: 'assets/portraits/combusken.png', cry: 'assets/audio/cry_combusken.ogg', height: 1.38, outline: 0.017 },
      blaziken:  { name: 'Blaziken',  final: true, portrait: 'assets/portraits/brasegali.webp' },
    },
    lucario: {
      riolu:   { name: 'Riolu',   glb: 'assets/characters/riolu.glb', portrait: 'assets/portraits/riolu.png', cry: 'assets/audio/cry_riolu.ogg', height: 1.12, outline: 0.015 },
      lucario: { name: 'Lucario', final: true, portrait: 'assets/portraits/lucario.webp' },
    },
    forgelina: {
      tinkatink: { name: 'Tinkatink', glb: 'assets/characters/tinkatink.glb?v=2', portrait: 'assets/portraits/tinkatink.png', cry: 'assets/audio/cry_tinkatink.ogg', height: 0.92, outline: 0.015 },
      tinkatuff: { name: 'Tinkatuff', glb: 'assets/characters/tinkatuff.glb?v=2', portrait: 'assets/portraits/tinkatuff.png', cry: 'assets/audio/cry_tinkatuff.ogg', height: 1.24, outline: 0.017 },
      tinkaton:  { name: 'Tinkaton',  final: true, portrait: 'assets/portraits/forgelina.webp' },
    },
    amphinobi: {
      froakie:   { name: 'Froakie',   glb: 'assets/characters/froakie.glb',   portrait: 'assets/portraits/froakie.png',   cry: 'assets/audio/cry_froakie.ogg',   height: 0.88, outline: 0.014 },
      frogadier: { name: 'Frogadier', glb: 'assets/characters/frogadier.glb', portrait: 'assets/portraits/frogadier.png', cry: 'assets/audio/cry_frogadier.ogg', height: 1.22, outline: 0.016 },
      greninja:  { name: 'Greninja',  final: true, portrait: 'assets/portraits/amphinobi.webp' },
    },
    carmadura: {
      // No charcadet.glb in Pokemon-3D-api; falls back cleanly to scaled native model (and auto-loads if dropped in mod/assets/characters/charcadet.glb)
      charcadet: { name: 'Charcadet', glb: 'assets/characters/charcadet.glb', portrait: 'assets/portraits/charcadet.png', cry: 'assets/audio/cry_charcadet.ogg', height: 1.05, outline: 0.015, fallbackScale: 0.68 },
      armarouge: { name: 'Armarouge', final: true, portrait: 'assets/portraits/carmadura.webp' },
    },
    malvalame: {
      charcadet: { name: 'Charcadet', glb: 'assets/characters/charcadet.glb', portrait: 'assets/portraits/charcadet.png', cry: 'assets/audio/cry_charcadet.ogg', height: 1.05, outline: 0.015, fallbackScale: 0.68 },
      ceruledge: { name: 'Ceruledge', final: true, portrait: 'assets/portraits/malvalame.webp' },
    },
    sarmurai: {
      wimpod:    { name: 'Wimpod',    glb: 'assets/characters/wimpod.glb', portrait: 'assets/portraits/wimpod.png', cry: 'assets/audio/cry_wimpod.ogg', height: 0.78, outline: 0.014 },
      golisopod: { name: 'Golisopod', final: true, portrait: 'assets/portraits/sarmurai.webp' },
    },
    cizayox: {
      scyther: { name: 'Scyther', glb: 'assets/characters/scyther.glb', portrait: 'assets/portraits/scyther.png', cry: 'assets/audio/cry_scyther.ogg', height: 1.65, outline: 0.018 },
      scizor:  { name: 'Scizor',  final: true, portrait: 'assets/portraits/cizayox.webp' },
    },
  };

  function playCry(url, vol = 0.55) {
    if (!url) return;
    try {
      const a = new Audio(url);
      a.volume = Math.max(0, Math.min(1, vol));
      a.play().catch(() => {});
    } catch {}
  }

  function updateHudIdentity(heroId, slug) {
    const meta = HERO_STAGES[heroId]?.[slug];
    if (!meta) return;
    try {
      const pName = document.getElementById('pName');
      if (pName && meta.name) pName.textContent = meta.name;
      const medalImg = document.querySelector('#medal img');
      if (medalImg && meta.portrait) medalImg.src = meta.portrait;
    } catch {}
  }

  // Reusable scratch objects (zero GC per frame)
  const _qTmp = new Quaternion();
  const _qParentInv = new Quaternion();
  const _qCharWorld = new Quaternion();
  const _axisWorld = new Vector3();
  const _axisLocal = new Vector3();
  const _axisX = new Vector3(1, 0, 0);
  const _axisZ = new Vector3(0, 0, 1);

  // Generic orientation-independent skeletal animator for biped, quadruped & bug Pokemon-3D-api GLBs
  function buildGenericRig(scene) {
    const byRole = {
      lLeg: [], rLeg: [], lKnee: [], rKnee: [],
      lArm: [], rArm: [], lFore: [], rFore: [],
      spine: [], head: [], jaw: [], tail: [], feeler: [],
    };
    const allBones = [];

    scene.traverse((o) => {
      if (!o?.name) return;
      const n = o.name;
      const low = n.toLowerCase();
      // Skip roll/twist/finger/toe helper bones
      if (/finger|toe|roll|twist|clavicle|hair|jaw_a|jaw_b|jaw_02|lower_jaw_02|upper_jaw_02/.test(low)) return;

      const entry = { o, rest: o.quaternion.clone(), phase: allBones.length * 0.85 };
      let used = false;

      if (/^(lthigh|lthigha|valvebiped\.?bip01_l_thigh|left_leg_01)/.test(low)) { byRole.lLeg.push(entry); used = true; }
      else if (/^(rthigh|rthigha|valvebiped\.?bip01_r_thigh|right_leg_01)/.test(low)) { byRole.rLeg.push(entry); used = true; }
      else if (/^(lleg|llega|valvebiped\.?bip01_l_calf|left_leg_02)/.test(low)) { byRole.lKnee.push(entry); used = true; }
      else if (/^(rleg|rlega|valvebiped\.?bip01_r_calf|right_leg_02)/.test(low)) { byRole.rKnee.push(entry); used = true; }
      else if (/^(larm|valvebiped\.?bip01_l_upperarm|left_arm_01)/.test(low)) { byRole.lArm.push(entry); used = true; }
      else if (/^(rarm|valvebiped\.?bip01_r_upperarm|right_arm_01)/.test(low)) { byRole.rArm.push(entry); used = true; }
      else if (/^(lforearm|valvebiped\.?bip01_l_forearm|left_arm_02)/.test(low)) { byRole.lFore.push(entry); used = true; }
      else if (/^(rforearm|valvebiped\.?bip01_r_forearm|right_arm_02)/.test(low)) { byRole.rFore.push(entry); used = true; }
      else if (/^(spine|spine1|spine2|spine_01|spine_02|valvebiped\.?bip01_spine)/.test(low)) { byRole.spine.push(entry); used = true; }
      else if (/^(head|valvebiped\.?bip01_head|head_)/.test(low)) { byRole.head.push(entry); used = true; }
      else if (/(^jaw|rootjaw|bip_jaw)/.test(low)) { byRole.jaw.push(entry); used = true; }
      else if (/tail[12a]?(_|$)/.test(low)) { byRole.tail.push(entry); used = true; }
      else if (/feeler/.test(low) && /1($|_)/.test(low)) { byRole.feeler.push(entry); used = true; }

      if (used) allBones.push(entry);
    });

    function applyAxis(entry, charAxis, angle) {
      if (!entry?.o?.parent || Math.abs(angle) < 1e-4) return;
      entry.o.parent.updateWorldMatrix(true, false);
      entry.o.parent.getWorldQuaternion(_qParentInv).invert();
      _axisWorld.copy(charAxis).applyQuaternion(_qCharWorld);
      _axisLocal.copy(_axisWorld).applyQuaternion(_qParentInv).normalize();
      _qTmp.setFromAxisAngle(_axisLocal, angle);
      entry.o.quaternion.premultiply(_qTmp);
    }

    let phase = 0;
    return function updateRig(dt, speed, isAttack, now) {
      for (const b of allBones) b.o.quaternion.copy(b.rest);

      if (scene.parent) {
        scene.parent.updateWorldMatrix(true, false);
        scene.parent.getWorldQuaternion(_qCharWorld);
      } else {
        _qCharWorld.identity();
      }

      const moving = speed > 0.25;
      if (moving) phase += dt * (5.2 + Math.min(8, speed * 1.15));

      const stride = moving ? Math.min(0.62, 0.20 + speed * 0.055) : 0;
      const swing = Math.sin(phase) * stride;
      const opp = -swing;

      // Legs & knees
      for (const b of byRole.lLeg) applyAxis(b, _axisX, swing);
      for (const b of byRole.rLeg) applyAxis(b, _axisX, opp);
      for (const b of byRole.lKnee) applyAxis(b, _axisX, Math.max(0, -swing) * 0.55);
      for (const b of byRole.rKnee) applyAxis(b, _axisX, Math.max(0, -opp) * 0.55);

      // Arms swing opposite to legs, or raise forward on attack!
      const armAtk = isAttack ? -0.68 : 0;
      for (const b of byRole.lArm) applyAxis(b, _axisX, opp * 0.72 + armAtk);
      for (const b of byRole.rArm) applyAxis(b, _axisX, swing * 0.72 + (isAttack ? 0.28 : 0));
      for (const b of byRole.lFore) applyAxis(b, _axisX, isAttack ? -0.42 : -0.14);
      for (const b of byRole.rFore) applyAxis(b, _axisX, isAttack ? -0.35 : -0.14);

      // Breathing, head, jaw, tail & feelers
      const breath = Math.sin(now * 2.8) * 0.04;
      const bob = moving ? Math.abs(Math.sin(phase)) * 0.05 : 0;
      for (const b of byRole.spine) applyAxis(b, _axisX, breath + (isAttack ? 0.16 : 0) + bob);
      for (const b of byRole.head) applyAxis(b, _axisX, -breath * 1.1);
      for (const b of byRole.jaw) applyAxis(b, _axisX, isAttack ? 0.32 : Math.max(0, Math.sin(now * 2.8)) * 0.06);
      for (const b of byRole.tail) applyAxis(b, _axisZ, Math.sin(now * 4.5 + b.phase) * (moving ? 0.22 : 0.09));
      for (const b of byRole.feeler) applyAxis(b, _axisZ, Math.sin(now * 3.4 + b.phase) * (moving ? 0.16 : 0.07));

      // Gentle vertical hop bounce proportional to walk speed
      return moving ? Math.abs(Math.sin(phase)) * 0.09 : Math.sin(now * 2.8) * 0.018;
    };
  }

  // Lightweight evolution VFX (white-gold rings + sparkle burst) attached to k$.root
  function createEvoVfx(root) {
    const grp = new Group();
    grp.name = 'pb_hero_evo_vfx';
    root.add(grp);

    const waveGeo = new TorusGeometry(1, 0.085, 6, 32);
    waveGeo.rotateX(Math.PI / 2);
    const waveMat = new MeshBasicMaterial({
      color: 0xffe866, transparent: true, opacity: 0, depthWrite: false, side: 2, blending: 2,
    });
    const wave = new Mesh(waveGeo, waveMat);
    wave.visible = false;
    wave.frustumCulled = false;
    grp.add(wave);

    const partGeo = new PlaneGeometry(0.24, 0.24);
    const parts = [];
    for (let i = 0; i < 22; i++) {
      const mat = new MeshBasicMaterial({
        color: 0xfff08a, transparent: true, opacity: 0, depthWrite: false, side: 2, blending: 2,
      });
      const m = new Mesh(partGeo, mat);
      m.visible = false;
      m.frustumCulled = false;
      grp.add(m);
      parts.push({ m, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.45 });
    }

    let waveT = 0, waveDur = 0.45, waveMaxR = 3.2;

    function triggerWave(maxR = 3.2, color = 0xffe866, dur = 0.45, y = 0.5) {
      waveT = waveDur = dur;
      waveMaxR = maxR;
      waveMat.color.setHex(color);
      wave.position.set(0, y, 0);
      wave.visible = true;
    }

    function spawnBurst(count, color = 0xfff08a, speed = 5.0, up = 3.4) {
      let n = 0;
      for (const p of parts) {
        if (p.life > 0 || n >= count) continue;
        p.life = p.maxLife = 0.35 + Math.random() * 0.25;
        p.m.visible = true;
        p.m.position.set(0, 0.85, 0);
        p.m.scale.setScalar(0.7 + Math.random() * 0.8);
        p.mat.color.setHex(color);
        p.mat.opacity = 1;
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.4 + Math.random() * 0.8);
        p.vx = Math.cos(a) * s;
        p.vz = Math.sin(a) * s;
        p.vy = up * (0.4 + Math.random() * 0.9);
        n++;
      }
    }

    function update(dt) {
      if (waveT > 0) {
        waveT = Math.max(0, waveT - dt);
        const u = 1 - waveT / waveDur;
        wave.scale.setScalar(0.35 + u * waveMaxR);
        waveMat.opacity = (1 - u) * 0.92;
      } else {
        wave.visible = false;
      }
      for (const p of parts) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) { p.m.visible = false; continue; }
        p.m.position.x += p.vx * dt;
        p.m.position.y += p.vy * dt;
        p.m.position.z += p.vz * dt;
        p.vy -= 8.5 * dt;
        p.m.rotation.z += dt * 7;
        p.mat.opacity = Math.max(0, p.life / p.maxLife);
      }
    }

    return { triggerWave, spawnBurst, update };
  }

  // Per-root controller cache (survives hero switches cleanly)
  let curRoot = null;
  let curHeroId = '';
  let curOrigMon = null;
  let curOrigScale = null;
  let savedUr = null;
  let savedFr = null;
  let vfx = null;
  let stageEntries = {};   // slug -> { mon, scene, baseScale, baseY, updateRig } | { missing: true }
  let stagePromises = {};
  let activeSlug = '';
  let evoAnim = null;      // { targetSlug, t, dur, swapped, ringT }
  let lastPos = null;
  let smoothSpeed = 0;

  function resetForNewRoot(k$, heroId) {
    curRoot = k$.root;
    curHeroId = heroId;
    curOrigMon = k$.mon;
    curOrigScale = k$.root.scale.clone();
    stageEntries = {};
    stagePromises = {};
    activeSlug = '';
    evoAnim = null;
    lastPos = null;
    smoothSpeed = 0;
    vfx = createEvoVfx(k$.root);

    // Preload all pre-evolution GLBs for this hero silently
    const stages = HERO_STAGES[heroId];
    if (stages) {
      setTimeout(() => {
        for (const [slug, meta] of Object.entries(stages)) {
          if (!meta.final && meta.glb) ensureLoaded(heroId, slug);
        }
      }, 600);
    }
  }

  async function ensureLoaded(heroId, slug) {
    if (heroId !== curHeroId) return null;
    if (stageEntries[slug]) return stageEntries[slug].missing ? null : stageEntries[slug];
    const meta = HERO_STAGES[heroId]?.[slug];
    if (!meta || meta.final || !meta.glb || !savedUr) return null;
    if (!stagePromises[slug]) {
      stagePromises[slug] = (async () => {
        try {
          const res = await fetch(meta.glb);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const buf = await res.arrayBuffer();
          const extra = await savedUr(buf, meta.height || 1.1);
          if (heroId !== curHeroId || !curRoot) {
            if (extra.root?.parent) extra.root.parent.remove(extra.root);
            return null;
          }
          const wrapper = extra.root;
          const sc = extra.mon.scene;
          sc.visible = false;
          try { savedFr?.(sc, meta.outline || 0.015); } catch {}
          sc.traverse((o) => {
            if (o.isSkinnedMesh || o.isMesh) o.frustumCulled = false;
            if (o.material) {
              for (const m of [].concat(o.material)) {
                if (m.map && 'flipY' in m.map) m.needsUpdate = true;
              }
            }
          });
          curRoot.add(sc);
          if (wrapper?.parent) wrapper.parent.remove(wrapper);
          const entry = {
            slug,
            mon: extra.mon,
            scene: sc,
            baseScale: sc.scale.clone(),
            baseY: sc.position.y,
            updateRig: window.__pbCreatePreEvoAnimator
              ? window.__pbCreatePreEvoAnimator(slug, sc)
              : buildGenericRig(sc),
          };
          stageEntries[slug] = entry;
          return entry;
        } catch {
          // Graceful fallback (e.g., Charcadet without GLB)
          stageEntries[slug] = { missing: true };
          return null;
        }
      })();
    }
    return stagePromises[slug];
  }

  function applyStageVisibility(slug) {
    const meta = HERO_STAGES[curHeroId]?.[slug];
    if (!meta || !curOrigMon) return;

    const loaded = stageEntries[slug];
    const useCustom = !meta.final && loaded && !loaded.missing;

    curOrigMon.scene.visible = !useCustom;
    for (const [k, e] of Object.entries(stageEntries)) {
      if (e.missing || !e.scene) continue;
      e.scene.visible = useCustom && k === slug;
      if (!(useCustom && k === slug)) e.mon.setEmissive(0, 0);
    }
    activeSlug = slug;
    updateHudIdentity(curHeroId, slug);
  }

  async function evolveHero(heroId, slug, playFx = true) {
    if (!HERO_STAGES[heroId]?.[slug]) return false;
    if (heroId !== curHeroId) return false;
    const meta = HERO_STAGES[heroId][slug];
    if (!meta.final) await ensureLoaded(heroId, slug);
    if (!playFx) {
      if (activeSlug !== slug) applyStageVisibility(slug);
      return true;
    }
    if (activeSlug === slug && !evoAnim) return true;
    evoAnim = { targetSlug: slug, t: 0, dur: 1.25, swapped: false, ringT: 0 };
    vfx?.triggerWave(3.2, 0xffe866, 0.55, 0.45);
    vfx?.spawnBurst(14, 0xfff08a, 4.6, 3.6);
    return true;
  }

  window.__pbHeroEvolve = (heroId, slug, playFx = true) => evolveHero(heroId, slug, playFx);
  window.__pbHeroSyncStage = (heroId, slug) => {
    if (!heroId || !slug || heroId !== curHeroId) return;
    if (!HERO_STAGES[heroId]?.[slug]) return;
    if (evoAnim) {
      if (evoAnim.targetSlug === slug) return;
      evoAnim = null;
    }
    if (slug === activeSlug) return;
    evolveHero(heroId, slug, false);
  };

  // Called once per frame from mobs-CSkD45_y.js after hero root is positioned/rotated/emissive-set
  window.__pbHeroEvoTick = function heroEvoTick(k$, heroProfile, dt, urFn, frFn, Q) {
    if (!k$?.root || !heroProfile?.id) return;
    const heroId = heroProfile.id;
    if (heroId === 'bulbizarre' || !HERO_STAGES[heroId]) return;
    if (urFn) savedUr = urFn;
    if (frFn) savedFr = frFn;

    if (k$.root !== curRoot || heroId !== curHeroId) {
      resetForNewRoot(k$, heroId);
    }

    // Track current speed from root world position
    const p = k$.root.position;
    if (lastPos && dt > 0.0001) {
      const dist = Math.hypot(p.x - lastPos.x, p.z - lastPos.z);
      const rawSpd = dist / dt;
      if (rawSpd < 40) smoothSpeed += (rawSpd - smoothSpeed) * Math.min(1, dt * 12);
    } else {
      lastPos = { x: p.x, z: p.z };
    }
    lastPos.x = p.x;
    lastPos.z = p.z;

    // Sync target stage from RPG run
    const rpg = window.__pbRpg;
    const hData = rpg?.db?.heroes?.[heroId];
    const targetSlug = (rpg?.run?.heroId === heroId && hData?.evoChain?.[rpg.run.stageIdx]?.slug)
      ? hData.evoChain[rpg.run.stageIdx].slug
      : null;

    if (targetSlug && !activeSlug && !evoAnim) {
      // Initial spawn sync: start in 1st form immediately
      const meta = HERO_STAGES[heroId]?.[targetSlug];
      if (!meta?.final) {
        ensureLoaded(heroId, targetSlug).then(() => {
          if (curHeroId === heroId && !evoAnim) applyStageVisibility(targetSlug);
        });
      }
      applyStageVisibility(targetSlug);
    }

    const now = performance.now() / 1000;
    let evoPop = 1;
    let evoGlowCol = 0;
    let evoGlowAmt = 0;
    let evoHop = 0;

    if (evoAnim) {
      evoAnim.t += dt;
      const u = Math.min(1, evoAnim.t / evoAnim.dur);
      if (u < 0.52) {
        const k = u / 0.52;
        const pulse = 0.5 + 0.5 * Math.sin(u * 38);
        evoGlowCol = pulse > 0.5 ? 0xffffff : 0xffe45a;
        evoGlowAmt = 0.25 + k * 0.95 * (0.65 + 0.35 * pulse);
        evoPop = 1 + Math.sin(u * 28) * 0.06 * k;
        evoHop = Math.sin(k * Math.PI * 0.5) * 0.26;
        evoAnim.ringT -= dt;
        if (evoAnim.ringT <= 0) {
          evoAnim.ringT = 0.16;
          vfx?.triggerWave(1.6 + k * 2.2, 0xffe866, 0.36, 0.35 + k * 0.55);
          vfx?.spawnBurst(3, 0xfff08a, 3.4, 3.2);
        }
      } else {
        if (!evoAnim.swapped) {
          evoAnim.swapped = true;
          const nextMeta = HERO_STAGES[heroId]?.[evoAnim.targetSlug];
          applyStageVisibility(evoAnim.targetSlug);
          vfx?.triggerWave(4.6, 0xffffff, 0.55, 0.55);
          vfx?.spawnBurst(20, 0xffef78, 7.0, 4.6);
          if (nextMeta?.cry) playCry(nextMeta.cry, 0.65);
        }
        const k = (u - 0.52) / 0.48;
        evoPop = 0.72 + 0.28 * k + Math.sin(k * Math.PI) * 0.18;
        evoGlowCol = 0xfff2a6;
        evoGlowAmt = Math.max(0, (1 - k) * 0.85);
        evoHop = Math.max(0, (1 - k) * 0.22);
      }
      if (u >= 1) evoAnim = null;
    }

    const meta = HERO_STAGES[heroId]?.[activeSlug];
    const customEntry = activeSlug && stageEntries[activeSlug] && !stageEntries[activeSlug].missing
      ? stageEntries[activeSlug]
      : null;
    const atkState = window.__pbStageMoves?.getAttackAnimState?.() || null;
    const chgK = window.__pbStageMoves?.getChargeState?.() ?? -1;
    const isAttack = atkState || !!(Q?.act && Q.act.type !== 'dodge');

    if (customEntry && !meta?.final) {
      // Pre-evolution GLB active: animate bones, bounce, hop, pitch, twist, roll, charge & emissive!
      const res = customEntry.updateRig(dt, smoothSpeed, isAttack, now);
      const bob = typeof res === 'object' && res ? res.hop : (res || 0);
      let pitch = typeof res === 'object' && res ? res.pitch : 0;
      const yawOff = typeof res === 'object' && res ? res.yaw : 0;
      const roll = typeof res === 'object' && res ? res.roll : 0;
      let chgSq = 1;
      if (chgK >= 0) {
        pitch -= 0.16 + chgK * 0.18;
        chgSq = 1 - Math.sin(chgK * Math.PI * 0.5) * 0.12;
      }
      customEntry.scene.scale.set(
        customEntry.baseScale.x * evoPop * (2 - chgSq),
        customEntry.baseScale.y * evoPop * chgSq,
        customEntry.baseScale.z * evoPop * (2 - chgSq)
      );
      customEntry.scene.position.y = customEntry.baseY + bob + evoHop;
      customEntry.scene.rotation.order = 'YXZ';
      customEntry.scene.rotation.set(pitch, yawOff, roll);
      if (evoGlowAmt > 0.01) {
        customEntry.mon.setEmissive(evoGlowCol, evoGlowAmt);
      } else if (chgK >= 0) {
        customEntry.mon.setEmissive(chgK >= 0.78 ? 0xffe866 : 0xffae42, 0.14 + chgK * 0.34);
      } else if (Q?.flash > 0) {
        const hasCol = Q.flashC != null && Q.flashC !== 16777215;
        customEntry.mon.setEmissive(hasCol ? Q.flashC : 0xffffff, 0.85);
      } else if (atkState && atkState.color) {
        customEntry.mon.setEmissive(atkState.color, Math.min(0.28, (1 - atkState.t / Math.max(0.1, atkState.dur)) * 0.28));
      } else {
        customEntry.mon.setEmissive(0, 0);
      }
    } else if (meta && !meta.final && meta.fallbackScale) {
      // Pre-evolution fallback (e.g. Charcadet before custom GLB exists): scale down + dynamic lunge/hop!
      k$.root.scale.multiplyScalar(meta.fallbackScale * evoPop);
      if (atkState) {
        const u = Math.min(1, atkState.t / Math.max(0.1, atkState.dur));
        const strike = Math.sin(u * Math.PI);
        k$.root.position.y += (atkState.style === 'bounce' ? 1.3 : 0.28) * strike;
        k$.root.rotation.x += (atkState.style === 'dash' || atkState.style === 'peck' ? 0.36 : 0.16) * strike;
        k$.root.rotation.y += (atkState.style === 'spin' ? u * Math.PI * 2 : 0);
      }
      if (evoGlowAmt > 0.01) curOrigMon.setEmissive(evoGlowCol, evoGlowAmt);
    } else if (evoGlowAmt > 0.01) {
      // Final form popping in during evolution animation
      k$.root.scale.multiplyScalar(evoPop);
      curOrigMon.setEmissive(evoGlowCol, evoGlowAmt);
    }

    vfx?.update(dt);
  };

  // --- Character Select Evolution Switcher (for testing any evolution stage!) ---
  const PREVIEW_CHAINS = {
    bulbizarre: [
      { slug: 'bulbasaur', name: 'Bulbasaur', lv: 5,  base: 'bulbizarre', attente: 'model_skeleton|001aidle', entree: 'model_skeleton|001fight_b', pre: true, portrait: 'assets/portraits/bulbizarre.png', cry: 'assets/audio/cry_bulbizarre.ogg' },
      { slug: 'ivysaur',   name: 'Ivysaur',   lv: 16, base: 'ivysaur',    attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/ivysaur.png',    cry: 'assets/audio/cry_ivysaur.ogg' },
      { slug: 'venusaur',  name: 'Venusaur',  lv: 32, base: 'venusaur',   attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/venusaur.png',   cry: 'assets/audio/cry_venusaur.ogg' },
    ],
    brasegali: [
      { slug: 'torchic',   name: 'Torchic',   lv: 5,  base: 'torchic',     attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/torchic.png',   cry: 'assets/audio/cry_torchic.ogg' },
      { slug: 'combusken', name: 'Combusken', lv: 16, base: 'combusken',   attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/combusken.png', cry: 'assets/audio/cry_combusken.ogg' },
      { slug: 'blaziken',  name: 'Blaziken',  lv: 36, base: 'blaziken_za', attente: 'za_00001_battlewait01_loop', entree: 'za_00300_roar01', pre: false, portrait: 'assets/portraits/brasegali.webp', cry: 'assets/audio/cry_brasegali.m4a' },
    ],
    forgelina: [
      { slug: 'tinkatink', name: 'Tinkatink', lv: 5,  base: 'tinkatink', glbQ: '?v=2', attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/tinkatink.png', cry: 'assets/audio/cry_tinkatink.ogg' },
      { slug: 'tinkatuff', name: 'Tinkatuff', lv: 24, base: 'tinkatuff', glbQ: '?v=2', attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/tinkatuff.png', cry: 'assets/audio/cry_tinkatuff.ogg' },
      { slug: 'tinkaton',  name: 'Tinkaton',  lv: 38, base: 'tinkaton',  attente: 'sv_battlewait01_loop', entree: 'sv_roar01', pre: false, portrait: 'assets/portraits/forgelina.webp', cry: 'assets/audio/cry_forgelina.m4a' },
    ],
    lucario: [
      { slug: 'riolu',   name: 'Riolu',   lv: 5,  base: 'riolu',      attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/riolu.png', cry: 'assets/audio/cry_riolu.ogg' },
      { slug: 'lucario', name: 'Lucario', lv: 25, base: 'lucario_za', attente: 'sv_battlewait01_loop', entree: 'sv_roar01', pre: false, portrait: 'assets/portraits/lucario.webp', cry: 'assets/audio/cry_lucario.m4a' },
    ],
    amphinobi: [
      { slug: 'froakie',   name: 'Froakie',   lv: 5,  base: 'froakie',      attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/froakie.png',   cry: 'assets/audio/cry_froakie.ogg' },
      { slug: 'frogadier', name: 'Frogadier', lv: 16, base: 'frogadier',    attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/frogadier.png', cry: 'assets/audio/cry_frogadier.ogg' },
      { slug: 'greninja',  name: 'Greninja',  lv: 36, base: 'amphinobi_za', attente: 'sv_battlewait01_loop', entree: 'sv_roar01', pre: false, portrait: 'assets/portraits/amphinobi.webp', cry: 'assets/audio/cry_amphinobi.m4a' },
    ],
    sarmurai: [
      { slug: 'wimpod',    name: 'Wimpod',    lv: 5,  base: 'wimpod',   attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/wimpod.png', cry: 'assets/audio/cry_wimpod.ogg' },
      { slug: 'golisopod', name: 'Golisopod', lv: 30, base: 'sarmurai', attente: 'sv_battlewait01_loop', entree: 'sv_roar01', pre: false, portrait: 'assets/portraits/sarmurai.webp', cry: 'assets/audio/cry_sarmurai.m4a' },
    ],
    cizayox: [
      { slug: 'scyther', name: 'Scyther', lv: 5,  base: 'scyther',    attente: 'idle', entree: 'idle', pre: true, portrait: 'assets/portraits/scyther.png', cry: 'assets/audio/cry_scyther.ogg' },
      { slug: 'scizor',  name: 'Scizor',  lv: 25, base: 'cizayox_za', attente: 'sv_battlewait01_loop', entree: 'sv_appeal01', pre: false, portrait: 'assets/portraits/cizayox.webp', cry: 'assets/audio/cry_cizayox.m4a' },
    ],
    malvalame: [
      { slug: 'charcadet', name: 'Charcadet', lv: 5,  base: 'malvalame', attente: 'sv_battlewait01_loop', entree: 'sv_roar01', pre: false, portrait: 'assets/portraits/charcadet.png', cry: 'assets/audio/cry_charcadet.ogg' },
      { slug: 'ceruledge', name: 'Ceruledge', lv: 25, base: 'malvalame', attente: 'sv_battlewait01_loop', entree: 'sv_roar01', pre: false, portrait: 'assets/portraits/malvalame.webp', cry: 'assets/audio/cry_malvalame.m4a' },
    ],
  };

  let selBar = null;
  let lastSelHero = '';
  const selectedIdxByHero = {};

  function ensureSelBar() {
    if (selBar && selBar.isConnected) return selBar;
    const vue = document.querySelector('.xhModele');
    if (!vue) return null;
    if (!document.getElementById('pbSelEvoCss')) {
      const st = document.createElement('style');
      st.id = 'pbSelEvoCss';
      st.textContent = `
        #pbSelEvoBar {
          position: relative; z-index: 40; display: flex; flex-wrap: wrap;
          align-items: center; justify-content: center; gap: 6px;
          margin: 8px auto 2px; padding: 5px 8px; border-radius: 999px;
          background: rgba(10, 16, 28, 0.82); border: 1px solid rgba(255, 216, 90, 0.45);
          backdrop-filter: blur(6px); font: 700 12px/1.1 system-ui, sans-serif;
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4); width: fit-content;
        }
        #pbSelEvoBar button {
          border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.08);
          color: #dce6f5; border-radius: 999px; padding: 5px 11px; cursor: pointer;
          font: 700 11.5px/1 system-ui, sans-serif; transition: all .15s ease;
        }
        #pbSelEvoBar button:hover { border-color: #ffd85a; color: #fff; background: rgba(255,216,90,0.2); }
        #pbSelEvoBar button.on {
          background: linear-gradient(180deg, #ffe27a, #e2a929);
          border-color: #fff2b3; color: #161820;
        }
        #pbSelStatCard {
          margin: 6px 0 4px; padding: 6px 10px; border-radius: 10px;
          background: rgba(10, 16, 28, 0.72); border: 1px solid rgba(255, 216, 90, 0.28);
          display: flex; align-items: center; gap: 10px;
          font-family: system-ui, sans-serif; color: #e8eef8;
        }
        #pbSelStatCard svg { flex: 0 0 96px; width: 96px; height: 86px; overflow: visible; }
        #pbSelStatCard .stInfo { flex: 1; min-width: 0; font-size: 10.5px; line-height: 1.25; }
        #pbSelStatCard .stHead { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; }
        #pbSelStatCard .stHead b { font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; color: #ffd85a; }
        #pbSelStatCard .stRole { font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 99px; background: rgba(124, 245, 255, 0.16); color: #7cf5ff; border: 1px solid rgba(124, 245, 255, 0.35); white-space: nowrap; }
        #pbSelStatCard .stGrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px 8px; font-size: 10px; }
        #pbSelStatCard .stRow { display: flex; justify-content: space-between; color: #b9c9de; }
        #pbSelStatCard .stRow b { color: #fff; font-weight: 700; }
        #pbSelStatCard .stLeg { margin-top: 3px; font-size: 9.5px; color: #8ea4c2; display: flex; gap: 8px; align-items: center; }
        #pbSelStatCard .stLeg i { display: inline-block; width: 10px; height: 2px; vertical-align: middle; margin-right: 3px; }
        #pbSelStatCard .stAbils { margin-top: 4px; padding-top: 4px; border-top: 1px solid rgba(255,255,255,0.10); display: flex; flex-wrap: wrap; gap: 3px 5px; font-size: 9.5px; align-items: center; }
        #pbSelStatCard .abBadge { padding: 1px 6px; border-radius: 99px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18); color: #e8eef8; font-weight: 700; cursor: help; }
        #pbSelStatCard .abBadge.secret { background: rgba(180, 120, 255, 0.14); border: 1px dashed rgba(205, 160, 255, 0.65); color: #d8b8ff; }
        #pbSelStatCard .abBadge small { opacity: 0.78; font-weight: 600; margin-left: 2px; }
        .xhFiche { display: flex !important; flex-direction: column !important; max-height: calc(100vh - 104px); overflow: hidden !important; }
        .xhFiche > .pbFicheBody { flex: 1 1 auto; min-height: 0; overflow-y: auto; scrollbar-width: thin; padding-right: 6px; }
        .xhFiche > .xhBtns { flex: 0 0 auto; margin-top: 8px !important; padding-top: 6px; }
        .xhFiche .xhKit { margin-top: 6px !important; padding-top: 6px !important; }
        .xhFiche .xhReflexes { margin-top: 6px !important; padding-top: 6px !important; }
        .xhFiche .xhMeds > div { position: relative; }
        .xhFiche .xhMeds .pbMoveIco {
          width: 30px; height: 30px; border-radius: 50%;
          display: inline-flex; align-items: center; justify-content: center;
          flex: 0 0 30px; font-size: 15px;
          box-shadow: inset 0 0 0 1.5px rgba(255,255,255,0.45), 0 2px 6px rgba(0,0,0,0.45);
          background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.35), rgba(0,0,0,0.35));
        }
        .xhFiche .xhMeds .pbMoveIco svg { width: 17px; height: 17px; display: block; }
        #pbMoveTip {
          position: fixed; z-index: 9999; pointer-events: none; display: none;
          width: 280px; padding: 10px 12px; border-radius: 10px;
          background: rgba(12, 16, 28, 0.96); border: 1.5px solid rgba(255, 224, 130, 0.55);
          box-shadow: 0 8px 26px rgba(0,0,0,0.68); color: #e8eef8;
          font: 500 11.5px/1.38 system-ui, sans-serif;
        }
        #pbMoveTip .mtHead { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 4px; }
        #pbMoveTip .mtHead b { font-size: 13px; color: #fff; }
        #pbMoveTip .mtType { font-size: 9.5px; font-weight: 800; padding: 1px 6px; border-radius: 99px; color: #fff; text-transform: uppercase; letter-spacing: 0.04em; }
        #pbMoveTip .mtMeta { font-size: 10px; color: #9fb2cc; margin-bottom: 5px; display: flex; gap: 8px; flex-wrap: wrap; }
        #pbMoveTip .mtDesc { color: #e8eef8; margin-bottom: 4px; }
        #pbMoveTip .mtBox {
          margin-top: 6px; padding: 5px 7px; border-radius: 6px;
          background: rgba(255, 216, 74, 0.09); border: 1px solid rgba(255, 216, 74, 0.35);
          font-size: 10.5px; color: #ffe8a3;
        }
        #pbMoveTip .mtBox b { color: #fff2a6; }
        #pbMoveTip .mtBox.cyan {
          background: rgba(124, 245, 255, 0.09); border-color: rgba(124, 245, 255, 0.35); color: #b8f6ff;
        }
        #pbMoveTip .mtBox.cyan b { color: #e2fbff; }
      `;
      document.head.appendChild(st);
    }
    selBar = document.createElement('div');
    selBar.id = 'pbSelEvoBar';
    // Stop pointerdown/pointerup/mousedown bubbling so .xhModele doesn't call setPointerCapture() and swallow clicks!
    for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'click']) {
      selBar.addEventListener(ev, (e) => e.stopPropagation());
    }
    vue.appendChild(selBar);
    return selBar;
  }

  function applySelectStage(heroId, idx) {
    const chain = PREVIEW_CHAINS[heroId];
    const sp = window.__pbSelectPreview;
    if (!chain || !sp?.api || !sp?.modeles) return;
    const clamped = ((idx % chain.length) + chain.length) % chain.length;
    const st = chain[clamped];
    selectedIdxByHero[heroId] = clamped;

    // Persist chosen start stage for testing so clicking Play starts directly in this form!
    try {
      sessionStorage.setItem('pokeborne.testStage.' + heroId, String(clamped));
    } catch {}

    // Swap model config in M[heroId] and reload 3D preview immediately
    sp.modeles[heroId] = {
      base: st.base,
      glbQ: st.glbQ || '',
      attente: st.attente,
      entree: st.entree,
      pre: st.pre,
      cry: st.cry,
    };
    sp.api.vider();
    sp.api.montrer(heroId, true, false);

    // Update hero title & 4 move labels + custom SVG icons inside .xhFiche
    syncFicheKit(heroId, clamped, st.name);
    const onThumb = document.querySelector('.xhT.on img');
    if (onThumb && st.portrait) onThumb.src = st.portrait;

    renderStatDiagram(heroId, clamped);
    renderSelBar(heroId);
  }

  const MOVE_TYPE_BG = {
    Normal:   'linear-gradient(135deg,#cfc9b4,#7b7665)',
    Fire:     'linear-gradient(135deg,#ff8e3c,#c42b14)',
    Water:    'linear-gradient(135deg,#5cc4ff,#1c56c8)',
    Grass:    'linear-gradient(135deg,#78ef68,#1e8438)',
    Poison:   'linear-gradient(135deg,#d26aff,#6b1ea8)',
    Bug:      'linear-gradient(135deg,#b8e43e,#5d7c12)',
    Fairy:    'linear-gradient(135deg,#ff9ee0,#b43484)',
    Steel:    'linear-gradient(135deg,#d4e4f4,#5d7088)',
    Fighting: 'linear-gradient(135deg,#f27858,#9c2214)',
    Flying:   'linear-gradient(135deg,#b4e0ff,#487ec2)',
    Dark:     'linear-gradient(135deg,#8d7ab8,#2d2244)',
    Ghost:    'linear-gradient(135deg,#b084f0,#4c2688)',
    Ground:   'linear-gradient(135deg,#ecc874,#8c6622)',
  };

  const MOVE_SVGS = {
    'Flame Charge':  '<path d="M4 17l5-5M3 12l4-4"/><path d="M13 4c3 3 6 5 6 9a5.5 5.5 0 1 1-11 0c0-2 1-4 2.5-5.5 0 1.8.8 2.8 1.8 2.8-.6-2 .1-4.3.7-6.3z"/>',
    'Clear Smog':    '<path d="M6 17a3.5 3.5 0 0 1 0-7 4.5 4.5 0 0 1 8.5-1.5A3 3 0 1 1 17 17H6z"/><circle cx="18" cy="6" r="1.5"/><path d="M18 2v1M18 9v1M14 6h1M21 6h1"/>',
    'Will-O-Wisp':   '<path d="M12 3c2.5 2.5 3 5 1 7.5 1.5.5 3 2.2 3 4a4 4 0 1 1-8 0c0-2.5 2-4 2.5-6.5.5 1 1 1.5 1.5 1.5-.3-2-.2-4.2 0-6.5z"/><circle cx="6" cy="8" r="1.2"/><circle cx="18" cy="10" r="1"/>',
    'Flare Blitz':   '<path d="M12 2l2.5 4.5L19 5l-1.5 5L22 12l-4.5 2 1.5 5-4.5-1.5L12 22l-2.5-4.5L5 19l1.5-5L2 12l4.5-2L5 5l4.5 1.5z"/><circle cx="12" cy="12" r="3.2"/>',
    'Skitter Smack': '<path d="M4 13l5-3 3 2 5-3 3 2"/><path d="M7 17l3-3M14 16l3 2M10 8L8 5M14 8l2-3"/>',
    'Sand Attack':   '<path d="M3 16c4-2 6 2 10 0s5-2 8 0"/><circle cx="7" cy="9" r="1"/><circle cx="12" cy="7" r="1.2"/><circle cx="16" cy="10" r="1"/><circle cx="10" cy="12" r=".9"/>',
    'Struggle Bug':  '<ellipse cx="12" cy="12" rx="4" ry="5.5"/><path d="M8 9L4 6M16 9l4-3M8 15l-4 3M16 15l4 3M10 6.5L9 3M14 6.5L15 3"/>',
    'Leech Life':    '<path d="M12 3c2 4 6 7 6 11a6 6 0 1 1-12 0c0-4 4-7 6-11z"/><path d="M9 14l2 2 4-4"/>',
    'Scratch':       '<path d="M5 18L13 5M9.5 19.5L17.5 6.5M14 20.5L20.5 10"/>',
    'Double Kick':   '<path d="M4 18l5-6 3 2"/><path d="M11 19l5-8 4-2"/><circle cx="19" cy="6" r="2"/>',
    'Flamethrower':  '<path d="M3 14c3-1 5-4 8-4 2 0 3 2 6 1 2-.7 3-2 4-4 0 5-2 9-6 11-3 1.5-8 1-12-4z"/><path d="M14 8c1-2 3-3 5-3"/>',
    'Brick Break':   '<rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M12 6l-2 5 4 2-2 5M3 12h7M14 12h7"/>',
    'Bulk Up':       '<path d="M6 17v-5a4 4 0 0 1 4-4h1l1-2 2 2h1a4 4 0 0 1 4 4v5"/><path d="M4 19h16M12 10v6M9 13h6"/>',
    'Astonish':      '<circle cx="12" cy="12" r="8"/><circle cx="9.5" cy="10.5" r="1.1"/><circle cx="14.5" cy="10.5" r="1.1"/><path d="M9 16c1.5-1.5 4.5-1.5 6 0"/>',
    'Brutal Swing':  '<path d="M4 13a8 8 0 1 1 2.5 5.8"/><path d="M15 6l4-2 1 4-4 2z"/>',
    'Draining Kiss': '<path d="M12 19s-6.5-4.2-6.5-9a3.5 3.5 0 0 1 6.5-2A3.5 3.5 0 0 1 18.5 10c0 4.8-6.5 9-6.5 9z"/><path d="M12 4V2M8 5L7 3M16 5l1-2"/>',
    'Play Rough':    '<path d="M12 3l2.2 4.8L19.5 8.5l-3.8 3.6.9 5.2L12 14.8l-4.6 2.5.9-5.2L4.5 8.5l5.3-.7z"/><path d="M4 19l4-1M16 18l4 1"/>',
    'Metal Claw':    '<path d="M4 19c4-6 8-11 13-15l-2 7M9 20c3-5 7-9 11-12l-1 6"/>',
    'Quick Attack':  '<path d="M13 2L4 13h7l-1 9 10-12h-7l0-8z"/>',
    'Force Palm':    '<path d="M7 13V6M10 12V4M13 12V5M16 13V7M7 13c0 4 2 7 5 7s5-3 5-6v-1"/><circle cx="12" cy="15" r="1.6"/>',
    'Detect':        '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/>',
    'Reversal':      '<path d="M17 4l4 4-4 4"/><path d="M3 10a5 5 0 0 1 5-2h13"/><path d="M7 20l-4-4 4-4"/><path d="M21 14a5 5 0 0 1-5 2H3"/>',
    'Pound':         '<circle cx="12" cy="11" r="6"/><path d="M6 19h12M9 17l-2 2M15 17l2 2"/>',
    'Water Pulse':   '<circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="12" r="5.8"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 2.5"/>',
    'Liquidation':   '<path d="M4 6l12 12M14 14l4 4M17 11l3 3"/><path d="M6 18c2-1 3-3 5-3s3 2 5 1"/>',
    'Aerial Ace':    '<path d="M3 18L19 4M7 19l11-9M15 4h4v4"/>',
    'Smokescreen':   '<circle cx="8" cy="14" r="4"/><circle cx="14" cy="10" r="4.5"/><circle cx="17" cy="15" r="3"/>',
    'Hydro Pump':    '<path d="M2 9h14l4-3v12l-4-3H2z"/><path d="M6 12h7"/>',
    'Wing Attack':   '<path d="M3 15c3-7 9-11 18-10-3 6-8 10-14 12l-4-2z"/><path d="M9 12l5-3M10 15l6-3"/>',
    'Swords Dance':  '<path d="M12 3l1.5 9L12 15l-1.5-3zM12 15v5M9 17h6"/><path d="M5 9l4 4M19 9l-4 4"/>',
    'X-Scissor':     '<path d="M4 4l16 16M20 4L4 20M8 4H4v4M16 4h4v4"/>',
    'Vine Whip':     '<path d="M4 20c3-2 4-7 8-7s5-5 8-9"/><path d="M10 13c-1-3 1-5 3-5-1 2-1 4-3 5z"/>',
    'Razor Leaf':    '<path d="M20 4C11 4 5 9 4 20c11-1 16-7 16-16z"/><path d="M4 20l10-10"/>',
    'Leech Seed':    '<ellipse cx="12" cy="14" rx="4.5" ry="5.5"/><path d="M12 8.5V4M12 6c2-2 4-2 5 0-1 1.5-3 1.5-5 0zM12 6c-2-2-4-2-5 0 1 1.5 3 1.5 5 0z"/>',
    'Seed Bomb':     '<circle cx="12" cy="14" r="5.5"/><path d="M12 8.5V5M10 4l2 1 2-1M5 10l2 1M19 10l-2 1M6 19l1.5-1.5M18 19l-1.5-1.5"/>',
    'Take Down':     '<path d="M3 13h12M11 8l6 5-6 5"/><path d="M19 6v12"/>',
    'Synthesis':     '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>',
    'Giga Drain':    '<path d="M12 20c-4-4-7-7-7-11a7 7 0 0 1 14 0c0 4-3 7-7 11z"/><path d="M9 11l3-3 3 3M12 8v7"/>',
    'Power Whip':    '<path d="M3 19c3-8 8-12 14-12 2 0 3 1 3 3s-2 3-4 2c-3-1-5 2-6 7"/><circle cx="19" cy="8" r="2"/>',
    'Sludge Bomb':   '<circle cx="10" cy="14" r="5"/><circle cx="17" cy="9" r="3"/><circle cx="16" cy="18" r="2"/><path d="M8 12l2-1"/>',
    'Solar Beam':    '<path d="M2 12h16M14 7l6 5-6 5"/><path d="M6 6v12"/>',
  };

  function getMoveSvg(move) {
    const s = 'fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"';
    const body = MOVE_SVGS[move?.name] || '<circle cx="12" cy="12" r="6"/>';
    return `<svg viewBox="0 0 24 24" ${s}>${body}</svg>`;
  }

  let moveTipEl = null;
  function ensureMoveTip() {
    if (moveTipEl) return moveTipEl;
    moveTipEl = document.createElement('div');
    moveTipEl.id = 'pbMoveTip';
    document.body.appendChild(moveTipEl);
    return moveTipEl;
  }

  function buildMoveTipHtml(slug, m, slotIdx, keyLbl) {
    const sm = window.__pbStageMoves;
    const hCfg = sm?.HEAVY_MODES?.[slug];
    const cEx = sm?.COMBO_EXTRAS?.[slug];
    const tBg = MOVE_TYPE_BG[m.type] || MOVE_TYPE_BG.Normal;
    const meta = [
      `<span><b>[${keyLbl}]</b></span>`,
      m.dmg > 0 ? `<span>Sebzés: <b>${m.dmg}</b></span>` : '',
      m.range > 0 ? `<span>Táv: <b>${m.range}m</b></span>` : '',
      m.cd ? `<span>CD: <b>${m.cd}s</b></span>` : '',
    ].filter(Boolean).join('');

    let extra = '';
    if (slotIdx === 0) {
      extra += `<div class="mtBox"><b>5-ütéses kombó:</b> nyomd egymás után (${keyLbl}) → 1.0× → 1.12× → 1.28× → 1.45× → <b>1.90× FINISHER</b> (1.30× hatótáv).</div>`;
      if (cEx) {
        extra += `<div class="mtBox cyan"><b>Combo Charger — ${cEx.label}:</b> minden találat +22% (az 5. +34%). 100%-nál <b>[RMB]</b> Heavy Attack süti el!</div>`;
      }
    } else if (slotIdx === 1) {
      if (hCfg?.mode === 'perfect') {
        const p1 = Math.round(hCfg.pMin * 100), p2 = Math.round(hCfg.pMax * 100);
        extra += `<div class="mtBox"><b>Töltés (${hCfg.label} — PERFECT):</b> tartsd nyomva [RMB]-t és engedd el az arany zónában (${p1}–${p2}%) → <b>2.6× sebzés, 1.48× hatótáv!</b></div>`;
      } else if (hCfg?.mode === 'multi') {
        extra += `<div class="mtBox"><b>Töltés (${hCfg.label} — 3 fázis):</b> tartsd nyomva [RMB]-t → I. <b>1.28×</b> → II. <b>1.72×</b> → III. MAX <b>2.40×</b> sebzés.</div>`;
      } else {
        extra += `<div class="mtBox"><b>Töltés (${hCfg?.label || 'SURGE'} — gyors):</b> rövid [RMB] nyomva tartás → akár <b>2.10×</b> sebzés & nagyobb hatótáv.</div>`;
      }
      if (cEx) {
        extra += `<div class="mtBox cyan"><b>100% Combo Charger (${cEx.label}):</b> ha a LMB csík tele van, ez a Heavy <b>1.45×</b> sebzést, <b>1.30×</b> hatótávot és ezt adja: <b>${cEx.desc}</b></div>`;
      }
    } else {
      if (m.status) extra += `<div class="mtBox"><b>Állapot:</b> ${m.status}${m.dur ? ` (${m.dur}s)` : ''}</div>`;
      if (m.buff) extra += `<div class="mtBox cyan"><b>Buff:</b> ${m.buff}${m.buffDur ? ` (${m.buffDur}s)` : ''}</div>`;
      if (m.healPct) extra += `<div class="mtBox cyan"><b>Életelszívás:</b> a sebzés <b>${Math.round(m.healPct * 100)}%</b>-át visszagyógyítja.</div>`;
      if (m.healMaxPct) extra += `<div class="mtBox cyan"><b>Gyógyítás:</b> <b>${Math.round(m.healMaxPct * 100)}%</b> Max HP.</div>`;
    }

    return `<div class="mtHead"><b>${m.name}</b><span class="mtType" style="background:${tBg}">${m.type}</span></div>
      <div class="mtMeta">${meta}</div>
      <div class="mtDesc">${m.desc || ''}</div>${extra}`;
  }

  function showMoveTip(cell, html) {
    const tip = ensureMoveTip();
    tip.innerHTML = html;
    tip.style.display = 'block';
    const r = cell.getBoundingClientRect();
    const tw = tip.offsetWidth || 280;
    const th = tip.offsetHeight || 120;
    let left = r.left - tw - 12;
    if (left < 10) left = Math.min(window.innerWidth - tw - 10, r.right + 12);
    let top = r.top + r.height * 0.5 - th * 0.5;
    top = Math.max(10, Math.min(window.innerHeight - th - 10, top));
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  }

  function hideMoveTip() {
    if (moveTipEl) moveTipEl.style.display = 'none';
  }

  function syncFicheKit(heroId, stageIdx, displayName) {
    const fiche = document.querySelector('.xhFiche');
    const chain = PREVIEW_CHAINS[heroId];
    const st = chain?.[Math.min(stageIdx || 0, chain.length - 1)];
    if (!fiche || !st) return;
    const title = fiche.querySelector('h1, h2, .xhNom');
    if (title && (displayName || st.name)) title.textContent = displayName || st.name;
    const kit = window.__pbStageMoves?.STAGE_KITS?.[st.slug];
    if (!kit) return;
    const meds = fiche.querySelectorAll('.xhMeds > div');
    const keys = ['LMB', 'RMB', 'Q', 'E'];
    for (let i = 0; i < 4 && meds[i] && kit[i]; i++) {
      const m = kit[i];
      const cell = meds[i];
      const bEl = cell.querySelector('b');
      const sEl = cell.querySelector('span');
      if (bEl) bEl.textContent = m.name;
      if (sEl) sEl.textContent = keys[i];
      cell.removeAttribute('title');
      cell.style.cursor = 'help';
      const tipHtml = buildMoveTipHtml(st.slug, m, i, keys[i]);
      cell.onmouseenter = () => showMoveTip(cell, tipHtml);
      cell.onmouseleave = hideMoveTip;
      let ico = cell.querySelector('.pbMoveIco');
      if (!ico) {
        const oldIco = cell.querySelector('img, svg, i');
        ico = document.createElement('span');
        ico.className = 'pbMoveIco';
        if (oldIco && oldIco !== bEl && oldIco !== sEl) {
          oldIco.replaceWith(ico);
        } else {
          cell.insertBefore(ico, cell.firstChild);
        }
      }
      ico.style.background = MOVE_TYPE_BG[m.type] || MOVE_TYPE_BG.Normal;
      ico.innerHTML = getMoveSvg(m);
    }
  }

  function classifyRole(base) {
    const { hp, atk, def, spa, spd, spe } = base;
    const bulk = (hp + def + spd) / 3;
    const offMax = Math.max(atk, spa);
    if (spe >= 95 && offMax >= 90) return atk > spa * 1.15 ? 'Gyors Fizikai' : spa > atk * 1.15 ? 'Gyors Speciális' : 'Speedster';
    if (spe >= 75 && spe > atk && spe > spa) return 'Gyors / Mozgékony';
    if (bulk >= offMax * 1.08 && bulk >= 60) return def > spd * 1.15 ? 'Fizikai Tank' : spd > def * 1.15 ? 'Spec. Tank' : 'Tank / Fal';
    if (atk >= spa * 1.18) return bulk >= 80 ? 'Bruiser (ATK)' : 'Fizikai Támadó';
    if (spa >= atk * 1.18) return bulk >= 80 ? 'Tankos Spec.' : 'Speciális Támadó';
    return 'Vegyes / Egyensúly';
  }

  function buildRadarSvg(base, finalBase) {
    const cx = 66, cy = 59, R = 42, maxStat = 150;
    const axes = [
      ['hp', 'HP'],
      ['atk', 'ATK'],
      ['def', 'DEF'],
      ['spe', 'SPE'],
      ['spd', 'SPD'],
      ['spa', 'SPA'],
    ];
    const pt = (i, val) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 6;
      const r = (Math.min(maxStat, Math.max(10, val)) / maxStat) * R;
      return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r];
    };
    const polyPts = (st) => axes.map(([k], i) => pt(i, st[k]).map((v) => v.toFixed(1)).join(',')).join(' ');
    const rings = [0.33, 0.66, 1.0].map((f) => {
      const pts = axes.map((_, i) => pt(i, maxStat * f).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>`;
    }).join('');
    const spokes = axes.map((_, i) => {
      const [x, y] = pt(i, maxStat);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.10)" stroke-width="1"/>`;
    }).join('');
    const labels = axes.map(([k, lbl], i) => {
      const [x, y] = pt(i, maxStat * 1.24);
      return `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" fill="#cfd9ea" font-size="8.5" font-weight="800">${lbl}</text>`;
    }).join('');
    const dots = axes.map(([k], i) => {
      const [x, y] = pt(i, base[k]);
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#ffe27a" stroke="#101624" stroke-width="1"/>`;
    }).join('');
    const finalPoly = finalBase && finalBase !== base
      ? `<polygon points="${polyPts(finalBase)}" fill="rgba(124,245,255,0.10)" stroke="rgba(124,245,255,0.65)" stroke-width="1.2" stroke-dasharray="3 2"/>`
      : '';

    return `<svg viewBox="0 0 132 118" aria-label="Stat diagram">${rings}${spokes}${finalPoly}<polygon points="${polyPts(base)}" fill="rgba(255,216,74,0.32)" stroke="#ffd84a" stroke-width="1.8"/>${dots}${labels}</svg>`;
  }

  function renderStatDiagram(heroId, stageIdx = null) {
    const fiche = document.querySelector('.xhFiche');
    const h = window.__pbRpg?.db?.heroes?.[heroId];
    if (!fiche || !h?.evoChain?.length) return;
    ensureSelBar(); // ensures #pbSelEvoCss is injected
    const idx = stageIdx ?? (selectedIdxByHero[heroId] ?? 0);
    const cur = h.evoChain[Math.min(idx, h.evoChain.length - 1)] || h.evoChain[0];
    const fin = h.evoChain[h.evoChain.length - 1];
    if (!cur?.base) return;

    const b = cur.base;
    const bst = b.hp + b.atk + b.def + b.spa + b.spd + b.spe;
    const showFinal = fin && fin.slug !== cur.slug && fin.base;
    let card = document.getElementById('pbSelStatCard');
    // Wrap scrollable content above .xhBtns so the scrollbar NEVER touches the 3 action buttons!
    let body = fiche.querySelector(':scope > .pbFicheBody');
    const btns = fiche.querySelector(':scope > .xhBtns');
    if (btns && !body) {
      body = document.createElement('div');
      body.className = 'pbFicheBody';
      while (fiche.firstChild && fiche.firstChild !== btns) {
        body.appendChild(fiche.firstChild);
      }
      fiche.insertBefore(body, btns);
    }
    const targetParent = body || fiche;
    if (!card || !targetParent.contains(card)) {
      card = document.createElement('div');
      card.id = 'pbSelStatCard';
      const ref = targetParent.querySelector('.xhReflexes');
      if (ref) targetParent.insertBefore(card, ref);
      else targetParent.appendChild(card);
    }

    const abils = cur.abilities || h.abilities || [];
    const abilsHtml = abils.length
      ? `<div class="stAbils">` +
          abils.map((a) => {
            const safeEff = String(a.effect || '').replace(/"/g, '&quot;');
            if (a.hidden) {
              return `<span class="abBadge secret" title="${safeEff}">🔒 ${a.name} <small>(Secret)</small></span>`;
            }
            return `<span class="abBadge" title="${safeEff}">${a.name}</span>`;
          }).join('') +
        `</div>`
      : '';

    card.innerHTML =
      buildRadarSvg(b, showFinal ? fin.base : null) +
      `<div class="stInfo">
        <div class="stHead"><b>Stat / EV · BST ${bst}</b><span class="stRole">${classifyRole(b)}</span></div>
        <div class="stGrid">
          <div class="stRow"><span>HP</span><b>${b.hp}</b></div>
          <div class="stRow"><span>SPA</span><b>${b.spa}</b></div>
          <div class="stRow"><span>ATK</span><b>${b.atk}</b></div>
          <div class="stRow"><span>SPD</span><b>${b.spd}</b></div>
          <div class="stRow"><span>DEF</span><b>${b.def}</b></div>
          <div class="stRow"><span>SPE</span><b>${b.spe}</b></div>
        </div>
        ${showFinal ? `<div class="stLeg"><span><i style="background:#ffd84a"></i>${cur.nameEn}</span><span><i style="border-top:2px dashed #7cf5ff;height:0"></i>${fin.nameEn}</span></div>` : ''}
        ${abilsHtml}
      </div>`;
    syncFicheKit(heroId, idx, cur.nameEn);
  }

  function renderSelBar(heroId) {
    const chain = PREVIEW_CHAINS[heroId];
    const bar = ensureSelBar();
    if (!bar) return;
    if (!chain || chain.length < 2) {
      bar.style.display = 'none';
      return;
    }
    bar.style.display = 'flex';
    const cur = selectedIdxByHero[heroId] ?? 0;
    bar.innerHTML =
      `<button data-step="-1" title="Előző forma">◀</button>` +
      chain.map((st, i) => `<button data-idx="${i}" class="${i === cur ? 'on' : ''}">${st.name}${i > 0 ? ` <small style="opacity:.75">Lv.${st.lv}</small>` : ''}</button>`).join('') +
      `<button data-step="1" title="Következő forma">▶</button>`;

    bar.querySelectorAll('[data-idx]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        applySelectStage(heroId, Number(btn.dataset.idx));
      };
    });
    bar.querySelectorAll('[data-step]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        applySelectStage(heroId, cur + Number(btn.dataset.step));
      };
    });
  }

  // Synchronous hook called immediately after .xhFiche.innerHTML = Ae() — zero flash/jump!
  window.__pbRenderFicheCard = function renderFicheCard(heroId) {
    if (!heroId) return;
    if (selectedIdxByHero[heroId] === undefined) {
      let saved = 0;
      try { saved = Number(sessionStorage.getItem('pokeborne.testStage.' + heroId) || 0) || 0; } catch {}
      selectedIdxByHero[heroId] = saved;
    }
    renderStatDiagram(heroId, selectedIdxByHero[heroId]);
  };

  setInterval(() => {
    const sp = window.__pbSelectPreview;
    if (!sp?.heroId || !document.querySelector('.xhModele')) {
      lastSelHero = '';
      hideMoveTip();
      return;
    }
    if (sp.heroId !== lastSelHero || !document.getElementById('pbSelEvoBar')) {
      lastSelHero = sp.heroId;
      if (selectedIdxByHero[sp.heroId] === undefined) {
        let saved = 0;
        try { saved = Number(sessionStorage.getItem('pokeborne.testStage.' + sp.heroId) || 0) || 0; } catch {}
        selectedIdxByHero[sp.heroId] = saved;
      }
      renderSelBar(sp.heroId);
      renderStatDiagram(sp.heroId, selectedIdxByHero[sp.heroId]);
      if (selectedIdxByHero[sp.heroId] > 0) {
        applySelectStage(sp.heroId, selectedIdxByHero[sp.heroId]);
      }
    } else if (!document.getElementById('pbSelStatCard') && window.__pbRpg?.db) {
      renderStatDiagram(sp.heroId, selectedIdxByHero[sp.heroId] ?? 0);
    }
  }, 260);
})();
