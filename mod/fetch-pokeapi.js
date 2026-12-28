'use strict';

/**
 * Fetches exact Pokémon Base Stats, EV yields, Base Experience, and Evolution Chains
 * from PokeAPI (https://pokeapi.co/api/v2/) for every playable hero and run enemy
 * in Pokeborne, and caches the result locally in public/assets/pokemon-stats.json
 * so the game remains 100% offline.
 *
 * Run: node mod/fetch-pokeapi.js
 */

const fs = require('node:fs');
const path = require('node:path');

const OUT_FILE = path.join(__dirname, 'assets', 'pokemon-stats.json');
const API = 'https://pokeapi.co/api/v2';

// Playable Pokeborne hero IDs -> PokeAPI slug + starting stage slug for evolution chains
// Note: For starter/evolvable heroes, `startSlug` lets a run start at stage 1 (e.g. Bulbasaur)
// and evolve naturally by level. Already-evolved Pokeborne heroes use their own stage as base
// AND still store their full evolution chain for display / optional start-from-stage-1.
const HERO_MAP = {
  bulbizarre: { slug: 'bulbasaur', startSlug: 'bulbasaur' },
  brasegali:  { slug: 'blaziken',  startSlug: 'blaziken' },
  lucario:    { slug: 'lucario',   startSlug: 'lucario' },
  forgelina:  { slug: 'tinkaton',  startSlug: 'tinkaton' },
  amphinobi:  { slug: 'greninja',  startSlug: 'greninja' },
  carmadura:  { slug: 'armarouge', startSlug: 'armarouge' },
  malvalame:  { slug: 'ceruledge', startSlug: 'ceruledge' },
  sarmurai:   { slug: 'golisopod', startSlug: 'golisopod' },
  cizayox:    { slug: 'scizor',    startSlug: 'scizor' },
};

