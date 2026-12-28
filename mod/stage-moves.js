/* global window, document, performance, requestAnimationFrame */
/**
 * Pokeborne — Per-Stage Move Kits & 3D VFX Engine
 * Gives every pre-evolution stage (+ Bulbasaur / Ivysaur / Venusaur) its exact
 * 4-move kit mapped to:
 *   [0] LMB (Light)   [1] RMB / Shift+LMB (Heavy)   [2] Q (Skill 1)   [3] E (Skill 2)
 *
 * Strictly lives in mod/ — zero edits to public/.
 */
import {
  ar as Mesh,
  qt as Group,
  or as MeshBasicMaterial,
  pa as SphereGeometry,
  La as TorusGeometry,
  ct as CylinderGeometry,
  Z as ConeGeometry,
  jr as PlaneGeometry,
  U as Color,
} from './assets/three.core-Dp-eO7LC.js';
import { r as creerFeuDessin } from './assets/feuDessin-DDICvW1h.js';

// Native anime/cel-shaded shader palettes for EVERY evolution family (using feuDessin-DDICvW1h.js)!
const FX_PALETTES = {
  fire:   { sombre: new Color(0x7c1404), vif: new Color(0xff4c12), clair: new Color(0xffb838), blanc: new Color(0xfff6c4) },
  water:  { sombre: new Color(0x0c3478), vif: new Color(0x1e88ff), clair: new Color(0x70dcff), blanc: new Color(0xeafaff) },
  aura:   { sombre: new Color(0x122668), vif: new Color(0x24a8ff), clair: new Color(0x80f2ff), blanc: new Color(0xffffff) },
  bug:    { sombre: new Color(0x264808), vif: new Color(0x74c41c), clair: new Color(0xc8ff48), blanc: new Color(0xf4ffd0) },
  fairy:  { sombre: new Color(0x5c145c), vif: new Color(0xd848b8), clair: new Color(0xff9ee0), blanc: new Color(0xfff0fa) },
  ghost:  { sombre: new Color(0x2e1058), vif: new Color(0x7c48d8), clair: new Color(0xc89eff), blanc: new Color(0xf4e8ff) },
  steel:  { sombre: new Color(0x2a3a52), vif: new Color(0x7ea0c8), clair: new Color(0xd8e8ff), blanc: new Color(0xfff8d0) },
  grass:  { sombre: new Color(0x144816), vif: new Color(0x38c444), clair: new Color(0xa8f868), blanc: new Color(0xf6ffd0) },
  poison: { sombre: new Color(0x320a5c), vif: new Color(0x9838e8), clair: new Color(0xdc8cff), blanc: new Color(0xf8e8ff) },
};
function colorToPaletteKey(color) {
  if (color === 0x4ba8ff || color === 0x3b9eff || color === 0x2ea4ff || color === 0x6ec4ff || color === 0x8ad8ff || color === 0x5cc4ff || color === 0x2688ff || color === 0xcceeff) return 'water';
  if (color === 0x66ccff || color === 0x99e8ff || color === 0x7ef5ff || color === 0x66c8ff || color === 0xccf4ff || color === 0x99dcff) return 'aura';
  if (color === 0xa4cc32 || color === 0xb6e83a || color === 0xc8ff4a || color === 0xdcff72 || color === 0x9be832 || color === 0xc8ff9c || color === 0xa8f09c) return 'bug';
  if (color === 0xff7ad4 || color === 0xff8ad4 || color === 0xff9ee0 || color === 0xff6ec7) return 'fairy';
  if (color === 0x9b72d4 || color === 0xb488f5 || color === 0xc89eff || color === 0xb47aff || color === 0x7b7dff) return 'ghost';
  if (color === 0xc2d4e8 || color === 0xd8ecff || color === 0xb8c7d9 || color === 0xd8e8ff) return 'steel';
  if (color === 0x58e06c || color === 0x58e86b || color === 0x7ef564 || color === 0x9eff66 || color === 0x3ed65c || color === 0xaaff78) return 'grass';
  if (color === 0xc055ff || color === 0x7a659e || color === 0x8e7aa8) return 'poison';
  return 'fire';
}

