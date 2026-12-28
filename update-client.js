#!/usr/bin/env node
'use strict';

/**
 * Pokeborne Upstream Client Updater
 *
 * Fetches the latest client release from patch.gg into public/ while keeping
 * mod/ and data/ completely untouched (all mods are applied in-memory by server.js).
 *
 * Usage:
 *   node update-client.js              # Update if a newer version is available
 *   node update-client.js --check      # Check local vs remote version only
 *   node update-client.js --force      # Re-download code & missing assets even if same version
 *   node update-client.js --dry-run    # Show what would be updated without writing files
 *   node update-client.js --clean      # Remove stale old hashed .js/.css bundles after update
 *   node update-client.js --url <URL>  # Override upstream base URL
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const PATCH_PLAY_URL = 'https://patch.gg/play/dfazage/pokeborne';
const FALLBACK_ORIGIN =
  'https://01a28866bc6c7050bdf58b56ba67e839-production.patchusercontent.com/';
const CONCURRENCY = 8;

const args = process.argv.slice(2);
const CHECK_ONLY = args.includes('--check');
const FORCE = args.includes('--force');
const DRY_RUN = args.includes('--dry-run');
const CLEAN_OLD = args.includes('--clean');
const urlIdx = args.indexOf('--url');
const URL_OVERRIDE = urlIdx !== -1 ? args[urlIdx + 1] : null;

function ensureTrailingSlash(u) {
  return u.endsWith('/') ? u : u + '/';
}

async function fetchWithRetry(url, retries = 3) {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'pokeborne-updater/1.0' },
      });
      return res;
    } catch (err) {
      if (i === retries) throw err;
      await new Promise((r) => setTimeout(r, 350 * i));
    }
  }
}

async function resolveUpstreamBase() {
  if (URL_OVERRIDE) return ensureTrailingSlash(URL_OVERRIDE);
  try {
    const res = await fetchWithRetry(PATCH_PLAY_URL, 2);
    if (res.ok) {
      const html = await res.text();
      const relMatch = html.match(
        /https:\/\/[a-z0-9-]+-production\.patchusercontent\.com\/_patch\/r\/[0-9a-f-]+\//i
      );
      if (relMatch) return ensureTrailingSlash(relMatch[0]);
      const hostMatch = html.match(
        /https:\/\/[a-z0-9-]+-production\.patchusercontent\.com\//i
      );
      if (hostMatch) return ensureTrailingSlash(hostMatch[0]);
    }
  } catch (err) {
    console.warn(`[update] patch.gg discovery failed (${err.message}), using fallback origin.`);
  }
  return FALLBACK_ORIGIN;
}

function readLocalVersion() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'version.json'), 'utf8'));
    return j.v || null;
  } catch {
    return null;
  }
}

// Minimal offline patches for index.html (strip external wrapper, base href, Google Fonts)
function sanitizeIndexHtml(html) {
  return html
    .replace(/<base\s+href=["'][^"']*["']\s*\/?>/gi, '')
    .replace(/<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>/gi, '')
    .replace(/<script[^>]+(?:patch\.gg|patchusercontent|_patch)[^>]*>[\s\S]*?<\/script>/gi, '');
}

// Redirect upstream backend endpoints to our local server.js
function rewriteBackendUrls(code) {
  let out = code;
  // WebSocket salon / co-op hosts
  out = out.replace(
    /([`'"])wss:\/\/[a-z0-9.-]*pokeborne\.fun\b\1/gi,
    "((location.protocol===`https:`?`wss://`:`ws://`)+location.host)"
  );
  // Account API
  out = out.replace(
    /([`'"])https:\/\/account\.pokeborne\.fun\b\1/gi,
    '(location.origin+`/account`)'
  );
  // Telemetry API
  out = out.replace(
    /([`'"])https:\/\/(?:telemetry|logs|rec)\.pokeborne\.fun\b(?:\/[a-z0-9_-]*)?\1/gi,
    '(location.origin+`/telemetry`)'
  );
  // Any other pokeborne.fun HTTP origin (salon list / coop REST / duel / etc.)
  out = out.replace(
    /([`'"])https:\/\/(?:coop|salons?|api|play|dev)\.pokeborne\.fun\b\1/gi,
    'location.origin'
  );
  return out;
}

// Discover relative JS/CSS/JSON/asset references inside HTML, JS, and CSS
function extractRefs(content, fromRel) {
  const refs = new Set();
  const baseDir = path.posix.dirname('/' + fromRel.replace(/\\/g, '/'));

  const addRef = (raw) => {
    if (!raw || /^(?:https?:|data:|blob:|mailto:|#|\$)/i.test(raw)) return;
    let clean = raw.split('?')[0].split('#')[0].trim();
    if (!clean || clean.includes('${') || clean.includes('`') || clean.length > 180) return;
    if (!/\.(?:js|mjs|css|json|glb|gltf|bin|wasm|png|webp|jpe?g|gif|svg|ico|woff2?|ttf|otf|m4a|mp3|ogg|wav|mp4|webm)$/i.test(clean)) {
      return;
    }
    let resolved;
    if (clean.startsWith('/')) resolved = clean.slice(1);
    else if (clean.startsWith('assets/') || clean.startsWith('fonts/') || clean.startsWith('icons/') || clean.startsWith('expedition/')) {
      resolved = clean;
    } else {
      resolved = path.posix.normalize(path.posix.join(baseDir, clean)).replace(/^\/+/, '');
    }
    if (!resolved || resolved.startsWith('..')) return;
    refs.add(resolved);
  };

  // Quoted relative paths & Vite imports/mapDeps
  const rx = /[`"']((?:\.\/|\.\.\/|assets\/|fonts\/|icons\/|expedition\/)[^`"'\n]{1,160})[`"']/g;
  let m;
  while ((m = rx.exec(content)) !== null) {
    addRef(m[1]);
  }
  return refs;
}

function writePublicFile(rel, buf) {
  const dest = path.join(PUBLIC_DIR, rel);
  if (DRY_RUN) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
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

function verifyModCompatibility() {
  const patchesFile = path.join(ROOT, 'mod', 'patches.js');
  if (!fs.existsSync(patchesFile)) return;
  const { PATCHES, applyPatches } = require(patchesFile);
  const assetsDir = path.join(PUBLIC_DIR, 'assets');
  const files = [
    'index.html',
    ...(fs.existsSync(assetsDir)
      ? fs.readdirSync(assetsDir).filter((f) => f.endsWith('.js')).map((f) => 'assets/' + f)
      : []),
  ];

  const matched = new Set();
  const warnings = [];
  let appliedOps = 0;

  for (const rel of files) {
    const full = path.join(PUBLIC_DIR, rel);
    if (!fs.existsSync(full)) continue;
    const orig = fs.readFileSync(full, 'utf8');
    const res = applyPatches(rel, orig);
    if (res.applied > 0) {
      appliedOps += res.applied;
      for (const p of PATCHES) if (p.match.test(rel)) matched.add(p.name);
    }
    if (res.missed.length > 0) {
      warnings.push(`${rel}: ${res.missed.join('; ')}`);
    }
  }

  console.log(`\n[mod-check] Rules matched: ${matched.size}/${PATCHES.length} (${appliedOps} ops)`);
  const unmatched = PATCHES.filter((p) => !matched.has(p.name)).map((p) => p.name);
  if (unmatched.length) {
    console.warn(`[mod-check] Unmatched rules (check mod/patches.js): ${unmatched.join(', ')}`);
  }
  if (warnings.length) {
    console.warn('[mod-check] Anchor warnings:');
    for (const w of warnings) console.warn('  - ' + w);
  }
  if (!unmatched.length && !warnings.length) {
    console.log('[mod-check] All mods compatible with this client version!');
  }
}

async function main() {
  const baseUrl = await resolveUpstreamBase();
  console.log(`[update] Upstream: ${baseUrl}`);

  const localVer = readLocalVersion();
  let remoteVer = null;
  let remoteVerRaw = null;
  try {
    const vr = await fetchWithRetry(baseUrl + 'version.json', 2);
    if (vr.ok) {
      remoteVerRaw = await vr.text();
      remoteVer = JSON.parse(remoteVerRaw).v || null;
    }
  } catch {}

  console.log(`[update] Local version:  ${localVer || '(unknown)'}`);
  console.log(`[update] Remote version: ${remoteVer || '(unknown)'}`);

  if (CHECK_ONLY) {
    if (localVer && remoteVer && localVer === remoteVer) {
      console.log('[update] Up to date.');
    } else if (remoteVer) {
      console.log('[update] Update available! Run: node update-client.js');
    }
    return;
  }

  if (!FORCE && localVer && remoteVer && localVer === remoteVer) {
    console.log('[update] Already on the latest version. (Use --force to re-sync code & missing assets.)');
    return;
  }

  const queue = [];
  const queued = new Set();
  const downloadedCode = new Set();
  let updatedCount = 0;
  let newAssets = 0;
  let missingCount = 0;

  const enqueue = (rel) => {
    const norm = rel.replace(/\\/g, '/').replace(/^\/+/, '');
    if (queued.has(norm)) return;
    // Never overwrite mod overlay scripts or custom assets
    if (['soulslike-mod.js', 'bulbizarre-engine.js', 'rpg-system.js'].includes(norm)) return;
    queued.add(norm);
    queue.push(norm);
  };

  // Seed core entry files
  const coreFiles = ['index.html', 'manifest.webmanifest', 'precharge-expedition.json', 'sw.js'];
  for (const f of coreFiles) enqueue(f);
  if (remoteVerRaw) {
    writePublicFile('version.json', Buffer.from(remoteVerRaw, 'utf8'));
  }

  // First process code/manifest files via BFS so all new hashed bundles are discovered
  while (queue.length > 0) {
    const batch = queue.splice(0, queue.length);
    await runPool(batch, CONCURRENCY, async (rel) => {
      const ext = path.posix.extname(rel).toLowerCase();
      const isCode = ['.html', '.js', '.mjs', '.css', '.json', '.webmanifest'].includes(ext);
      const localPath = path.join(PUBLIC_DIR, rel);
      const exists = fs.existsSync(localPath);

      // Skip already-cached binary assets (huge speedup; use --proxy-missing or delete to re-fetch)
      if (!isCode && exists) return;

      // Never overwrite our optimized cache-first sw.js with upstream network-first sw.js
      if (rel === 'sw.js' && exists) return;

      try {
        const res = await fetchWithRetry(baseUrl + rel, 3);
        if (!res.ok) {
          missingCount++;
          return;
        }
        let buf = Buffer.from(await res.arrayBuffer());

        if (rel === 'index.html') {
          const text = sanitizeIndexHtml(buf.toString('utf8'));
          for (const ref of extractRefs(text, rel)) enqueue(ref);
          buf = Buffer.from(text, 'utf8');
        } else if (rel === 'precharge-expedition.json') {
          try {
            const list = JSON.parse(buf.toString('utf8'));
            if (Array.isArray(list)) list.forEach((p) => typeof p === 'string' && enqueue(p));
          } catch {}
        } else if (ext === '.js' || ext === '.mjs' || ext === '.css') {
          let text = buf.toString('utf8');
          for (const ref of extractRefs(text, rel)) enqueue(ref);
          if (ext === '.js' || ext === '.mjs') {
            text = rewriteBackendUrls(text);
          }
          buf = Buffer.from(text, 'utf8');
          downloadedCode.add(rel);
        }

        // Write if new or changed
        if (!exists || !fs.readFileSync(localPath).equals(buf)) {
          writePublicFile(rel, buf);
          if (isCode) {
            updatedCount++;
            console.log(`  [code]  ${rel} (${(buf.length / 1024).toFixed(1)} KB)`);
          } else {
            newAssets++;
          }
        }
      } catch (err) {
        missingCount++;
        console.warn(`  [fail]  ${rel}: ${err.message}`);
      }
    });
  }

  // Optional: remove stale hashed .js/.css bundles in public/assets/
  let cleaned = 0;
  if (CLEAN_OLD && !DRY_RUN && downloadedCode.size > 0) {
    const assetsDir = path.join(PUBLIC_DIR, 'assets');
    if (fs.existsSync(assetsDir)) {
      for (const fn of fs.readdirSync(assetsDir)) {
        if (!/\.(js|css)$/.test(fn)) continue;
        const rel = 'assets/' + fn;
        if (!queued.has(rel)) {
          fs.unlinkSync(path.join(assetsDir, fn));
          cleaned++;
        }
      }
    }
  }

  console.log('');
  console.log(`[update] Done${DRY_RUN ? ' (dry-run)' : ''}!`);
  console.log(`  Code updated:   ${updatedCount}`);
  console.log(`  New assets:     ${newAssets}`);
  console.log(`  Not found/skip: ${missingCount}`);
  if (CLEAN_OLD) console.log(`  Stale cleaned:  ${cleaned}`);

  if (!DRY_RUN) {
    verifyModCompatibility();
    console.log('\n[update] Remember to restart server.js if it is running, then Ctrl+F5 in browser.');
  }
}

main().catch((err) => {
  console.error('[update] Fatal:', err);
  process.exit(1);
});