// French Pokeborne mob/boss `kind` slugs -> PokeAPI English slug
const ENEMY_MAP = {
  aeropteryx: 'archeops',
  aflamanoir: 'heatmor',
  amphinobi: 'greninja',
  anchwatt: 'tynamo',
  archeodong: 'bronzong',
  archeomire: 'bronzor',
  arkeapti: 'archen',
  avaltout: 'swalot',
  bacabouh: 'sandygast',
  baggaid: 'scrafty',
  baggiguane: 'scraggy',
  bargantua: 'basculin-red-striped',
  batracne: 'palpitoad',
  baudrive: 'drifloon',
  brasegali: 'blaziken',
  brutapode: 'scolipede',
  bruyverne: 'noivern',
  cacturne: 'cacturne',
  camerupt: 'camerupt',
  carchacrok: 'garchomp',
  carmadura: 'armarouge',
  chacripan: 'purrloin',
  charpenti: 'timburr',
  chovsourir: 'woobat',
  cizayox: 'scizor',
  cliticlic: 'klinklang',
  cornebre: 'murkrow',
  coupenotte: 'axew',
  crabaraque: 'crustle',
  crabicoque: 'dwebble',
  crapustule: 'seismitoad',
  crocorible: 'krookodile',
  cryptero: 'sigilyph',
  darumacho: 'darmanitan-standard',
  darumarond: 'darumaka',
  demolosse: 'houndoom',
  dragapult: 'dragapult',
  drakkarmin: 'druddigon',
  drascore: 'drapion',
  dunaconda: 'sandaconda',
  dunaja: 'silicobra',
  ectoplasma: 'gengar',
  escroco: 'krokorok',
  fantyrm: 'dreepy',
  fermite: 'durant',
  flamoutan: 'simisear',
  forgelina: 'tinkaton',
  frison: 'bouffalant',
  funecire: 'litwick',
  furaiglon: 'rufflet',
  galeking: 'aggron',
  gallame: 'gallade',
  gardefer: 'iron-valiant',
  geolithe: 'boldore',
  gigalithe: 'gigalith',
  gigansel: 'garganacl',
  gloupti: 'gulpin',
  golemastoc: 'golurk',
  gringolem: 'golett',
  gueriaigle: 'braviary',
  hippodocus: 'hippowdon',
  incisache: 'fraxure',
  judokrak: 'throh',
  kaorine: 'claydol',
  karaclee: 'sawk',
  kungfouine: 'mienfoo',
  lamperoie: 'eelektrik',
  leopardus: 'liepard',
  lewsor: 'elgyem',
  lucario: 'lucario',
  lugulabre: 'chandelure',
  machoc: 'machop',
  mackogneur: 'machamp',
  malosse: 'houndour',
  malvalame: 'ceruledge',
  mamanbo: 'alomomola',
  mascaiman: 'sandile',
  megapagos: 'carracosta',
  meios: 'duosion',
  melancolux: 'lampent',
  mesmerella: 'gothorita',
  metalosse: 'metagross',
  metamorph: 'ditto',
  miasmax: 'garbodor',
  mimigal: 'spinarak',
  mimiqui: 'mimikyu-disguised',
  minotaupe: 'excadrill',
  miradar: 'watchog',
  momartik: 'froslass',
  monorpale: 'honedge',
  mushana: 'musharna',
  mygavolt: 'galvantula',
  nanmeouie: 'audino',
  neitram: 'beheeyem',
  nocturnoir: 'dusknoir',
  nodulithe: 'roggenrola',
  ohmassacre: 'eelektross',
  oniglali: 'glalie',
  ouvrifier: 'gurdurr',
  pyrax: 'volcarona',
  pyronille: 'larvesta',
  ratentif: 'patrat',
  regirock: 'regirock',
  reshiram: 'reshiram',
  rexillius: 'tyrantrum',
  rototaupe: 'drilbur',
  sarmurai: 'golisopod',
  scalpereur: 'kingambit',
  scalpion: 'pawniard',
  scalproie: 'bisharp',
  seleroc: 'lunatone',
  selutin: 'nacli',
  seviper: 'seviper',
  siderella: 'gothitelle',
  skelenox: 'duskull',
  solaroc: 'solrock',
  solochi: 'deino',
  stalgamin: 'snorunt',
  statitik: 'joltik',
  tenefix: 'sableye',
  teraclope: 'dusclops',
  tic: 'klink',
  tranchodon: 'haxorus',
  trioxhydre: 'hydreigon',
  tritonde: 'tympole',
  tutafeh: 'yamask',
  tutankafer: 'cofagrigus',
  ursaking: 'ursaluna',
  ursaring: 'ursaring',
  venipatte: 'venipede',
  vibraninf: 'vibrava',
  viskuse: 'frillish-male',
  voltorbe: 'voltorb',
  vostourno: 'vullaby',
  zebibron: 'blitzle',
  zekrom: 'zekrom',
};

const STAT_KEY = {
  'hp': 'hp',
  'attack': 'atk',
  'defense': 'def',
  'special-attack': 'spa',
  'special-defense': 'spd',
  'speed': 'spe',
};

const jsonCache = new Map();
async function fetchJson(url) {
  if (jsonCache.has(url)) return jsonCache.get(url);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'pokeborne-offline/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const data = await res.json();
      jsonCache.set(url, data);
      return data;
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 350 * attempt));
    }
  }
}

function parsePokemon(p) {
  const base = {};
  const evYield = {};
  for (const s of p.stats) {
    const k = STAT_KEY[s.stat.name];
    if (!k) continue;
    base[k] = s.base_stat;
    if (s.effort > 0) evYield[k] = s.effort;
  }
  return {
    dexId: p.id,
    slug: p.name,
    nameEn: p.name.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
    baseExp: p.base_experience || 60,
    base,
    evYield,
    types: p.types.map((t) => t.type.name),
  };
}

