/*
 * Pokeborne Soulslike Controls & Combat Impact Rework
 * --------------------------------------------------
 * - True Soulslike KBM + Gamepad presets (Soulslike / Sekiro / Original)
 * - Shift + LMB = Heavy / Charged Attack (KBM)
 * - 240ms Soulslike Input Buffering (KB, Mouse & Gamepad)
 * - Expedition mode Space = Roll / Tap-Dodge & Hold-Sprint fix
 * - Desktop Gamepad Dual-Rumble haptics
 * - Amplified Hitstop, Trauma Camera Shake, FOV Punch, Dutch Roll Tilt,
 *   Impact Frames, Radial Impact Burst, Directional Blood Vignette,
 *   Chromatic Aberration Split, Desaturation Shock, Low-HP Heartbeat,
 *   Enhanced Damage Numbers, and Layered Low-End SFX Punch!
 * - In-game settings menu: press F9 or click the compact "SOULS" badge.
 */
(() => {
  'use strict';
  if (window.__pbSoulsMod) return;

  const STORAGE_KEY = 'pokeborne.soulslike.v2';

  const DEFAULTS = {
    preset: 'soulslike', // 'soulslike' | 'sekiro' | 'original'
    impact: 1.25,        // 0..2 overall multiplier
    hitstop: 1.1,        // 0..2 freeze-frame multiplier
    shake: 1.15,         // 0..2 camera shake & tilt multiplier
    fx: 0.9,             // 0..2 directional blood vignette / enemy FX
    audio: 1.15,         // 0..2 enemy light/heavy pain SFX + cries
    bufferMs: 240,       // 0..360ms input buffer window
    screenFlash: false,  // OFF by default: no annoying screen flashes!
    impactFrames: false, // OFF by default: no inverted screen flash!
    enemyCry: true,      // pitched-down Pokémon pain cry on heavy hits!
    rumble: true,        // desktop gamepad dual-rumble
    lowHpPulse: true,    // pulsing crimson border + soft heartbeat below 30% HP
    shiftHeavy: true,    // Shift + LMB triggers heavy/charged attack
    hudBadge: true,      // show tiny bottom-left SOULS button
  };

  const PRESETS = {
    soulslike: {
      label: 'Soulslike (Elden Ring / DS)',
      desc: 'Space: Roulade/Sprint · LMB: Könnyű · RMB / Shift+LMB: Erős · Shift: Block/Parry · Q/E: Skill 1/2 · Middle Click / Tab: Lock-on · F: Exec/Interakció · R: Gyógyítás · C: Ugrás | Pad: RB/RT támadás, LB block, B roulade, X gyógyítás, Y exec, R3 lock',
      kb: {
        haut: ['KeyW', '', ''],
        bas: ['KeyS', '', ''],
        gauche: ['KeyA', '', ''],
        droite: ['KeyD', '', ''],
        leger: ['Mouse0', 'KeyJ', ''],
        lourd: ['Mouse2', 'KeyK', ''],
        esquive: ['Space', '', ''],
        garde: ['ShiftLeft', 'Mouse4', 'KeyL'],
        ct1: ['KeyQ', 'KeyU', ''],
        ct2: ['KeyE', 'KeyI', ''],
        exec: ['KeyF', '', ''],
        baie: ['KeyR', '', ''],
        mega: ['KeyX', 'KeyM', ''],
        verrou: ['Mouse1', 'Tab', 'Mouse3'],
        saut: ['KeyC', 'ControlLeft', ''],
        sprint: ['', '', ''],
        pokedex: ['KeyP', '', ''],
        carte: ['KeyV', '', ''],
        build: ['KeyB', '', ''],
      },
      // Gamepad indices (Switch-style POS from gamepad-WDmY9Pfv.js:
      // SOUTH=0 (A/Cross), EAST=1 (B/Circle), WEST=2 (X/Square), NORTH=3 (Y/Triangle),
      // L=4 (LB/L1), R=5 (RB/R1), ZL=6 (LT/L2), ZR=7 (RT/R2), L3=10, R3=11, UP=12)
      pad: {
        leger: 5,   // RB / R1
        lourd: 7,   // RT / R2
        garde: 4,   // LB / L1
        ct1: 6,     // LT / L2
        esquive: 1, // B / Circle
        saut: 0,    // A / Cross
        baie: 2,    // X / Square
        exec: 3,    // Y / Triangle
        ct2: 12,    // D-pad Up
        verrou: 11, // R3
        sprint: 10, // L3
      },
    },
    sekiro: {
      label: 'Sekiro-stílus',
      desc: 'RMB: Parry/Block · LMB: Könnyű · F: Erős · Space: Roulade/Kitérés · Shift: Sprint · Q: Lock-on · E: Exec · R: Gyógyítás · 1/2: CT | Pad: RB támadás, LB parry, B kitérés, RT erős, LT CT1',
      kb: {
        haut: ['KeyW', '', ''],
        bas: ['KeyS', '', ''],
        gauche: ['KeyA', '', ''],
        droite: ['KeyD', '', ''],
        leger: ['Mouse0', 'KeyJ', ''],
        lourd: ['KeyF', 'KeyK', ''],
        esquive: ['Space', '', ''],
        garde: ['Mouse2', 'Mouse4', 'KeyL'],
        ct1: ['Digit1', 'KeyZ', ''],
        ct2: ['Digit2', 'Mouse3', ''],
        exec: ['KeyE', '', ''],
        baie: ['KeyR', '', ''],
        mega: ['KeyX', 'KeyM', ''],
        verrou: ['KeyQ', 'Mouse1', 'Tab'],
        saut: ['KeyC', 'ControlLeft', ''],
        sprint: ['ShiftLeft', '', ''],
        pokedex: ['KeyP', '', ''],
        carte: ['KeyV', '', ''],
        build: ['KeyB', '', ''],
      },
      pad: {
        leger: 5,   // RB / R1
        lourd: 7,   // RT / R2
        garde: 4,   // LB / L1
        ct1: 6,     // LT / L2
        esquive: 1, // B / Circle
        saut: 0,    // A / Cross
        baie: 2,    // X / Square
        exec: 3,    // Y / Triangle
        ct2: 12,    // D-pad Up
        verrou: 11, // R3
        sprint: 10, // L3
      },
    },
    original: {
      label: 'Eredeti Pokeborne',
      desc: 'A játék eredeti billentyű- és kontroller-kiosztása.',
      kb: null,
      pad: null,
    },
  };

  function loadCfg() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return { ...DEFAULTS };
      return { ...DEFAULTS, ...saved };
    } catch {
      return { ...DEFAULTS };
    }
  }

  const cfg = loadCfg();
  function saveCfg() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch {}
  }

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  // --- Audio helper using the game's real downloaded SFX bank ---
  const SFX_LAST = new Map();
  const CRY_MISSING = new Set();
  function playSfx(name, vol = 0.5, rate = 1, bus = 'impact', minGapMs = 35, noFallbackErr = false) {
    if (cfg.audio <= 0.01) return;
    if (CRY_MISSING.has(name)) return;
    const now = performance.now();
    if (now - (SFX_LAST.get(name) || 0) < minGapMs) return;
    SFX_LAST.set(name, now);
    const v = clamp(vol * cfg.audio, 0, 1.35);
    if (typeof window.__pbPlay === 'function') {
      try {
        window.__pbPlay(name, {
          bus,
          vol: v,
          rate: rate * (0.95 + Math.random() * 0.1),
          rateVar: 0.03,
          slow: false,
        });
        return;
      } catch {}
    }
    try {
      const a = new Audio(`assets/audio/${name}.m4a`);
      a.volume = Math.min(1, v * 0.65);
      a.playbackRate = rate;
      if (noFallbackErr) a.addEventListener('error', () => CRY_MISSING.add(name), { once: true });
      a.play().catch(() => {});
    } catch {}
  }

  function playEnemyPainCry(kind, vol = 0.45, heavy = true) {
    if (!cfg.enemyCry || !kind) return;
    const name = `cry_${String(kind).toLowerCase().replace(/^mega_/, '')}`;
    // Heavy hits pitch the cry down so it sounds like a wounded yelp!
    const rate = heavy ? 0.72 + Math.random() * 0.08 : 1.04 + Math.random() * 0.08;
    playSfx(name, vol, rate, 'impact', heavy ? 340 : 650, true);
  }

  // --- Crisp Web Audio API Hit Transient Synthesizer (cuts right through muffled audio!) ---
  let synthCtx = null;
  let noiseBuf = null;
  let comboCount = 0;
  let comboResetAt = 0;

  function getAudioCtx() {
    try {
      const gameCtx = window.__pbAudio?.ctx?.();
      if (gameCtx && gameCtx.state !== 'closed') {
        if (gameCtx.state === 'suspended') gameCtx.resume().catch(() => {});
        return gameCtx;
      }
      if (!synthCtx || synthCtx.state === 'closed') {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        synthCtx = new AC();
      }
      if (synthCtx.state === 'suspended') synthCtx.resume().catch(() => {});
      return synthCtx;
    } catch {
      return null;
    }
  }

  function getNoiseBuffer(ctx) {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
    const len = Math.floor(ctx.sampleRate * 0.25);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function synthCrispHit(kind = 'light') {
    if (cfg.audio <= 0.01) return;
    const ctx = getAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const perfNow = performance.now();
    if (perfNow < comboResetAt) comboCount = Math.min(6, comboCount + 1);
    else comboCount = 0;
    comboResetAt = perfNow + 1250;
    const pitchUp = 1 + comboCount * 0.045;
    const gainScale = clamp(cfg.audio * 0.55, 0, 1.1);

    const master = ctx.createGain();
    master.gain.setValueAtTime(gainScale, now);
    master.connect(ctx.destination);

    // 1. Sharp 0ms high-frequency CRACK (the "it CONNECTED!" transient)
    const crack = ctx.createBufferSource();
    crack.buffer = getNoiseBuffer(ctx);
    const filt = ctx.createBiquadFilter();
    const crackGain = ctx.createGain();
    if (kind === 'heavy') {
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(2400 * (0.95 + Math.random() * 0.1), now);
      filt.frequency.exponentialRampToValueAtTime(680, now + 0.085);
      filt.Q.setValueAtTime(1.1, now);
      crackGain.gain.setValueAtTime(0.95, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      crack.connect(filt);
      filt.connect(crackGain);
      crackGain.connect(master);
      crack.start(now);
      crack.stop(now + 0.11);

      // 2. Crisp metallic "confirm" zing (like Sekiro/Elden Ring poise crack)
      const zing = ctx.createOscillator();
      const zingGain = ctx.createGain();
      zing.type = 'triangle';
      zing.frequency.setValueAtTime(1320 * pitchUp, now);
      zing.frequency.exponentialRampToValueAtTime(760, now + 0.11);
      zingGain.gain.setValueAtTime(0.32, now);
      zingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      zing.connect(zingGain);
      zingGain.connect(master);
      zing.start(now);
      zing.stop(now + 0.14);

      // 3. Tight, clean chest punch (NO muddy rumble tail)
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(175, now);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.13);
      subGain.gain.setValueAtTime(0.95, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      sub.connect(subGain);
      subGain.connect(master);
      sub.start(now);
      sub.stop(now + 0.16);
    } else if (kind === 'parry') {
      const bell = ctx.createOscillator();
      const bell2 = ctx.createOscillator();
      const bellGain = ctx.createGain();
      bell.type = 'triangle';
      bell2.type = 'sine';
      bell.frequency.setValueAtTime(1760, now);
      bell2.frequency.setValueAtTime(2637, now);
      bellGain.gain.setValueAtTime(0.45, now);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      bell.connect(bellGain);
      bell2.connect(bellGain);
      bellGain.connect(master);
      bell.start(now);
      bell2.start(now);
      bell.stop(now + 0.34);
      bell2.stop(now + 0.34);
    } else {
      // LIGHT hit: snappy high whip-crack + quick bright tick!
      filt.type = 'highpass';
      filt.frequency.setValueAtTime(2800 * pitchUp, now);
      filt.Q.setValueAtTime(1.4, now);
      crackGain.gain.setValueAtTime(0.55, now);
      crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
      crack.connect(filt);
      filt.connect(crackGain);
      crackGain.connect(master);
      crack.start(now);
      crack.stop(now + 0.05);

      const snap = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snap.type = 'triangle';
      snap.frequency.setValueAtTime(620 * pitchUp, now);
      snap.frequency.exponentialRampToValueAtTime(165, now + 0.055);
      snapGain.gain.setValueAtTime(0.42, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      snap.connect(snapGain);
      snapGain.connect(master);
      snap.start(now);
      snap.stop(now + 0.075);
    }
  }

  // --- Desktop Gamepad Dual-Rumble ---
  function rumble(strong = 0.5, weak = 0.3, duration = 120) {
    if (!cfg.rumble) return;
    const scale = clamp(cfg.impact, 0, 1.6);
    const sm = clamp(strong * scale, 0, 1);
    const wm = clamp(weak * scale, 0, 1);
    try {
      const pads = navigator.getGamepads?.() || [];
      for (const pad of pads) {
        if (!pad || !pad.connected) continue;
        const act = pad.vibrationActuator;
        if (act && typeof act.playEffect === 'function') {
          act
            .playEffect('dual-rumble', {
              startDelay: 0,
              duration: Math.round(clamp(duration, 25, 600)),
              strongMagnitude: sm,
              weakMagnitude: wm,
            })
            .catch(() => {});
        }
      }
    } catch {}
  }

  // --- GPU Overlay Elements & Enhanced Impact CSS ---
  const styleEl = document.createElement('style');
  styleEl.id = 'pb-souls-style';
  styleEl.textContent = `
    #pbSoulsFx {
      position: fixed; inset: 0; pointer-events: none; z-index: 42; overflow: hidden;
    }
    #pbSoulsBlood, #pbSoulsFlash, #pbSoulsBurst, #pbSoulsChroma, #pbSoulsLowHp {
      position: absolute; inset: 0; pointer-events: none; opacity: 0;
      will-change: opacity, transform;
    }
    #pbSoulsBlood {
      background: radial-gradient(circle at var(--bx, 50%) var(--by, 50%),
        rgba(220, 20, 20, 0) 32%,
        rgba(175, 8, 16, 0.52) 68%,
        rgba(110, 0, 8, 0.92) 100%);
      mix-blend-mode: normal;
    }
    #pbSoulsFlash {
      background: radial-gradient(circle at 50% 50%, var(--fc, rgba(255,255,255,0.85)) 0%, rgba(255,255,255,0) 70%);
      mix-blend-mode: screen;
    }
    #pbSoulsBurst {
      display: flex; align-items: center; justify-content: center;
    }
    #pbSoulsBurst::before {
      content: ''; width: 170px; height: 170px; border-radius: 50%;
      border: 5px solid var(--rc, rgba(255, 224, 128, 0.95));
      box-shadow: 0 0 36px var(--rc, rgba(255, 224, 128, 0.7)), inset 0 0 22px var(--rc, rgba(255, 200, 90, 0.4));
      transform: scale(var(--rs, 0.35));
      opacity: var(--ro, 0);
      transition: none;
    }
    #pbSoulsChroma {
      box-shadow:
        inset 12px 0 34px rgba(255, 24, 48, 0.65),
        inset -12px 0 34px rgba(24, 210, 255, 0.55),
        inset 0 6px 26px rgba(255, 255, 255, 0.25);
      mix-blend-mode: screen;
    }
    #pbSoulsLowHp {
      background: radial-gradient(circle at 50% 50%,
        rgba(140, 0, 0, 0) 46%,
        rgba(150, 0, 12, 0.42) 78%,
        rgba(95, 0, 8, 0.85) 100%);
    }
    #pbSoulsLines {
      position: absolute; inset: -12%; pointer-events: none; opacity: 0;
      background: repeating-conic-gradient(
        from 0deg at 50% 50%,
        rgba(255,255,255,0) 0deg 8deg,
        rgba(255,244,200,0.45) 8.4deg 9.1deg,
        rgba(255,255,255,0) 9.5deg 18deg
      );
      -webkit-mask-image: radial-gradient(circle at 50% 50%, transparent 26%, black 62%);
      mask-image: radial-gradient(circle at 50% 50%, transparent 26%, black 62%);
      mix-blend-mode: screen;
    }
    #pbSoulsToast {
      position: fixed; left: 50%; bottom: 16%; transform: translateX(-50%) translateY(10px);
      background: rgba(12, 10, 16, 0.9); color: #f6e7c1;
      border: 1px solid rgba(232, 181, 74, 0.55);
      padding: 8px 18px; border-radius: 6px;
      font: 700 13px/1.2 'Barlow Semi Condensed', system-ui, sans-serif;
      letter-spacing: .06em; text-transform: uppercase;
      opacity: 0; pointer-events: none; z-index: 90;
      transition: opacity .2s ease, transform .2s ease;
      box-shadow: 0 8px 28px rgba(0,0,0,.55);
    }
    #pbSoulsToast.show { opacity: 1; transform: translateX(-50%) translateY(0); }

    /* Enhanced punchy damage numbers */
    @keyframes pbDmgPop {
      0% { transform: scale(1.62) rotate(-3deg); filter: brightness(1.75) drop-shadow(0 0 12px rgba(255, 220, 120, 0.85)); }
      45% { transform: scale(0.95) rotate(1deg); }
      100% { transform: scale(1) rotate(0); }
    }
    .dmgn b { animation: pbDmgPop .22s cubic-bezier(.15, .95, .25, 1) both; }
    .dmgn.crit b {
      font-size: 46px !important;
      filter: drop-shadow(0 0 14px rgba(255, 180, 40, 0.9)) drop-shadow(3px 4px #1a0d04) !important;
    }
    .dmgn.efficace b, .dmgn.faille b {
      filter: drop-shadow(0 0 12px rgba(255, 110, 35, 0.85)) drop-shadow(3px 4px #2a0e04) !important;
    }
    .dmgn.pare b {
      font-size: 28px !important;
      filter: drop-shadow(0 0 16px rgba(255, 220, 110, 0.95)) drop-shadow(2px 3px #1a0d04) !important;
    }

    /* Enemy & Boss HP bar violent shake/flash on hit */
    @keyframes pbBarHit {
      0% { transform: translateX(-5px) scaleY(1.38); filter: brightness(2.6) saturate(1.4); }
      28% { transform: translateX(5px) scaleY(1.18); filter: brightness(1.85); }
      60% { transform: translateX(-3px) scaleY(1.06); filter: brightness(1.25); }
      100% { transform: translateX(0) scaleY(1); filter: none; }
    }
    .pbBarHit { animation: pbBarHit .24s cubic-bezier(.15, .9, .25, 1) !important; }

    /* Compact mod button & settings panel */
    #pbSoulsBtn {
      position: fixed; left: 10px; bottom: 10px; z-index: 88;
      background: rgba(14, 12, 18, 0.72); color: #f1d48a;
      border: 1px solid rgba(232, 181, 74, 0.42);
      border-radius: 5px; padding: 4px 9px;
      font: 700 11px/1.2 system-ui, sans-serif; letter-spacing: .08em;
      cursor: pointer; backdrop-filter: blur(4px);
      transition: background .15s, border-color .15s, opacity .2s;
      opacity: 0.62;
    }
    #pbSoulsBtn:hover { opacity: 1; background: rgba(24, 20, 28, 0.92); border-color: #f1d48a; }
    #pbSoulsBtn.hidden { display: none; }

    #pbSoulsPanel {
      position: fixed; right: 18px; bottom: 18px; width: min(370px, calc(100vw - 36px));
      max-height: calc(100vh - 36px); overflow-y: auto; z-index: 95;
      background: rgba(11, 10, 15, 0.94); color: #ece7dc;
      border: 1px solid rgba(232, 181, 74, 0.48); border-radius: 10px;
      padding: 16px 18px; box-shadow: 0 20px 60px rgba(0,0,0,.78);
      font: 500 13px/1.4 system-ui, sans-serif;
      display: none; backdrop-filter: blur(8px);
    }
    #pbSoulsPanel.open { display: block; }
    #pbSoulsPanel header {
      display: flex; align-items: center; justify-content: space-between;
      border-bottom: 1px solid rgba(255,255,255,.1); padding-bottom: 10px; margin-bottom: 12px;
    }
    #pbSoulsPanel h2 {
      margin: 0; font: 800 14px/1 Cinzel, Georgia, serif; color: #f5d27a; letter-spacing: .08em;
    }
    #pbSoulsPanel .pbClose {
      background: none; border: 1px solid rgba(255,255,255,.2); color: #ddd;
      border-radius: 4px; width: 26px; height: 26px; cursor: pointer; font-size: 15px;
    }
    #pbSoulsPanel .pbPresets { display: flex; gap: 6px; margin-bottom: 8px; flex-wrap: wrap; }
    #pbSoulsPanel .pbPresets button, #pbSoulsPanel .pbTests button {
      flex: 1; min-width: 90px; padding: 7px 8px; border-radius: 6px;
      background: rgba(255,255,255,.06); color: #eee;
      border: 1px solid rgba(255,255,255,.16); cursor: pointer;
      font: 600 12px/1.2 system-ui, sans-serif;
    }
    #pbSoulsPanel .pbPresets button.active {
      background: rgba(232, 181, 74, 0.24); border-color: #e8b54a; color: #ffe7a3;
    }
    #pbSoulsPanel .pbDesc {
      font-size: 11px; color: #b7b1a6; background: rgba(255,255,255,.035);
      padding: 8px 10px; border-radius: 6px; margin-bottom: 12px; line-height: 1.45;
    }
    #pbSoulsPanel label.pbRow {
      display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 4px 10px;
      margin: 9px 0; font-size: 12px;
    }
    #pbSoulsPanel label.pbRow input[type="range"] {
      grid-column: 1 / -1; width: 100%; accent-color: #e8b54a; cursor: pointer;
    }
    #pbSoulsPanel label.pbChk {
      display: flex; align-items: center; gap: 8px; margin: 7px 0; font-size: 12px; cursor: pointer;
    }
    #pbSoulsPanel label.pbChk input { accent-color: #e8b54a; }
    #pbSoulsPanel .pbVal { color: #f5d27a; font-variant-numeric: tabular-nums; font-weight: 700; }
    #pbSoulsPanel .pbTests { display: flex; gap: 6px; margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.1); }
    #pbSoulsPanel .pbTests button:hover { background: rgba(232,181,74,.18); border-color: #e8b54a; }
    #pbSoulsPanel .pbSec {
      font-size: 10px; letter-spacing: .12em; text-transform: uppercase; color: #9c9484;
      margin: 12px 0 4px; font-weight: 700;
    }
    #pbSoulsPanel .pbHint { font-size: 10px; color: #8c8578; margin-top: 8px; text-align: center; }

    /* Hide all legacy Patch.gg / email-code account UI permanently */
    .cpt-patch, .lierP, .ajoutM, .cpt-ou, .cpt-mail { display: none !important; }

    /* Simple local username/password auth styles inside #cpt */
    .pb-auth-tabs {
      display: flex; gap: 6px; margin: 8px 0 12px;
    }
    .pb-auth-tabs button {
      flex: 1; padding: 8px 10px; border-radius: 6px; cursor: pointer;
      background: rgba(255,255,255,.06); color: #ddd;
      border: 1px solid rgba(255,255,255,.16);
      font: 700 13px/1.2 system-ui, sans-serif;
    }
    .pb-auth-tabs button.active {
      background: rgba(232,181,74,.24); border-color: #e8b54a; color: #ffe7a3;
    }
    .pb-auth-form {
      display: flex; flex-direction: column; gap: 10px;
    }
    .pb-auth-form label {
      display: flex; flex-direction: column; gap: 4px;
      font: 600 12px/1.2 system-ui, sans-serif; color: #d8d0c0;
    }
    .pb-auth-form input {
      width: 100%; box-sizing: border-box;
      padding: 10px 12px; border-radius: 6px;
      background: rgba(0,0,0,.45); color: #fff;
      border: 1px solid rgba(255,255,255,.22);
      font: 500 14px/1.2 system-ui, sans-serif;
    }
    .pb-auth-form input:focus { outline: none; border-color: #e8b54a; }
    .pb-auth-form button.go { width: 100%; padding: 11px; margin-top: 4px; font-weight: 700; cursor: pointer; }

    /* Ensure canvas supports smooth impact filter & micro Dutch tilt */
    canvas#c { will-change: transform, filter; transform-origin: 50% 50%; }
  `;
  document.head.appendChild(styleEl);

  const fxRoot = document.createElement('div');
  fxRoot.id = 'pbSoulsFx';
  fxRoot.innerHTML = `
    <div id="pbSoulsLowHp"></div>
    <div id="pbSoulsBlood"></div>
    <div id="pbSoulsLines"></div>
    <div id="pbSoulsBurst"></div>
    <div id="pbSoulsFlash"></div>
    <div id="pbSoulsChroma"></div>
  `;
  document.body.appendChild(fxRoot);

  const toastEl = document.createElement('div');
  toastEl.id = 'pbSoulsToast';
  document.body.appendChild(toastEl);

  const elLowHp = fxRoot.querySelector('#pbSoulsLowHp');
  const elBlood = fxRoot.querySelector('#pbSoulsBlood');
  const elLines = fxRoot.querySelector('#pbSoulsLines');
  const elBurst = fxRoot.querySelector('#pbSoulsBurst');
  const elFlash = fxRoot.querySelector('#pbSoulsFlash');
  const elChroma = fxRoot.querySelector('#pbSoulsChroma');

  let toastTimer = 0;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  // --- Visual Impact State (updated in one crisp rAF loop) ---
  const fx = {
    blood: 0,
    bloodX: 50,
    bloodY: 50,
    flash: 0,
    flashCol: 'rgba(255,244,210,0.9)',
    chroma: 0,
    lines: 0,
    burst: 0,
    burstScale: 0.3,
    burstCol: 'rgba(255,220,120,0.95)',
    tilt: 0,
    tiltVel: 0,
    zoomKick: 0,
    desat: 0,
    impactFrameT: 0,
    impactInvert: false,
    canvasDirty: false,
    heartbeatT: 0,
    lastHeartBeat: 0,
  };

  function getCanvas() {
    return document.getElementById('c');
  }

  function triggerImpactFrame(durationMs = 42, invert = true) {
    if (!cfg.impactFrames || cfg.fx <= 0.05) return;
    fx.impactFrameT = Math.max(fx.impactFrameT, durationMs / 1000);
    fx.impactInvert = invert;
  }

  function triggerBurst(color = 'rgba(255,220,120,0.95)', strength = 1) {
    if (cfg.fx <= 0.05) return;
    fx.burst = Math.max(fx.burst, clamp(strength * cfg.fx * 0.85, 0, 1));
    fx.burstScale = 0.28;
    fx.burstCol = color;
  }

  function applyHitstopAndShake(state, hitstopAdd, shakeAdd, punchAdd = 0, slowAdd = 0, fovKick = 0) {
    if (!state) return;
    const S = state.S;
    const imp = cfg.impact;
    if (S) {
      if (hitstopAdd > 0 && cfg.hitstop > 0) {
        const targetHs = Math.min(0.21, hitstopAdd * cfg.hitstop * Math.max(0.4, imp * 0.85));
        S.hitstop = Math.max(S.hitstop || 0, targetHs);
      }
      if (shakeAdd > 0 && cfg.shake > 0) {
        const targetSh = Math.min(1.6, shakeAdd * cfg.shake * Math.max(0.45, imp * 0.85));
        S.shake = Math.max(S.shake || 0, targetSh);
      }
      if (punchAdd > 0 && cfg.shake > 0) {
        S.punch = Math.max(S.punch || 0, Math.min(0.22, punchAdd * cfg.shake * imp));
      }
      if (slowAdd > 0 && cfg.hitstop > 0) {
        S.slowT = Math.max(S.slowT || 0, Math.min(0.32, slowAdd * cfg.hitstop));
      }
    }
    if (fovKick !== 0 && state.camFx && cfg.shake > 0) {
      state.camFx.fov = clamp((state.camFx.fov || 0) + fovKick * cfg.shake, -8, 12);
    }
  }

  // --- Native Enemy Hit-Juice Hook (hooks.jus) + Unmistakable Pain Reactions ---
  const barTimers = new WeakMap();
  function flashHpBar(el) {
    if (!el) return;
    el.classList.remove('pbBarHit');
    // Force reflow so rapid combo hits re-trigger the punch animation
    void el.offsetWidth;
    el.classList.add('pbBarHit');
    clearTimeout(barTimers.get(el));
    barTimers.set(el, setTimeout(() => el.classList.remove('pbBarHit'), 260));
  }

  function syncJusHook() {
    const st = window.__pbState;
    if (!st?.hooks) return;
    const imp = cfg.impact;
    if (imp <= 0.05) {
      st.hooks.jus = null;
      return;
    }
    st.hooks.jus = {
      flash: clamp(0.18 * Math.max(0.6, imp), 0.08, 0.34),
      gel: clamp(0.058 * Math.max(0.5, cfg.hitstop) * Math.max(0.6, imp), 0, 0.14),
      gelFort: clamp(0.115 * Math.max(0.5, cfg.hitstop) * Math.max(0.6, imp), 0, 0.22),
      tremble: clamp(0.28 * Math.max(0.5, cfg.shake) * Math.max(0.6, imp), 0, 0.65),
    };
  }

  // Called directly inside mobs-CSkD45_y.js F7() whenever a mob takes damage
  window.__pbEnemyHit = (e, dmg, strong, fromX, fromZ, opts, fxApi) => {
    if (!e || opts?.dot) return;
    const imp = cfg.impact;
    if (imp <= 0.05) return;

    const isHeavy = !!strong || dmg >= 48 || !!opts?.exec;

    // 1. Distinct enemy-body flash (overrides attack cue while flashing)
    //    LIGHT: snappy white-orange sting | HEAVY: long bold gold -> crimson pain glow
    const flashDur = (isHeavy ? 0.27 : 0.13) * clamp(imp, 0.5, 1.45);
    e.flash = Math.max(e.flash || 0, flashDur);
    const startCol = isHeavy ? 0xffe066 : 0xffd2a6;
    e.flashCol = startCol;
    setTimeout(() => {
      if (e.flash > 0.02 && e.flashCol === startCol) {
        e.flashCol = isHeavy ? 0xff141e : 0xff5a3c;
      }
    }, isHeavy ? 65 : 38);

    // 2. Real 3D impact particles & shockwave ring RIGHT ON the enemy's body!
    if (fxApi?.spark && e.L?.root) {
      const p = e.L.root.position.clone();
      p.y += (e.h || 1.4) * 0.58 + (e.d?.hover || 0) + (e.lift || 0);
      if (isHeavy) {
        fxApi.spark(p, 34, 0xff3028, 11.5, 3.2); // crimson pain burst
        fxApi.spark(p, 18, 0xffe066, 8.2, 2.5);  // hot gold sparks
        fxApi.ring?.(p, 1.55, 'yellow');
      } else {
        fxApi.spark(p, 13, 0xffc878, 6.2, 2.0);  // crisp light spark snap
        fxApi.ring?.(p, 0.68, 'blue');
      }
    }

    // 3. Distinct LIGHT vs HEAVY physical recoil & squash-stretch on native rig (e.pr)
    const pr = e.pr;
    if (pr) {
      const ang = Math.atan2(e.z - fromZ, e.x - fromX) - (e.yaw || 0);
      const power = (isHeavy ? 2.45 : 1.05) * clamp(imp, 0.4, 1.8) * (e.d?.boss ? 0.45 : e.d?.elite ? 0.72 : 1.15);
      pr.rxv = (pr.rxv || 0) - Math.cos(ang) * 14 * power;
      pr.rzv = (pr.rzv || 0) + Math.sin(ang) * 11 * power;
      pr.sqv = (pr.sqv || 0) - (isHeavy ? 10.5 : 5.5) * power;
      pr.yov = (pr.yov || 0) + (isHeavy ? 3.8 : 1.1) * power;
    }

    // 4. Extra physical knockback so HEAVY hits clearly send mobs reeling
    if (!e.d?.boss && !e.inflexible && e.st !== 'exec') {
      const dir = Math.atan2(e.z - fromZ, e.x - fromX);
      const push = (isHeavy ? 6.2 : 2.1) * clamp(imp, 0.4, 1.6) * (e.d?.elite ? 0.45 : 1);
      if (Math.hypot(e.kx || 0, e.kz || 0) < push) {
        e.kx = Math.cos(dir) * push;
        e.kz = Math.sin(dir) * push;
      }
    }

    // 5. Crisp LIGHT vs HEAVY contact audio + wounded Pokémon pain cry!
    if (isHeavy) {
      synthCrispHit('heavy');
      playSfx('impact_cut', 0.62, 1.12, 'attack', 65);
      playSfx(pick(['cine_strike_1', 'cine_strike_2']), 0.58, 1.04, 'impact', 80);
      playSfx('glass_snap', 0.42, 1.08, 'impact', 95);
      playSfx(pick(['gore_smash', 'heavy_1']), 0.44, 0.96, 'impact', 95);
      playEnemyPainCry(e.kind, 0.52, true);
    } else {
      synthCrispHit('light');
      playSfx(pick(['swing_hit_1', 'swing_hit_2', 'swing_hit_3']), 0.42, 1.24, 'impact', 42);
      playSfx('sword_slice', 0.28, 1.32, 'attack', 55);
      if (Math.random() < 0.2) playEnemyPainCry(e.kind, 0.18, false);
    }

    // 6. Punch & flash the enemy's floating HP bar immediately
    if (e.bar?.el) flashHpBar(e.bar.el);
  };

  // Called directly inside mobs-CSkD45_y.js Rp() whenever a boss takes damage
  window.__pbBossHit = (L, dmg, pos, opts, fxApi) => {
    if (!L) return;
    const imp = cfg.impact;
    if (imp <= 0.05) return;
    const isHeavy = dmg >= 28 || !!opts?.exec;
    L.flash = Math.max(L.flash || 0, (isHeavy ? 0.25 : 0.13) * clamp(imp, 0.5, 1.4));
    L.flashCol = isHeavy ? 0xffe066 : 0xffcfa0;
    setTimeout(() => {
      if (L.flash > 0.02) L.flashCol = isHeavy ? 0xff141e : 0xff5a3c;
    }, isHeavy ? 65 : 38);

    if (fxApi?.spark && pos) {
      if (isHeavy) {
        fxApi.spark(pos, 42, 0xff3028, 13, 3.5);
        fxApi.spark(pos, 22, 0xffe066, 9, 2.8);
        fxApi.ring?.(pos, 1.85, 'yellow');
      } else {
        fxApi.spark(pos, 16, 0xffc878, 7.2, 2.2);
        fxApi.ring?.(pos, 0.85, 'blue');
      }
    }

    if (isHeavy) {
      synthCrispHit('heavy');
      playSfx('impact_cut', 0.68, 1.06, 'attack', 65);
      playSfx('cine_crash_1', 0.56, 1.02, 'impact', 110);
      playSfx('glass_snap', 0.45, 1.04, 'impact', 95);
      playEnemyPainCry('zekrom', 0.5, true);
    } else {
      synthCrispHit('light');
      playSfx(pick(['swing_hit_1', 'swing_hit_2', 'swing_hit_3']), 0.45, 1.2, 'impact', 45);
      playSfx('sword_slice', 0.3, 1.28, 'attack', 55);
    }

    flashHpBar(document.getElementById('boss') || document.getElementById('bbar'));
  };

  // --- Combat Event Handlers ---
  let lastHitAt = 0;
  function onHit(e = {}) {
    const st = window.__pbState;
    const now = performance.now();
    // Avoid stacking insane freezes on multi-hit single frame AoE
    const multiThrottle = now - lastHitAt < 45;
    lastHitAt = now;

    const slot = e.slot || 'leger';
    const dmg = Number(e.dmg || 0);
    const isBoss = !!e.boss;
    const isStrong = !!e.strong || slot === 'lourd' || slot === 'ct' || slot === 'exec' || slot === 'parade';
    const isExec = slot === 'exec';
    const isParryCounter = slot === 'parade';

    const weight = isExec
      ? 1.5
      : isParryCounter
        ? 1.35
        : slot === 'lourd' || slot === 'ct'
          ? 1.15
          : isStrong
            ? 1.0
            : clamp(0.48 + dmg / 140, 0.45, 0.85);

    const imp = cfg.impact;
    if (imp <= 0.01) return;

    if (multiThrottle) {
      applyHitstopAndShake(st, 0.018, 0.14 * weight, 0.008, 0, 0);
      return;
    }

    if (isExec) {
      applyHitstopAndShake(st, 0.165, 0.9, 0.085, 0.18, -5.0);
      if (cfg.screenFlash) {
        fx.flash = Math.max(fx.flash, 0.5 * cfg.fx);
        fx.flashCol = 'rgba(255, 224, 150, 0.9)';
        fx.lines = Math.max(fx.lines, 0.65 * cfg.fx);
        fx.chroma = Math.max(fx.chroma, 0.45 * cfg.fx);
      }
      fx.tiltVel += (Math.random() > 0.5 ? 1 : -1) * 8 * cfg.shake;
      fx.zoomKick = Math.max(fx.zoomKick, 0.028 * cfg.shake);
      triggerBurst('rgba(255, 195, 70, 0.95)', 1.15);
      triggerImpactFrame(50, true);
      playSfx('boom_1', 0.85, 0.88, 'impact', 80);
      playSfx('impact_cut', 0.8, 0.95, 'attack', 80);
      rumble(1.0, 0.85, 280);
    } else if (isStrong || isParryCounter || dmg >= 85) {
      const hs = isParryCounter ? 0.12 : slot === 'lourd' ? 0.105 : 0.088;
      applyHitstopAndShake(st, hs, 0.46 * weight, 0.042 * weight, 0.075, -2.5 * weight);
      if (cfg.screenFlash) {
        fx.flash = Math.max(fx.flash, (isBoss ? 0.28 : 0.22) * cfg.fx);
        fx.flashCol = isParryCounter ? 'rgba(255, 232, 130, 0.85)' : 'rgba(255, 245, 225, 0.8)';
        fx.lines = Math.max(fx.lines, 0.35 * cfg.fx);
      }
      fx.tiltVel += (Math.random() > 0.5 ? 1 : -1) * 4.8 * cfg.shake;
      fx.zoomKick = Math.max(fx.zoomKick, 0.016 * cfg.shake * weight);
      if (isParryCounter || dmg >= 140) triggerImpactFrame(34, false);
      rumble(0.75 * clamp(weight, 0.5, 1.2), 0.45, 135);
    } else {
      applyHitstopAndShake(st, 0.044, 0.18 * weight, 0.015 * weight, 0, -0.8);
      fx.zoomKick = Math.max(fx.zoomKick, 0.006 * cfg.shake);
      fx.tiltVel += (Math.random() > 0.5 ? 1 : -1) * 1.6 * cfg.shake;
      rumble(0.26, 0.2, 58);
    }
  }

  function onHurt(e = {}) {
    const st = window.__pbState;
    const dmg = Number(e.dmg || 0);
    const maxHp = Math.max(1, Number(st?.P?.max || 100));
    const ratio = clamp(dmg / maxHp, 0.05, 0.85);
    const heavy = ratio >= 0.16;
    const brutal = ratio >= 0.28;

    // Directional blood vignette based on incoming attack angle vs camera yaw
    let bx = 50;
    let by = 50;
    if (typeof e.ang === 'number' && st?.cam) {
      const rel = e.ang - (st.cam.yaw || 0);
      bx = clamp(50 - Math.sin(rel) * 38, 8, 92);
      by = clamp(50 - Math.cos(rel) * 38, 8, 92);
      fx.tiltVel += Math.sin(rel) * (brutal ? 18 : heavy ? 12 : 7) * cfg.shake;
    } else {
      fx.tiltVel += (Math.random() > 0.5 ? 1 : -1) * (brutal ? 15 : 8) * cfg.shake;
    }

    fx.bloodX = bx;
    fx.bloodY = by;
    fx.blood = Math.max(fx.blood, clamp((0.55 + ratio * 1.45) * cfg.fx, 0, 1));
    fx.chroma = Math.max(fx.chroma, clamp((heavy ? 0.85 : 0.45) * cfg.fx, 0, 1));
    fx.desat = Math.max(fx.desat, clamp((brutal ? 0.85 : heavy ? 0.55 : 0.25) * cfg.fx, 0, 0.9));
    fx.zoomKick = Math.max(fx.zoomKick, -(brutal ? 0.03 : 0.018) * cfg.shake); // outward jolt feels painful!

    if (st?.S) st.S.redV = Math.max(st.S.redV || 0, 1.0);
    // No hitstop or slow-mo on player hurt — keep controls responsive and avoid stun-lock feel
    applyHitstopAndShake(
      st,
      0,
      brutal ? 0.95 : heavy ? 0.68 : 0.44,
      brutal ? 0.095 : 0.055,
      0,
      brutal ? 5.2 : 3.2
    );

    if (brutal) {
      triggerImpactFrame(48, true);
      playSfx('bass_drop_slow', 0.78, 0.85, 'impact', 120);
      playSfx('metal_thud', 0.72, 0.82, 'impact', 90);
      rumble(1.0, 0.95, 340);
    } else if (heavy) {
      playSfx(pick(['hit_heavy_1', 'hit_heavy_2']), 0.68, 0.9, 'impact', 80);
      playSfx('metal_thud', 0.45, 0.92, 'impact', 90);
      rumble(0.85, 0.65, 220);
    } else {
      playSfx('hit_med_1', 0.5, 0.95, 'impact', 70);
      rumble(0.55, 0.35, 130);
    }
  }

  function onGuard(e = {}) {
    const st = window.__pbState;
    const unp = !!e.unp;
    applyHitstopAndShake(st, unp ? 0.085 : 0.06, unp ? 0.42 : 0.24, 0.025, 0, unp ? 2.2 : 0.8);
    fx.flash = Math.max(fx.flash, (unp ? 0.35 : 0.2) * cfg.fx);
    fx.flashCol = unp ? 'rgba(255, 140, 80, 0.85)' : 'rgba(160, 215, 255, 0.75)';
    fx.tiltVel += (Math.random() > 0.5 ? 1 : -1) * (unp ? 7 : 3.5) * cfg.shake;
    triggerBurst(unp ? 'rgba(255,120,60,0.9)' : 'rgba(140,210,255,0.85)', unp ? 0.8 : 0.55);
    playSfx('metal_thud', unp ? 0.7 : 0.45, unp ? 0.78 : 1.08, 'impact', 60);
    rumble(unp ? 0.7 : 0.38, unp ? 0.5 : 0.28, unp ? 160 : 85);
  }

  function onParry() {
    const st = window.__pbState;
    applyHitstopAndShake(st, 0.14, 0.58, 0.06, 0.11, -3.2);
    if (cfg.screenFlash) {
      fx.flash = Math.max(fx.flash, 0.48 * cfg.fx);
      fx.flashCol = 'rgba(255, 232, 130, 0.92)';
      fx.lines = Math.max(fx.lines, 0.6 * cfg.fx);
      fx.chroma = Math.max(fx.chroma, 0.38 * cfg.fx);
    }
    fx.zoomKick = Math.max(fx.zoomKick, 0.022 * cfg.shake);
    triggerBurst('rgba(255, 226, 105, 0.95)', 1.1);
    triggerImpactFrame(40, false);
    synthCrispHit('parry');
    playSfx('parry_metal', 0.86, 1.06, 'impact', 70);
    playSfx('gong_bell', 0.44, 1.18, 'impact', 120);
    rumble(0.9, 0.75, 185);
  }

  function onPerfectDodge() {
    const st = window.__pbState;
    applyHitstopAndShake(st, 0.055, 0.18, 0.02, 0.09, -1.6);
    if (cfg.screenFlash) {
      fx.flash = Math.max(fx.flash, 0.18 * cfg.fx);
      fx.flashCol = 'rgba(130, 225, 255, 0.7)';
      fx.lines = Math.max(fx.lines, 0.24 * cfg.fx);
    }
    playSfx('sword_slice', 0.42, 1.25, 'impact', 90);
    rumble(0.32, 0.55, 95);
  }

  function onKill(e = {}) {
    const st = window.__pbState;
    const isBoss = !!e.boss || !!e.target?.boss;
    applyHitstopAndShake(st, isBoss ? 0.19 : 0.105, isBoss ? 1.0 : 0.52, isBoss ? 0.1 : 0.045, isBoss ? 0.25 : 0.11, isBoss ? -4.5 : -2.2);
    if (cfg.screenFlash) {
      fx.flash = Math.max(fx.flash, (isBoss ? 0.55 : 0.28) * cfg.fx);
      fx.flashCol = 'rgba(255, 220, 145, 0.9)';
      fx.lines = Math.max(fx.lines, (isBoss ? 0.8 : 0.4) * cfg.fx);
    }
    triggerBurst('rgba(255, 200, 90, 0.9)', isBoss ? 1.25 : 0.8);
    triggerImpactFrame(isBoss ? 55 : 32, isBoss);
    playSfx(pick(['boom_1', 'boom_2']), isBoss ? 0.92 : 0.62, isBoss ? 0.8 : 0.96, 'impact', 90);
    rumble(isBoss ? 1.0 : 0.75, isBoss ? 0.9 : 0.55, isBoss ? 380 : 180);
  }

  function onExec() {
    const st = window.__pbState;
    applyHitstopAndShake(st, 0.18, 0.92, 0.095, 0.22, -5.2);
    if (cfg.screenFlash) {
      fx.flash = Math.max(fx.flash, 0.55 * cfg.fx);
      fx.flashCol = 'rgba(255, 210, 120, 0.9)';
      fx.lines = Math.max(fx.lines, 0.7 * cfg.fx);
      fx.chroma = Math.max(fx.chroma, 0.45 * cfg.fx);
    }
    triggerBurst('rgba(255, 190, 65, 0.95)', 1.25);
    triggerImpactFrame(52, true);
    playSfx('impact_cut', 0.88, 0.88, 'attack', 90);
    playSfx('boom_1', 0.82, 0.85, 'impact', 90);
    rumble(1.0, 0.9, 320);
  }

  // --- rAF Visual Decay & Low-HP Heartbeat Loop ---
  let lastFrame = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // Decay screen FX
    fx.blood = Math.max(0, fx.blood - dt * 1.9);
    fx.flash = Math.max(0, fx.flash - dt * 4.8);
    fx.chroma = Math.max(0, fx.chroma - dt * 3.4);
    fx.lines = Math.max(0, fx.lines - dt * 4.2);
    fx.desat = Math.max(0, fx.desat - dt * 2.2);
    fx.zoomKick *= Math.exp(-dt * 12);
    if (Math.abs(fx.zoomKick) < 0.0004) fx.zoomKick = 0;

    if (fx.burst > 0) {
      fx.burst = Math.max(0, fx.burst - dt * 3.6);
      fx.burstScale = lerp(fx.burstScale, 2.35, 1 - Math.exp(-dt * 11));
    }

    // Spring-damped Dutch roll tilt
    const k = 120;
    const damp = 14;
    fx.tiltVel += (-k * fx.tilt - damp * fx.tiltVel) * dt;
    fx.tilt += fx.tiltVel * dt;
    if (Math.abs(fx.tilt) < 0.01 && Math.abs(fx.tiltVel) < 0.05) {
      fx.tilt = 0;
      fx.tiltVel = 0;
    }

    // Low-HP heartbeat pulse
    let lowHpOpacity = 0;
    const st = window.__pbState;
    const inGame = st?.S && !st.S.menu && !st.S.dead && !st.S.won && !document.body.classList.contains('home');
    if (cfg.lowHpPulse && inGame && st.P && st.P.max > 0) {
      const hpRatio = st.P.hp / st.P.max;
      if (hpRatio > 0 && hpRatio <= 0.30) {
        const urgency = clamp((0.30 - hpRatio) / 0.25, 0, 1);
        const bpm = lerp(66, 118, urgency);
        const period = 60 / bpm;
        fx.heartbeatT = (fx.heartbeatT + dt) % period;
        const p = fx.heartbeatT / period;
        // Double lub-dub pulse
        const lub = Math.exp(-Math.pow((p - 0.08) / 0.045, 2));
        const dub = 0.65 * Math.exp(-Math.pow((p - 0.23) / 0.045, 2));
        lowHpOpacity = (0.18 + urgency * 0.28 + (lub + dub) * (0.28 + urgency * 0.3)) * clamp(cfg.fx, 0.25, 1.4);
        if (p < 0.05 && now - fx.lastHeartBeat > period * 750) {
          fx.lastHeartBeat = now;
          playSfx('bass_drop_fast', 0.1 + urgency * 0.14, 0.55, 'impact', 400);
        }
      }
    }

    elBlood.style.opacity = fx.blood.toFixed(3);
    elBlood.style.setProperty('--bx', `${fx.bloodX.toFixed(1)}%`);
    elBlood.style.setProperty('--by', `${fx.bloodY.toFixed(1)}%`);
    elFlash.style.opacity = fx.flash.toFixed(3);
    elFlash.style.setProperty('--fc', fx.flashCol);
    elLines.style.opacity = fx.lines.toFixed(3);
    elChroma.style.opacity = fx.chroma.toFixed(3);
    elLowHp.style.opacity = clamp(lowHpOpacity, 0, 0.92).toFixed(3);
    elBurst.style.opacity = fx.burst > 0.01 ? '1' : '0';
    elBurst.style.setProperty('--ro', fx.burst.toFixed(3));
    elBurst.style.setProperty('--rs', fx.burstScale.toFixed(3));
    elBurst.style.setProperty('--rc', fx.burstCol);

    // Apply transform & impact filter on <canvas id="c">
    const canvas = getCanvas();
    if (canvas) {
      if (fx.impactFrameT > 0) {
        fx.impactFrameT = Math.max(0, fx.impactFrameT - dt);
        canvas.style.filter = fx.impactInvert
          ? 'invert(1) grayscale(1) contrast(2.35) brightness(1.08)'
          : 'grayscale(0.85) contrast(1.85) brightness(1.32)';
        fx.canvasDirty = true;
      } else if (fx.desat > 0.02) {
        const sat = lerp(1, 0.32, fx.desat);
        const con = lerp(1, 1.24, fx.desat);
        canvas.style.filter = `saturate(${sat.toFixed(2)}) contrast(${con.toFixed(2)})`;
        fx.canvasDirty = true;
      } else if (fx.canvasDirty) {
        canvas.style.filter = '';
        fx.canvasDirty = false;
      }

      if (Math.abs(fx.tilt) > 0.01 || Math.abs(fx.zoomKick) > 0.0005) {
        const sc = 1 + fx.zoomKick + Math.abs(fx.tilt) * 0.004;
        canvas.style.transform = `scale(${sc.toFixed(4)}) rotate(${fx.tilt.toFixed(2)}deg)`;
      } else if (canvas.style.transform) {
        canvas.style.transform = '';
      }
    }

    // Drain Soulslike input buffer
    tickInputBuffer(now);
  }

  // On localhost, clear old SW caches so mod updates always show up immediately
  try {
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && navigator.serviceWorker) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        for (const r of regs) r.update().catch(() => {});
      }).catch(() => {});
    }
  } catch {}

  // --- Soulslike Control Presets Application ---
  let originalSnapshot = null;
  function captureOriginalControls() {
    if (originalSnapshot || !window.__controles) return;
    const { CTRL } = window.__controles;
    originalSnapshot = {
      kb: JSON.parse(JSON.stringify(CTRL.kb)),
      pad: JSON.parse(JSON.stringify(CTRL.pad)),
    };
  }

  function applyPreset(name, showToast = false) {
    cfg.preset = PRESETS[name] ? name : 'soulslike';
    saveCfg();
    const ctrlApi = window.__controles;
    if (!ctrlApi) return;
    captureOriginalControls();
    const { CTRL, ACTIONS, retablir } = ctrlApi;

    if (cfg.preset === 'original') {
      if (originalSnapshot) {
        for (const a of ACTIONS) {
          if (originalSnapshot.kb[a.id]) CTRL.kb[a.id] = [...originalSnapshot.kb[a.id]];
        }
        for (const k of Object.keys(originalSnapshot.pad)) {
          CTRL.pad[k] = originalSnapshot.pad[k];
        }
        CTRL.v++;
        dispatchEvent(new Event('controles'));
      } else {
        retablir('tout');
      }
    } else {
      const p = PRESETS[cfg.preset];
      for (const a of ACTIONS) {
        if (p.kb[a.id]) CTRL.kb[a.id] = [...p.kb[a.id]];
      }
      for (const [k, v] of Object.entries(p.pad)) {
        if (k in CTRL.pad || true) CTRL.pad[k] = v;
      }
      CTRL.v++;
      dispatchEvent(new Event('controles'));
    }

    // Persist to game's own localStorage keys too so in-game Controls screen matches!
    try {
      const payload = JSON.stringify({ kb: CTRL.kb, pad: CTRL.pad });
      localStorage.setItem('pokeborne.controles', payload);
      localStorage.setItem('pokeborne.controles.expe', payload);
    } catch {}

    if (showToast) toast(`${PRESETS[cfg.preset].label} aktív`);
    syncPanelUI();
  }

  // Build seamless 8-direction Greninja GuardWalk clips:
  // Upper body (spine_01+ excluding feeler scarf sway) locked to mt_db_Blocking WORLD orientation
  // by counter-rotating spine_01 against each frame's walk waist quaternion.
  // Lower body (waist, hips, legs, feet, scarf sway) taken from mt_db_Walk_<dir>_Root.
  const GREN_DIRS = ['Fwd', 'FL45', 'L90', 'BL45', 'Bwd', 'BR45', 'R90', 'FR45'];
  const qNorm = (q) => {
    const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  };
  const qMul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const qConj = (q) => [-q[0], -q[1], -q[2], q[3]];
  window.__pbBuildGreninjaGuardClips = (scene, clips, ClipCtor) => {
    try {
      const block = clips?.mt_db_Blocking;
      if (!block || !scene || !ClipCtor) return;
      const spine = scene.getObjectByName('spine_01');
      if (!spine) return;

      const upperBones = new Set();
      spine.traverse((obj) => {
        if (obj?.name && (!/feeler/i.test(obj.name) || obj.name === 'root_feeler')) {
          upperBones.add(obj.name);
        }
      });

      const holdT = block.duration * 0.35;
      const blockWaistTr = block.tracks.find((t) => t.name === 'waist.quaternion');
      const blockSpineTr = block.tracks.find((t) => t.name === 'spine_01.quaternion');
      const blockWaistQ = blockWaistTr ? qNorm(blockWaistTr.createInterpolant().evaluate(holdT)) : null;
      const blockSpineQ = blockSpineTr ? qNorm(blockSpineTr.createInterpolant().evaluate(holdT)) : null;
      const targetSpineWorldQ = blockWaistQ && blockSpineQ ? qNorm(qMul(blockWaistQ, blockSpineQ)) : null;

      const heldUpper = [];
      for (const tr of block.tracks) {
        const bone = tr.name.split('.')[0];
        if (!upperBones.has(bone)) continue;
        // spine_01.quaternion is counter-rotated per frame below so waist turns don't twist the torso
        if (tr.name === 'spine_01.quaternion' && targetSpineWorldQ) continue;
        try {
          const val = tr.createInterpolant().evaluate(holdT);
          heldUpper.push({ Ctor: tr.constructor, name: tr.name, val: Array.from(val) });
        } catch {}
      }

      let built = 0;
      for (const dir of GREN_DIRS) {
        const walk = clips[`mt_db_Walk_${dir}_Root`];
        if (!walk) continue;
        const dur = walk.duration || 1;
        const tracks = [];
        const walkWaistTr = walk.tracks.find((t) => t.name === 'waist.quaternion');
        const walkSpineTr = walk.tracks.find((t) => t.name === 'spine_01.quaternion');
        for (const tr of walk.tracks) {
          const bone = tr.name.split('.')[0];
          if (!upperBones.has(bone)) tracks.push(tr.clone());
        }
        if (targetSpineWorldQ && walkWaistTr && walkSpineTr) {
          const times = Array.from(walkWaistTr.times);
          const vals = new Float32Array(times.length * 4);
          let prev = null;
          for (let i = 0; i < times.length; i++) {
            const wi = i * 4;
            const wwQ = qNorm([
              walkWaistTr.values[wi],
              walkWaistTr.values[wi + 1],
              walkWaistTr.values[wi + 2],
              walkWaistTr.values[wi + 3],
            ]);
            let sq = qNorm(qMul(qConj(wwQ), targetSpineWorldQ));
            if (prev && prev[0] * sq[0] + prev[1] * sq[1] + prev[2] * sq[2] + prev[3] * sq[3] < 0) {
              sq = [-sq[0], -sq[1], -sq[2], -sq[3]];
            }
            vals[wi] = sq[0];
            vals[wi + 1] = sq[1];
            vals[wi + 2] = sq[2];
            vals[wi + 3] = sq[3];
            prev = sq;
          }
          tracks.push(new walkSpineTr.constructor('spine_01.quaternion', times, vals));
        }
        for (const h of heldUpper) {
          tracks.push(new h.Ctor(h.name, [0, dur], [...h.val, ...h.val]));
        }
        const clip = new ClipCtor(`mt_db_GuardWalk_${dir}`, dur, tracks);
        clip.userData = { ...(walk.userData || {}) };
        clips[clip.name] = clip;
        built++;
      }
      console.log(`[Soulslike Mod] Built ${built}/8 Greninja GuardWalk clips (spine-locked, upper bones: ${upperBones.size})`);
    } catch (err) {
      console.warn('[Soulslike Mod] Greninja GuardWalk build failed:', err);
    }
  };

  // Pick 8-direction GuardWalk sector with angular hysteresis (no diagonal flicker)
  let grenGuardSec = 0;
  window.__pbPickGreninjaGuardClip = (mx, mz, yaw, hasClip) => {
    const rel = Math.atan2(Math.sin(Math.atan2(mx, mz) - yaw), Math.cos(Math.atan2(mx, mz) - yaw));
    const step = Math.PI / 4;
    let sec = ((Math.round(rel / step) % 8) + 8) % 8;
    const prevAng = grenGuardSec * step;
    const diff = Math.abs(Math.atan2(Math.sin(rel - prevAng), Math.cos(rel - prevAng)));
    if (diff < step * 0.5 + 0.16) sec = grenGuardSec;
    else grenGuardSec = sec;

    const dir = GREN_DIRS[sec] || 'Fwd';
    const gwName = `mt_db_GuardWalk_${dir}`;
    if (hasClip?.(gwName)) return gwName;
    const rawName = `mt_db_Walk_${dir}_Root`;
    if (hasClip?.(rawName)) return rawName;
    return 'sv_00030_walk01_loop';
  };

  // Fallback guard-walk animation resolver for heroes missing gw_* clips (e.g. non-standard heroes)
  const GUARD_WALK_FALLBACKS = {
    front: ['mt_db_Walk_Fwd_Root', 'sv_00030_walk01_loop', 'mt_walk01', 'walk'],
    frontL45: ['mt_db_Walk_Fwd_L45_Root', 'mt_db_Walk_Fwd_Root', 'mt_db_Walk_L90_Root', 'sv_00030_walk01_loop', 'walk'],
    frontR45: ['mt_db_Walk_Fwd_R45_Root', 'mt_db_Walk_Fwd_Root', 'mt_db_Walk_R90_Root', 'sv_00030_walk01_loop', 'walk'],
    left: ['mt_db_Walk_L90_Root', 'sv_00030_walk01_loop', 'mt_walk01', 'walk'],
    right: ['mt_db_Walk_R90_Root', 'sv_00030_walk01_loop', 'mt_walk01', 'walk'],
    back: ['mt_db_Walk_Bwd_Root', 'sv_00030_walk01_loop', 'mt_walk01', 'walk'],
    backL45: ['mt_db_Walk_Bwd_L45_Root', 'mt_db_Walk_Bwd_Root', 'mt_db_Walk_L90_Root', 'sv_00030_walk01_loop', 'walk'],
    backR45: ['mt_db_Walk_Bwd_R45_Root', 'mt_db_Walk_Bwd_Root', 'mt_db_Walk_R90_Root', 'sv_00030_walk01_loop', 'walk'],
  };
  window.__pbPickGuardWalk = (clips, dir) => {
    if (!clips) return null;
    const list = GUARD_WALK_FALLBACKS[dir] || GUARD_WALK_FALLBACKS.front;
    for (const name of list) {
      if (clips[name]) return name;
    }
    const keys = Object.keys(clips);
    return (
      keys.find((k) => /Walk.*(Fwd|Bwd|L90|R90)/i.test(k)) ||
      keys.find((k) => /walk01_loop/i.test(k)) ||
      keys.find((k) => /Blocking/i.test(k)) ||
      null
    );
  };

  // Simple local username + password login/register UI (replaces email + code flow in compteUi)
  window.__pbRenderLocalAuth = (root, renderModal, onClose, onLoggedIn, cardHtml, bindCard, embedded) => {
    if (!root) return false;
    let mode = 'login'; // 'login' | 'register'

    const draw = () => {
      const title = mode === 'login' ? 'Bejelentkezés' : 'Regisztráció';
      const submitLabel = mode === 'login' ? 'Belépés' : 'Fiók létrehozása';
      const bodyHtml = `${cardHtml || ''}
        <p class="cpt-l">Egyszerű helyi fiók felhasználónévvel és jelszóval — nincs szükség e-mailre vagy megerősítő kódra.</p>
        <div class="pb-auth-tabs">
          <button type="button" data-amode="login" class="${mode === 'login' ? 'active' : ''}">Belépés</button>
          <button type="button" data-amode="register" class="${mode === 'register' ? 'active' : ''}">Regisztráció</button>
        </div>
        <form class="pb-auth-form">
          <label>Felhasználónév
            <input name="username" type="text" minlength="3" maxlength="16" autocomplete="username" placeholder="pl. Ash" required>
          </label>
          <label>Jelszó
            <input name="password" type="password" minlength="4" maxlength="64" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" placeholder="••••" required>
          </label>
          <button type="submit" class="go">${submitLabel}</button>
        </form>
        <p class="cpt-err" hidden></p>`;
      const footHtml = `<p class="cpt-pied">Az adatok kizárólag a saját gépeden (data/accounts.json) tárolódnak.</p>${embedded ? '' : '<button type="button" class="cpt-plus">Később</button>'}`;
      renderModal(title, bodyHtml, footHtml);

      const plus = root.querySelector('.cpt-plus');
      if (plus) plus.onclick = () => onClose?.();
      if (typeof bindCard === 'function') bindCard();

      root.querySelectorAll('[data-amode]').forEach((b) => {
        b.onclick = () => {
          mode = b.dataset.amode;
          draw();
        };
      });

      const form = root.querySelector('.pb-auth-form');
      const errEl = root.querySelector('.cpt-err');
      if (form) {
        form.onsubmit = async (ev) => {
          ev.preventDefault();
          const username = form.username.value.trim();
          const password = form.password.value;
          const submitBtn = form.querySelector('button[type="submit"]');
          if (submitBtn) submitBtn.disabled = true;
          if (errEl) errEl.hidden = true;
          try {
            const endpoint = mode === 'login' ? '/account/login' : '/account/register';
            const res = await fetch(`${location.origin}${endpoint}?p=expe`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ username, password }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.jeton) {
              if (errEl) {
                errEl.textContent = data?.erreur || 'Sikertelen művelet.';
                errEl.hidden = false;
              }
              return;
            }
            const acct = {
              jeton: data.jeton,
              id: data.compte.id,
              pseudo: data.compte.pseudo,
              version: data.compte.sauvegarde?.version || 0,
              email: null,
              google: false,
              patch: false,
            };
            localStorage.setItem('pokeborne.compte', JSON.stringify(acct));
            localStorage.setItem('pokeborne.nom', acct.pseudo);
            toast(mode === 'login' ? `Üdv, ${acct.pseudo}!` : `Fiók létrehozva: ${acct.pseudo}`);
            if (typeof onLoggedIn === 'function') onLoggedIn();
          } catch {
            if (errEl) {
              errEl.textContent = 'Hálózati hiba: nem elérhető a helyi szerver.';
              errEl.hidden = false;
            }
          } finally {
            if (submitBtn) submitBtn.disabled = false;
          }
        };
        setTimeout(() => form.username?.focus(), 40);
      }
    };

    draw();
    return true;
  };

  // Used by patched world-interaction listeners (boosters, shop, Kecleon, portals, doors, chests)
  window.__pbIsInteractKey = (code) => {
    if (cfg.preset === 'original') return code === 'KeyE' || code === 'KeyF';
    const execKeys = window.__controles?.CTRL?.kb?.exec;
    if (Array.isArray(execKeys) && execKeys.some(Boolean)) return execKeys.includes(code);
    return code === 'KeyF';
  };
  window.__pbInteractKeyLabel = () => {
    if (cfg.preset === 'original') return 'E';
    const execKeys = window.__controles?.CTRL?.kb?.exec;
    const first = Array.isArray(execKeys) ? execKeys.find(Boolean) : '';
    if (!first) return 'F';
    return first.replace(/^(Key|Digit)/, '');
  };

  // --- Expedition Space = Roll / Key Override + Shift + LMB = Heavy Attack ---
  let shiftHeavyActive = false;
  window.__pbKeyOverride = (code, down, repeat) => {
    if (cfg.preset === 'original') return false;
    const st = window.__pbState;
    const IN = window.__entrees?.IN;
    if (!st || !IN || st.S?.menu) return false;

    // 1. Shift + LMB = Heavy / Charged Attack (Soulslike KBM!)
    if (cfg.preset === 'soulslike' && cfg.shiftHeavy && code === 'Mouse0') {
      if (down && (shiftHeld || repeat && shiftHeavyActive)) {
        if (!repeat) {
          shiftHeavyActive = true;
          IN.fire = 0;
          IN.heavy = 1;
          IN.guard = 0;
          bufferAction('heavy');
        } else if (shiftHeavyActive) {
          IN.heavy = 1;
        }
        return true;
      }
      if (!down && shiftHeavyActive) {
        shiftHeavyActive = false;
        IN.heavy = 0;
        return true;
      }
    }

    // 2. Make Space = Roll/Sprint even in Expedition mode (move Jump to C / Ctrl!)
    if (st.exp?.on) {
      if (code === 'Space') {
        if (down) {
          if (!repeat) {
            IN.dash = 1;
            bufferAction('dash');
          }
          IN.dashHeld = 1;
        } else {
          IN.dashHeld = 0;
        }
        return true;
      }
      if (code === 'KeyC' || (cfg.preset !== 'original' && code === 'ControlLeft')) {
        if (down && !repeat) {
          IN.saut = 1;
          bufferAction('saut');
        }
        IN.sautTenu = down ? 1 : 0;
        return true;
      }
    }
    return false;
  };

  const isTypingTarget = (el) => {
    if (!el || !el.tagName) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
  };
  const isGameplayActive = () => {
    const st = window.__pbState;
    return !!(
      st &&
      !st.S?.menu &&
      !document.body.classList.contains('home') &&
      !panel?.classList?.contains('open')
    );
  };

  let shiftHeld = false;
  const physical = new Set(); // tracks currently held IN keys from KB/mouse
  addEventListener('keydown', (e) => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') shiftHeld = true;
    if (e.code === 'F9') {
      e.preventDefault();
      togglePanel();
      return;
    }

    // Block browser shortcuts while actively playing (keep F11, F12, Ctrl+Shift+I/J/C for fullscreen/devtools)
    if (isGameplayActive() && !isTypingTarget(e.target)) {
      const code = e.code;
      const isDevtools = code === 'F12' || (e.ctrlKey && e.shiftKey && /^(KeyI|KeyJ|KeyC)$/.test(code));
      const isFullscreen = code === 'F11';
      if (!isDevtools && !isFullscreen) {
        if (
          e.ctrlKey ||
          code === 'Tab' ||
          code === 'Space' ||
          code === 'AltLeft' ||
          code === 'AltRight' ||
          /^F(1|3|6|7)$/.test(code) ||
          (e.altKey && code !== 'F4')
        ) {
          // Cancel browser default WITHOUT stopping propagation so the game still receives the key
          e.preventDefault();
        }
      }
    }

    const ctrlApi = window.__controles;
    if (!ctrlApi) return;
    const acts = ctrlApi.actionsDe(e.code) || [];
    for (const a of acts) {
      const k = actionToInKey(a);
      if (k) physical.add(k);
      if (cfg.bufferMs > 0 && !e.repeat) mapAndBuffer(a);
    }
  }, true);

  // Block Ctrl+wheel zoom during gameplay
  addEventListener('wheel', (e) => {
    if (e.ctrlKey && isGameplayActive()) {
      e.preventDefault();
    }
  }, { capture: true, passive: false });

  // Block middle-click autoscroll icon during gameplay (lock-on uses Mouse1!)
  addEventListener('auxclick', (e) => {
    if (e.button === 1 && isGameplayActive() && !isTypingTarget(e.target)) {
      e.preventDefault();
    }
  }, true);

  // Guard against accidental Ctrl+W / Ctrl+R tab close/reload while jumping (Ctrl) + moving (W/R)
  addEventListener('beforeunload', (e) => {
    if (isGameplayActive()) {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // Chromium Keyboard Lock API: in fullscreen, even Ctrl+W / Ctrl+T / Ctrl+N / Ctrl+Tab are captured for the game
  const LOCK_KEYS = [
    'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyF', 'KeyR', 'KeyC', 'KeyT', 'KeyN',
    'Tab', 'Space',
  ];
  const syncKeyboardLock = () => {
    if (!navigator.keyboard?.lock) return;
    if (document.fullscreenElement) {
      navigator.keyboard.lock(LOCK_KEYS).catch(() => {});
    } else {
      try { navigator.keyboard.unlock(); } catch {}
    }
  };
  document.addEventListener('fullscreenchange', syncKeyboardLock);
  syncKeyboardLock();

  addEventListener('keyup', (e) => {
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      shiftHeld = false;
    }
    const ctrlApi = window.__controles;
    if (!ctrlApi) return;
    for (const a of ctrlApi.actionsDe(e.code) || []) {
      const k = actionToInKey(a);
      if (k) physical.delete(k);
    }
  }, true);

  addEventListener('mousedown', (e) => {
    if (e.button === 1 && isGameplayActive() && !isTypingTarget(e.target)) {
      e.preventDefault();
    }
    if (e.button === 0 && e.shiftKey) shiftHeld = true;
    const ctrlApi = window.__controles;
    if (!ctrlApi) return;
    const st = window.__pbState;
    if (st?.S?.menu || document.body.classList.contains('home')) return;
    if (cfg.preset === 'soulslike' && cfg.shiftHeavy && e.button === 0 && e.shiftKey) {
      physical.add('heavy');
      if (cfg.bufferMs > 0) bufferAction('heavy');
      return;
    }
    for (const a of ctrlApi.actionsDe('Mouse' + e.button) || []) {
      const k = actionToInKey(a);
      if (k) physical.add(k);
      if (cfg.bufferMs > 0) mapAndBuffer(a);
    }
  }, true);

  addEventListener('mouseup', (e) => {
    if (e.button === 0 && shiftHeavyActive) {
      shiftHeavyActive = false;
      physical.delete('heavy');
      const IN = window.__entrees?.IN;
      if (IN) IN.heavy = 0;
    }
    const ctrlApi = window.__controles;
    if (!ctrlApi) return;
    for (const a of ctrlApi.actionsDe('Mouse' + e.button) || []) {
      const k = actionToInKey(a);
      if (k) physical.delete(k);
    }
  }, true);

  addEventListener('blur', () => {
    shiftHeld = false;
    shiftHeavyActive = false;
    physical.clear();
    clearBuffer();
  });

  // --- Soulslike Input Buffer (240ms default) ---
  const buf = new Map(); // IN key -> { expiresAt, pulsed, releaseAt }
  function actionToInKey(actionId) {
    if (actionId === 'leger') return 'fire';
    if (actionId === 'lourd') return 'heavy';
    if (actionId === 'esquive') return 'dash';
    if (actionId === 'garde') return 'guard';
    if (actionId === 'ct1') return 'ct1';
    if (actionId === 'ct2') return 'ct2';
    if (actionId === 'exec') return 'exec';
    if (actionId === 'baie') return 'baie';
    if (actionId === 'saut') return 'saut';
    return null;
  }
  function mapAndBuffer(actionId) {
    const k = actionToInKey(actionId);
    if (k) bufferAction(k);
  }

  function bufferAction(inKey) {
    const st = window.__pbState;
    if (!st || st.S?.menu || st.S?.dead || document.body.classList.contains('home')) return;
    if (cfg.bufferMs <= 0) return;
    // Only queue when player is momentarily locked in hitstop / hurt recovery
    const locked = (st.S?.hitstop || 0) > 0.005 || (st.P?.hurt || 0) > 0.05 || (st.S?.figeT || 0) > 0.005;
    if (!locked) return;
    const now = performance.now();
    buf.set(inKey, { expiresAt: now + cfg.bufferMs, pulsed: false });
  }

  function clearBuffer() {
    buf.clear();
  }

  function tickInputBuffer(now) {
    if (!buf.size) return;
    const st = window.__pbState;
    const IN = window.__entrees?.IN;
    if (!st || !IN || st.S?.menu || st.S?.dead) {
      buf.clear();
      return;
    }
    const stillLocked = (st.S?.hitstop || 0) > 0.005 || (st.P?.hurt || 0) > 0.14 || (st.S?.figeT || 0) > 0.005;
    for (const [key, entry] of buf.entries()) {
      if (now > entry.expiresAt) {
        buf.delete(key);
        continue;
      }
      if (!stillLocked && !entry.pulsed) {
        IN[key] = 1;
        entry.pulsed = true;
        entry.releaseAt = now + 75;
      } else if (entry.pulsed && now >= entry.releaseAt) {
        // Release transient pulse buttons safely (don't cancel held buttons if physically held)
        if (!physical.has(key)) {
          IN[key] = 0;
        }
        buf.delete(key);
      }
    }
  }

  // --- Expedition Gamepad Roll/Sprint helper ---
  // Also buffers gamepad combat buttons during hitstop/hurt!
  let prevPadBtns = [];
  function pollGamepadBuffer() {
    requestAnimationFrame(pollGamepadBuffer);
    if (cfg.bufferMs <= 0 && cfg.preset === 'original') return;
    const pads = navigator.getGamepads?.() || [];
    const pad = [...pads].find((p) => p && p.connected);
    if (!pad) return;
    const st = window.__pbState;
    const ctrlApi = window.__controles;
    if (!st || !ctrlApi || st.S?.menu) {
      prevPadBtns = pad.buttons.map((b) => !!b?.pressed);
      return;
    }
    const IN = window.__entrees?.IN;
    const mapPad = ctrlApi.CTRL?.pad || {};
    const cur = pad.buttons.map((b) => !!b?.pressed);
    for (const [act, btnIdx] of Object.entries(mapPad)) {
      if (typeof btnIdx !== 'number') continue;
      if (cur[btnIdx] && !prevPadBtns[btnIdx]) mapAndBuffer(act);
    }
    // In Soulslike/Sekiro preset on Expedition, holding Roll button also sprints smoothly
    if (IN && st.exp?.on && cfg.preset !== 'original') {
      const rollBtn = mapPad.esquive;
      if (typeof rollBtn === 'number') {
        const moving = Math.hypot(pad.axes[0] || 0, pad.axes[1] || 0) > 0.35;
        IN.padD = (cur[rollBtn] || IN.sprintOn) && moving ? 1 : 0;
      }
    }
    prevPadBtns = cur;
  }

  // --- Settings Panel UI (F9 or compact SOULS badge) ---
  const btn = document.createElement('button');
  btn.id = 'pbSoulsBtn';
  btn.type = 'button';
  btn.textContent = 'SOULS · F9';
  btn.title = 'Soulslike irányítás & impact beállítások (F9)';
  if (!cfg.hudBadge) btn.classList.add('hidden');
  document.body.appendChild(btn);

  const panel = document.createElement('div');
  panel.id = 'pbSoulsPanel';
  panel.innerHTML = `
    <header>
      <h2>SOULSLIKE REWORK</h2>
      <button type="button" class="pbClose" aria-label="Bezárás">×</button>
    </header>
    <div class="pbSec">Irányítási profil</div>
    <div class="pbPresets">
      <button type="button" data-preset="soulslike">Soulslike</button>
      <button type="button" data-preset="sekiro">Sekiro</button>
      <button type="button" data-preset="original">Eredeti</button>
    </div>
    <div class="pbDesc" id="pbPresetDesc"></div>

    <div class="pbSec">Impact &amp; Game Feel</div>
    <label class="pbRow"><span>Össz-impact erősség</span><span class="pbVal" data-val="impact"></span>
      <input type="range" min="0" max="2" step="0.05" data-cfg="impact"></label>
    <label class="pbRow"><span>Hitstop (ütés-fagyasztás)</span><span class="pbVal" data-val="hitstop"></span>
      <input type="range" min="0" max="2" step="0.05" data-cfg="hitstop"></label>
    <label class="pbRow"><span>Kamera rázkódás &amp; dőlés</span><span class="pbVal" data-val="shake"></span>
      <input type="range" min="0" max="2" step="0.05" data-cfg="shake"></label>
    <label class="pbRow"><span>Vérzés / Flash / Effektek</span><span class="pbVal" data-val="fx"></span>
      <input type="range" min="0" max="2" step="0.05" data-cfg="fx"></label>
    <label class="pbRow"><span>Extra mély ütéshangok</span><span class="pbVal" data-val="audio"></span>
      <input type="range" min="0" max="2" step="0.05" data-cfg="audio"></label>
    <label class="pbRow"><span>Input Buffer</span><span class="pbVal" data-val="bufferMs"></span>
      <input type="range" min="0" max="360" step="10" data-cfg="bufferMs"></label>

    <div class="pbSec">Extrák</div>
    <label class="pbChk"><input type="checkbox" data-chk="enemyCry"> Ellenfél fájdalom-kiáltás (mélyített cry erős ütésnél)</label>
    <label class="pbChk"><input type="checkbox" data-chk="screenFlash"> Képernyő-villanás (alapból kikapcsolva)</label>
    <label class="pbChk"><input type="checkbox" data-chk="impactFrames"> Impact frame villanás (alapból kikapcsolva)</label>
    <label class="pbChk"><input type="checkbox" data-chk="rumble"> Kontroller rezgés (Xbox / PS gamepad)</label>
    <label class="pbChk"><input type="checkbox" data-chk="lowHpPulse"> Alacsony HP szívverés (&lt;30% HP)</label>
    <label class="pbChk"><input type="checkbox" data-chk="shiftHeavy"> Shift + Bal klikk = Erős / töltött ütés</label>

    <div class="pbTests">
      <button type="button" data-test="light">Teszt: Light</button>
      <button type="button" data-test="heavy">Teszt: Heavy</button>
      <button type="button" data-test="parry">Teszt: Parry</button>
    </div>
    <div class="pbHint">Megnyitás / bezárás bármikor: F9</div>
  `;
  document.body.appendChild(panel);

  function syncPanelUI() {
    panel.querySelectorAll('[data-preset]').forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === cfg.preset);
    });
    const descEl = panel.querySelector('#pbPresetDesc');
    if (descEl) descEl.textContent = PRESETS[cfg.preset]?.desc || '';
    panel.querySelectorAll('input[data-cfg]').forEach((inp) => {
      const k = inp.dataset.cfg;
      inp.value = String(cfg[k]);
      const valEl = panel.querySelector(`[data-val="${k}"]`);
      if (valEl) {
        valEl.textContent = k === 'bufferMs' ? `${cfg[k]} ms` : `${Math.round(cfg[k] * 100)}%`;
      }
    });
    panel.querySelectorAll('input[data-chk]').forEach((chk) => {
      chk.checked = !!cfg[chk.dataset.chk];
    });
  }

  let panelOpen = false;
  function togglePanel(force) {
    panelOpen = typeof force === 'boolean' ? force : !panelOpen;
    panel.classList.toggle('open', panelOpen);
    if (panelOpen) {
      syncPanelUI();
      try {
        if (document.pointerLockElement) document.exitPointerLock();
      } catch {}
    }
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePanel();
  });
  panel.querySelector('.pbClose').addEventListener('click', () => togglePanel(false));
  panel.querySelectorAll('[data-preset]').forEach((b) => {
    b.addEventListener('click', () => applyPreset(b.dataset.preset, true));
  });
  panel.querySelectorAll('input[data-cfg]').forEach((inp) => {
    inp.addEventListener('input', () => {
      cfg[inp.dataset.cfg] = Number(inp.value);
      saveCfg();
      syncJusHook();
      syncPanelUI();
    });
  });
  panel.querySelectorAll('input[data-chk]').forEach((chk) => {
    chk.addEventListener('change', () => {
      cfg[chk.dataset.chk] = chk.checked;
      saveCfg();
    });
  });
  panel.querySelectorAll('[data-test]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.test === 'light') {
        synthCrispHit('light');
        playSfx(pick(['swing_hit_1', 'swing_hit_2', 'swing_hit_3']), 0.42, 1.24, 'impact', 40);
        playSfx('sword_slice', 0.28, 1.32, 'attack', 40);
        onHit({ slot: 'leger', dmg: 22, strong: false });
      } else if (b.dataset.test === 'heavy') {
        synthCrispHit('heavy');
        playSfx('impact_cut', 0.62, 1.12, 'attack', 40);
        playSfx(pick(['cine_strike_1', 'cine_strike_2']), 0.58, 1.04, 'impact', 40);
        playSfx('glass_snap', 0.42, 1.08, 'impact', 40);
        onHit({ slot: 'lourd', dmg: 135, strong: true });
      } else if (b.dataset.test === 'parry') {
        onParry();
      }
    });
  });
  syncPanelUI();

  // --- Connect to Game Events & Controls ---
  let evAttached = false;
  let ctrlApplied = false;
  const initTimer = setInterval(() => {
    if (!evAttached && window.__ev?.on) {
      evAttached = true;
      window.__ev.on('hit', onHit);
      window.__ev.on('hurt', onHurt);
      window.__ev.on('guard', onGuard);
      window.__ev.on('parry', onParry);
      window.__ev.on('esquiveParfaite', onPerfectDodge);
      window.__ev.on('kill', onKill);
      window.__ev.on('exec', onExec);
    }
    if (!ctrlApplied && window.__controles) {
      ctrlApplied = true;
      applyPreset(cfg.preset, false);
    }
    if (window.__pbState?.hooks) {
      syncJusHook();
    }
    if (evAttached && ctrlApplied && window.__pbState?.hooks) {
      clearInterval(initTimer);
    }
  }, 150);

  // Also re-apply preset if Expedition switches control profile internally
  let lastModeId = '';
  setInterval(() => {
    const modeId = window.__pbState?.exp?.on ? 'expedition' : 'defaut';
    if (modeId !== lastModeId && window.__controles && cfg.preset !== 'original') {
      lastModeId = modeId;
      applyPreset(cfg.preset, false);
    }
  }, 800);

  requestAnimationFrame(tick);
  requestAnimationFrame(pollGamepadBuffer);

  window.__pbSoulsMod = {
    cfg,
    PRESETS,
    applyPreset,
    togglePanel,
    testHit: () => onHit({ slot: 'lourd', dmg: 135, strong: true }),
    testHurt: () => onHurt({ dmg: 26, ang: 0.7 }),
    testParry: onParry,
  };

  console.log('[Pokeborne Soulslike Mod] Ready — press F9 for settings.');
})();
