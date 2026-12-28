/* global window, document, localStorage, sessionStorage, fetch, requestAnimationFrame */
/**
 * Pokeborne — Run-scoped Level, Evolution, EV & IV System
 * Uses exact base stats, EV yields, base experience, and evolution chains
 * fetched from PokeAPI (cached locally in public/assets/pokemon-stats.json).
 *
 * - Level system: drives authentic Pokémon evolution (e.g., Bulbasaur → Ivysaur Lv16 → Venusaur Lv32).
 * - EV (0–252 per stat, 510 total) & IV (0–31 per stat): modify HP, ATK, DEF, and SPEED
 *   using the official Gen 3+ Pokémon stat formula relative to baseline (IV=15, EV=0).
 * - Press F10 during gameplay to open the RPG stats & evolution panel.
 */
(function () {
  'use strict';

  const DATA_URL = 'assets/pokemon-stats.json';
  const RUN_KEY = 'pokeborne.rpg.run.v2';
  const CFG_KEY = 'pokeborne.rpg.cfg.v1';
  // Run-friendly evolution level fallbacks for friendship / item / trade evolutions
  const EVO_LEVEL_FALLBACK = {
    lucario: 25,
    armarouge: 25,
    ceruledge: 25,
    scizor: 25,
  };
  function evoReqLevel(stage) {
    if (!stage) return null;
    return stage.minLevel || EVO_LEVEL_FALLBACK[stage.slug] || null;
  }
  const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  const STAT_LABEL = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };
  const STAT_COLOR = {
    hp: '#6ae072',
    atk: '#ff7854',
    def: '#f2b84b',
    spa: '#6bb8ff',
    spd: '#b48cff',
    spe: '#ff6ca8',
  };

  const MAX_EV_STAT = 252;
  const MAX_EV_TOTAL = 510;
  const MAX_LEVEL = 100;
  const START_LEVEL = 5;

  // All 25 official Pokémon Natures (+10% one stat, -10% another; 5 neutral)
  const NATURES = [
    { name: 'Hardy',   up: null,  dn: null  },
    { name: 'Lonely',  up: 'atk', dn: 'def' },
    { name: 'Brave',   up: 'atk', dn: 'spe' },
    { name: 'Adamant', up: 'atk', dn: 'spa' },
    { name: 'Naughty', up: 'atk', dn: 'spd' },
    { name: 'Bold',    up: 'def', dn: 'atk' },
    { name: 'Docile',  up: null,  dn: null  },
    { name: 'Relaxed', up: 'def', dn: 'spe' },
    { name: 'Impish',  up: 'def', dn: 'spa' },
    { name: 'Lax',     up: 'def', dn: 'spd' },
    { name: 'Timid',   up: 'spe', dn: 'atk' },
    { name: 'Hasty',   up: 'spe', dn: 'def' },
    { name: 'Serious', up: null,  dn: null  },
    { name: 'Jolly',   up: 'spe', dn: 'spa' },
    { name: 'Naive',   up: 'spe', dn: 'spd' },
    { name: 'Modest',  up: 'spa', dn: 'atk' },
    { name: 'Mild',    up: 'spa', dn: 'def' },
    { name: 'Quiet',   up: 'spa', dn: 'spe' },
    { name: 'Bashful', up: null,  dn: null  },
    { name: 'Rash',    up: 'spa', dn: 'spd' },
    { name: 'Calm',    up: 'spd', dn: 'atk' },
    { name: 'Gentle',  up: 'spd', dn: 'def' },
    { name: 'Sassy',   up: 'spd', dn: 'spe' },
    { name: 'Careful', up: 'spd', dn: 'spa' },
    { name: 'Quirky',  up: null,  dn: null  },
  ];
  function rollNature() {
    return NATURES[Math.floor(Math.random() * NATURES.length)].name;
  }
  function getNature(name) {
    return NATURES.find((n) => n.name === name) || NATURES[0];
  }
  function natureMultFor(key, natureObj) {
    if (!natureObj || key === 'hp') return 1.0;
    if (natureObj.up === key) return 1.1;
    if (natureObj.dn === key) return 0.9;
    return 1.0;
  }

  // Settings persisted across runs
  const cfg = Object.assign(
    {
      showHud: true,
      evMult: 1,   // 1 = exact PokeAPI yield, 2 = fast run training
      xpMult: 1,   // 1 = normal run pacing
    },
    (() => {
      try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch { return {}; }
    })()
  );
  function saveCfg() {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch {}
  }

  let db = null;
  let run = null; // { heroId, stageIdx, level, xp, iv, ev, kills, log, evolvedAt }
  let activeBaseHp = 0; // unmodded P.max captured cleanly before applying hpMult
  let lastAppliedHpMult = 1;
  let lastAppliedSpeMult = 1;
  let lastBaseHeroSpeed = null;
  let lastHeroId = '';
  let hooksInstalled = false;
  const countedKills = new WeakSet();
  let hudEl = null;
  let panelEl = null;
  let toastEl = null;
  let toastTimer = null;

  // Official Gen 3+ Pokémon stat calculation (Base + Level + IV + EV + Nature)
  function calcStat(key, base, iv, ev, lv, natMult = 1.0) {
    const core = Math.floor(((2 * base + iv + Math.floor(ev / 4)) * lv) / 100);
    if (key === 'hp') return core + lv + 10;
    return Math.floor((core + 5) * natMult);
  }
  // Unrounded version for smooth, monotonic gameplay multipliers (zero floor() dips on level-up!)
  function calcStatRaw(key, base, iv, ev, lv, natMult = 1.0) {
    const core = ((2 * base + iv + ev / 4) * lv) / 100;
    if (key === 'hp') return core + lv + 10;
    return (core + 5) * natMult;
  }

  // Brisk Medium-Fast-inspired XP curve tuned so players can reach Lv 16–36 in an Expedition run
  function xpForNextLevel(lv) {
    if (lv >= MAX_LEVEL) return Infinity;
    return Math.round(18 + lv * lv * 0.85 + lv * 3.2);
  }

  function rollIvs() {
    const iv = {};
    for (const k of STAT_KEYS) iv[k] = Math.floor(Math.random() * 32);
    return iv;
  }

  function zeroEvs() {
    return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  }

  function totalEvs(ev) {
    if (!ev) return 0;
    return STAT_KEYS.reduce((s, k) => s + Math.max(0, Math.floor(Number(ev[k]) || 0)), 0);
  }

  function sanitizeRun(r) {
    if (!r || typeof r !== 'object') return r;
    r.level = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(r.level) || START_LEVEL)));
    r.xp = Math.max(0, Math.floor(Number(r.xp) || 0));
    r.kills = Math.max(0, Math.floor(Number(r.kills) || 0));
    r.stageIdx = Math.max(0, Math.floor(Number(r.stageIdx) || 0));
    if (!r.iv || typeof r.iv !== 'object') r.iv = rollIvs();
    if (!r.ev || typeof r.ev !== 'object') r.ev = zeroEvs();
    for (const k of STAT_KEYS) {
      const ivVal = Number(r.iv[k]);
      r.iv[k] = Number.isFinite(ivVal) ? Math.max(0, Math.min(31, Math.floor(ivVal))) : 15;
    }
    let rem = MAX_EV_TOTAL;
    for (const k of STAT_KEYS) {
      const evVal = Math.max(0, Math.min(MAX_EV_STAT, Math.floor(Number(r.ev[k]) || 0)));
      const clamped = Math.min(rem, evVal);
      r.ev[k] = clamped;
      rem -= clamped;
    }
    if (!Array.isArray(r.log)) r.log = [];
    if (!r.evolvedAt || typeof r.evolvedAt !== 'object') r.evolvedAt = {};
    if (!NATURES.some((n) => n.name === r.nature)) r.nature = rollNature();
    return r;
  }

  function restoreGameStats() {
    const P = window.__pbCombat?.P || window.__pbState?.P || window.__P;
    const HERO = window.__hero?.HERO || window.__pbCombat?.HERO;
    if (P && activeBaseHp > 0 && typeof P.max === 'number' && P.max > 0) {
      const hpPct = P.max > 0 ? Math.min(1, Math.max(0, (P.hp || 0) / P.max)) : 1;
      P.max = Math.max(20, Math.round(activeBaseHp));
      if (P.hp > 0) P.hp = Math.max(1, Math.min(P.max, Math.round(P.max * hpPct)));
    }
    if (HERO && lastBaseHeroSpeed !== null && lastBaseHeroSpeed > 0) {
      HERO.spdObjet = lastBaseHeroSpeed;
    }
    lastAppliedHpMult = 1;
    lastAppliedSpeMult = 1;
  }

  function detectHeroId() {
    try {
      const q = new URLSearchParams(location.search).get('hero');
      if (q && db?.heroes?.[q]) return q;
    } catch {}
    try {
      const expeHero = window.__pbHeroId;
      if (expeHero && db?.heroes?.[expeHero]) return expeHero;
    } catch {}
    try {
      const cur = localStorage.getItem('pokeborne.hero');
      if (cur && db?.heroes?.[cur]) return cur;
    } catch {}
    try {
      const meta = JSON.parse(localStorage.getItem('pokeborne.expe.meta') || 'null');
      if (meta?.dernier && db?.heroes?.[meta.dernier]) return meta.dernier;
    } catch {}
    return 'bulbizarre';
  }

  function getHeroData(heroId = run?.heroId) {
    return db?.heroes?.[heroId] || null;
  }

  function getStageIdxForStart(heroId, heroData, manualReset = false) {
    if (!manualReset && heroId) {
      try {
        const picked = sessionStorage.getItem('pokeborne.testStage.' + heroId);
        if (picked !== null) {
          return Math.max(0, Math.min((heroData?.evoChain?.length || 1) - 1, Number(picked) || 0));
        }
      } catch {}
    }
    // Every hero starts from their 1st evolution form by default!
    return 0;
  }

  function getCurrentStage() {
    const h = getHeroData();
    if (!h) return null;
    if (h.evoChain?.length) {
      return h.evoChain[Math.min(run.stageIdx, h.evoChain.length - 1)] || h.evoChain[0];
    }
    return { dexId: h.dexId, slug: h.slug, nameEn: h.nameEn, nameFr: h.nameFr, base: h.base };
  }

  function getBaseStageStats() {
    const h = getHeroData();
    if (!h) return { hp: 80, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 };
    return h.base;
  }

  function newRun(heroId, keepNotice = false) {
    // Restore live P.max and HERO.spdObjet BEFORE resetting multipliers so values NEVER compound!
    restoreGameStats();
    const h = db?.heroes?.[heroId] || null;
    const stageIdx = getStageIdxForStart(heroId, h, keepNotice);
    const startStage = h?.evoChain?.[stageIdx];
    const startLv = stageIdx > 0 ? Math.max(START_LEVEL, evoReqLevel(startStage) || START_LEVEL) : START_LEVEL;
    run = sanitizeRun({
      heroId,
      stageIdx,
      level: startLv,
      xp: 0,
      nature: rollNature(),
      iv: rollIvs(),
      ev: zeroEvs(),
      kills: 0,
      log: [],
      evolvedAt: {},
      startedAt: Date.now(),
    });
    saveRun();
    applyStatsToGame();
    renderHud();
    renderPanel();
    if (keepNotice && h) {
      const ivSum = STAT_KEYS.reduce((s, k) => s + run.iv[k], 0);
      showToast(`Új run · ${h.nameEn} · IV összeg: ${ivSum}/186`, '#ffd85a');
    }
  }

  function loadOrCreateRun(heroId) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(RUN_KEY) || 'null');
      if (saved && saved.heroId === heroId && saved.iv && saved.ev && typeof saved.level === 'number') {
        restoreGameStats();
        run = sanitizeRun(saved);
        // Honor test-stage switcher selection from character select immediately!
        const picked = sessionStorage.getItem('pokeborne.testStage.' + heroId);
        if (picked !== null) {
          const h = db?.heroes?.[heroId];
          const idx = Math.max(0, Math.min((h?.evoChain?.length || 1) - 1, Number(picked) || 0));
          if (idx !== run.stageIdx) {
            run.stageIdx = idx;
            const st = h?.evoChain?.[idx];
            run.level = idx > 0 ? Math.max(START_LEVEL, evoReqLevel(st) || START_LEVEL) : START_LEVEL;
            saveRun();
          }
        }
        return;
      }
    } catch {}
    newRun(heroId, false);
  }

  function saveRun() {
    if (!run) return;
    sanitizeRun(run);
    try { sessionStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch {}
  }

  // Global final-form balance reference (average evolved starter at Lv.36, IV=15, EV=0, neutral Nature)
  const REF_BASE = { hp: 76, atk: 100, def: 86, spa: 82, spd: 78, spe: 82 };
  const REF_LV = 36;

  // Official 5-factor Pokémon stats (Base + Level + IV + EV + Nature)
  // Compared against the GLOBAL final-form reference using a balanced Soulslike curve (Option 2):
  //  - Pre-evolutions start playable (~77–85% HP/ATK/DEF, ~91–93% SPE) with authentic species differences
  //  - Enemies stay 100% vanilla so every Level, IV, EV, Nature & Evolution upgrade is genuinely felt
  //  - Final evolutions sit around ~100% avg and reach ~107–118% when maxed (IV 31 / EV 252 / +Nature)
  function computeStats() {
    const cur = getCurrentStage();
    const base = cur?.base || getBaseStageStats();
    const lv = Math.max(1, Math.min(MAX_LEVEL, Math.floor(run?.level || START_LEVEL)));
    const iv = run?.iv || { hp: 15, atk: 15, def: 15, spa: 15, spd: 15, spe: 15 };
    const ev = run?.ev || zeroEvs();
    const nat = getNature(run?.nature);

    const actual = {};
    const baseline = {};
    const ratio = {};
    for (const k of STAT_KEYS) {
      const ivK = Math.max(0, Math.min(31, Math.floor(Number(iv[k]) || 0)));
      const evK = Math.max(0, Math.min(MAX_EV_STAT, Math.floor(Number(ev[k]) || 0)));
      const nm = natureMultFor(k, nat);
      actual[k] = calcStat(k, base[k], ivK, evK, lv, nm);
      baseline[k] = calcStat(k, REF_BASE[k], 15, 0, REF_LV, 1.0);
      const rawNeutral = calcStatRaw(k, base[k], 15, 0, lv, 1.0);
      const rawRef = calcStatRaw(k, REF_BASE[k], 15, 0, REF_LV, 1.0);
      const rawCur = calcStatRaw(k, base[k], ivK, evK, lv, nm);
      // Base/Level progression (~80–85% at Lv.5 -> ~100% at final evolution)
      const rLv = Math.pow(Math.max(0.1, rawNeutral / Math.max(1, rawRef)), 0.105);
      const rBase = Math.pow(Math.max(0.1, base[k] / Math.max(1, REF_BASE[k])), 0.085);
      const stageMul = rLv * (0.7 + 0.3 * rBase);
      // Noticeable IV / EV / Nature build modifier on top
      const buildMul = Math.pow(Math.max(0.5, rawCur / Math.max(1, rawNeutral)), 0.28);
      ratio[k] = stageMul * buildMul;
    }

    // Offense & defense blends — strictly monotonic across levels, EVs, IVs, Nature & evolution
    const maxOff = Math.max(ratio.atk, ratio.spa);
    const minOff = Math.min(ratio.atk, ratio.spa);
    const atkMult = Math.max(0.65, Math.min(1.50, maxOff * 0.65 + minOff * 0.35));

    const maxDef = Math.max(ratio.def, ratio.spd);
    const minDef = Math.min(ratio.def, ratio.spd);
    const defMult = Math.max(0.65, Math.min(1.50, maxDef * 0.55 + minDef * 0.45));

    const hpMult = Math.max(0.65, Math.min(1.50, ratio.hp));
    const speMult = Math.max(0.91, Math.min(1.18, 1 + (ratio.spe - 1) * 0.52));

    return { actual, baseline, ratio, base, nature: nat, hpMult, atkMult, defMult, speMult };
  }

  function applyStatsToGame() {
    if (!run || !db) return;
    const P = window.__pbCombat?.P || window.__pbState?.P || window.__P;
    const HERO = window.__hero?.HERO || window.__pbCombat?.HERO;
    const { hpMult, speMult } = computeStats();

    // HP modifier: keep ratio on P.max, only adjust when game has initialized HP
    if (P && typeof P.max === 'number' && P.max > 0 && Number.isFinite(P.max)) {
      const expectedPrev = activeBaseHp > 0 ? Math.round(activeBaseHp * lastAppliedHpMult) : 0;
      if (activeBaseHp <= 0 || Math.abs(P.max - expectedPrev) > 2) {
        // Game itself changed base max HP (e.g. item/new hero/room init)
        activeBaseHp = P.max / Math.max(0.1, lastAppliedHpMult);
      }
      const nextMax = Math.max(20, Math.round(activeBaseHp * hpMult));
      if (nextMax !== P.max && Number.isFinite(nextMax)) {
        const diff = nextMax - P.max;
        P.max = nextMax;
        if (diff > 0 && P.hp > 0) P.hp = Math.min(P.max, P.hp + diff);
        else P.hp = Math.min(P.max, P.hp);
      }
      lastAppliedHpMult = hpMult;
    }

    // Speed modifier: SINGLE owner of HERO.spdObjet (includes stage-moves temp speedUp buff!)
    if (HERO) {
      const tempBuff = Number(window.__pbTempSpeedMult) || 1;
      const totalSpeMult = speMult * tempBuff;
      if (lastBaseHeroSpeed === null || lastBaseHeroSpeed <= 0) {
        lastBaseHeroSpeed = (HERO.spdObjet > 0 && Number.isFinite(HERO.spdObjet)) ? HERO.spdObjet : 1;
      }
      const curSpd = HERO.spdObjet || 1;
      const expectedSpd = lastBaseHeroSpeed * lastAppliedSpeMult;
      if (Math.abs(curSpd - expectedSpd) > 0.02 && Number.isFinite(curSpd) && curSpd > 0) {
        lastBaseHeroSpeed = curSpd / Math.max(0.1, lastAppliedSpeMult);
      }
      HERO.spdObjet = Math.max(0.3, lastBaseHeroSpeed * totalSpeMult);
      lastAppliedSpeMult = totalSpeMult;
    }

    // Keep live 3D evolution model synced (silent; evolution sequence fires in checkEvolution)
    const h = getHeroData();
    const startIdx = 0;
    const evoSteps = Math.max(0, (run.stageIdx || 0) - startIdx);
    window.__pbEvoScale = 1 + evoSteps * 0.12;
    if (run.heroId === 'bulbizarre') {
      const stage = getCurrentStage();
      if (stage?.slug) window.__pbBulbSyncStage?.(stage.slug);
    } else {
      const stage = getCurrentStage();
      if (stage?.slug) window.__pbHeroSyncStage?.(run.heroId, stage.slug);
    }
  }

  function showToast(text, color = '#9eff8a') {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'pbRpgToast';
      toastEl.style.cssText = [
        'position:fixed', 'left:50%', 'top:16%', 'transform:translateX(-50%)',
        'z-index:9998', 'pointer-events:none', 'padding:10px 22px',
        'border-radius:999px', 'font:700 15px/1.2 system-ui,sans-serif',
        'background:rgba(12,18,30,0.88)', 'border:2px solid #9eff8a',
        'color:#fff', 'letter-spacing:0.03em', 'opacity:0',
        'transition:opacity .22s ease, transform .22s ease',
        'box-shadow:0 8px 28px rgba(0,0,0,0.45)',
      ].join(';');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.style.borderColor = color;
    toastEl.style.color = color;
    toastEl.style.opacity = '1';
    toastEl.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) {
        toastEl.style.opacity = '0';
        toastEl.style.transform = 'translateX(-50%) translateY(-8px)';
      }
    }, 2600);
  }

  function checkEvolution() {
    const h = getHeroData();
    if (!h?.evoChain?.length) return false;
    let evolved = false;
    let lastSlug = null;
    while (run.stageIdx + 1 < h.evoChain.length) {
      const next = h.evoChain[run.stageIdx + 1];
      const reqLv = evoReqLevel(next);
      if (reqLv && run.level >= reqLv) {
        const prev = h.evoChain[run.stageIdx];
        run.stageIdx++;
        run.evolvedAt[next.slug] = run.level;
        evolved = true;
        lastSlug = next.slug;
        showToast(`✨ EVOLÚCIÓ! ${prev.nameEn} → ${next.nameEn}! (Lv.${run.level})`, '#ffd84a');
        addLog(`✨ Evolúció: ${prev.nameEn} → ${next.nameEn} (Lv.${run.level})`);
        try { window.__pbPlay?.('parry_metal', { vol: 0.7, rate: 1.15 }); } catch {}
        try { window.__pbPlay?.('gong_bell', { vol: 0.55, rate: 1.25 }); } catch {}
      } else {
        break;
      }
    }
    if (evolved && lastSlug) {
      if (run.heroId === 'bulbizarre') window.__pbBulbEvolve?.(lastSlug, true);
      else window.__pbHeroEvolve?.(run.heroId, lastSlug, true);
    }
    return evolved;
  }

  function grantXp(amount) {
    if (!run || amount <= 0 || run.level >= MAX_LEVEL) return;
    run.xp += amount;
    let leveled = false;
    while (run.level < MAX_LEVEL && run.xp >= xpForNextLevel(run.level)) {
      run.xp -= xpForNextLevel(run.level);
      run.level++;
      leveled = true;
    }
    if (leveled) {
      const evolved = checkEvolution();
      if (!evolved) {
        const stage = getCurrentStage();
        showToast(`Szintlépés! ${stage?.nameEn || run.heroId} · Lv.${run.level}`, '#7cf5ff');
      }
      applyStatsToGame();
    }
  }

  function grantEv(evYield, roleMult = 1) {
    if (!run || !evYield) return {};
    const gained = {};
    let remTotal = MAX_EV_TOTAL - totalEvs(run.ev);
    if (remTotal <= 0) return gained;
    for (const k of STAT_KEYS) {
      const raw = (evYield[k] || 0) * cfg.evMult * roleMult;
      if (raw <= 0) continue;
      const room = Math.min(remTotal, MAX_EV_STAT - (run.ev[k] || 0));
      if (room <= 0) continue;
      const add = Math.min(room, Math.round(raw));
      if (add > 0) {
        run.ev[k] += add;
        remTotal -= add;
        gained[k] = add;
      }
    }
    return gained;
  }

  function addLog(text) {
    if (!run) return;
    run.log.unshift(text);
    if (run.log.length > 6) run.log.length = 6;
  }

  function onKill(ev) {
    if (!run || !db) return;
    const tgt = ev?.target;
    if (tgt?.prop) return; // ignore breakable props
    if (tgt && typeof tgt === 'object') {
      if (countedKills.has(tgt)) return; // never double-count the same enemy!
      countedKills.add(tgt);
    }
    const kind = tgt?.kind || (ev?.boss ? 'regirock' : '');
    const data = db.enemies?.[kind];
    run.kills++;

    const isBoss = !!tgt?.d?.boss || !!ev?.boss;
    const isElite = !!tgt?.d?.elite || !!tgt?.alpha;
    const roleMult = isBoss ? 3 : isElite ? 2 : 1;

    const baseExp = data?.baseExp || (isBoss ? 250 : isElite ? 120 : 60);
    const xpGain = Math.max(8, Math.round(baseExp * 0.45 * roleMult * cfg.xpMult));
    const evYield = data?.evYield || { atk: 1 };
    const evGained = grantEv(evYield, roleMult);

    const evStr = Object.entries(evGained).map(([k, v]) => `+${v} ${STAT_LABEL[k]}`).join(', ');
    const enemyName = data?.nameEn || kind || 'Ellenfél';
    addLog(`${enemyName}: +${xpGain} XP${evStr ? ' · ' + evStr + ' EV' : ''}`);

    grantXp(xpGain);
    applyStatsToGame();
    saveRun();
    renderHud();
    if (panelEl?.classList.contains('open')) renderPanel();
  }

  function installHooks() {
    if (hooksInstalled) return;
    const ev = window.__ev;
    const hooks = window.__hooks || window.__pbState?.hooks;
    if (!ev?.on || !hooks) return;
    hooksInstalled = true;

    ev.on('kill', onKill);
    ev.on('heroInit', (h) => {
      if (h?.id && db?.heroes?.[h.id]) window.__pbHeroId = h.id;
    });

    // Outgoing damage multiplier from ATK / SpA IV+EV+Evolution
    ev.on('preHit', (e) => {
      if (!e || !run || !db) return;
      const { atkMult } = computeStats();
      e.dmg *= atkMult;
    });

    // Incoming damage mitigation from DEF / SpD IV+EV+Evolution
    const prevDmgIn = hooks.dmgIn;
    hooks.dmgIn = (dmg) => {
      const base = prevDmgIn ? prevDmgIn(dmg) : dmg;
      if (!run || !db) return base;
      const { defMult } = computeStats();
      return base / defMult;
    };

    console.log('[Pokeborne RPG] Level / Evolution / EV / IV system attached.');
  }

  function ensureStyles() {
    if (document.getElementById('pbRpgStyle')) return;
    const st = document.createElement('style');
    st.id = 'pbRpgStyle';
    st.textContent = `
      #pbRpgHud {
        position: fixed; left: 16px; bottom: 16px; z-index: 900;
        display: flex; flex-direction: column; gap: 4px;
        min-width: 196px; padding: 8px 12px; border-radius: 10px;
        background: rgba(10, 16, 28, 0.78); backdrop-filter: blur(6px);
        border: 1px solid rgba(130, 210, 145, 0.45);
        color: #eef4ff; font: 600 12px/1.25 system-ui, sans-serif;
        cursor: pointer; user-select: none;
        box-shadow: 0 4px 16px rgba(0,0,0,0.4);
      }
      #pbRpgHud:hover { border-color: #ffd85a; }
      #pbRpgHud .row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
      #pbRpgHud .lv { color: #ffd85a; font-weight: 800; }
      #pbRpgHud .bar { height: 5px; border-radius: 99px; background: rgba(255,255,255,0.14); overflow: hidden; }
      #pbRpgHud .bar > i { display: block; height: 100%; background: linear-gradient(90deg, #56d870, #7cf5ff); }
      #pbRpgHud .sub { font-size: 11px; color: #a8b8d0; display: flex; justify-content: space-between; gap: 8px; }
      body.home #pbRpgHud { display: none !important; }

      #pbRpgPanel {
        position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%);
        z-index: 9999; display: none; width: min(560px, 94vw);
        max-height: 88vh; overflow-y: auto; padding: 18px 20px;
        border-radius: 14px; background: rgba(11, 17, 30, 0.96);
        border: 1.5px solid rgba(130, 210, 145, 0.55);
        color: #eef4ff; font: 500 13px/1.4 system-ui, sans-serif;
        box-shadow: 0 20px 60px rgba(0,0,0,0.7);
      }
      #pbRpgPanel.open { display: block; }
      #pbRpgPanel h3 { margin: 0 0 10px; font-size: 17px; display: flex; justify-content: space-between; align-items: center; }
      #pbRpgPanel .xBtn { background: rgba(255,255,255,0.1); border: 0; color: #fff; border-radius: 6px; padding: 4px 10px; cursor: pointer; font-weight: 700; }
      #pbRpgPanel .evo { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 8px 10px; border-radius: 8px; background: rgba(255,255,255,0.05); margin-bottom: 12px; font-size: 12px; }
      #pbRpgPanel .evo .cur { color: #ffd84a; font-weight: 800; }
      #pbRpgPanel .evo .dim { color: #7e90aa; }
      #pbRpgPanel table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 12.5px; }
      #pbRpgPanel th, #pbRpgPanel td { padding: 5px 6px; text-align: right; border-bottom: 1px solid rgba(255,255,255,0.08); }
      #pbRpgPanel th:first-child, #pbRpgPanel td:first-child { text-align: left; font-weight: 700; }
      #pbRpgPanel .iv-gold { color: #ffd84a; font-weight: 800; }
      #pbRpgPanel .iv-good { color: #6ce87c; font-weight: 700; }
      #pbRpgPanel .iv-mid  { color: #8ec5ff; }
      #pbRpgPanel .iv-low  { color: #8b9bb0; }
      #pbRpgPanel .mults { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 10px 0; }
      #pbRpgPanel .mults div { background: rgba(255,255,255,0.06); padding: 7px 8px; border-radius: 8px; text-align: center; }
      #pbRpgPanel .mults b { display: block; font-size: 14px; color: #7cf5ff; }
      #pbRpgPanel .btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
      #pbRpgPanel .btns button { flex: 1 1 auto; padding: 7px 10px; border-radius: 7px; border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.08); color: #eef4ff; font-weight: 600; cursor: pointer; font-size: 12px; }
      #pbRpgPanel .btns button:hover { background: rgba(130, 210, 145, 0.25); border-color: #7ee88d; }
      #pbRpgPanel .log { margin-top: 10px; font-size: 11.5px; color: #a8b8d0; background: rgba(0,0,0,0.28); padding: 8px 10px; border-radius: 8px; max-height: 110px; overflow-y: auto; }
      #pbRpgPanel .log div { margin-bottom: 2px; }
    `;
    document.head.appendChild(st);
  }

  function renderHud() {
    ensureStyles();
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'pbRpgHud';
      hudEl.title = 'Kattints vagy nyomj F10-et a Szint / EV / IV panelhez';
      hudEl.addEventListener('click', togglePanel);
      document.body.appendChild(hudEl);
    }
    hudEl.style.display = cfg.showHud && run && db ? 'flex' : 'none';
    if (!run || !db) return;

    const stage = getCurrentStage();
    const need = xpForNextLevel(run.level);
    const pct = Number.isFinite(need) ? Math.min(100, (run.xp / need) * 100) : 100;
    const evSum = totalEvs(run.ev);
    const ivSum = STAT_KEYS.reduce((s, k) => s + run.iv[k], 0);
    // Sync current level right next to the Pokémon's name in the native HUD (#pName)
    const pName = document.getElementById('pName');
    if (pName && stage?.nameEn) {
      const wantName = `${stage.nameEn} (Lv.${run.level})`;
      if (pName.textContent !== wantName) pName.textContent = wantName;
    }

    hudEl.innerHTML = `
      <div class="row">
        <span>${stage?.nameEn || run.heroId}</span>
        <span class="lv">Lv.${run.level}</span>
      </div>
      <div class="bar"><i style="width:${pct.toFixed(1)}%"></i></div>
      <div class="sub">
        <span>EV ${evSum}/${MAX_EV_TOTAL}</span>
        <span>IV ${ivSum}/186</span>
        <span>F10</span>
      </div>
    `;
  }

  function ivClass(v) {
    if (v === 31) return 'iv-gold';
    if (v >= 24) return 'iv-good';
    if (v >= 14) return 'iv-mid';
    return 'iv-low';
  }

  function pctStr(mult) {
    const p = (mult - 1) * 100;
    const sign = p >= 0 ? '+' : '';
    return `${sign}${p.toFixed(1)}%`;
  }

  function renderPanel() {
    ensureStyles();
    if (!panelEl) {
      panelEl = document.createElement('div');
      panelEl.id = 'pbRpgPanel';
      document.body.appendChild(panelEl);
    }
    if (!run || !db) return;

    const h = getHeroData();
    const stage = getCurrentStage();
    const { actual, base, nature, hpMult, atkMult, defMult, speMult } = computeStats();
    const evSum = totalEvs(run.ev);
    const ivSum = STAT_KEYS.reduce((s, k) => s + run.iv[k], 0);
    const need = xpForNextLevel(run.level);
    const natBadge = nature.up
      ? `${nature.name} (<span style="color:#6ae072">+${STAT_LABEL[nature.up]}</span> / <span style="color:#ff7a7a">-${STAT_LABEL[nature.dn]}</span>)`
      : `${nature.name} (semleges)`;

    const evoHtml = (h?.evoChain || []).map((s, i) => {
      const cls = i === run.stageIdx ? 'cur' : i > run.stageIdx ? 'dim' : '';
      const reqLv = i > 0 ? evoReqLevel(s) : null;
      const cond = reqLv ? `Lv.${reqLv}` : s.item ? s.item.replace(/-/g, ' ') : s.minHappiness ? `Barátság ${s.minHappiness}` : '';
      return `<span class="${cls}">${i > 0 ? '→ ' : ''}${s.nameEn}${cond ? ` <small>(${cond})</small>` : ''}</span>`;
    }).join(' ');

    const rowsHtml = STAT_KEYS.map((k) => {
      const nTag = nature.up === k ? ' <span style="color:#6ae072">▲</span>' : nature.dn === k ? ' <span style="color:#ff7a7a">▼</span>' : '';
      return `
      <tr>
        <td style="color:${STAT_COLOR[k]}">${STAT_LABEL[k]}${nTag}</td>
        <td>${base[k]}</td>
        <td class="${ivClass(run.iv[k])}">${run.iv[k]}</td>
        <td>${run.ev[k]} <small style="color:#6d7f99">/ ${MAX_EV_STAT}</small></td>
        <td><b>${actual[k]}</b></td>
      </tr>
    `;
    }).join('');

    const logHtml = run.log.length
      ? run.log.map((l) => `<div>• ${l}</div>`).join('')
      : '<div>Még nincs legyőzött ellenfél ebben a runban.</div>';

    const isFinalStage = !!(stage && h && stage.slug === h.slug);
    const stageImg = stage?.slug
      ? (run.heroId === 'bulbizarre'
          ? `assets/portraits/${stage.slug === 'bulbasaur' ? 'bulbizarre' : stage.slug}.png`
          : isFinalStage
            ? `assets/portraits/${run.heroId}.webp`
            : `assets/portraits/${stage.slug}.png`)
      : '';
    const nextStage = h?.evoChain?.[run.stageIdx + 1] || null;
    const nextReqLv = evoReqLevel(nextStage);
    const canEvoTest = !!(nextStage && nextReqLv);

    panelEl.innerHTML = `
      <h3>
        <span style="display:flex;align-items:center;gap:10px;">
          ${stageImg ? `<img src="${stageImg}" alt="" style="width:42px;height:42px;object-fit:contain;border-radius:8px;background:rgba(255,255,255,0.06);padding:2px;">` : ''}
          <span>#${String(stage?.dexId || 0).padStart(3, '0')} ${stage?.nameEn || run.heroId} · <span style="color:#ffd84a">Lv.${run.level}</span></span>
        </span>
        <button class="xBtn" data-act="close">✕</button>
      </h3>
      <div class="evo">${evoHtml || 'Nincs evolúciós lánc'}</div>
      ${(() => {
        const kit = window.__pbStageMoves?.getActiveKit?.();
        if (!kit) return '';
        const lbl = ['LMB', 'RMB', 'Q', 'E'];
        return `<div class="evo" style="gap:8px;justify-content:space-between;"><b style="color:#7cf5ff;">Move-ok:</b> ${kit.moves.map((m, i) => `<span><small style="color:#8ea4c2">[${lbl[i]}]</small> ${m.name}</span>`).join(' ')}</div>`;
      })()}
      <div style="font-size:12px;color:#a8b8d0;margin-bottom:8px;">
        XP: <b>${run.xp} / ${Number.isFinite(need) ? need : 'MAX'}</b> · Össz EV: <b>${evSum}/${MAX_EV_TOTAL}</b> · IV összeg: <b>${ivSum}/186</b> · Ölések: <b>${run.kills}</b><br>
        Természet (Nature): <b>${natBadge}</b>
      </div>
      <table>
        <thead><tr><th>Stat</th><th>Base</th><th>IV</th><th>EV</th><th>Aktuális</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="mults">
        <div>HP módosító<b>${pctStr(hpMult)}</b></div>
        <div>Sebzés mód.<b>${pctStr(atkMult)}</b></div>
        <div>Védelem mód.<b>${pctStr(defMult)}</b></div>
        <div>Sebesség<b>${pctStr(speMult)}</b></div>
      </div>
      <div class="btns">
        ${canEvoTest ? `<button data-act="evotest" style="border-color:#ffd84a;color:#ffd84a;">✨ Evolválás (${nextStage.nameEn})</button>` : ''}
        <button data-act="lvlup">+5 Lv (Teszt)</button>
        <button data-act="reroll">Új IV roll</button>
        <button data-act="evmult">EV szorzó: ×${cfg.evMult}</button>
        <button data-act="hud">HUD: ${cfg.showHud ? 'BE' : 'KI'}</button>
        <button data-act="reset">Reset Run</button>
      </div>
      <div class="log">${logHtml}</div>
    `;

    panelEl.querySelector('[data-act="close"]').onclick = togglePanel;
    const evoBtn = panelEl.querySelector('[data-act="evotest"]');
    if (evoBtn && nextReqLv) {
      evoBtn.onclick = () => {
        run.level = Math.max(run.level, nextReqLv);
        checkEvolution();
        saveRun();
        applyStatsToGame();
        renderHud();
        renderPanel();
        if (panelEl.classList.contains('open')) togglePanel();
      };
    }
    panelEl.querySelector('[data-act="reroll"]').onclick = () => {
      run.iv = rollIvs();
      run.nature = rollNature();
      saveRun();
      applyStatsToGame();
      renderHud();
      renderPanel();
      showToast(`Új IV & Nature: ${run.nature}!`, '#ffd84a');
    };
    panelEl.querySelector('[data-act="lvlup"]').onclick = () => {
      const target = Math.min(MAX_LEVEL, run.level + 5);
      while (run.level < target) {
        run.level++;
      }
      if (!checkEvolution()) {
        showToast(`Lv.${run.level}`, '#7cf5ff');
      }
      saveRun();
      applyStatsToGame();
      renderHud();
      renderPanel();
    };
    panelEl.querySelector('[data-act="evmult"]').onclick = () => {
      cfg.evMult = cfg.evMult === 1 ? 2 : cfg.evMult === 2 ? 4 : 1;
      saveCfg();
      renderPanel();
    };
    panelEl.querySelector('[data-act="hud"]').onclick = () => {
      cfg.showHud = !cfg.showHud;
      saveCfg();
      renderHud();
      renderPanel();
    };
    panelEl.querySelector('[data-act="reset"]').onclick = () => {
      try { sessionStorage.removeItem('pokeborne.testStage.' + run.heroId); } catch {}
      newRun(run.heroId, true);
    };
  }

  function togglePanel() {
    ensureStyles();
    if (!panelEl) renderPanel();
    panelEl.classList.toggle('open');
    if (panelEl.classList.contains('open')) renderPanel();
  }

  addEventListener('keydown', (e) => {
    if (e.code === 'F10') {
      e.preventDefault();
      e.stopImmediatePropagation();
      togglePanel();
    } else if (e.code === 'Escape' && panelEl?.classList.contains('open')) {
      panelEl.classList.remove('open');
    }
  }, true);

  async function init() {
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      db = await res.json();
    } catch (err) {
      console.warn('[Pokeborne RPG] Failed to load pokemon-stats.json:', err);
      return;
    }

    const heroId = detectHeroId();
    lastHeroId = heroId;
    loadOrCreateRun(heroId);
    renderHud();

    // Poll until game event bus & hooks are mounted, and watch for hero switches or P.max changes
    setInterval(() => {
      installHooks();
      const curHero = detectHeroId();
      if (curHero !== lastHeroId) {
        lastHeroId = curHero;
        loadOrCreateRun(curHero);
      }
      applyStatsToGame();
      renderHud();
    }, 400);

    window.__pbRpg = {
      get db() { return db; },
      get run() { return run; },
      computeStats,
      newRun,
      togglePanel,
      grantXp,
      grantEv,
    };
    console.log(`[Pokeborne RPG] Ready (${db.meta?.heroCount || 0} heroes, ${db.meta?.enemyCount || 0} enemies from PokeAPI) — press F10 for stats.`);
  }

  init();
})();