async function flattenEvoChain(chainNode, targetHeroSlug, out = []) {
  const speciesSlug = chainNode.species.name;
  const sp = await fetchJson(`${API}/pokemon-species/${speciesSlug}`);
  const pkmnSlug = sp.varieties.find((v) => v.is_default)?.pokemon?.name || speciesSlug;
  const pkmn = parsePokemon(await fetchJson(`${API}/pokemon/${pkmnSlug}`));
  const nameEn = sp.names.find((n) => n.language.name === 'en')?.name || pkmn.nameEn;
  const nameFr = sp.names.find((n) => n.language.name === 'fr')?.name || nameEn;

  const det = out.length > 0 ? out[out.length - 1]._nextDetail : null;
  const entry = {
    dexId: sp.id,
    slug: speciesSlug,
    nameEn,
    nameFr,
    minLevel: det?.min_level ?? null,
    trigger: det?.trigger?.name ?? null,
    item: det?.item?.name ?? null,
    minHappiness: det?.min_happiness ?? null,
    base: pkmn.base,
  };
  out.push(entry);

  if (chainNode.evolves_to?.length) {
    // Follow branch that leads to targetHeroSlug (important for branched evos like Scyther/Charcadet)
    let chosen = chainNode.evolves_to[0];
    for (const branch of chainNode.evolves_to) {
      const names = [];
      const walk = (node) => { names.push(node.species.name); (node.evolves_to || []).forEach(walk); };
      walk(branch);
      if (names.includes(targetHeroSlug)) { chosen = branch; break; }
    }
    entry._nextDetail = chosen.evolution_details?.[0] || null;
    await flattenEvoChain(chosen, targetHeroSlug, out);
    delete entry._nextDetail;
  }
  return out;
}

async function runPool(items, concurrency, fn) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

async function main() {
  console.log('[pokeapi] Fetching heroes & evolution chains...');
  const heroes = {};
  for (const [heroId, info] of Object.entries(HERO_MAP)) {
    const pk = parsePokemon(await fetchJson(`${API}/pokemon/${info.slug}`));
    const sp = await fetchJson(`${API}/pokemon-species/${pk.dexId}`);
    const evoData = await fetchJson(sp.evolution_chain.url);
    const evoChain = await flattenEvoChain(evoData.chain, info.slug, []);
    const nameEn = sp.names.find((n) => n.language.name === 'en')?.name || pk.nameEn;
    const nameFr = sp.names.find((n) => n.language.name === 'fr')?.name || nameEn;

    heroes[heroId] = {
      ...pk,
      nameEn,
      nameFr,
      startSlug: info.startSlug,
      evoChain,
    };
    console.log(`  hero ${heroId.padEnd(11)} -> #${String(pk.dexId).padStart(3,'0')} ${nameEn} | evo: ${evoChain.map(e => e.nameEn + (e.minLevel ? `(Lv${e.minLevel})` : '')).join(' → ')}`);
  }

  console.log(`\n[pokeapi] Fetching ${Object.keys(ENEMY_MAP).length} run enemies & bosses...`);
  const enemies = {};
  const entries = Object.entries(ENEMY_MAP);
  let ok = 0, fail = 0;
  await runPool(entries, 8, async ([kind, slug]) => {
    try {
      const pk = parsePokemon(await fetchJson(`${API}/pokemon/${slug}`));
      enemies[kind] = {
        dexId: pk.dexId,
        nameEn: pk.nameEn,
        baseExp: pk.baseExp,
        evYield: pk.evYield,
        base: pk.base,
      };
      ok++;
    } catch (err) {
      fail++;
      console.warn(`  MISS ${kind} (${slug}): ${err.message}`);
    }
  });
  console.log(`[pokeapi] Enemies done: ${ok} ok, ${fail} failed`);

  const out = {
    meta: {
      source: 'https://pokeapi.co/api/v2/',
      fetchedAt: new Date().toISOString(),
      heroCount: Object.keys(heroes).length,
      enemyCount: Object.keys(enemies).length,
    },
    heroes,
    enemies,
  };
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(out, null, 2), 'utf8');
  console.log(`[pokeapi] Wrote ${OUT_FILE} (${(fs.statSync(OUT_FILE).size / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error('[pokeapi] Fatal:', err);
  process.exit(1);
});