(function () {
  'use strict';

  const TYPE_COLOR = {
    Normal:   0xdcd7c5,
    Fire:     0xff7838,
    Water:    0x4ba8ff,
    Grass:    0x58e06c,
    Poison:   0xc055ff,
    Bug:      0xa4cc32,
    Fairy:    0xff8ad4,
    Steel:    0xb8c7d9,
    Fighting: 0xe66248,
    Flying:   0x99ccff,
    Dark:     0x7f6da8,
    Ghost:    0x9b72d4,
    Ground:   0xe0b965,
  };

  // Exact curated Gen 9 (+ Gen 8 SwSh Wimpod) 4-move kits per stage slug
  const STAGE_KITS = {
    charcadet: [
      { name: 'Flame Charge', type: 'Fire',   kind: 'dash', dmg: 14, range: 3.6, cd: 0.42, dashDist: 3.0, buff: 'speedUp', buffDur: 5, color: 0xff6224, desc: 'Lángoló csapás + Sebesség ↑' },
      { name: 'Clear Smog',   type: 'Poison', kind: 'aoe',  dmg: 24, range: 4.8, cd: 1.6,  status: 'defDown', dur: 5, color: 0xc055ff, desc: 'Mérgező füst + DEF ↓' },
      { name: 'Will-O-Wisp',  type: 'Fire',   kind: 'wisp', dmg: 8,  range: 8.5, cd: 8.0,  status: 'burn', dur: 6, color: 0x7b7dff, desc: '3 kísértetláng → ÉGÉS (DoT + ATK ↓)' },
      { name: 'Flare Blitz',  type: 'Fire',   kind: 'dash', dmg: 54, range: 4.8, cd: 11.5, dashDist: 6.4, strong: true, status: 'burn', dur: 5, recoilPct: 0.12, color: 0xff4b1a, desc: 'Brutális lángoló roham + ÉGÉS (kis recoil)' },
    ],
    wimpod: [
      { name: 'Skitter Smack', type: 'Bug',    kind: 'dash',   dmg: 13, range: 3.6, cd: 0.44, dashDist: 2.8, status: 'atkDown', dur: 5, color: 0xa4cc32, desc: 'Csúszó csapás + Ellenfél ATK ↓' },
      { name: 'Sand Attack',   type: 'Ground', kind: 'debuff', dmg: 8,  range: 6.5, cd: 1.8,  arc: 130, status: 'atkDown', dur: 6, color: 0xe0b965, desc: 'Homokszórás · Ellenfél sebzés ↓' },
      { name: 'Struggle Bug',  type: 'Bug',    kind: 'aoe',    dmg: 24, range: 5.0, cd: 7.5,  status: 'atkDown', dur: 6, color: 0xb6e83a, desc: '360° rovarhullám + Ellenfél ATK ↓' },
      { name: 'Leech Life',    type: 'Bug',    kind: 'drain',  dmg: 42, range: 3.9, cd: 9.5,  arc: 130, lunge: 4.0, kb: 12, healPct: 0.50, strong: true, color: 0xe84862, desc: 'Vérszívó harapás · 50% életelszívás!' },
    ],
    torchic: [
      { name: 'Scratch',      type: 'Normal',   kind: 'melee',  dmg: 11, range: 2.9,  cd: 0.34, arc: 120, lunge: 2.8, kb: 5, color: 0xf5f2e6, desc: 'Gyors 3-karmú csapás' },
      { name: 'Double Kick',  type: 'Fighting', kind: 'melee',  dmg: 24, range: 3.3,  cd: 1.45, arc: 130, lunge: 3.6, kb: 11, multi: 2, color: 0xe66248, desc: 'Dupla rúgás' },
      { name: 'Flame Charge', type: 'Fire',     kind: 'dash',   dmg: 26, range: 4.0,  cd: 7.5,  dashDist: 5.0, buff: 'speedUp', buffDur: 6, color: 0xff6224, desc: 'Lángoló roham + Sebesség ↑' },
      { name: 'Flamethrower', type: 'Fire',     kind: 'stream', dmg: 44, range: 11.0, cd: 10.5, status: 'burn', dur: 5, strong: true, color: 0xff6e1f, desc: 'Hosszú lángcsóva + ÉGÉS' },
    ],
    combusken: [
      { name: 'Double Kick', type: 'Fighting', kind: 'melee', dmg: 15, range: 3.2, cd: 0.40, arc: 130, lunge: 3.6, kb: 7, multi: 2, color: 0xe66248, desc: 'Dupla rúgás kombó' },
      { name: 'Brick Break', type: 'Fighting', kind: 'melee', dmg: 30, range: 3.6, cd: 1.65, arc: 130, lunge: 3.4, kb: 15, strong: true, status: 'defDown', dur: 6, color: 0xff9b42, desc: 'Fal- és védelemtörő ütés (DEF ↓)' },
      { name: 'Bulk Up',     type: 'Fighting', kind: 'buff',  dmg: 0,  range: 0,   cd: 13.0, buff: 'bulkUp', buffDur: 8, color: 0xffb347, desc: '+30% ATK & -28% kapott sebzés (8s)' },
      { name: 'Flare Blitz', type: 'Fire',     kind: 'dash',  dmg: 54, range: 4.8, cd: 11.5, dashDist: 6.4, strong: true, status: 'burn', dur: 5, recoilPct: 0.12, color: 0xff4b1a, desc: 'Brutális lángoló roham (kis recoil)' },
    ],
    tinkatink: [
      { name: 'Astonish',      type: 'Ghost', kind: 'melee', dmg: 12, range: 3.1, cd: 0.38, arc: 140, lunge: 2.8, kb: 9, flinchChance: 0.30, color: 0x9b72d4, desc: 'Ijesztő csapás (30% Flinch esély)' },
      { name: 'Brutal Swing',  type: 'Dark',  kind: 'aoe',   dmg: 28, range: 4.2, cd: 1.7,  kb: 14, strong: true, color: 0x7a659e, desc: '360° súlyos kalapácslendítés' },
      { name: 'Draining Kiss', type: 'Fairy', kind: 'drain', dmg: 28, range: 4.6, cd: 8.5,  healPct: 0.60, color: 0xff6ec7, desc: 'Csók sebzés + gyógyítás (60%)' },
      { name: 'Play Rough',    type: 'Fairy', kind: 'melee', dmg: 44, range: 4.0, cd: 10.5, arc: 165, lunge: 4.4, kb: 16, strong: true, status: 'atkDown', dur: 5, color: 0xff7ad4, desc: 'Heves tündér verekedés + ATK ↓' },
    ],
    tinkatuff: [
      { name: 'Metal Claw',    type: 'Steel', kind: 'melee', dmg: 15, range: 3.2, cd: 0.38, arc: 140, lunge: 3.2, kb: 7, atkUpChance: 0.2, color: 0xc2d4e8, desc: 'Fém karmolás (esély ATK ↑)' },
      { name: 'Brutal Swing',  type: 'Dark',  kind: 'aoe',   dmg: 30, range: 4.4, cd: 1.7,  kb: 14, strong: true, color: 0x7a659e, desc: '360° súlyos lendítés' },
      { name: 'Skitter Smack', type: 'Bug',   kind: 'dash',  dmg: 32, range: 3.9, cd: 7.0,  dashDist: 4.8, status: 'atkDown', dur: 5, color: 0xa4cc32, desc: 'Roham ütés + ATK ↓' },
      { name: 'Play Rough',    type: 'Fairy', kind: 'melee', dmg: 48, range: 4.2, cd: 10.5, arc: 165, lunge: 4.6, kb: 16, strong: true, status: 'atkDown', dur: 6, color: 0xff7ad4, desc: 'Brutális tündér roham + ATK ↓' },
    ],
    riolu: [
      { name: 'Quick Attack', type: 'Normal',   kind: 'dash',  dmg: 13, range: 3.6, cd: 0.40, dashDist: 4.0, color: 0xe6f2ff, desc: 'Villámgyors előrerohanás' },
      { name: 'Force Palm',   type: 'Fighting', kind: 'melee', dmg: 26, range: 3.6, cd: 1.5,  arc: 130, lunge: 3.2, kb: 14, strong: true, status: 'defDown', dur: 5, color: 0x66b8ff, desc: 'Auratenyér + DEF ↓' },
      { name: 'Detect',       type: 'Fighting', kind: 'buff',  dmg: 0,  range: 0,   cd: 7.5,  buff: 'detect', buffDur: 1.0, color: 0x7ef5ff, desc: '1s tökéletes kitérés/sebezhetetlenség' },
      { name: 'Reversal',     type: 'Fighting', kind: 'melee', dmg: 30, range: 4.0, cd: 9.0,  arc: 160, lunge: 3.8, kb: 17, strong: true, reversal: true, color: 0xff6b4a, desc: 'Alacsony HP-nál akár 2.8× sebzés!' },
    ],
    froakie: [
      { name: 'Pound',        type: 'Normal', kind: 'melee',      dmg: 11, range: 2.9,  cd: 0.34, arc: 120, lunge: 2.8, kb: 6, color: 0xdcd7c5, desc: 'Gyors csapás' },
      { name: 'Water Pulse',  type: 'Water',  kind: 'projectile', dmg: 22, range: 10.5, cd: 1.45, speed: 19, radius: 2.2, color: 0x3b9eff, desc: 'Vízi pulzus gyűrűhullám' },
      { name: 'Quick Attack', type: 'Normal', kind: 'dash',       dmg: 24, range: 3.8,  cd: 5.5,  dashDist: 4.8, color: 0xe8f5ff, desc: 'Villámgyors előrerohanás' },
      { name: 'Liquidation',  type: 'Water',  kind: 'melee',      dmg: 44, range: 4.6,  cd: 9.5,  arc: 185, lunge: 4.0, kb: 16, strong: true, status: 'defDown', dur: 6, color: 0x2688ff, desc: 'Vízi penge csapás + DEF ↓' },
    ],
    frogadier: [
      { name: 'Quick Attack', type: 'Normal', kind: 'dash',   dmg: 14, range: 3.8,  cd: 0.38, dashDist: 3.6, color: 0xe8f5ff, desc: 'Villámgyors előrerohanás' },
      { name: 'Aerial Ace',   type: 'Flying', kind: 'dash',   dmg: 30, range: 4.4,  cd: 1.65, dashDist: 5.8, strong: true, color: 0x99dcff, desc: 'Kikerülhetetlen villámvágás' },
      { name: 'Smokescreen',  type: 'Normal', kind: 'debuff', dmg: 8,  range: 6.4,  cd: 8.0,  arc: 360, status: 'atkDown', dur: 7, color: 0x99a3b3, desc: 'Sűrű füstfüggöny · Ellenfél ATK ↓' },
      { name: 'Hydro Pump',   type: 'Water',  kind: 'stream', dmg: 58, range: 13.0, cd: 11.0, strong: true, color: 0x2ea4ff, desc: 'Hatalmas nagynyomású vízágyú!' },
    ],
    scyther: [
      { name: 'Quick Attack', type: 'Normal', kind: 'dash',  dmg: 14, range: 3.6, cd: 0.36, dashDist: 3.8, color: 0xeaf7e0, desc: 'Gyors vágóroham' },
      { name: 'Wing Attack',  type: 'Flying', kind: 'melee', dmg: 28, range: 3.9, cd: 1.4,  arc: 165, lunge: 3.4, kb: 12, strong: true, color: 0xa8f09c, desc: 'Széles szárnycsapás' },
      { name: 'Swords Dance', type: 'Normal', kind: 'buff',  dmg: 0,  range: 0,   cd: 13.0, buff: 'swordsDance', buffDur: 10, color: 0xe8f9ff, desc: '3 lebegő penge → +50% ATK (10s)!' },
      { name: 'X-Scissor',    type: 'Bug',    kind: 'melee', dmg: 48, range: 4.2, cd: 9.0,  arc: 175, lunge: 4.4, kb: 16, strong: true, multi: 2, color: 0x9be832, desc: 'Dupla X-kaszálás' },
    ],
    bulbasaur: [
      { name: 'Vine Whip',  type: 'Grass', kind: 'melee',      dmg: 11, range: 3.4,  cd: 0.36, arc: 140, lunge: 2.8, kb: 6, vine: true, color: 0x58e86b, desc: 'Ostorcsapás indával' },
      { name: 'Razor Leaf', type: 'Grass', kind: 'projectile', dmg: 22, range: 10.5, cd: 1.35, speed: 22, radius: 1.8, strong: true, color: 0x7ef564, desc: 'Éles levélpenge lövedék' },
      { name: 'Leech Seed', type: 'Grass', kind: 'debuff',     dmg: 10, range: 7.5,  cd: 8.5,  arc: 360, status: 'leechSeed', dur: 6, color: 0x9eff66, desc: 'Elszívó mag (3× sebzés + gyógyítás)' },
      { name: 'Seed Bomb',  type: 'Grass', kind: 'projectile', dmg: 40, range: 11.0, cd: 9.0,  speed: 18, radius: 2.8, strong: true, color: 0x8ef54a, desc: 'Robbanó magbomba' },
    ],
    ivysaur: [
      { name: 'Vine Whip',  type: 'Grass',  kind: 'melee', dmg: 14, range: 3.8, cd: 0.38, arc: 145, lunge: 3.0, kb: 7, vine: true, color: 0x58e86b, desc: 'Erősebb indacsapás' },
      { name: 'Take Down',  type: 'Normal', kind: 'dash',  dmg: 32, range: 4.0, cd: 1.65, dashDist: 4.8, kb: 16, strong: true, vine: true, color: 0xf2df8a, desc: 'Erős előrerohanás' },
      { name: 'Synthesis',  type: 'Grass',  kind: 'heal',  dmg: 0,  range: 0,   cd: 13.0, healMaxPct: 0.35, color: 0xaaff78, desc: 'Gyógyít 35% max HP-t' },
      { name: 'Giga Drain', type: 'Grass',  kind: 'drain', dmg: 38, range: 5.8, cd: 10.5, healPct: 0.60, color: 0x4ef07c, desc: 'Nagy életerő-elszívás (60%)' },
    ],
    venusaur: [
      { name: 'Power Whip',  type: 'Grass',  kind: 'melee',      dmg: 22, range: 4.8,  cd: 0.48, arc: 170, lunge: 3.4, kb: 12, vine: true, strong: true, color: 0x3ed65c, desc: 'Óriási nehéz indacsapás' },
      { name: 'Sludge Bomb', type: 'Poison', kind: 'projectile', dmg: 38, range: 11.5, cd: 2.0,  speed: 17, radius: 3.4, strong: true, status: 'defDown', dur: 5, color: 0xc055ff, desc: 'Mérgező bomba + DEF ↓' },
      { name: 'Synthesis',   type: 'Grass',  kind: 'heal',       dmg: 0,  range: 0,    cd: 13.0, healMaxPct: 0.38, color: 0xaaff78, desc: 'Gyógyít 38% max HP-t' },
      { name: 'Solar Beam',  type: 'Grass',  kind: 'beam',       dmg: 72, range: 14.0, cd: 14.0, strong: true, color: 0xffe45a, desc: 'Hatalmas áthatoló napsugár!' },
    ],
  };

  const cds = [0, 0, 0, 0];
  let lastSlug = '';
  let hooksInstalled = false;
  let atkAnim = null; // { style, t, dur, side, color }
  let slashToggle = 1;

  // 5-hit Light combo state (LMB)
  let lightCombo = 0;        // 0 -> 1 -> 2 -> 3 -> 4 (Finisher!)
  let lightComboTimer = 9;
  const COMBO_LEN = 5;
  const COMBO_WINDOW = 1.15;

  // Per-Pokémon Heavy Charge modes:
  //  - 'perfect': 1-stage timing bar with golden sweet-spot [0.70..0.90] -> PERFECT! (2.6x)
  //  - 'multi':   3-tier stepped charge (I -> II -> III MAX, 2.4x)
  //  - 'surge':   fast 2-phase hold charge (0.62s max, 2.1x)
  const HEAVY_MODES = {
    riolu:     { mode: 'perfect', dur: 0.90, auto: 1.25, pMin: 0.70, pMax: 0.90, label: 'PERFECT PALM' },
    scyther:   { mode: 'perfect', dur: 0.85, auto: 1.20, pMin: 0.68, pMax: 0.88, label: 'PERFECT GALE' },
    frogadier: { mode: 'perfect', dur: 0.82, auto: 1.18, pMin: 0.70, pMax: 0.90, label: 'PERFECT ACE' },
    charcadet: { mode: 'perfect', dur: 0.88, auto: 1.24, pMin: 0.68, pMax: 0.89, label: 'PERFECT SMOG' },
    torchic:   { mode: 'perfect', dur: 0.84, auto: 1.20, pMin: 0.68, pMax: 0.89, label: 'PERFECT KICK' },
    tinkatuff: { mode: 'multi',   dur: 1.35, auto: 1.75, tiers: 3, label: 'BRUTAL' },
    tinkatink: { mode: 'multi',   dur: 1.25, auto: 1.65, tiers: 3, label: 'BRUTAL' },
    combusken: { mode: 'multi',   dur: 1.20, auto: 1.60, tiers: 3, label: 'BREAK' },
    venusaur:  { mode: 'multi',   dur: 1.30, auto: 1.70, tiers: 3, label: 'SLUDGE' },
    ivysaur:   { mode: 'multi',   dur: 1.15, auto: 1.55, tiers: 3, label: 'CHARGE' },
    wimpod:    { mode: 'surge',   dur: 0.62, auto: 1.00, label: 'SURGE' },
    froakie:   { mode: 'surge',   dur: 0.65, auto: 1.02, label: 'SURGE' },
    bulbasaur: { mode: 'surge',   dur: 0.68, auto: 1.05, label: 'RAZOR' },
  };
  function getHeavyCfg(slug = getActiveStageSlug()) {
    return HEAVY_MODES[slug] || { mode: 'surge', dur: 0.90, auto: 1.30, label: 'MAX' };
  }

  const HEAVY_CHARGE_MAX = 0.95;
  let heavyCharging = false;
  let heavyChargeT = 0;
  let heavyLastTier = 0;
  let chargeSparkT = 0;

  // Per-Pokémon Combo Charger (built by Light Attack hits, unleashed on Heavy Attack!)
  const COMBO_GAUGE_MAX = 100;
  let comboGauge = 0;
  let comboIdleT = 0;
  let comboWasReady = false;
  const COMBO_EXTRAS = {
    charcadet: { label: 'EMBER CORE',       color: '#ff7838', desc: 'Sebesség ↑ (5s) + közeli ellenfelek ÉGÉS (6s)' },
    wimpod:    { label: 'CHITIN BREAK',     color: '#b6e83a', desc: 'Saját DEF ↑ (4s) + közeli ellenfelek ATK ↓ & DEF ↓ (6s)' },
    torchic:   { label: 'BLAZE SURGE',      color: '#ff9838', desc: 'Lángrobbanás + közeli ellenfelek ÉGÉS (5s)' },
    combusken: { label: 'HEAT STANCE',      color: '#ffb347', desc: 'Bulk Up (+30% ATK & -28% kapott sebzés, 5s)' },
    tinkatink: { label: 'SPOOK ECHO',       color: '#c89eff', desc: '+15% HP gyógyítás + közeli ellenfelek Flinch (1.8s)' },
    tinkatuff: { label: 'FORGE BREAKER',    color: '#ffe45a', desc: 'Saját ATK ↑ (7s) + közeli ellenfelek DEF ↓ (7s)' },
    riolu:     { label: 'AURA RESONANCE',   color: '#7ef5ff', desc: 'Detect sebezhetetlenség (1.4s) + DEF ↓ (6s)' },
    froakie:   { label: 'BUBBLE SHIELD',    color: '#6ec4ff', desc: '+18% HP gyógyítás + DEF ↑ (5s)' },
    frogadier: { label: 'SHADOW STEP',      color: '#99e0ff', desc: 'Sebesség ↑ (6s), Q/E CD -2s + ATK ↓ (6s)' },
    scyther:   { label: 'BLADE TEMPO',      color: '#a8f09c', desc: 'Swords Dance (6s) + Light CD azonnal 0' },
    bulbasaur: { label: 'LEECH BLOOM',      color: '#7ef564', desc: '+12% HP gyógyítás + Leech Seed (6s)' },
    ivysaur:   { label: 'SUN BLOOM',        color: '#aaff78', desc: '+18% HP gyógyítás + Leech Seed (6s)' },
    venusaur:  { label: 'SOLAR OVERGROWTH', color: '#ffe45a', desc: '+20% HP gyógyítás + DEF ↓ (7s)' },
  };
  function addComboGauge(amount, ctx) {
    if (amount <= 0) return;
    comboIdleT = 0;
    const prev = comboGauge;
    comboGauge = Math.min(COMBO_GAUGE_MAX, comboGauge + amount);
    if (prev < COMBO_GAUGE_MAX && comboGauge >= COMBO_GAUGE_MAX) {
      comboWasReady = true;
      try { window.__pbPlay?.('parry_metal', { vol: 0.52, rate: 1.42 }); } catch {}
      const ex = COMBO_EXTRAS[getActiveStageSlug()];
      ctx?.pop?.(`⚡ ${ex?.label || 'COMBO'} READY! [RMB]`, ex?.color || '#ffe45a');
      if (ctx?.HERO) {
        const p = ctx.HERO.position;
        spawnRing(ctx, p.x, p.y, p.z, 2.3, 0xffe866, 0.36);
      }
    }
  }
  function triggerComboExtra(slug, ctx, p, range) {
    const ex = COMBO_EXTRAS[slug] || { label: 'OVERDRIVE', color: '#ffe45a' };
    ctx.pop?.(`⚡ ${ex.label}!`, ex.color);
    try { window.__pbPlay?.('parry_metal', { vol: 0.65, rate: 1.15 }); } catch {}
    spawnRing(ctx, p.x, p.y, p.z, Math.max(3.2, range * 1.15), parseInt(ex.color.slice(1), 16) || 0xffe45a, 0.45);
    const nearby = getTargets(ctx).filter((tg) => Math.hypot(tg.x - p.x, tg.z - p.z) - tg.r <= Math.max(4.5, range * 1.25));
    switch (slug) {
      case 'charcadet':
        playerBuffs.speedUp = Math.max(playerBuffs.speedUp, 5);
        for (const tg of nearby) applyStatus(ctx, tg, 'burn', 6);
        break;
      case 'wimpod':
        playerBuffs.defUp = Math.max(playerBuffs.defUp, 4);
        for (const tg of nearby) { applyStatus(ctx, tg, 'atkDown', 6); applyStatus(ctx, tg, 'defDown', 6); }
        break;
      case 'torchic':
        for (const tg of nearby) applyStatus(ctx, tg, 'burn', 5);
        spawnCloudPuffs(ctx, p.x, p.y, p.z, 2.8, 0xff7838, 10, 0.48);
        break;
      case 'combusken':
        playerBuffs.bulkUp = Math.max(playerBuffs.bulkUp, 5);
        spawnBurst(ctx, p.x, p.y, p.z, 0xffb347, 14, 5.2);
        break;
      case 'tinkatink':
        healPlayer(ctx, (ctx.P.max || 100) * 0.15, '#c89eff');
        for (const tg of nearby) applyStatus(ctx, tg, 'flinch', 1.8);
        break;
      case 'tinkatuff':
        playerBuffs.atkUp = Math.max(playerBuffs.atkUp, 7);
        for (const tg of nearby) applyStatus(ctx, tg, 'defDown', 7);
        break;
      case 'riolu':
        playerBuffs.detect = Math.max(playerBuffs.detect, 1.4);
        if (window.__pbState?.P) window.__pbState.P.inv = true;
        for (const tg of nearby) applyStatus(ctx, tg, 'defDown', 6);
        break;
      case 'froakie':
        healPlayer(ctx, (ctx.P.max || 100) * 0.18, '#6ec4ff');
        playerBuffs.defUp = Math.max(playerBuffs.defUp, 5);
        break;
      case 'frogadier':
        playerBuffs.speedUp = Math.max(playerBuffs.speedUp, 6);
        cds[2] = Math.max(0, cds[2] - 2.0);
        cds[3] = Math.max(0, cds[3] - 2.0);
        for (const tg of nearby) applyStatus(ctx, tg, 'atkDown', 6);
        break;
      case 'scyther':
        playerBuffs.swordsDance = Math.max(playerBuffs.swordsDance, 6);
        cds[0] = 0;
        break;
      case 'bulbasaur':
        healPlayer(ctx, (ctx.P.max || 100) * 0.12, '#7ef564');
        for (const tg of nearby) applyStatus(ctx, tg, 'leechSeed', 6);
        break;
      case 'ivysaur':
        healPlayer(ctx, (ctx.P.max || 100) * 0.18, '#aaff78');
        for (const tg of nearby) applyStatus(ctx, tg, 'leechSeed', 6);
        break;
      case 'venusaur':
        healPlayer(ctx, (ctx.P.max || 100) * 0.20, '#ffe45a');
        for (const tg of nearby) applyStatus(ctx, tg, 'defDown', 7);
        break;
    }
  }

  function getAnimStyle(move) {
    const n = (move.name || '').toLowerCase();
    if (/double kick/.test(n)) return { style: 'kick', dur: 0.44 };
    if (/brick break|liquidation/.test(n)) return { style: 'chop', dur: 0.48 };
    if (/defense curl/.test(n)) return { style: 'curl', dur: 0.52 };
    if (/swords dance/.test(n)) return { style: 'dance', dur: 0.62 };
    if (/will-o-wisp/.test(n)) return { style: 'wisp', dur: 0.48 };
    if (/flamethrower|hydro pump/.test(n)) return { style: 'stream', dur: 0.62 };
    if (/leech life/.test(n)) return { style: 'peck', dur: 0.42 };
    if (/power whip/.test(n)) return { style: 'slash', dur: 0.44 };
    if (/sky uppercut|force palm/.test(n)) return { style: 'uppercut', dur: 0.46 };
    if (/x-scissor/.test(n)) return { style: 'xscissor', dur: 0.48 };
    if (/brutal swing|struggle bug|clear smog/.test(n)) return { style: 'spin', dur: 0.50 };
    if (/bounce|aerial ace/.test(n)) return { style: 'bounce', dur: 0.50 };
    if (/peck|bug bite|pound/.test(n)) return { style: 'peck', dur: 0.34 };
    if (/scratch|claw|wing attack|play rough|feint|astonish/.test(n)) return { style: 'slash', dur: 0.40 };
    if (move.kind === 'dash' || /reversal/.test(n)) return { style: 'dash', dur: 0.42 };
    if (move.kind === 'beam') return { style: 'beam', dur: 0.62 };
    if (move.kind === 'projectile') return { style: 'cast', dur: 0.38 };
    if (move.kind === 'buff' || move.kind === 'heal' || move.kind === 'debuff') return { style: 'buff', dur: 0.46 };
    return { style: 'slash', dur: 0.38 };
  }

  // Player buffs & enemy statuses (WeakMap so dead mobs are GC'd cleanly)
  const playerBuffs = { speedUp: 0, bulkUp: 0, detect: 0, defUp: 0, atkUp: 0, swordsDance: 0 };
  const mobStatus = new WeakMap();
  const bossStatus = { defDown: 0, atkDown: 0, sleep: 0, leechSeed: 0, leechTick: 0, burn: 0, burnTick: 0, flinch: 0 };

  function getStatus(tgt) {
    if (tgt.boss) return bossStatus;
    let s = mobStatus.get(tgt.t);
    if (!s) {
      s = { defDown: 0, atkDown: 0, sleep: 0, leechSeed: 0, leechTick: 0, burn: 0, burnTick: 0, flinch: 0 };
      mobStatus.set(tgt.t, s);
    }
    return s;
  }

  function getActiveStageSlug() {
    const rpg = window.__pbRpg;
    if (!rpg?.db || !rpg?.run) return null;
    const h = rpg.db.heroes?.[rpg.run.heroId];
    if (!h?.evoChain?.length) return null;
    const s = h.evoChain[Math.min(rpg.run.stageIdx || 0, h.evoChain.length - 1)];
    return s?.slug || null;
  }

  function getActiveKit() {
    const slug = getActiveStageSlug();
    if (!slug || !STAGE_KITS[slug]) return null;
    return { slug, moves: STAGE_KITS[slug] };
  }

  function isStageKitActive() {
    if (document.body.classList.contains('home')) return false;
    const st = window.__pbState;
    if (st?.S?.menu || st?.S?.dead) return false;
    return !!getActiveKit();
  }

  // Only non-Bulbasaur pre-evolutions override LMB/RMB/Q/E globally here;
  // Bulbasaur/Ivysaur/Venusaur call window.__pbStageMoves.useSlot(i) directly from bulbizarre-engine.js
  function shouldInterceptGlobally() {
    if (!isStageKitActive()) return false;
    const rpg = window.__pbRpg;
    return rpg?.run?.heroId !== 'bulbizarre';
  }

  // Lightweight world-space 3D VFX pool (projectiles, beams, rings, bursts)
  let fxGroup = null;
  let shaderFxMap = new Map();
  let shaderFxScene = null;
  const projectiles = [];
  const transient = [];

  function ensureFxGroup(ctx) {
    const root = ctx?.HERO?.modele?.() || ctx?.HERO?.root;
    const scene = root?.parent;
    if (!scene) return null;
    if (!fxGroup || fxGroup.parent !== scene) {
      fxGroup = new Group();
      fxGroup.name = 'pb_stage_moves_vfx';
      scene.add(fxGroup);
    }
    return fxGroup;
  }

  // Real native anime cel-shaded shader engine (feuDessin-DDICvW1h.js) for ALL elements!
  function getShaderFx(ctx, key = 'fire') {
    const root = ctx?.HERO?.modele?.() || ctx?.HERO?.root;
    const scene = root?.parent || window.__pbRender?.scene;
    const cam = window.__pbRender?.cam;
    if (!scene || !cam?.matrixWorld) return null;
    if (shaderFxScene !== scene) {
      shaderFxMap = new Map();
      shaderFxScene = scene;
    }
    if (!shaderFxMap.has(key)) {
      const pal = FX_PALETTES[key] || FX_PALETTES.fire;
      try {
        shaderFxMap.set(key, creerFeuDessin(scene, cam, pal));
      } catch (err) {
        console.warn('[Pokeborne Stage Moves] feuDessin init failed:', key, err);
        return null;
      }
    }
    return shaderFxMap.get(key);
  }
  const ensureFeu = (ctx) => getShaderFx(ctx, 'fire');

  function spawnRing(ctx, x, y, z, maxR, color, dur = 0.36) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new TorusGeometry(1, 0.085, 6, 28);
    geo.rotateX(Math.PI / 2);
    const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false, side: 2, blending: 2 });
    const m = new Mesh(geo, mat);
    m.position.set(x, y + 0.35, z);
    m.frustumCulled = false;
    g.add(m);
    transient.push({ m, mat, geo, t: 0, dur, kind: 'ring', maxR });
  }

  function spawnBeam(ctx, x, y, z, yaw, length, color, dur = 0.52) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const outerGeo = new CylinderGeometry(0.56, 0.78, length, 12, 1, true);
    outerGeo.rotateX(Math.PI / 2);
    const outerMat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, side: 2, blending: 2 });
    const outer = new Mesh(outerGeo, outerMat);
    outer.position.set(x + Math.sin(yaw) * (length * 0.5), y + 0.95, z + Math.cos(yaw) * (length * 0.5));
    outer.rotation.y = yaw;
    outer.frustumCulled = false;
    g.add(outer);
    transient.push({ m: outer, mat: outerMat, geo: outerGeo, t: 0, dur, kind: 'beam' });

    const innerGeo = new CylinderGeometry(0.24, 0.34, length, 10, 1, true);
    innerGeo.rotateX(Math.PI / 2);
    const innerMat = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, side: 2, blending: 2 });
    const inner = new Mesh(innerGeo, innerMat);
    inner.position.copy(outer.position);
    inner.rotation.y = yaw;
    inner.frustumCulled = false;
    g.add(inner);
    transient.push({ m: inner, mat: innerMat, geo: innerGeo, t: 0, dur: dur * 0.88, kind: 'beam' });

    const flareGeo = new SphereGeometry(0.75, 10, 8);
    const flareMat = new MeshBasicMaterial({ color: 0xfff8b5, transparent: true, opacity: 0.95, depthWrite: false, blending: 2 });
    const flare = new Mesh(flareGeo, flareMat);
    flare.position.set(x + Math.sin(yaw) * 0.9, y + 0.95, z + Math.cos(yaw) * 0.9);
    flare.frustumCulled = false;
    g.add(flare);
    transient.push({ m: flare, mat: flareMat, geo: flareGeo, t: 0, dur: dur * 0.72, kind: 'puff', maxS: 1.9 });
  }

  function spawnSlashArc(ctx, x, y, z, yaw, radius, color, { tilt = 0.25, roll = 0, arc = Math.PI * 0.9, dur = 0.28, yOff = 0.95, thick = 0.14 } = {}) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new TorusGeometry(radius, thick, 6, 26, arc);
    geo.rotateX(Math.PI / 2);
    geo.rotateY(-arc * 0.5);
    const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: 2, blending: 2 });
    const m = new Mesh(geo, mat);
    m.position.set(x + Math.sin(yaw) * 0.6, y + yOff, z + Math.cos(yaw) * 0.6);
    m.rotation.order = 'YXZ';
    m.rotation.set(tilt, yaw, roll);
    m.frustumCulled = false;
    g.add(m);
    transient.push({ m, mat, geo, t: 0, dur, kind: 'slash', spinSign: roll >= 0 ? 1 : -1 });
  }

  function spawnThrustSpike(ctx, x, y, z, yaw, len, color, dur = 0.22) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new ConeGeometry(0.46, len, 10, 1, true);
    geo.rotateX(Math.PI / 2);
    const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.92, depthWrite: false, side: 2, blending: 2 });
    const m = new Mesh(geo, mat);
    m.position.set(x + Math.sin(yaw) * (len * 0.55 + 0.5), y + 0.9, z + Math.cos(yaw) * (len * 0.55 + 0.5));
    m.rotation.y = yaw;
    m.frustumCulled = false;
    g.add(m);
    transient.push({ m, mat, geo, t: 0, dur, kind: 'thrust', dirX: Math.sin(yaw), dirZ: Math.cos(yaw) });
  }

  function spawnUppercutPillar(ctx, x, y, z, yaw, color, dur = 0.36) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new CylinderGeometry(0.28, 0.85, 3.2, 10, 1, true);
    const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: 2, blending: 2 });
    const m = new Mesh(geo, mat);
    m.position.set(x + Math.sin(yaw) * 1.4, y + 1.5, z + Math.cos(yaw) * 1.4);
    m.frustumCulled = false;
    g.add(m);
    transient.push({ m, mat, geo, t: 0, dur, kind: 'pillar' });
    spawnSlashArc(ctx, x, y, z, yaw, 1.9, color, { tilt: 0.15, roll: Math.PI * 0.42, arc: Math.PI * 0.95, dur: 0.30, yOff: 1.3, thick: 0.15 });
  }

  function spawnCloudPuffs(ctx, x, y, z, maxR, color, count = 10, dur = 0.65) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new SphereGeometry(0.42, 8, 6);
    for (let i = 0; i < count; i++) {
      const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.65, depthWrite: false });
      const m = new Mesh(geo, mat);
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 0.4 + Math.random() * (maxR * 0.55);
      m.position.set(x + Math.cos(ang) * dist * 0.4, y + 0.55 + Math.random() * 0.8, z + Math.sin(ang) * dist * 0.4);
      m.frustumCulled = false;
      g.add(m);
      transient.push({
        m, mat, geo: i === 0 ? geo : null, sharedGeo: i !== 0,
        t: 0, dur: dur * (0.8 + Math.random() * 0.4),
        kind: 'cloud',
        vx: Math.cos(ang) * (maxR * 0.95), vy: 0.4 + Math.random() * 0.9, vz: Math.sin(ang) * (maxR * 0.95),
        maxS: 1.8 + Math.random() * 1.1,
      });
    }
  }

  function spawnBurst(ctx, x, y, z, color, count = 10, speed = 5.5) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new PlaneGeometry(0.26, 0.26);
    for (let i = 0; i < count; i++) {
      const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 1, depthWrite: false, side: 2, blending: 2 });
      const m = new Mesh(geo, mat);
      m.position.set(x, y + 0.7, z);
      m.frustumCulled = false;
      g.add(m);
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      transient.push({
        m, mat, geo: i === 0 ? geo : null, sharedGeo: i !== 0,
        t: 0, dur: 0.34 + Math.random() * 0.2,
        kind: 'part',
        vx: Math.cos(a) * s, vy: 1.5 + Math.random() * 3.8, vz: Math.sin(a) * s,
      });
    }
  }

  // Use the REAL native anime fire shader (feuDessin) — compact & crisp for lights, explosive ONLY for ultimates!
  function spawnFlameVortex(ctx, x, y, z, yaw, radius, count = 8, dur = 0.44, _color = 0xff6224, big = false) {
    const feu = ensureFeu(ctx);
    if (feu) {
      const r = Math.min(big ? 3.2 : 1.75, radius * (big ? 0.85 : 0.62));
      const h = Math.max(0.8, Math.min(big ? 3.4 : 1.45, r * 0.85));
      if (big) {
        feu.explosion(x, y, z, r, h * 1.1, dur + 0.14);
        feu.pilier(x, y, z, r * 0.6, h * 1.25, dur + 0.18);
      } else {
        feu.croissant(x, y + 0.68, z, yaw, r * 0.35, r * 1.05, Math.PI * (count >= 10 ? 1.35 : 0.85), count % 2 === 0 ? 1 : -1, Math.min(0.30, dur * 0.72), 0.16, false, 0.24);
        for (let i = 0; i < Math.min(4, Math.max(2, Math.floor(count * 0.35))); i++) {
          const a = yaw + ((i / 3) - 0.5) * 1.1;
          feu.langue(x + Math.sin(a) * r * 0.55, y + 0.15, z + Math.cos(a) * r * 0.55, 0.34 + Math.random() * 0.22, {
            bend: (Math.random() - 0.5) * 0.6, curl: (Math.random() < 0.5 ? -1 : 1) * 0.5, vie: 0.28, goutte: false,
          });
        }
      }
      const spN = big ? 14 : Math.min(7, count);
      for (let i = 0; i < spN; i++) {
        const a = yaw + (Math.random() - 0.5) * Math.PI * 1.5;
        const sp = (big ? 3.2 : 2.0) + Math.random() * (big ? 4.2 : 2.6);
        feu.etincelle(x, y + 0.55, z, Math.sin(a) * sp, 1.8 + Math.random() * 2.8, Math.cos(a) * sp, big ? 0.13 : 0.085, 0.28 + Math.random() * 0.16);
      }
      return;
    }
    spawnRing(ctx, x, y, z, radius, 0xff6224, dur);
  }

  function spawnWaterSplash(ctx, x, y, z, yaw, radius, count = 10, _color = 0x4ba8ff, big = false) {
    const fx = getShaderFx(ctx, 'water');
    if (fx) {
      const r = Math.min(big ? 3.1 : 1.7, radius * (big ? 0.82 : 0.62));
      if (big) {
        fx.eruptionS(x, y, z, r, Math.max(1.4, r * 0.95), 0.48);
        fx.anneau(x, y + 0.15, z, r * 1.15, 0.42, 0.18);
      } else {
        fx.croissant(x, y + 0.62, z, yaw, r * 0.35, r, Math.PI * 0.92, count % 2 ? 1 : -1, 0.28, 0.12, false, 0);
      }
      const spN = big ? 14 : Math.min(7, Math.ceil(count * 0.5));
      for (let i = 0; i < spN; i++) {
        const a = yaw + (Math.random() - 0.5) * Math.PI * 1.4;
        const sp = 2.0 + Math.random() * (big ? 4.2 : 2.6);
        fx.etincelle(x, y + 0.52, z, Math.sin(a) * sp, 2.2 + Math.random() * 2.6, Math.cos(a) * sp, big ? 0.13 : 0.09, 0.32);
      }
      return;
    }
    spawnRing(ctx, x, y - 0.1, z, radius * 0.95, 0x99dcff, 0.36);
  }

  function spawnAuraWave(ctx, x, y, z, yaw, count = 3, _color = 0x66ccff, big = false) {
    const fx = getShaderFx(ctx, 'aura');
    if (fx) {
      const r = big ? 1.85 : Math.min(1.45, 0.85 + count * 0.14);
      fx.croissant(x, y + 0.78, z, yaw, 0.32, r, Math.PI * 0.82, count % 2 ? 1 : -1, 0.26, 0.10, false, 0);
      const ringN = big ? 3 : Math.min(2, count);
      for (let i = 0; i < ringN; i++) {
        const d = 0.7 + i * 0.62;
        fx.anneau(x + Math.sin(yaw) * d, y + 0.78, z + Math.cos(yaw) * d, (big ? 0.9 : 0.52) + i * 0.16, 0.26, 0.22);
      }
      if (big) fx.pilier(x + Math.sin(yaw) * 1.2, y, z + Math.cos(yaw) * 1.2, 0.85, 2.4, 0.38);
      for (let i = 0; i < (big ? 12 : 5); i++) {
        const a = yaw + (Math.random() - 0.5) * 1.1;
        fx.etincelle(x, y + 0.7, z, Math.sin(a) * 3.0, 1.4 + Math.random() * 2.0, Math.cos(a) * 3.0, big ? 0.11 : 0.08, 0.28);
      }
      return;
    }
    spawnRing(ctx, x, y, z, 1.6, 0x66ccff, 0.26);
  }

  function spawnBugSwarm(ctx, x, y, z, yaw, radius, count = 9, _color = 0xa4cc32, big = false) {
    const fx = getShaderFx(ctx, 'bug');
    if (fx) {
      const r = Math.min(big ? 2.8 : 1.65, radius * (big ? 0.85 : 0.60));
      if (big) {
        fx.ruban(x, y + 0.25, z, r, 1.9, 0.44, 1.8, 1);
      } else {
        fx.croissant(x, y + 0.55, z, yaw, r * 0.30, r, Math.PI * (count >= 12 ? 1.45 : 0.92), count % 2 ? 1 : -1, 0.24, 0.06, false, 0);
      }
      for (let i = 0; i < (big ? 14 : Math.min(6, Math.ceil(count * 0.45))); i++) {
        const a = yaw + (Math.random() - 0.5) * Math.PI * 1.5;
        fx.etincelle(x, y + 0.5, z, Math.sin(a) * 3.0, 1.2 + Math.random() * 2.0, Math.cos(a) * 3.0, big ? 0.11 : 0.08, 0.26);
      }
      return;
    }
    spawnRing(ctx, x, y, z, radius, 0xa4cc32, 0.28);
  }

  function spawnMetalSparks(ctx, x, y, z, radius, count = 12, color = 0xd8ecff, big = false) {
    const fx = getShaderFx(ctx, colorToPaletteKey(color) === 'fire' ? 'fire' : 'steel');
    if (fx) {
      if (big) fx.anneau(x, y + 0.35, z, Math.min(2.6, radius * 0.85), 0.32, 0.15);
      const spN = big ? Math.min(18, count) : Math.min(7, count);
      for (let i = 0; i < spN; i++) {
        const a = (i / Math.max(1, spN)) * Math.PI * 2 + Math.random() * 0.3;
        const sp = (big ? 3.8 : 2.6) + Math.random() * (big ? 3.2 : 2.0);
        fx.etincelle(x, y + 0.65, z, Math.sin(a) * sp, 1.8 + Math.random() * 2.6, Math.cos(a) * sp, big ? 0.12 : 0.085, 0.26);
      }
      return;
    }
    spawnRing(ctx, x, y, z, radius, color, 0.26);
  }

  function spawnGhostWisps(ctx, x, y, z, radius, count = 6, color = 0xb488f5, big = false) {
    const key = color === 0xff7ad4 || color === 0xff9ee0 || color === 0xff6ec7 ? 'fairy' : 'ghost';
    const fx = getShaderFx(ctx, key);
    if (fx) {
      const r = Math.min(big ? 2.6 : 1.5, radius * 0.65);
      if (big) {
        fx.eruptionS(x, y, z, r, 1.9, 0.46);
      } else {
        for (let i = 0; i < Math.min(4, count); i++) {
          const a = (i / Math.min(4, count)) * Math.PI * 2;
          fx.langue(x + Math.cos(a) * r * 0.55, y + 0.18, z + Math.sin(a) * r * 0.55, 0.36 + Math.random() * 0.2, {
            bend: (Math.random() - 0.5) * 0.6, curl: (Math.random() < 0.5 ? -1 : 1) * 0.5, vie: 0.32, goutte: false,
          });
        }
      }
      for (let i = 0; i < (big ? 10 : 5); i++) {
        const a = Math.random() * Math.PI * 2;
        fx.etincelle(x, y + 0.6, z, Math.cos(a) * 2.4, 1.6 + Math.random() * 2.0, Math.sin(a) * 2.4, big ? 0.12 : 0.085, 0.30);
      }
      return;
    }
    spawnRing(ctx, x, y, z, radius, color, 0.34);
  }

  function spawnGroundCrater(ctx, x, y, z, radius, count = 8, color = 0xd8c8a8, big = false) {
    const fx = getShaderFx(ctx, colorToPaletteKey(color));
    if (fx) {
      const r = Math.min(big ? 2.9 : 1.65, radius * 0.72);
      fx.sol(x, y, z, r, 0.70, true);
      if (big) fx.eruptionPics(x, y, z, r * 0.85, 1.55, 0.42);
      fx.anneau(x, y + 0.18, z, r, 0.30, 0.10);
      for (let i = 0; i < (big ? 12 : 6); i++) {
        const a = (i / (big ? 12 : 6)) * Math.PI * 2;
        fx.etincelle(x, y + 0.35, z, Math.cos(a) * (r * 1.4), 2.2 + Math.random() * 2.6, Math.sin(a) * (r * 1.4), big ? 0.12 : 0.085, 0.32);
      }
      return;
    }
    spawnRing(ctx, x, y - 0.15, z, radius * 0.9, 0xffe49c, 0.34);
  }

  function spawnWindBlades(ctx, x, y, z, yaw, count = 4, color = 0xc8ffde, big = false) {
    const fx = getShaderFx(ctx, colorToPaletteKey(color));
    if (fx) {
      const r = Math.min(big ? 2.4 : 1.55, 0.95 + count * 0.16);
      fx.croissant(x, y + 0.78, z, yaw, 0.35, r, Math.PI * (big ? 1.15 : 0.78), count % 2 ? 1 : -1, 0.24, 0.16, big, 0.30);
      for (let i = 0; i < (big ? 10 : 5); i++) {
        const a = yaw + (Math.random() - 0.5) * 1.2;
        fx.etincelle(x, y + 0.72, z, Math.sin(a) * 3.8, 1.2 + Math.random() * 1.8, Math.cos(a) * 3.8, big ? 0.11 : 0.075, 0.24);
      }
      return;
    }
    spawnRing(ctx, x, y, z, 1.6, color, 0.24);
  }

  // Persistent orbiting Swords Dance blades & Defense Curl shell dome
  let swordOrbitGrp = null;
  let swordOrbitAngle = 0;
  let defShellMesh = null;

  function syncBuffVisuals(ctx, dt) {
    const g = ensureFxGroup(ctx);
    if (!g || !ctx?.HERO) return;
    const p = ctx.HERO.position;

    if (playerBuffs.swordsDance > 0) {
      if (!swordOrbitGrp || swordOrbitGrp.parent !== g) {
        swordOrbitGrp = new Group();
        const bladeGeo = new ConeGeometry(0.16, 1.15, 4);
        const bladeMat = new MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.92, blending: 2, depthWrite: false });
        const hiltGeo = new CylinderGeometry(0.06, 0.06, 0.36, 6);
        const hiltMat = new MeshBasicMaterial({ color: 0x7ad4ff, transparent: true, opacity: 0.95, blending: 2, depthWrite: false });
        for (let i = 0; i < 3; i++) {
          const holder = new Group();
          const blade = new Mesh(bladeGeo, bladeMat);
          blade.position.y = 0.55;
          const hilt = new Mesh(hiltGeo, hiltMat);
          hilt.position.y = -0.15;
          hilt.rotation.z = Math.PI / 2;
          holder.add(blade, hilt);
          const a = (i / 3) * Math.PI * 2;
          holder.position.set(Math.cos(a) * 1.45, 0.95, Math.sin(a) * 1.45);
          holder.rotation.z = 0.25;
          swordOrbitGrp.add(holder);
        }
        g.add(swordOrbitGrp);
      }
      swordOrbitAngle += dt * 4.4;
      swordOrbitGrp.visible = true;
      swordOrbitGrp.position.set(p.x, p.y + Math.sin(swordOrbitAngle * 1.5) * 0.12, p.z);
      swordOrbitGrp.rotation.y = swordOrbitAngle;
    } else if (swordOrbitGrp) {
      swordOrbitGrp.visible = false;
    }

    if (playerBuffs.defUp > 0) {
      if (!defShellMesh || defShellMesh.parent !== g) {
        const sGeo = new SphereGeometry(1.18, 16, 12);
        const sMat = new MeshBasicMaterial({ color: 0xf2d99b, transparent: true, opacity: 0.22, wireframe: true, depthWrite: false, blending: 2 });
        defShellMesh = new Mesh(sGeo, sMat);
        g.add(defShellMesh);
      }
      defShellMesh.visible = true;
      defShellMesh.position.set(p.x, p.y + 0.72, p.z);
      defShellMesh.rotation.y += dt * 1.8;
    } else if (defShellMesh) {
      defShellMesh.visible = false;
    }
  }

  function spawnDrainOrbs(ctx, fx, fy, fz, tx, ty, tz, color, count = 6) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const geo = new SphereGeometry(0.18, 7, 6);
    for (let i = 0; i < count; i++) {
      const mat = new MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: 2 });
      const m = new Mesh(geo, mat);
      const ox = (Math.random() - 0.5) * 0.9;
      const oz = (Math.random() - 0.5) * 0.9;
      m.position.set(fx + ox, fy + 0.9, fz + oz);
      m.frustumCulled = false;
      g.add(m);
      transient.push({
        m, mat, geo: i === 0 ? geo : null, sharedGeo: i !== 0,
        t: -i * 0.05, dur: 0.42, kind: 'homing',
        sx: fx + ox, sy: fy + 0.9 + Math.random() * 0.5, sz: fz + oz,
        tx, ty: ty + 0.9, tz,
      });
    }
  }

  function spawnTripleClaw(ctx, x, y, z, yaw, radius, color, flip = 1) {
    for (const off of [-0.26, 0, 0.26]) {
      spawnSlashArc(ctx, x + Math.cos(yaw) * off * 0.8, y + off * 0.55, z - Math.sin(yaw) * off * 0.8, yaw, radius, color, {
        tilt: 0.22 * flip, roll: 0.46 * flip, arc: Math.PI * 0.78, dur: 0.24, yOff: 0.92 + off * 0.25, thick: 0.085,
      });
    }
  }

  function spawnProjectile(ctx, sx, sy, sz, dirX, dirZ, move) {
    const g = ensureFxGroup(ctx);
    if (!g) return;
    const isLeaf = /razor leaf/i.test(move.name);
    const isWave = /water pulse|vacuum wave|fairy wind/i.test(move.name);
    const isLob = /seed bomb|sludge bomb/i.test(move.name);
    const isWisp = /will-o-wisp/i.test(move.name);
    let m, geo, mat;
    if (isLeaf) {
      geo = new PlaneGeometry(0.95, 0.42);
      geo.rotateX(Math.PI / 2);
      mat = new MeshBasicMaterial({ color: move.color, transparent: true, opacity: 0.95, side: 2 });
      m = new Mesh(geo, mat);
    } else if (isWave) {
      geo = new TorusGeometry(0.52, 0.14, 6, 18);
      geo.rotateX(Math.PI / 2);
      mat = new MeshBasicMaterial({ color: move.color, transparent: true, opacity: 0.95, side: 2, blending: 2 });
      m = new Mesh(geo, mat);
    } else if (isWisp) {
      geo = new ConeGeometry(0.28, 0.68, 8);
      mat = new MeshBasicMaterial({ color: move.color, transparent: true, opacity: 0.92, blending: 2, depthWrite: false });
      m = new Mesh(geo, mat);
    } else {
      geo = new SphereGeometry(isLob ? 0.50 : (move.strong ? 0.46 : 0.34), 10, 8);
      mat = new MeshBasicMaterial({ color: move.color, transparent: true, opacity: 0.96 });
      m = new Mesh(geo, mat);
    }
    const maxLife = Math.max(0.35, (move.range || 10) / Math.max(4, move.speed || 18));
    m.position.set(sx, sy + 0.95, sz);
    m.frustumCulled = false;
    g.add(m);
    projectiles.push({
      m, mat, geo, ctx, move, spin: isLeaf || isWave, lob: isLob, wisp: isWisp,
      x: sx, y: sy + 0.95, z: sz, baseY: sy + 0.95, t: 0, maxLife,
      vx: dirX * (move.speed || 18), vz: dirZ * (move.speed || 18),
      life: maxLife,
    });
  }

  // Combat helpers
  function getCtx() {
    return window.__pbCombat || null;
  }

  function getTargets(ctx) {
    const p = ctx.HERO.position;
    const out = [];
    for (const r of ctx.TARGETS || []) {
      if (!r || !r.alive || r.st === 'exec' || r.prop) continue;
      if (Math.abs((r.y || 0) - p.y) > 3.2) continue;
      out.push({ t: r, boss: false, x: r.x, y: r.y || 0, z: r.z, r: r.r || 0.55 });
    }
    if (ctx.bossTargetable?.()) {
      out.push({ t: ctx.B, boss: true, x: ctx.B.x, y: 0, z: ctx.B.z, r: ctx.BR || 1.25 });
    }
    return out;
  }

  function getProps(ctx) {
    const p = ctx.HERO.position;
    const out = [];
    for (const r of ctx.TARGETS || []) {
      if (!r || !r.alive || !r.prop || typeof r.hit !== 'function') continue;
      if (Math.abs((r.y || 0) - p.y) > 3.2) continue;
      out.push({ t: r, x: r.x, y: r.y || 0, z: r.z, r: r.r || 0.6 });
    }
    return out;
  }

  function hitProp(ctx, pr, dmg, strong, kb, move) {
    if (!pr?.t?.alive) return;
    ctx.H.fg = { slot: strong ? 'ct' : 'leger', nom: move?.name || '', ct: null };
    try {
      ctx.dealMob(pr.t, Math.max(1, Math.round(dmg || 10)), !!strong, kb || 7);
    } finally {
      ctx.H.fg = null;
    }
  }

  function getNearestTarget(ctx, maxDist = 11) {
    const p = ctx.HERO.position;
    let best = null, bd = maxDist;
    for (const tg of getTargets(ctx)) {
      const d = Math.hypot(tg.x - p.x, tg.z - p.z) - tg.r;
      if (d < bd) { bd = d; best = tg; }
    }
    return best;
  }

  function dealToTarget(ctx, tg, dmg, strong, kb, move) {
    if (dmg <= 0) return;
    let mult = 1;
    if (playerBuffs.bulkUp > 0) mult *= 1.30;
    const st = getStatus(tg);
    if (st.sleep > 0) {
      st.sleep = 0;
      mult *= 1.5;
      ctx.pop?.('WAKE CRIT!', '#ffe45a');
    }
    const finalDmg = Math.max(1, Math.round(dmg * mult));
    ctx.H.fg = { slot: strong ? 'ct' : 'leger', nom: move.name, ct: null };
    try {
      if (tg.boss) ctx.dealBoss(finalDmg, ctx.chestB(), strong, strong ? 1.55 : 1.0);
      else ctx.dealMob(tg.t, finalDmg, strong, kb || 7);
      if (move._isLight) {
        addComboGauge(move._comboStep === 4 ? 34 : 22, ctx);
      }
    } finally {
      ctx.H.fg = null;
    }
  }

  function applyStatus(ctx, tg, status, dur) {
    if (!status) return;
    const s = getStatus(tg);
    if (status === 'defDown') {
      s.defDown = Math.max(s.defDown, dur);
      ctx.pop?.('DEF ↓', '#ff7878');
    } else if (status === 'atkDown') {
      s.atkDown = Math.max(s.atkDown, dur);
      ctx.pop?.('ATK ↓', '#ffd27a');
    } else if (status === 'burn') {
      s.burn = Math.max(s.burn, dur);
      s.burnTick = 1.1;
      ctx.pop?.('BURN!', '#ff7838');
    } else if (status === 'flinch') {
      s.flinch = Math.max(s.flinch, dur);
      s.lockX = tg.x; s.lockZ = tg.z;
      ctx.pop?.('FLINCH!', '#c69bff');
    } else if (status === 'sleep') {
      s.sleep = Math.max(s.sleep, dur);
      s.lockX = tg.x; s.lockZ = tg.z;
      ctx.pop?.('SLEEP!', '#7de8d4');
    } else if (status === 'leechSeed') {
      s.leechSeed = Math.max(s.leechSeed, dur);
      s.leechTick = 1.4;
      ctx.pop?.('SEEDED!', '#9eff66');
    }
  }

  function healPlayer(ctx, amount, labelColor = '#72ff8e') {
    if (!ctx?.P || amount <= 0) return;
    const add = Math.max(1, Math.round(amount));
    ctx.P.hp = Math.min(ctx.P.max || 100, (ctx.P.hp || 0) + add);
    ctx.pop?.(`+${add} HP`, labelColor);
    const p = ctx.HERO.position;
    spawnRing(ctx, p.x, p.y, p.z, 2.2, 0x72ff8e, 0.45);
    spawnBurst(ctx, p.x, p.y, p.z, 0x9eff7a, 8, 3.2);
  }

  function playMoveSfx(move) {
    const p = window.__pbPlay;
    if (!p) return;
    try {
      if (move.kind === 'heal' || move.kind === 'buff') p('parry_metal', { vol: 0.45, rate: 1.35 });
      else if (move.kind === 'beam') p('ex_inf_plante', { vol: 0.85, rate: 0.72 });
      else if (move.type === 'Fire') p('ex_inf_feu', { vol: 0.6, rate: 1.0 });
      else if (move.type === 'Water') p('ex_inf_eau', { vol: 0.6, rate: 1.05 });
      else if (move.type === 'Poison') p('ex_inf_poison', { vol: 0.65, rate: 1.0 });
      else if (move.type === 'Grass') p('ex_inf_plante', { vol: 0.6, rate: 1.1 });
      else p('ex_tk_main_fouet', { vol: 0.55, rate: move.strong ? 0.88 : 1.15 });
    } catch {}
  }

  function executeMove(slot, opts = {}) {
    const kit = getActiveKit();
    if (!kit) return false;
    const move = kit.moves[slot];
    if (!move || cds[slot] > 0) return false;
    const ctx = getCtx();
    if (!ctx?.HERO || !ctx?.P) return false;

    const hCfg = getHeavyCfg(kit.slug);
    const chargeK = slot === 1 ? Math.max(0, Math.min(1, opts.chargeK ?? 0)) : 0;
    const isPerfect = slot === 1 && !!opts.perfect;
    const chargeTier = slot === 1 ? (opts.tier || 0) : 0;
    let comboStep = 0;
    let dmgMult = 1;
    let rangeMult = 1;
    let isStrong = !!move.strong;
    let moveColor = move.color;
    let comboLabel = move.name;

    if (slot === 0) {
      if (lightComboTimer > COMBO_WINDOW) lightCombo = 0;
      comboStep = lightCombo % COMBO_LEN;
      lightCombo = (lightCombo + 1) % COMBO_LEN;
      lightComboTimer = 0;
      const mults = [1.0, 1.12, 1.28, 1.45, 1.90];
      const rngs  = [1.0, 1.06, 1.14, 1.18, 1.30];
      dmgMult = mults[comboStep];
      rangeMult = rngs[comboStep];
      if (comboStep >= 3) isStrong = true;
      if (comboStep === 4) {
        moveColor = 0xffe45a;
        comboLabel = `${move.name} V`;
      }
      cds[0] = comboStep === 4 ? Math.max(0.52, (move.cd || 0.36) * 1.4) : (move.cd || 0.32);
    } else if (slot === 1) {
      if (isPerfect) {
        // PERFECT timing release!
        dmgMult = 2.60;
        rangeMult = 1.48;
        isStrong = true;
        moveColor = 0xfff380;
        comboLabel = `PERFECT ${move.name}`;
        ctx.pop?.(`★ ${hCfg.label}!`, '#fff380');
        try { window.__pbPlay?.('parry_metal', { vol: 0.72, rate: 1.22 }); } catch {}
      } else if (hCfg.mode === 'multi') {
        const tMult = [1.0, 1.28, 1.72, 2.40][Math.min(3, chargeTier)];
        const tRng  = [1.0, 1.14, 1.28, 1.46][Math.min(3, chargeTier)];
        dmgMult = tMult;
        rangeMult = tRng;
        isStrong = chargeTier >= 2 || !!move.strong;
        if (chargeTier >= 3) {
          moveColor = 0xffe866;
          comboLabel = `${move.name} MAX`;
          ctx.pop?.(`${hCfg.label} III MAX!`, '#ffe866');
        } else if (chargeTier === 2) {
          moveColor = 0xffb84d;
          ctx.pop?.(`${hCfg.label} II!`, '#ffb84d');
        }
      } else {
        dmgMult = 1.0 + chargeK * 1.10;
        rangeMult = 1.0 + chargeK * 0.38;
        isStrong = chargeK >= 0.45 || !!move.strong;
        if (chargeK >= 0.80) {
          moveColor = 0xffe866;
          comboLabel = `${move.name} MAX`;
          ctx.pop?.(`${hCfg.label}!`, '#ffe866');
        }
      }
      cds[1] = move.cd || 1.4;
    } else {
      cds[slot] = move.cd || 0.4;
    }

    // Consume full Combo Charger on Heavy Attack for boosted damage + unique extra effect!
    let comboUnleashed = false;
    if (slot === 1 && comboGauge >= COMBO_GAUGE_MAX) {
      comboUnleashed = true;
      comboGauge = 0;
      comboWasReady = false;
      dmgMult *= 1.45;
      rangeMult *= 1.30;
      isStrong = true;
      moveColor = 0xffe866;
      try { ctx.emit?.('chainLink', { n: 1, fin: true }); } catch {}
    }

    const p = ctx.HERO.position;
    if (comboUnleashed) {
      triggerComboExtra(kit.slug, ctx, p, (move.range || 3.8) * rangeMult);
    }
    const near = getNearestTarget(ctx, Math.max(8, (move.range || 8) * rangeMult));
    let yaw = ctx.H?.yaw || 0;
    if (near) {
      yaw = Math.atan2(near.x - p.x, near.z - p.z);
      ctx.H.yaw = yaw;
      ctx.PS?.face?.set(Math.sin(yaw), 0, Math.cos(yaw));
    }
    const dirX = Math.sin(yaw), dirZ = Math.cos(yaw);
    playMoveSfx(move);

    // Trigger choreographed multi-frame character body animation!
    const aMeta = getAnimStyle(move);
    slashToggle = slot === 0 ? (comboStep % 2 === 0 ? 1 : -1) : -slashToggle;
    const animStyle = aMeta.style;
    atkAnim = {
      style: animStyle, t: 0,
      dur: aMeta.dur * (slot === 0 && comboStep === 4 ? 1.38 : slot === 0 && comboStep === 2 ? 1.18 : 1 + chargeK * 0.22),
      side: slashToggle, color: moveColor, comboStep, chargeK, isLight: slot === 0,
    };

    // Optional label pop for non-spam moves (slot >= 2)
    if (slot >= 2) ctx.pop?.(move.name.toUpperCase() + '!', '#' + move.color.toString(16).padStart(6, '0'));
    if (slot === 0 && comboStep === 4) ctx.pop?.('COMBO V!', '#ffe45a');

    // Scale damage/range/move clone for combo & charge without mutating STAGE_KITS
    const effMove = {
      ...move,
      _isLight: slot === 0,
      _comboStep: comboStep,
      name: comboLabel,
      color: moveColor,
      strong: isStrong,
      dmg: Math.round((move.dmg || 0) * dmgMult),
      range: (move.range || 3.6) * rangeMult,
      radius: (move.radius || 1.8) * (1 + chargeK * 0.45),
      kb: (move.kb || 7) * (1 + (slot === 0 && comboStep === 2 ? 0.55 : chargeK * 0.75)),
    };

    if (move.kind === 'buff') {
      if (move.buff === 'bulkUp') {
        playerBuffs.bulkUp = move.buffDur || 8;
        spawnRing(ctx, p.x, p.y, p.z, 2.6, 0xffb347, 0.5);
        spawnBurst(ctx, p.x, p.y, p.z, 0xffcf70, 12, 4.0);
        ctx.pop?.('ATK & DEF ↑', '#ffb347');
      } else if (move.buff === 'swordsDance') {
        playerBuffs.swordsDance = move.buffDur || 10;
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          spawnSlashArc(ctx, p.x, p.y, p.z, a, 1.85, 0xe8f9ff, { tilt: 0.35, roll: Math.PI * 0.5, arc: Math.PI * 0.55, dur: 0.65, yOff: 1.15, thick: 0.14 });
        }
        spawnRing(ctx, p.x, p.y, p.z, 2.9, 0x9effe8, 0.5);
        ctx.pop?.('ATK ++50%!', '#e8f9ff');
      } else if (move.buff === 'defUp') {
        playerBuffs.defUp = move.buffDur || 8;
        spawnRing(ctx, p.x, p.y, p.z, 2.2, 0xf2d99b, 0.48);
        spawnBurst(ctx, p.x, p.y, p.z, 0xfff0c4, 10, 3.2);
        ctx.pop?.('DEF ↑↑', '#f2d99b');
      } else if (move.buff === 'detect') {
        playerBuffs.detect = move.buffDur || 1.0;
        ctx.P.inv = true;
        spawnRing(ctx, p.x, p.y, p.z, 2.2, 0x7ef5ff, 0.42);
        ctx.pop?.('DETECT!', '#7ef5ff');
      }
      return true;
    }

    if (move.kind === 'wisp') {
      // Will-O-Wisp: 3 eerie blue-violet floating ghost flames fanning toward the target!
      for (const deg of [-20, 0, 20]) {
        const a = yaw + (deg * Math.PI) / 180;
        spawnProjectile(ctx, p.x + Math.sin(a) * 0.7, p.y, p.z + Math.cos(a) * 0.7, Math.sin(a), Math.cos(a), { ...effMove, speed: 15, radius: 2.0 });
      }
      spawnCloudPuffs(ctx, p.x + dirX * 1.1, p.y, p.z + dirZ * 1.1, 2.4, 0x7b7dff, 8, 0.55);
      return true;
    }

    if (move.kind === 'stream') {
      // Flamethrower / Hydro Pump: roaring continuous native anime shader jet!
      const isWater = move.type === 'Water';
      const len = effMove.range || (isWater ? 13 : 11);
      const fx = getShaderFx(ctx, isWater ? 'water' : 'fire');
      if (fx) {
        for (let d = 1.0; d <= len; d += 0.95) {
          const jx = p.x + dirX * d, jz = p.z + dirZ * d;
          const s = 0.72 + (d / len) * 0.95;
          fx.langue(jx + (Math.random() - 0.5) * 0.7, p.y + 0.25, jz + (Math.random() - 0.5) * 0.7, s, {
            bend: (Math.random() - 0.5) * 0.85, curl: (Math.random() < 0.5 ? -1 : 1) * 0.7, vie: 0.45 + (d / len) * 0.28, goutte: d % 2 < 1,
          });
          if (d % 2.4 < 0.95) fx.sol(jx, p.y, jz, 1.35 + (d / len) * 0.7, 0.75, false);
          fx.etincelle(jx, p.y + 0.7, jz, dirX * (5 + Math.random() * 5) + (Math.random() - 0.5) * 2, 1.5 + Math.random() * 3.5, dirZ * (5 + Math.random() * 5) + (Math.random() - 0.5) * 2, 0.12, 0.42);
        }
        fx.croissant(p.x, p.y + 0.9, p.z, yaw, 0.5, 2.6, Math.PI * 0.7, 1, 0.36, 0, true, 0);
      } else {
        spawnBeam(ctx, p.x, p.y, p.z, yaw, len, isWater ? 0x2ea4ff : 0xff5a1f, isWater ? 0.64 : 0.58);
      }
      if (isWater) spawnRing(ctx, p.x, p.y, p.z, 3.4, 0x5cc4ff, 0.42);
      for (const tg of getTargets(ctx)) {
        const dx = tg.x - p.x, dz = tg.z - p.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj < -0.5 || proj > len + tg.r) continue;
        const perp = Math.abs(dx * dirZ - dz * dirX);
        if (perp <= (isWater ? 2.15 : 1.85) + tg.r) {
          dealToTarget(ctx, tg, effMove.dmg, true, isWater ? 18 : 12, effMove);
          if (move.status) applyStatus(ctx, tg, move.status, move.dur || 5);
          spawnBurst(ctx, tg.x, tg.y, tg.z, isWater ? 0x7fd4ff : 0xff8024, 10, 5.4);
        }
      }
      for (const pr of getProps(ctx)) {
        const dx = pr.x - p.x, dz = pr.z - p.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj < -0.5 || proj > len + pr.r) continue;
        if (Math.abs(dx * dirZ - dz * dirX) <= (isWater ? 2.15 : 1.85) + pr.r) {
          hitProp(ctx, pr, effMove.dmg, true, isWater ? 18 : 12, effMove);
        }
      }
      return true;
    }

    if (move.kind === 'heal') {
      healPlayer(ctx, (ctx.P.max || 100) * (move.healMaxPct || 0.35), '#aaff78');
      return true;
    }

    if (move.kind === 'projectile') {
      if (slot === 0 && comboStep === 4) {
        // Combo Hit 5 FINISHER: 5-projectile mega fan volley!
        for (const deg of [-32, -16, 0, 16, 32]) {
          const a = yaw + (deg * Math.PI) / 180;
          const dx = Math.sin(a), dz = Math.cos(a);
          spawnProjectile(ctx, p.x + dx * 0.7, p.y, p.z + dz * 0.7, dx, dz, { ...effMove, dmg: Math.round(effMove.dmg * 0.5) });
        }
        spawnRing(ctx, p.x + dirX * 0.8, p.y, p.z + dirZ * 0.8, 3.0, effMove.color, 0.36);
        spawnBurst(ctx, p.x + dirX * 0.9, p.y, p.z + dirZ * 0.9, effMove.color, 14, 5.6);
      } else if (slot === 0 && comboStep === 2) {
        // Combo Hit 3: 3-projectile spread volley!
        for (const deg of [-18, 0, 18]) {
          const a = yaw + (deg * Math.PI) / 180;
          const dx = Math.sin(a), dz = Math.cos(a);
          spawnProjectile(ctx, p.x + dx * 0.7, p.y, p.z + dz * 0.7, dx, dz, { ...effMove, dmg: Math.round(effMove.dmg * 0.6) });
        }
        spawnRing(ctx, p.x + dirX * 0.8, p.y, p.z + dirZ * 0.8, 2.4, effMove.color, 0.34);
      } else {
        const offSide = slot === 0 && comboStep % 2 === 1 ? -0.45 : 0.45;
        const sx = p.x + dirX * 0.7 + dirZ * offSide;
        const sz = p.z + dirZ * 0.7 - dirX * offSide;
        spawnProjectile(ctx, sx, p.y, sz, dirX, dirZ, effMove);
        spawnBurst(ctx, sx, p.y, sz, effMove.color, isStrong ? 9 : 5, isStrong ? 4.4 : 3.0);
      }
      return true;
    }

    if (move.kind === 'beam') {
      const len = move.range || 14;
      spawnBeam(ctx, p.x, p.y, p.z, yaw, len, move.color, 0.52);
      spawnRing(ctx, p.x, p.y, p.z, 3.6, move.color, 0.45);
      for (const tg of getTargets(ctx)) {
        const dx = tg.x - p.x, dz = tg.z - p.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj < -0.5 || proj > len + tg.r) continue;
        const perp = Math.abs(dx * dirZ - dz * dirX);
        if (perp <= 1.35 + tg.r) {
          dealToTarget(ctx, tg, move.dmg, true, 16, move);
          spawnBurst(ctx, tg.x, tg.y, tg.z, move.color, 8, 5.2);
        }
      }
      for (const pr of getProps(ctx)) {
        const dx = pr.x - p.x, dz = pr.z - p.z;
        const proj = dx * dirX + dz * dirZ;
        if (proj < -0.5 || proj > len + pr.r) continue;
        if (Math.abs(dx * dirZ - dz * dirX) <= 1.35 + pr.r) {
          hitProp(ctx, pr, move.dmg, true, 16, move);
        }
      }
      return true;
    }

    if (move.kind === 'dash') {
      const d = move.dashDist || 4.8;
      const moveDist = d * 0.68;
      const col = window.__pbCollide;
      if (col?.step) {
        const prev = { x: p.x, y: p.y, z: p.z };
        const next = { x: p.x + dirX * moveDist, y: p.y, z: p.z + dirZ * moveDist };
        // Substepped native wall/edge collision (0.2m increments, 0.55m radius margin) so dashes never clip walls or OOB!
        const ny = col.step(next, prev, 0.35, 0.55);
        p.x = next.x;
        p.z = next.z;
        if (typeof ny === 'number' && Number.isFinite(ny) && Math.abs(ny - prev.y) < 1.5) {
          p.y = ny;
        }
      } else {
        p.x += dirX * moveDist;
        p.z += dirZ * moveDist;
      }
      if (move.buff === 'speedUp') {
        playerBuffs.speedUp = move.buffDur || 6;
        ctx.pop?.('SPEED ↑', '#ff9854');
      }
      spawnRing(ctx, p.x, p.y, p.z, 2.4, move.color, 0.34);
      spawnBurst(ctx, p.x, p.y, p.z, move.color, 10, 5.0);
    }

    // Melee / Dash-hit / AoE / Drain / Debuff
    const range = effMove.range;
    const isStruggleCombo = slot === 0 && /struggle bug/i.test(move.name);
    // Hitbox matches animation: Struggle Bug Hit 1 = right 180° sweep, Hit 2 = left 180° sweep, Hit 3 = full 360°!
    const effArc = isStruggleCombo ? (comboStep === 2 ? 360 : 180) : (move.arc || 360);
    const hitYaw = isStruggleCombo
      ? (comboStep === 0 ? yaw - Math.PI * 0.28 : comboStep === 1 ? yaw + Math.PI * 0.28 : yaw)
      : yaw;
    const hitDirX = Math.sin(hitYaw);
    const hitDirZ = Math.cos(hitYaw);
    const minDot = Math.cos((effArc * Math.PI) / 360);
    let totalDealt = 0;

    let baseDmg = effMove.dmg || 0;
    if (move.reversal) {
      const hpRatio = Math.max(0.05, (ctx.P.hp || 1) / Math.max(1, ctx.P.max || 100));
      baseDmg = Math.round(baseDmg * (1 + (1 - hpRatio) * 1.8));
    }

    for (const tg of getTargets(ctx)) {
      const dx = tg.x - p.x, dz = tg.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist - tg.r > range) continue;
      if (effArc < 359 && dist > tg.r + (isStruggleCombo ? 0.35 : 0.85)) {
        const dot = (dx * hitDirX + dz * hitDirZ) / Math.max(0.01, dist);
        if (dot < minDot) continue;
      }
      const hits = move.multi || 1;
      for (let h = 0; h < hits; h++) {
        const hitDmg = hits > 1 ? Math.max(1, Math.round(baseDmg * 0.6)) : baseDmg;
        if (hitDmg > 0) {
          dealToTarget(ctx, tg, hitDmg, effMove.strong, effMove.kb, effMove);
          totalDealt += hitDmg;
        }
      }
      if (move.status) applyStatus(ctx, tg, move.status, move.dur || 5);
      if (move.flinchChance && Math.random() < (comboStep === 2 ? Math.min(0.6, move.flinchChance + 0.2) : move.flinchChance)) {
        applyStatus(ctx, tg, 'flinch', 1.3);
      }
      if (move.kind === 'drain') {
        const orbCol = /leech life/i.test(move.name) ? 0xff5a7a : move.color === 0xff6ec7 ? 0xff9ee0 : 0x72ff8e;
        spawnDrainOrbs(ctx, tg.x, tg.y, tg.z, p.x, p.y, p.z, orbCol, 7);
      }
      spawnBurst(ctx, tg.x, tg.y, tg.z, effMove.color, effMove.strong ? 10 : 6, effMove.strong ? 5.6 : 4.2);
    }

    // Breakable props (Jar Room vases, crates, chests) — use vanilla dealMob -> e.hit()
    for (const pr of getProps(ctx)) {
      const dx = pr.x - p.x, dz = pr.z - p.z;
      const dist = Math.hypot(dx, dz);
      if (dist - pr.r > range) continue;
      if (effArc < 359 && dist > pr.r + (isStruggleCombo ? 0.35 : 0.85)) {
        const dot = (dx * hitDirX + dz * hitDirZ) / Math.max(0.01, dist);
        if (dot < minDot) continue;
      }
      hitProp(ctx, pr, baseDmg || 10, effMove.strong, effMove.kb, effMove);
    }

    // Distinct PER-SPECIES 5-hit Light Combo VFX (unique elemental 3D shapes, not generic colored arcs!)
    if (slot === 0 && move.kind !== 'aoe' && move.kind !== 'debuff') {
      const sl = kit.slug;
      if (sl === 'torchic') {
        if (comboStep === 0) spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 0.8, 4, 0.32, 0xffa838);
        else if (comboStep === 1) spawnTripleClaw(ctx, p.x, p.y, p.z, yaw, range * 0.82, 0xffe0b0, -1);
        else if (comboStep === 2) spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.0, 8, 0.40, 0xff7824);
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0xff9a38, 0.32); spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range, 6, 0.34, 0xffd24a); }
        else { spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.25, 14, 0.50, 0xff4b1a); spawnGroundCrater(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 2.2, 6, 0xffa840); }
      } else if (sl === 'combusken') {
        if (comboStep === 0) spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 2, 0xffaa55);
        else if (comboStep === 1) { spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 3, 0xff7838); spawnMetalSparks(ctx, p.x + dirX * 1.1, p.y, p.z + dirZ * 1.1, 1.4, 6, 0xffc070); }
        else if (comboStep === 2) { spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.05, 10, 0.40, 0xff6e24); spawnRing(ctx, p.x, p.y, p.z, range * 0.95, 0xffd070, 0.30); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0xff9840, 0.36); spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range, 6, 0.34, 0xffd24a); }
        else { spawnGroundCrater(ctx, p.x + dirX * 1.4, p.y, p.z + dirZ * 1.4, 2.9, 9, 0xff8a30); spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.25, 12, 0.52, 0xff4b1a); }
      } else if (sl === 'riolu') {
        if (comboStep === 0) spawnAuraWave(ctx, p.x, p.y, p.z, yaw, 2, 0x66ccff);
        else if (comboStep === 1) spawnAuraWave(ctx, p.x, p.y, p.z, yaw, 3, 0x99e8ff);
        else if (comboStep === 2) { spawnAuraWave(ctx, p.x, p.y, p.z, yaw, 3, 0x7ef5ff); spawnRing(ctx, p.x, p.y, p.z, range * 0.95, 0x66ccff, 0.32); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0x66c8ff, 0.36); spawnAuraWave(ctx, p.x, p.y, p.z, yaw, 2, 0xffffff); }
        else { spawnAuraWave(ctx, p.x, p.y, p.z, yaw, 5, 0x66ccff); spawnRing(ctx, p.x, p.y, p.z, range * 1.3, 0xffffff, 0.42); spawnMetalSparks(ctx, p.x + dirX * 1.5, p.y, p.z + dirZ * 1.5, 2.6, 12, 0xccf4ff); }
      } else if (sl === 'charcadet') {
        if (comboStep === 0) spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 0.9, 5, 0.34, 0xff6224);
        else if (comboStep === 1) { spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range, 7, 0.38, 0xff8024); spawnMetalSparks(ctx, p.x + dirX, p.y, p.z + dirZ, 1.5, 6, 0xffd24a); }
        else if (comboStep === 2) { spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.15, 11, 0.42, 0xff4b1a); spawnCloudPuffs(ctx, p.x, p.y, p.z, 2.2, 0xff7824, 6, 0.38); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0xff5a1f, 0.38); spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range, 8, 0.36, 0xffd24a); }
        else { spawnGroundCrater(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 3.0, 9, 0xff5a1f); spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.3, 14, 0.52, 0xff3b14); }
      } else if (sl === 'wimpod') {
        if (comboStep === 0) spawnBugSwarm(ctx, p.x, p.y, p.z, yaw - 0.3, range * 0.85, 6, 0xa4cc32);
        else if (comboStep === 1) spawnBugSwarm(ctx, p.x, p.y, p.z, yaw + 0.3, range * 0.95, 7, 0xb6e83a);
        else if (comboStep === 2) { spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 1.05, 12, 0xc8ff4a); spawnRing(ctx, p.x, p.y, p.z, range * 0.92, 0xa4cc32, 0.30); }
        else if (comboStep === 3) spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 1.15, 14, 0xdcff72);
        else { spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 1.3, 18, 0xdcff72); spawnCloudPuffs(ctx, p.x, p.y, p.z, 2.2, 0xa4cc32, 8, 0.42); }
      } else if (sl === 'tinkatink') {
        if (comboStep === 0) spawnGhostWisps(ctx, p.x + dirX * 1.0, p.y, p.z + dirZ * 1.0, 1.4, 4, 0x9b72d4);
        else if (comboStep === 1) spawnGhostWisps(ctx, p.x + dirX * 1.0, p.y, p.z + dirZ * 1.0, 1.8, 6, 0xb488f5);
        else if (comboStep === 2) { spawnGhostWisps(ctx, p.x, p.y, p.z, range * 0.95, 8, 0xc89eff); spawnRing(ctx, p.x, p.y, p.z, range * 0.9, 0xff9ee0, 0.32); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0xb47aff, 0.36); spawnGhostWisps(ctx, p.x, p.y, p.z, 2.2, 6, 0xff9ee0); }
        else { spawnGroundCrater(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 2.6, 8, 0x9b72d4); spawnGhostWisps(ctx, p.x, p.y, p.z, range * 1.2, 10, 0xff9ee0); }
      } else if (sl === 'froakie') {
        if (comboStep === 0) spawnWaterSplash(ctx, p.x + dirX * 0.9, p.y, p.z + dirZ * 0.9, yaw, 1.6, 7, 0x4ba8ff);
        else if (comboStep === 1) spawnWaterSplash(ctx, p.x + dirX * 1.0, p.y, p.z + dirZ * 1.0, yaw, 1.9, 9, 0x6ec4ff);
        else if (comboStep === 2) { spawnWaterSplash(ctx, p.x, p.y, p.z, yaw, range * 1.0, 12, 0x3b9eff); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0x5cc4ff, 0.34); spawnWaterSplash(ctx, p.x + dirX, p.y, p.z + dirZ, yaw, 2.0, 8, 0x8ad8ff); }
        else { spawnWaterSplash(ctx, p.x, p.y, p.z, yaw, range * 1.25, 18, 0x2ea4ff); spawnCloudPuffs(ctx, p.x, p.y, p.z, 2.4, 0xd8f4ff, 8, 0.44); }
      } else if (sl === 'frogadier') {
        if (comboStep === 0) { spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 3, 0x8ad8ff); }
        else if (comboStep === 1) { spawnWaterSplash(ctx, p.x + dirX * 1.1, p.y, p.z + dirZ * 1.1, yaw, 1.8, 8, 0x4ba8ff); spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 3, 0xcceeff); }
        else if (comboStep === 2) { spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 5, 0x99e0ff); spawnWaterSplash(ctx, p.x, p.y, p.z, yaw, range * 0.95, 10, 0x2ea4ff); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0x4ba8ff, 0.34); spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 4, 0xffffff); }
        else { spawnWaterSplash(ctx, p.x + dirX, p.y, p.z + dirZ, yaw, range * 1.25, 16, 0x2ea4ff); spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 6, 0xffffff); }
      } else if (sl === 'scyther') {
        if (comboStep === 0) spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 3, 0x9be832);
        else if (comboStep === 1) { spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 4, 0xc8ff9c); spawnMetalSparks(ctx, p.x + dirX, p.y, p.z + dirZ, 1.6, 6, 0xeaffd0); }
        else if (comboStep === 2) { spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 6, 0x9be832); spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 0.95, 10, 0xc8ff9c); }
        else if (comboStep === 3) { spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0xa8f09c, 0.34); spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 4, 0xffffff); }
        else { spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 1.05, 0x9be832, { roll: 0.78, arc: Math.PI * 1.15, dur: 0.38, yOff: 1.05, thick: 0.22 }); spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 1.05, 0xffffff, { roll: -0.78, arc: Math.PI * 1.15, dur: 0.38, yOff: 1.05, thick: 0.22 }); spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 6, 0xffe866); }
      } else if (/metal claw/i.test(move.name)) {
        // Tinkatuff steel anvil sparks & crater slams!
        if (comboStep === 0) { spawnMetalSparks(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 1.8, 10, 0xd8ecff); spawnTripleClaw(ctx, p.x, p.y, p.z, yaw, range * 0.78, 0xc2d4e8, 1); }
        else if (comboStep === 1) { spawnMetalSparks(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 2.0, 12, 0xffe866); spawnTripleClaw(ctx, p.x, p.y, p.z, yaw, range * 0.86, 0xd8ecff, -1); }
        else if (comboStep === 2) { spawnMetalSparks(ctx, p.x, p.y, p.z, range * 1.05, 16, 0xd8ecff); spawnRing(ctx, p.x, p.y, p.z, range * 1.05, 0xffe866, 0.34); }
        else if (comboStep === 3) { spawnGroundCrater(ctx, p.x + dirX * 1.4, p.y, p.z + dirZ * 1.4, 2.4, 7, 0xb8c8da); spawnMetalSparks(ctx, p.x + dirX * 1.4, p.y, p.z + dirZ * 1.4, 2.4, 14, 0xffe866); }
        else { spawnGroundCrater(ctx, p.x + dirX * 1.4, p.y, p.z + dirZ * 1.4, 3.2, 10, 0xc8d8ea); spawnMetalSparks(ctx, p.x + dirX * 1.4, p.y, p.z + dirZ * 1.4, 3.0, 20, 0xffe866); }
      } else if (comboStep === 0) {
        spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.76, effMove.color, { tilt: 0.22, roll: 0.42, arc: Math.PI * 0.9, dur: 0.26, yOff: 0.92, thick: 0.14 });
      } else if (comboStep === 1) {
        spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.86, effMove.color, { tilt: -0.28, roll: -0.58, arc: Math.PI * 1.15, dur: 0.30, yOff: 1.05, thick: 0.16 });
      } else if (comboStep === 2) {
        spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.90, effMove.color, { arc: Math.PI * 1.85, dur: 0.34, yOff: 0.90, thick: 0.16 });
      } else if (comboStep === 3) {
        spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, effMove.color, 0.36);
      } else {
        spawnGroundCrater(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 2.8, 8, effMove.color);
      }
    } else if (move.kind === 'aoe') {
      if (isStruggleCombo) {
        if (comboStep === 0) {
          // Right-side 180° bug sweep matching Hit 1 hitbox
          spawnSlashArc(ctx, p.x, p.y, p.z, hitYaw, range * 0.78, effMove.color, { tilt: 0.08, roll: -0.18, arc: Math.PI, dur: 0.30, yOff: 0.72, thick: 0.16 });
        } else if (comboStep === 1) {
          // Left-side 180° bug sweep matching Hit 2 hitbox
          spawnSlashArc(ctx, p.x, p.y, p.z, hitYaw, range * 0.82, effMove.color, { tilt: -0.08, roll: 0.18, arc: Math.PI, dur: 0.32, yOff: 0.82, thick: 0.16 });
        } else {
          // Full 360° bug cyclone matching Hit 3 hitbox!
          spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.85, effMove.color, { arc: Math.PI * 1.9, dur: 0.38, yOff: 0.78, thick: 0.18 });
          spawnSlashArc(ctx, p.x, p.y, p.z, yaw + Math.PI, range * 0.92, 0xdcff72, { arc: Math.PI * 1.9, dur: 0.42, yOff: 1.02, thick: 0.14 });
          spawnRing(ctx, p.x, p.y, p.z, range, effMove.color, 0.40);
        }
      } else if (/smog|powder|smoke|sand/i.test(move.name)) {
        spawnCloudPuffs(ctx, p.x, p.y, p.z, range, effMove.color, 12, 0.72);
      } else if (/brutal swing/i.test(move.name)) {
        spawnGroundCrater(ctx, p.x, p.y, p.z, range * 0.9, 10, 0x8e7aa8);
        spawnMetalSparks(ctx, p.x, p.y, p.z, range * 1.1, 18, 0xd8b8ff);
      } else if (/struggle bug/i.test(move.name)) {
        spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 1.1, 16, 0xb6e83a);
        spawnRing(ctx, p.x, p.y, p.z, range, 0xdcff72, 0.36);
      } else {
        spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.72, effMove.color, { arc: Math.PI * 1.6, dur: 0.34, yOff: 0.85, thick: 0.16 });
        spawnSlashArc(ctx, p.x, p.y, p.z, yaw + Math.PI, range * 0.78, effMove.color, { arc: Math.PI * 1.6, dur: 0.38, yOff: 1.05, thick: 0.12 });
      }
    } else if (move.kind === 'debuff') {
      if (/smog|powder|smoke|sand/i.test(move.name)) {
        spawnCloudPuffs(ctx, p.x, p.y, p.z, range * 0.8, effMove.color, 12, 0.82);
      } else {
        spawnRing(ctx, p.x, p.y, p.z, range * 0.85, effMove.color, 0.44);
      }
    } else if (aMeta.style === 'kick') {
      spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 4, 0xffaa55);
      spawnMetalSparks(ctx, p.x + dirX * 1.2, p.y, p.z + dirZ * 1.2, 2.0, 10, 0xffd07a);
    } else if (aMeta.style === 'uppercut') {
      if (kit.slug === 'riolu') spawnAuraWave(ctx, p.x, p.y, p.z, yaw, 4, 0x66ccff);
      spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, effMove.color, 0.38);
    } else if (animStyle === 'xscissor') {
      spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.86, effMove.color, { tilt: 0.15, roll: 0.78, arc: Math.PI * 0.95, dur: 0.32, yOff: 1.05, thick: 0.18 });
      spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.86, 0xfff08a, { tilt: 0.15, roll: -0.78, arc: Math.PI * 0.95, dur: 0.32, yOff: 1.05, thick: 0.18 });
      spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 1.1, 10, 0x9be832);
    } else if (/play rough/i.test(move.name)) {
      spawnGhostWisps(ctx, p.x, p.y, p.z, range * 1.1, 10, 0xff7ad4);
      spawnGroundCrater(ctx, p.x + dirX * 1.1, p.y, p.z + dirZ * 1.1, 2.6, 8, 0xff9ee0);
    } else if (/wing attack/i.test(move.name)) {
      spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 6, 0xc8ffde);
      spawnMetalSparks(ctx, p.x + dirX, p.y, p.z + dirZ, 1.8, 8, 0xeaffd0);
    } else if (/aerial ace/i.test(move.name)) {
      spawnWindBlades(ctx, p.x, p.y, p.z, yaw, 5, 0x99dcff);
      spawnWaterSplash(ctx, p.x, p.y, p.z, yaw, range * 0.9, 8, 0xcceeff);
    } else if (aMeta.style === 'peck') {
      if (move.type === 'Bug') spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 0.9, 8, effMove.color);
      else spawnThrustSpike(ctx, p.x, p.y, p.z, yaw, range * 0.95, effMove.color, 0.22);
    } else if (aMeta.style === 'slash') {
      spawnSlashArc(ctx, p.x, p.y, p.z, yaw, range * 0.78, effMove.color, { tilt: 0.22, roll: slashToggle * 0.38, arc: Math.PI * 0.95, dur: 0.28, yOff: 0.95, thick: 0.16 });
    } else if (move.kind === 'dash') {
      if (move.type === 'Fire') spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, range * 1.1, 10, 0.42, 0xff6224);
      else if (move.type === 'Water') spawnWaterSplash(ctx, p.x, p.y, p.z, yaw, range * 1.0, 10, 0x4ba8ff);
      else if (move.type === 'Bug') spawnBugSwarm(ctx, p.x, p.y, p.z, yaw, range * 1.0, 10, 0xa4cc32);
      else spawnThrustSpike(ctx, p.x, p.y, p.z, yaw, 2.8 * rangeMult, effMove.color, 0.28);
    }
    if (chargeK >= 0.75) {
      spawnRing(ctx, p.x, p.y, p.z, range * 0.95, effMove.color, 0.34);
    }

    if (move.kind === 'drain' && totalDealt > 0) {
      healPlayer(ctx, totalDealt * (move.healPct || 0.5), move.color === 0xff6ec7 ? '#ff9ee0' : '#72ff8e');
    }
    if (move.recoilPct && totalDealt > 0 && ctx.P.hp > 1) {
      const rec = Math.min(ctx.P.hp - 1, Math.max(1, Math.round(totalDealt * move.recoilPct)));
      ctx.P.hp -= rec;
      ctx.pop?.(`-${rec} RECOIL`, '#ff7a4a');
    }
    if (move.atkUpChance && Math.random() < move.atkUpChance) {
      playerBuffs.atkUp = 7;
      ctx.pop?.('ATK ↑', '#ffd85a');
    }
    if (move.name === 'Brick Break') {
      spawnGroundCrater(ctx, p.x + dirX * 1.8, p.y, p.z + dirZ * 1.8, 2.8, 10, 0xffd088, true);
      spawnMetalSparks(ctx, p.x + dirX * 1.8, p.y, p.z + dirZ * 1.8, 2.4, 14, 0xffaa44, true);
    } else if (move.name === 'Liquidation') {
      spawnUppercutPillar(ctx, p.x, p.y, p.z, yaw, 0x3b9eff, 0.46);
      spawnWaterSplash(ctx, p.x + dirX * 1.6, p.y, p.z + dirZ * 1.6, yaw, 3.2, 16, 0x3b9eff, true);
    } else if (move.name === 'Flare Blitz') {
      spawnFlameVortex(ctx, p.x, p.y, p.z, yaw, 3.2, 16, 0.54, 0xff4b1a, true);
      spawnGroundCrater(ctx, p.x, p.y, p.z, 2.8, 9, 0xff8024, true);
    } else if (slot === 2 && move.type === 'Fire' && move.kind === 'dash') {
      // Q Flame Charge: sleek horizontal ember trail (distinct from E Flamethrower & Flare Blitz!)
      const fx = getShaderFx(ctx, 'fire');
      if (fx) {
        for (let i = 0; i < 4; i++) {
          const back = i * 0.8;
          fx.langue(p.x - dirX * back, p.y + 0.2, p.z - dirZ * back, 0.48 - i * 0.06, {
            bend: (i % 2 ? -1 : 1) * 0.4, vie: 0.34, goutte: false,
          });
        }
        fx.ruban(p.x, p.y + 0.3, p.z, 1.15, 1.35, 0.36, 1.2, 1);
      }
    }
    return true;
  }

  function startHeavyCharge() {
    if (cds[1] > 0 || heavyCharging) return false;
    heavyCharging = true;
    heavyChargeT = 0;
    heavyLastTier = 0;
    chargeSparkT = 0;
    return true;
  }

  function releaseHeavyCharge() {
    if (!heavyCharging) return false;
    const hCfg = getHeavyCfg();
    const k = Math.min(1, heavyChargeT / Math.max(0.2, hCfg.dur));
    const isPerfect = hCfg.mode === 'perfect' && k >= hCfg.pMin && k <= hCfg.pMax;
    const tier = hCfg.mode === 'multi' ? (k >= 0.96 ? 3 : k >= 0.62 ? 2 : k >= 0.28 ? 1 : 0) : 0;
    heavyCharging = false;
    heavyChargeT = 0;
    heavyLastTier = 0;
    return executeMove(1, { chargeK: k, perfect: isPerfect, tier });
  }

  // Intercept mouse & Q/E for non-Bulbasaur pre-evolutions
  function onMouseDown(e) {
    if (!shouldInterceptGlobally()) return;
    if (e.target?.closest?.('button,input,select,#pbRpgPanel,#pbSoulPanel')) return;
    if (e.button === 0 && e.shiftKey) {
      e.preventDefault(); e.stopImmediatePropagation();
      startHeavyCharge();
    } else if (e.button === 0) {
      e.preventDefault(); e.stopImmediatePropagation();
      executeMove(0);
    } else if (e.button === 2) {
      e.preventDefault(); e.stopImmediatePropagation();
      startHeavyCharge();
    }
  }

  function onMouseUp(e) {
    if (!heavyCharging) return;
    if (!shouldInterceptGlobally()) { heavyCharging = false; heavyChargeT = 0; return; }
    if (e.button === 2 || e.button === 0) {
      e.preventDefault(); e.stopImmediatePropagation();
      releaseHeavyCharge();
    }
  }

  function onKeyDown(e) {
    if (!shouldInterceptGlobally()) return;
    if (e.repeat) return;
    if (e.code === 'KeyQ') {
      e.preventDefault(); e.stopImmediatePropagation();
      executeMove(2);
    } else if (e.code === 'KeyE') {
      e.preventDefault(); e.stopImmediatePropagation();
      executeMove(3);
    }
  }

  function installHooks() {
    if (hooksInstalled) return;
    const ev = window.__ev;
    const hooks = window.__hooks || window.__pbState?.hooks;
    if (!ev?.on || !hooks) return;
    hooksInstalled = true;

    // DEF ↓ on targets increases outgoing damage; Swords Dance / Bulk Up / ATK ↑ boost offense
    ev.on('preHit', (e) => {
      if (!e?.target) return;
      const s = e.target.boss ? bossStatus : mobStatus.get(e.target);
      if (s && s.defDown > 0) e.dmg *= 1.35;
      if (playerBuffs.bulkUp > 0) e.dmg *= 1.30;
      if (playerBuffs.swordsDance > 0) e.dmg *= 1.50;
      if (playerBuffs.atkUp > 0) e.dmg *= 1.25;
    });

    // ATK ↓ / BURN / Bulk Up / Defense Curl / Detect mitigate incoming damage
    const prevDmgIn = hooks.dmgIn;
    hooks.dmgIn = (dmg) => {
      let d = prevDmgIn ? prevDmgIn(dmg) : dmg;
      if (playerBuffs.detect > 0) return 0;
      if (playerBuffs.defUp > 0) d *= 0.55;
      if (playerBuffs.bulkUp > 0) d *= 0.72;
      const ctx = getCtx();
      if (ctx) {
        for (const tg of getTargets(ctx)) {
          const s = tg.boss ? bossStatus : mobStatus.get(tg.t);
          if (s && (s.atkDown > 0 || s.burn > 0) && Math.hypot(tg.x - ctx.HERO.position.x, tg.z - ctx.HERO.position.z) < 8.5) {
            d *= 0.65;
            break;
          }
        }
      }
      return d;
    };
  }

  // Reuse the NATIVE golden medallion #ctHud and native #styleHud .ch bar (NO custom combo pill box!)
  let chgEl = null;
  function ensureChargeBar() {
    if (chgEl) return chgEl;
    const st = document.createElement('style');
    st.textContent = `
      #pbHeavyCharge {
        position: fixed; left: 50%; bottom: 134px; transform: translateX(-50%);
        width: 170px; height: 9px; border-radius: 99px;
        background: rgba(10, 14, 24, 0.80); border: 1.5px solid rgba(255, 224, 130, 0.55);
        overflow: visible; pointer-events: none; z-index: 895; display: none;
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5);
      }
      #pbHeavyCharge > i {
        display: block; height: 100%; width: 0%; border-radius: 99px;
        background: linear-gradient(90deg, #ff9854, #ffe866);
      }
      #pbHeavyCharge .pbSweet {
        position: absolute; top: -2px; bottom: -2px; border-radius: 3px;
        background: rgba(255, 248, 140, 0.35); border: 1.5px solid #fff394;
        display: none; pointer-events: none;
      }
      #pbHeavyCharge .pbTick {
        position: absolute; top: -2px; bottom: -2px; width: 2px;
        background: rgba(255, 255, 255, 0.85); display: none; pointer-events: none;
      }
      #pbHeavyCharge.max { border-color: #fff3a1; box-shadow: 0 0 14px rgba(255, 232, 102, 0.85); }
      #styleHud .ch.pbCombo i:before,
      #styleHud .ch.pbCombo i:after { display: none; }
    `;
    document.head.appendChild(st);
    chgEl = document.createElement('div');
    chgEl.id = 'pbHeavyCharge';
    chgEl.innerHTML = '<i></i><span class="pbSweet"></span><span class="pbTick t1" style="left:33%"></span><span class="pbTick t2" style="left:66%"></span>';
    document.body.appendChild(chgEl);
    return chgEl;
  }

  function updateHud(kit) {
    // 1. Minimal Heavy charge bar (ONLY visible while actively holding RMB / Shift+LMB)
    const bar = ensureChargeBar();
    if (heavyCharging && kit && !document.body.classList.contains('home') && !window.__pbState?.S?.menu) {
      const hCfg = getHeavyCfg(kit.slug);
      const k = Math.min(1, heavyChargeT / Math.max(0.2, hCfg.dur));
      const pct = k * 100;
      const inPerfect = hCfg.mode === 'perfect' && k >= hCfg.pMin && k <= hCfg.pMax;
      bar.style.display = 'block';
      bar.classList.toggle('max', inPerfect || pct >= 95);
      bar.firstElementChild.style.width = pct.toFixed(1) + '%';
      bar.firstElementChild.style.background = inPerfect
        ? 'linear-gradient(90deg, #fff59a, #ffffff)'
        : hCfg.mode === 'multi'
          ? 'linear-gradient(90deg, #ff7847, #ffd84a, #7ef5ff)'
          : 'linear-gradient(90deg, #ff9854, #ffe866)';
      const sw = bar.querySelector('.pbSweet');
      if (sw) {
        sw.style.display = hCfg.mode === 'perfect' ? 'block' : 'none';
        if (hCfg.mode === 'perfect') {
          sw.style.left = (hCfg.pMin * 100) + '%';
          sw.style.width = ((hCfg.pMax - hCfg.pMin) * 100) + '%';
        }
      }
      bar.querySelectorAll('.pbTick').forEach((tk) => {
        tk.style.display = hCfg.mode === 'multi' ? 'block' : 'none';
      });
    } else {
      bar.style.display = 'none';
    }

    // Drive the game's NATIVE #styleHud .ch combo build-up gauge
    const sObj = window.__pbState?.S;
    const chEl = document.querySelector('#styleHud .ch');
    const showCombo = !!(kit && comboGauge > 0 && !document.body.classList.contains('home') && !sObj?.menu);
    if (sObj) {
      if (kit) {
        sObj.chainCharge = showCombo ? comboGauge : -1;
        sObj.chainTiers = 1;
      }
    }
    if (chEl) {
      if (showCombo) {
        const ready = comboGauge >= COMBO_GAUGE_MAX;
        const ex = COMBO_EXTRAS[kit.slug];
        chEl.classList.add('pbCombo');
        chEl.classList.toggle('pret', ready);
        chEl.style.display = 'flex';
        const fill = chEl.querySelector('u');
        if (fill) fill.style.width = Math.min(100, comboGauge).toFixed(1) + '%';
        const label = chEl.querySelector('em');
        const want = ready
          ? `⚡ ${ex?.label || 'COMBO'} [RMB]`
          : `${ex?.label || 'COMBO'} ${Math.round(comboGauge)}%`;
        if (label && label.textContent !== want) label.textContent = want;
      } else if (chEl.classList.contains('pbCombo')) {
        chEl.classList.remove('pbCombo', 'pret');
        chEl.style.display = 'none';
      }
    }

    if (!kit || document.body.classList.contains('home') || window.__pbState?.S?.menu) return;

    if (lastSlug !== kit.slug) {
      lastSlug = kit.slug;
      cds[0] = cds[1] = cds[2] = cds[3] = 0;
      comboGauge = 0;
      comboWasReady = false;
    }

    // 2. Patch the game's NATIVE #ctHud golden medallions in-place for Q (kit[2]) and E (kit[3])!
    const ctHud = document.getElementById('ctHud');
    if (!ctHud) return;
    const cards = ctHud.querySelectorAll('.ct');
    for (let i = 0; i < 2; i++) {
      const card = cards[i];
      const move = kit.moves[i + 2];
      if (!card || !move) continue;

      const cd = cds[i + 2];
      const maxCd = Math.max(0.1, move.cd || 8);
      const onCd = cd > 0.08;
      const ratio = onCd ? Math.max(0, Math.min(1, 1 - cd / maxCd)) : 1;
      const secTxt = Math.ceil(cd);

      card.classList.toggle('dry', onCd);
      card.style.setProperty('--rc', ratio.toFixed(3));
      card.style.setProperty('--rcd', String(maxCd));
      card.title = `${move.name} — ${move.desc}`;

      const nameEl = card.querySelector('b');
      const wantName = (i === 1 ? '★ ' : '') + move.name;
      if (nameEl && nameEl.textContent !== wantName) nameEl.textContent = wantName;

      const infoEl = card.querySelector('i');
      const wantInfo = onCd ? `<em>${secTxt} s</em>` : 'READY';
      if (infoEl && infoEl.innerHTML !== wantInfo) infoEl.innerHTML = wantInfo;

      const typeEl = card.querySelector('p.cty');
      const wantType = (move.type || '').toUpperCase();
      if (typeEl && typeEl.textContent !== wantType) {
        typeEl.textContent = wantType;
        const hex = '#' + (TYPE_COLOR[move.type] || move.color).toString(16).padStart(6, '0');
        typeEl.style.background = hex;
        typeEl.style.color = '#101622';
      }

      const barEl = card.querySelector('s');
      if (barEl) {
        const w = Math.round(ratio * 100) + '%';
        if (barEl.style.width !== w) barEl.style.width = w;
      }

      const dia = card.querySelector('.dia');
      if (dia) {
        let cdn = dia.querySelector('u.cdn');
        if (onCd) {
          if (!cdn) {
            cdn = document.createElement('u');
            cdn.className = 'cdn';
            dia.appendChild(cdn);
          }
          const tStr = String(secTxt);
          if (cdn.textContent !== tStr) cdn.textContent = tStr;
        } else if (cdn) {
          cdn.remove();
        }
      }
    }
  }

  // Main animation tick
  let lastTs = performance.now();
  function tick(ts) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;

    installHooks();

    const ctx = getCtx();
    for (const fx of shaderFxMap.values()) fx.maj(dt);
    for (let i = 0; i < 4; i++) if (cds[i] > 0) cds[i] = Math.max(0, cds[i] - dt);
    lightComboTimer += dt;
    comboIdleT += dt;
    if (comboIdleT > 12 && comboGauge > 0 && comboGauge < COMBO_GAUGE_MAX) {
      comboGauge = Math.max(0, comboGauge - dt * 6);
    }
    if (heavyCharging) {
      const hCfg = getHeavyCfg();
      heavyChargeT += dt;
      chargeSparkT -= dt;
      const k = Math.min(1, heavyChargeT / Math.max(0.2, hCfg.dur));
      const tier = hCfg.mode === 'multi' ? (k >= 0.96 ? 3 : k >= 0.62 ? 2 : k >= 0.28 ? 1 : 0) : 0;
      if (hCfg.mode === 'multi' && tier > heavyLastTier) {
        heavyLastTier = tier;
        try { window.__pbPlay?.('parry_metal', { vol: 0.42, rate: 0.9 + tier * 0.22 }); } catch {}
        if (ctx?.HERO) spawnRing(ctx, ctx.HERO.position.x, ctx.HERO.position.y, ctx.HERO.position.z, 1.5 + tier * 0.7, tier === 3 ? 0xffe866 : 0x7ef5ff, 0.28);
      }
      if (ctx?.HERO && chargeSparkT <= 0) {
        const inPerf = hCfg.mode === 'perfect' && k >= hCfg.pMin && k <= hCfg.pMax;
        chargeSparkT = inPerf ? 0.08 : 0.14;
        const p = ctx.HERO.position;
        const col = inPerf ? 0xffffff : k >= 0.85 ? 0xffe866 : 0xffae42;
        spawnRing(ctx, p.x, p.y, p.z, 1.2 + k * 1.4, col, 0.22);
        spawnBurst(ctx, p.x, p.y, p.z, col, inPerf ? 5 : 3, inPerf ? 4.2 : 2.8);
      }
      if (heavyChargeT >= hCfg.auto) releaseHeavyCharge();
    }
    if (atkAnim) {
      atkAnim.t += dt;
      if (atkAnim.t >= atkAnim.dur) atkAnim = null;
    }
    if (playerBuffs.speedUp > 0) playerBuffs.speedUp = Math.max(0, playerBuffs.speedUp - dt);
    const spdBuffMult = playerBuffs.speedUp > 0 ? 1.25 : 1;
    window.__pbTempSpeedMult = spdBuffMult;
    // Only mutate spdObjet directly if rpg-system.js isn't owning it
    if (!window.__pbRpg) {
      const heroObj = window.__hero?.HERO || ctx?.HERO;
      if (heroObj) {
        if (playerBuffs.speedUp > 0 && !heroObj._pbSpdBuffed) {
          heroObj._pbSpdBuffed = true;
          heroObj.spdObjet = (heroObj.spdObjet || 1) * 1.25;
        } else if (playerBuffs.speedUp <= 0 && heroObj._pbSpdBuffed) {
          heroObj._pbSpdBuffed = false;
          heroObj.spdObjet = (heroObj.spdObjet || 1.25) / 1.25;
        }
      }
    }
    if (playerBuffs.bulkUp > 0) playerBuffs.bulkUp = Math.max(0, playerBuffs.bulkUp - dt);
    if (playerBuffs.defUp > 0) playerBuffs.defUp = Math.max(0, playerBuffs.defUp - dt);
    if (playerBuffs.atkUp > 0) playerBuffs.atkUp = Math.max(0, playerBuffs.atkUp - dt);
    if (playerBuffs.swordsDance > 0) playerBuffs.swordsDance = Math.max(0, playerBuffs.swordsDance - dt);
    if (playerBuffs.detect > 0) {
      playerBuffs.detect = Math.max(0, playerBuffs.detect - dt);
      if (window.__pbState?.P) window.__pbState.P.inv = true;
    }

    if (ctx) {
      syncBuffVisuals(ctx, dt);
      // Tick enemy statuses (Sleep freeze + Leech Seed HP drain!)
      for (const tg of getTargets(ctx)) {
        const s = tg.boss ? bossStatus : mobStatus.get(tg.t);
        if (!s) continue;
        if (s.defDown > 0) s.defDown = Math.max(0, s.defDown - dt);
        if (s.atkDown > 0) s.atkDown = Math.max(0, s.atkDown - dt);
        if (s.sleep > 0) {
          s.sleep = Math.max(0, s.sleep - dt);
          if (!tg.boss && typeof s.lockX === 'number') {
            tg.t.x = s.lockX;
            tg.t.z = s.lockZ;
          }
        }
        if (s.flinch > 0) {
          s.flinch = Math.max(0, s.flinch - dt);
          if (!tg.boss && typeof s.lockX === 'number') {
            tg.t.x = s.lockX;
            tg.t.z = s.lockZ;
          }
        }
        if (s.burn > 0) {
          s.burn = Math.max(0, s.burn - dt);
          s.burnTick -= dt;
          if (s.burnTick <= 0) {
            s.burnTick = 1.15;
            dealToTarget(ctx, tg, 8, false, 0, { name: 'Burn' });
            spawnBurst(ctx, tg.x, tg.y, tg.z, 0xff7838, 4, 2.8);
          }
        }
        if (s.leechSeed > 0) {
          s.leechSeed = Math.max(0, s.leechSeed - dt);
          s.leechTick -= dt;
          if (s.leechTick <= 0) {
            s.leechTick = 1.8;
            dealToTarget(ctx, tg, 9, false, 0, { name: 'Leech Seed' });
            healPlayer(ctx, 8, '#9eff66');
            spawnBurst(ctx, tg.x, tg.y, tg.z, 0x8ef54a, 5, 2.8);
          }
        }
      }
    }

    // Update projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.t += dt;
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.z += pr.vz * dt;
      if (pr.lob) {
        const u = Math.min(1, pr.t / Math.max(0.1, pr.maxLife * 0.85));
        pr.y = pr.baseY + Math.sin(u * Math.PI) * 2.25;
      } else if (pr.wisp) {
        pr.y = pr.baseY + Math.sin(pr.t * 14) * 0.35;
        pr.m.rotation.z = Math.sin(pr.t * 18) * 0.25;
      }
      pr.m.position.set(pr.x, pr.y, pr.z);
      if (pr.spin) pr.m.rotation.y += dt * 16;
      let hit = false;
      for (const tg of getTargets(pr.ctx)) {
        if (Math.hypot(tg.x - pr.x, tg.z - pr.z) <= tg.r + 0.75) {
          hit = true;
          break;
        }
      }
      if (!hit) {
        for (const prop of getProps(pr.ctx)) {
          if (Math.hypot(prop.x - pr.x, prop.z - pr.z) <= prop.r + 0.75) {
            hit = true;
            break;
          }
        }
      }
      if (hit || pr.life <= 0) {
        const rad = pr.move.radius || 1.8;
        spawnRing(pr.ctx, pr.x, pr.y - 0.85, pr.z, rad, pr.move.color, 0.34);
        spawnBurst(pr.ctx, pr.x, pr.y - 0.4, pr.z, pr.move.color, pr.move.strong ? 10 : 6, 4.8);
        for (const tg of getTargets(pr.ctx)) {
          if (Math.hypot(tg.x - pr.x, tg.z - pr.z) <= tg.r + rad) {
            dealToTarget(pr.ctx, tg, pr.move.dmg, !!pr.move.strong, pr.move.strong ? 12 : 6, pr.move);
            if (pr.move.status) applyStatus(pr.ctx, tg, pr.move.status, pr.move.dur || 5);
            if (pr.move.burnChance && Math.random() < pr.move.burnChance) applyStatus(pr.ctx, tg, 'burn', 5);
          }
        }
        for (const prop of getProps(pr.ctx)) {
          if (Math.hypot(prop.x - pr.x, prop.z - pr.z) <= prop.r + rad) {
            hitProp(pr.ctx, prop, pr.move.dmg, !!pr.move.strong, pr.move.strong ? 12 : 6, pr.move);
          }
        }
        pr.m.parent?.remove(pr.m);
        pr.geo.dispose();
        pr.mat.dispose();
        projectiles.splice(i, 1);
      }
    }

    // Update transient rings, beams & particles
    for (let i = transient.length - 1; i >= 0; i--) {
      const tr = transient[i];
      tr.t += dt;
      if (tr.t < 0) continue;
      const u = Math.min(1, tr.t / tr.dur);
      if (tr.kind === 'homing') {
        const e = u * u * (3 - 2 * u);
        tr.m.position.set(
          tr.sx + (tr.tx - tr.sx) * e,
          tr.sy + (tr.ty - tr.sy) * e + Math.sin(u * Math.PI) * 1.15,
          tr.sz + (tr.tz - tr.sz) * e
        );
        tr.m.scale.setScalar(1.0 - u * 0.4);
        tr.mat.opacity = 1 - u * 0.6;
      } else if (tr.kind === 'ring') {
        tr.m.scale.setScalar(0.3 + u * (tr.maxR || 3));
        tr.mat.opacity = (1 - u) * 0.92;
      } else if (tr.kind === 'slash') {
        const s = 0.72 + u * 0.48;
        tr.m.scale.set(s, s, s);
        tr.m.rotation.y += dt * 8.5 * (tr.spinSign || 1);
        tr.mat.opacity = Math.pow(1 - u, 1.15) * 0.95;
      } else if (tr.kind === 'thrust') {
        tr.m.position.x += tr.dirX * dt * 5.2;
        tr.m.position.z += tr.dirZ * dt * 5.2;
        tr.m.scale.set(1 - u * 0.35, 1 - u * 0.35, 1 + u * 0.65);
        tr.mat.opacity = (1 - u) * 0.95;
      } else if (tr.kind === 'pillar') {
        tr.m.scale.set(1 + u * 0.85, 1 + u * 0.95, 1 + u * 0.85);
        tr.mat.opacity = (1 - u) * 0.9;
      } else if (tr.kind === 'puff') {
        tr.m.scale.setScalar(0.6 + u * (tr.maxS || 1.8));
        tr.mat.opacity = (1 - u) * 0.9;
      } else if (tr.kind === 'cloud') {
        tr.m.position.x += tr.vx * dt;
        tr.m.position.y += tr.vy * dt;
        tr.m.position.z += tr.vz * dt;
        tr.m.scale.setScalar(0.55 + u * (tr.maxS || 2.0));
        tr.mat.opacity = Math.sin(u * Math.PI) * 0.62;
      } else if (tr.kind === 'beam') {
        const s = 1 + Math.sin(u * Math.PI) * 0.35;
        tr.m.scale.set(s, s, 1);
        tr.mat.opacity = (1 - u) * 0.92;
      } else if (tr.kind === 'flame') {
        tr.m.position.x += tr.vx * dt;
        tr.m.position.y += tr.vy * dt;
        tr.m.position.z += tr.vz * dt;
        tr.vy *= 0.95;
        tr.m.scale.set(1 + u * 0.6, Math.max(0.2, 1.3 - u * 0.8), 1 + u * 0.6);
        tr.mat.opacity = (1 - u) * 0.92;
      } else if (tr.kind === 'part') {
        tr.m.position.x += tr.vx * dt;
        tr.m.position.y += tr.vy * dt;
        tr.m.position.z += tr.vz * dt;
        tr.vy -= 8.5 * dt;
        tr.mat.opacity = 1 - u;
      }
      if (u >= 1) {
        tr.m.parent?.remove(tr.m);
        if (tr.geo && !tr.sharedGeo) tr.geo.dispose();
        tr.mat.dispose();
        transient.splice(i, 1);
      }
    }

    const kit = getActiveKit();
    updateHud(isStageKitActive() ? kit : null);
  }

  // Capture-phase listeners so pre-evolutions execute their exact move kit cleanly
  window.addEventListener('mousedown', onMouseDown, true);
  window.addEventListener('mouseup', onMouseUp, true);
  window.addEventListener('keydown', onKeyDown, true);
  requestAnimationFrame(tick);

  window.__pbStageMoves = {
    STAGE_KITS,
    HEAVY_MODES,
    COMBO_EXTRAS,
    getActiveKit,
    getActiveStageSlug,
    isStageKitActive,
    executeMove,
    getAttackAnimState: () => atkAnim,
    getChargeState: () => (heavyCharging ? Math.min(1, heavyChargeT / HEAVY_CHARGE_MAX) : -1),
    getLightCombo: () => lightCombo,
    getComboGauge: () => comboGauge,
    get cds() { return cds; },
    get playerBuffs() { return playerBuffs; },
  };
  console.log('[Pokeborne Stage Moves] Loaded 13 stage move kits.');
})();
