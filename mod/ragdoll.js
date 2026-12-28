/* global window, document, performance, requestAnimationFrame */
/**
 * Pokeborne — Native Verlet Skeleton & Polygon Ragdoll Hook
 *
 * Uses the game's REAL built-in Verlet bone + skinned-polygon terrain collision
 * solver (`pj` / `mj` / `ote` exposed via `window.__pbNativeRagdoll`):
 *  - ALL enemy Pokémon deaths trigger real skeleton ragdoll (death anim skipped!)
 *  - Player death triggers the exact same real skeleton ragdoll (restored on respawn)
 *  - Conserves exact killing-blow direction & force (origin + damage/strong scaling)
 *
 * Strictly lives in mod/ — zero edits to public/.
 */
import {
  qt as Group,
  ro as Vector3,
  an as Quaternion,
} from './assets/three.core-Dp-eO7LC.js';

(function () {
  'use strict';

  const lastHits = new WeakMap(); // mob -> { origin: { x, z }, force, t }
  let lastHurt = { origin: null, force: 1.25, t: 0 };
  let hooksInstalled = false;
  let playerRag = null; // { holder, fakeMob, rag, srcMesh }
  let wasDead = false;

  const _vPos = new Vector3();
  const _vScale = new Vector3();
  const _qWorld = new Quaternion();

  // Record exact hit origin (x, z) and scaled force for every enemy hit
  function recordMobHit(mob, dmg, strong, originX, originZ) {
    if (!mob) return;
    const ctx = window.__pbCombat;
    const hp = ctx?.HERO?.position;
    const ox = Number.isFinite(originX) ? originX : (hp?.x ?? (mob.x || 0) - 1);
    const oz = Number.isFinite(originZ) ? originZ : (hp?.z ?? (mob.z || 0));
    const force = Math.max(0.75, Math.min(1.65, 0.75 + (dmg || 15) * 0.011 + (strong ? 0.35 : 0)));
    lastHits.set(mob, { origin: { x: ox, z: oz }, force, t: performance.now() });
  }

  function recordPlayerHurt(e) {
    const ctx = window.__pbCombat;
    const hp = ctx?.HERO?.position;
    if (!hp) return;
    let best = null, bd = 18;
    for (const r of ctx?.TARGETS || []) {
      if (!r?.alive) continue;
      const d = Math.hypot((r.x || 0) - hp.x, (r.z || 0) - hp.z);
      if (d < bd) { bd = d; best = r; }
    }
    const force = Math.max(0.8, Math.min(1.65, 0.8 + (e?.dmg || 15) * 0.012));
    if (best) {
      lastHurt = { origin: { x: best.x, z: best.z }, force, t: performance.now() };
    } else if (ctx?.bossTargetable?.() && ctx?.B) {
      lastHurt = { origin: { x: ctx.B.x, z: ctx.B.z }, force: Math.min(1.8, force + 0.25), t: performance.now() };
    }
  }

  // Called synchronously by patched `vte(e)` when an enemy dies!
  window.__pbGetRagdollBlow = function getRagdollBlow(mob) {
    const h = mob && lastHits.get(mob);
    if (h && performance.now() - h.t < 4000) {
      return h;
    }
    const hp = window.__pbCombat?.HERO?.position;
    return {
      origin: hp ? { x: hp.x, z: hp.z } : null,
      force: 1.15,
    };
  };

  // Clone SkinnedMesh hierarchy with freshly rebound Skeleton for detached player ragdoll
  function cloneSkinnedHierarchy(src) {
    const clone = src.clone(true);
    const srcList = [];
    const dstList = [];
    src.traverse((o) => srcList.push(o));
    clone.traverse((o) => dstList.push(o));

    const srcToDst = new Map();
    const boneByName = new Map();
    for (let i = 0; i < srcList.length && i < dstList.length; i++) {
      srcToDst.set(srcList[i], dstList[i]);
      if (dstList[i].isBone && dstList[i].name) boneByName.set(dstList[i].name, dstList[i]);
      if (dstList[i].isMesh) dstList[i].frustumCulled = false;
    }
    for (let i = 0; i < srcList.length && i < dstList.length; i++) {
      const so = srcList[i];
      const do_ = dstList[i];
      if (so.isSkinnedMesh && do_.isSkinnedMesh && so.skeleton?.clone) {
        try {
          const newBones = so.skeleton.bones.map((sb) => srcToDst.get(sb) || boneByName.get(sb.name) || sb);
          do_.skeleton = so.skeleton.clone();
          do_.skeleton.bones = newBones;
          do_.bind(do_.skeleton, do_.bindMatrix);
        } catch {}
      }
    }
    return clone;
  }

  function clearPlayerRagdoll() {
    if (!playerRag) return;
    playerRag.holder?.parent?.remove(playerRag.holder);
    if (playerRag.srcMesh) playerRag.srcMesh.visible = true;
    playerRag = null;
  }

  // Called synchronously by patched `E2()` when the player dies!
  window.__pbOnPlayerDeath = function onPlayerDeath() {
    const nr = window.__pbNativeRagdoll;
    const ctx = window.__pbCombat;
    const scene = window.__pbRender?.scene;
    const srcMesh = ctx?.HERO?.modele?.() || ctx?.HERO?.root || window.__hero?.HERO?.modele?.();
    if (!nr?.create || !scene || !srcMesh?.isObject3D) return false;

    clearPlayerRagdoll();
    try {
      srcMesh.updateWorldMatrix(true, false);
      srcMesh.matrixWorld.decompose(_vPos, _qWorld, _vScale);
      const clone = cloneSkinnedHierarchy(srcMesh);
      const holder = new Group();
      holder.name = 'pb_player_verlet_ragdoll';
      holder.position.copy(_vPos);
      holder.quaternion.copy(_qWorld);
      holder.scale.copy(_vScale);
      clone.position.set(0, 0, 0);
      clone.quaternion.identity();
      clone.scale.set(1, 1, 1);
      holder.add(clone);
      scene.add(holder);
      holder.updateMatrixWorld(true);

      const blow = (performance.now() - lastHurt.t < 4000 && lastHurt.origin)
        ? lastHurt
        : {
            origin: {
              x: _vPos.x + Math.sin(ctx?.H?.yaw || 0) * 2,
              z: _vPos.z + Math.cos(ctx?.H?.yaw || 0) * 2,
            },
            force: 1.35,
          };

      const fakeMob = { L: { root: holder, mon: null }, r: 0.55 };
      const rag = nr.create(fakeMob, blow.origin, blow.force);
      if (!rag) {
        holder.parent?.remove(holder);
        return false;
      }
      rag.duree = 6.0; // stay slumped on death screen
      srcMesh.visible = false;
      playerRag = { holder, fakeMob, rag, srcMesh };
      wasDead = true;
      return true;
    } catch (err) {
      console.warn('[Pokeborne Ragdoll] player ragdoll failed:', err);
      return false;
    }
  };

  function installHooks() {
    if (hooksInstalled) return;
    if (window.__ev?.on) {
      hooksInstalled = true;
      window.__ev.on('hit', (e) => {
        const ctx = window.__pbCombat;
        recordMobHit(e?.target, e?.dmg, e?.strong, e?.x ?? ctx?.HERO?.position?.x, e?.z ?? ctx?.HERO?.position?.z);
      });
      window.__ev.on('hurt', recordPlayerHurt);
    }
    // Also chain window.__pbEnemyHit so exact blow origin (r, i) from mobs.js is always captured!
    if (typeof window.__pbEnemyHit === 'function' && !window.__pbEnemyHit._pbRagWrapped) {
      const prev = window.__pbEnemyHit;
      const wrapped = function (e, dmg, strong, ox, oz, opts, fx) {
        recordMobHit(e, dmg, strong, ox, oz);
        return prev.apply(this, arguments);
      };
      wrapped._pbRagWrapped = true;
      window.__pbEnemyHit = wrapped;
    }
  }

  let lastTs = performance.now();
  function tick(ts) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    installHooks();

    const st = window.__pbState;
    const isDead = !!(st?.S?.dead || (st?.P && st.P.max > 0 && st.P.hp <= 0));

    if (playerRag) {
      if (isDead) {
        if (playerRag.srcMesh.visible) playerRag.srcMesh.visible = false;
        window.__pbNativeRagdoll?.step?.(playerRag.fakeMob, playerRag.rag, dt);
      } else {
        clearPlayerRagdoll();
        wasDead = false;
      }
    } else if (isDead && !wasDead) {
      // Fallback catch if HP hit 0 outside E2()
      wasDead = true;
      window.__pbOnPlayerDeath?.();
    } else if (!isDead && wasDead) {
      wasDead = false;
    }
  }

  requestAnimationFrame(tick);
  window.__pbRagdoll = {
    get activePlayer() { return !!playerRag; },
  };
  console.log('[Pokeborne Ragdoll] Native Verlet skeleton+polygon ragdoll enabled for ALL deaths.');
})();
