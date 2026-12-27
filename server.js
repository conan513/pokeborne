'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const os = require('node:os');

const args = process.argv.slice(2);
const portArgIdx = args.indexOf('--port');
const PORT = Number(
  (portArgIdx !== -1 && args[portArgIdx + 1]) || process.env.PORT || 8080
);
const HOST = process.env.HOST || '0.0.0.0';
const PROXY_MISSING = args.includes('--proxy-missing');
const UPSTREAM_BASE =
  'https://01a28866bc6c7050bdf58b56ba67e839-production.patchusercontent.com/_patch/r/01a2b14e-8b1e-73af-81f3-ed425b6b4d4c/';

const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

// --- Persistence helpers ---
function loadJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}
function saveJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

const accountDb = loadJson(ACCOUNTS_FILE, { users: {}, tokens: {} });
const leaderboardDb = loadJson(LEADERBOARD_FILE, { rooms: {} });

function saveAccounts() {
  try {
    saveJson(ACCOUNTS_FILE, accountDb);
  } catch (err) {
    console.error('[account] save error:', err.message);
  }
}

function getCorsHeaders(req) {
  const origin = req.headers.origin || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function sendJson(req, res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...getCorsHeaders(req),
  });
  res.end(body);
}

function readBody(req, limit = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limit) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function authUser(req) {
  const h = req.headers.authorization || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  const token = m[1].trim();
  const userId = accountDb.tokens[token];
  if (!userId) return null;
  const user = accountDb.users[userId];
  return user ? { user, token } : null;
}

function publicAccount(u) {
  return {
    id: u.id,
    pseudo: u.pseudo,
    username: u.username || u.pseudo,
    email: u.email || null,
    avatar: u.avatar || null,
    google: false,
    patch: false,
    sauvegarde: { version: u.saveVersion || 0 },
  };
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored.includes(':')) return false;
  const [salt, expectedHex] = stored.split(':');
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

// --- Local Account API (replaces account.pokeborne.fun) ---
async function handleAccountApi(req, res, subPath) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, getCorsHeaders(req));
    res.end();
    return;
  }

  let body = {};
  if (req.method === 'POST' || req.method === 'PUT') {
    try {
      const raw = await readBody(req);
      if (raw) body = JSON.parse(raw);
    } catch {
      sendJson(req, res, 400, { erreur: 'json_invalide' });
      return;
    }
  }

  // Simple username + password registration (no email, no verification code)
  if (subPath === '/register' && req.method === 'POST') {
    const username = String(body.username || body.pseudo || '').trim();
    const password = String(body.password || '');
    if (username.length < 3 || username.length > 16) {
      sendJson(req, res, 400, { erreur: 'Felhasználónév: 3–16 karakter legyen.' });
      return;
    }
    if (password.length < 4) {
      sendJson(req, res, 400, { erreur: 'A jelszó legalább 4 karakter legyen.' });
      return;
    }
    const lower = username.toLowerCase();
    const exists = Object.values(accountDb.users).find(
      (u) => String(u.username || u.pseudo || '').toLowerCase() === lower
    );
    if (exists) {
      sendJson(req, res, 409, { erreur: 'Ez a felhasználónév már foglalt.' });
      return;
    }
    const id = 'local_' + crypto.randomBytes(6).toString('hex');
    const user = {
      id,
      username,
      pseudo: username,
      email: null,
      passwordHash: hashPassword(password),
      avatar: null,
      meta: null,
      saveVersion: 0,
      createdAt: Date.now(),
    };
    accountDb.users[id] = user;
    const jeton = crypto.randomBytes(24).toString('hex');
    accountDb.tokens[jeton] = user.id;
    saveAccounts();
    console.log(`[account] Registered "${username}" (${id})`);
    sendJson(req, res, 200, { jeton, compte: publicAccount(user), nouveau: false });
    return;
  }

  // Simple username + password login
  if (subPath === '/login' && req.method === 'POST') {
    const username = String(body.username || body.pseudo || '').trim();
    const password = String(body.password || '');
    if (!username || !password) {
      sendJson(req, res, 400, { erreur: 'Add meg a felhasználónevet és a jelszót.' });
      return;
    }
    const lower = username.toLowerCase();
    const user = Object.values(accountDb.users).find(
      (u) => String(u.username || u.pseudo || '').toLowerCase() === lower
    );
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      sendJson(req, res, 401, { erreur: 'Hibás felhasználónév vagy jelszó.' });
      return;
    }
    const jeton = crypto.randomBytes(24).toString('hex');
    accountDb.tokens[jeton] = user.id;
    saveAccounts();
    console.log(`[account] Login "${user.username}" (${user.id})`);
    sendJson(req, res, 200, { jeton, compte: publicAccount(user) });
    return;
  }

  if (subPath === '/code' && req.method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      sendJson(req, res, 400, { erreur: 'email_invalide' });
      return;
    }
    console.log(`[account] Offline login code for ${email}: 000000 (any 6 digits accepted)`);
    sendJson(req, res, 200, { ok: true, offline: true });
    return;
  }

  if (subPath === '/code/verifier' && req.method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      sendJson(req, res, 400, { erreur: 'email_invalide' });
      return;
    }
    let user = Object.values(accountDb.users).find((u) => u.email === email);
    if (!user) {
      const id = 'local_' + crypto.randomBytes(6).toString('hex');
      const fallbackName = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'Dresseur';
      user = {
        id,
        email,
        pseudo: String(body.joueur || fallbackName).slice(0, 16),
        avatar: null,
        meta: null,
        saveVersion: 0,
        createdAt: Date.now(),
      };
      accountDb.users[id] = user;
    }
    const jeton = crypto.randomBytes(24).toString('hex');
    accountDb.tokens[jeton] = user.id;
    saveAccounts();
    sendJson(req, res, 200, { jeton, compte: publicAccount(user) });
    return;
  }

  if (subPath === '/deconnexion' && req.method === 'POST') {
    const auth = authUser(req);
    if (auth) {
      delete accountDb.tokens[auth.token];
      saveAccounts();
    }
    sendJson(req, res, 200, { ok: true });
    return;
  }

  if (subPath === '/cadeau' && req.method === 'GET') {
    sendJson(req, res, 200, { cadeau: null, ok: true });
    return;
  }

  if ((subPath === '/expe/debut' || subPath === '/expe/fin') && req.method === 'POST') {
    sendJson(req, res, 200, { ok: true, id: 'local_' + Date.now() });
    return;
  }

  const auth = authUser(req);
  if (!auth) {
    sendJson(req, res, 401, { erreur: 'non_connecte' });
    return;
  }
  const { user, token } = auth;

  if (subPath === '/moi' && req.method === 'GET') {
    sendJson(req, res, 200, publicAccount(user));
    return;
  }

  if (subPath === '/moi' && req.method === 'DELETE') {
    delete accountDb.users[user.id];
    for (const [k, v] of Object.entries(accountDb.tokens)) {
      if (v === user.id || k === token) delete accountDb.tokens[k];
    }
    saveAccounts();
    sendJson(req, res, 200, { ok: true });
    return;
  }

  if (subPath === '/moi/pseudo' && req.method === 'PUT') {
    const pseudo = String(body.pseudo || '').trim().slice(0, 16);
    if (pseudo.length < 2) {
      sendJson(req, res, 400, { erreur: 'pseudo_invalide' });
      return;
    }
    user.pseudo = pseudo;
    saveAccounts();
    sendJson(req, res, 200, { pseudo: user.pseudo });
    return;
  }

  if (subPath === '/moi/avatar' && req.method === 'PUT') {
    user.avatar = body.avatar || null;
    saveAccounts();
    sendJson(req, res, 200, { ok: true });
    return;
  }

  if (subPath === '/moi/email' && req.method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email) {
      sendJson(req, res, 400, { erreur: 'email_invalide' });
      return;
    }
    user.email = email;
    saveAccounts();
    sendJson(req, res, 200, { ok: true, email });
    return;
  }

  if (subPath === '/moi/insigne' && req.method === 'POST') {
    sendJson(req, res, 200, { code: '' });
    return;
  }

  if (subPath === '/moi/sauvegarde' && req.method === 'GET') {
    sendJson(req, res, 200, {
      meta: user.meta,
      version: user.saveVersion || 0,
      monde: 'expe',
    });
    return;
  }

  if (subPath === '/moi/sauvegarde' && req.method === 'PUT') {
    const clientVersion = Number(body.version || 0);
    if (!body.force && user.saveVersion && clientVersion !== user.saveVersion) {
      sendJson(req, res, 409, { erreur: 'conflit', version: user.saveVersion });
      return;
    }
    user.meta = body.meta ?? null;
    user.saveVersion = (user.saveVersion || 0) + 1;
    saveAccounts();
    sendJson(req, res, 200, { version: user.saveVersion });
    return;
  }

  sendJson(req, res, 404, { erreur: 'introuvable' });
}

// --- Zero-dependency RFC 6455 WebSocket implementation ---
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function encodeWsFrame(opcode, payloadBuf) {
  const len = payloadBuf.length;
  let header;
  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payloadBuf]);
}

class WsClient {
  constructor(socket, roomCode, nom, jeton, proto) {
    this.socket = socket;
    this.roomCode = roomCode;
    this.nom = nom;
    this.jeton = jeton;
    this.proto = proto;
    this.id = 0;
    this.closed = false;
    this.buffer = Buffer.alloc(0);
    this.fragOpcode = 0;
    this.fragChunks = [];
  }

  sendJson(obj) {
    if (this.closed || this.socket.destroyed) return;
    const data = Buffer.from(JSON.stringify(obj), 'utf8');
    try {
      this.socket.write(encodeWsFrame(0x01, data));
    } catch {
      this.close();
    }
  }

  sendPong(payload) {
    if (this.closed || this.socket.destroyed) return;
    try {
      this.socket.write(encodeWsFrame(0x0a, payload || Buffer.alloc(0)));
    } catch {}
  }

  close(code = 1000, reason = '') {
    if (this.closed) return;
    this.closed = true;
    try {
      if (!this.socket.destroyed) {
        const r = Buffer.from(reason, 'utf8');
        const buf = Buffer.allocUnsafe(2 + r.length);
        buf.writeUInt16BE(code, 0);
        r.copy(buf, 2);
        this.socket.end(encodeWsFrame(0x08, buf));
      }
    } catch {
      try {
        this.socket.destroy();
      } catch {}
    }
  }
}

// --- Co-op & Gauntlet Rooms (replaces salon.pokeborne.fun & pokeborne-gauntlet worker) ---
const rooms = new Map(); // code -> { nextId, hote, proto, clients, expe, cleanupTimer }

const EXPE_VERSION = 'expe-2';
const EXPE_GRACE_MS = 45000; // keep room alive during page reload from lobby -> expedition

function createExpeState() {
  return {
    phase: 'salon', // 'salon' | 'vote' | 'sceau' | 'jeu' | 'fin'
    public: false,
    version: EXPE_VERSION,
    faille: 'desert',
    graine: 0,
    etage: 1,
    finVote: 0,
    finAuto: 0,
    joueurs: new Map(), // id -> { id, nom, hero, skin, v, langue, pret, co, etat, salle, jeton, fin, releves, tombe }
    votes: new Map(),   // id -> faille
    tient: new Set(),   // ids holding seal
    salles: new Map(),  // salle -> { s, auto, v, videe, boss }
    fin: null,
    autoTimer: null,
  };
}

function getOrCreateRoom(code) {
  let room = rooms.get(code);
  if (!room) {
    room = {
      nextId: 1,
      hote: 0,
      proto: '',
      clients: new Map(),
      expe: null,
      cleanupTimer: null,
    };
    rooms.set(code, room);
  }
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = null;
  }
  return room;
}

function maxClientsForRoom(code) {
  return code.startsWith('ARENE') ? 32 : 4;
}

function normalizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
}

function broadcast(room, msg, excludeId = 0) {
  for (const client of room.clients.values()) {
    if (client.id !== excludeId) client.sendJson(msg);
  }
}

function pubPlayer(j) {
  return {
    id: j.id,
    nom: j.nom,
    hero: j.hero || '',
    skin: j.skin || '',
    langue: j.langue || 'en',
    pret: !!j.pret,
    co: !!j.co,
    etat: j.etat || 'debout',
    salle: j.salle ?? null,
    fin: j.fin || 0,
    releves: j.releves || 0,
    tombe: j.tombe || 0,
  };
}

function connectedPlayers(room) {
  if (!room.expe) return [];
  return [...room.expe.joueurs.values()].filter((j) => j.co);
}

function ensureExpeHost(room) {
  const ex = room.expe;
  if (!ex) return;
  const cur = ex.joueurs.get(room.hote);
  if (cur && cur.co) return;
  const next = connectedPlayers(room).sort((a, b) => a.id - b.id)[0];
  room.hote = next ? next.id : 0;
}

function buildExpeSnapshot(room, now = Date.now()) {
  const ex = room.expe;
  return {
    t: 'xE',
    phase: ex.phase,
    hote: room.hote,
    public: !!ex.public,
    version: ex.version,
    faille: ex.faille || '',
    graine: ex.graine || 0,
    etage: ex.etage || 1,
    finVote: ex.finVote || 0,
    finAuto: ex.finAuto || 0,
    fin: ex.fin || null,
    votes: Object.fromEntries([...ex.votes.entries()]),
    joueurs: [...ex.joueurs.values()].map(pubPlayer),
    salles: [...ex.salles.values()],
    sv: now,
  };
}

function clearExpeAutoTimer(ex) {
  if (ex.autoTimer) {
    clearTimeout(ex.autoTimer);
    ex.autoTimer = null;
  }
}

function startExpeVote(room, code) {
  const ex = room.expe;
  if (!ex || ex.phase !== 'salon') return;
  const now = Date.now();
  clearExpeAutoTimer(ex);
  ex.finAuto = 0;
  ex.phase = 'vote';
  ex.finVote = now + 30000;
  ex.votes.clear();
  ex.tient.clear();
  console.log(`[expe:${code}] -> vote phase (players: ${connectedPlayers(room).length})`);
  broadcast(room, { t: 'xO', fin: ex.finVote, sv: now });
}

function startExpeSeal(room, code, faille = 'desert') {
  const ex = room.expe;
  if (!ex) return;
  const now = Date.now();
  ex.phase = 'sceau';
  ex.faille = faille || 'desert';
  ex.tient.clear();
  console.log(`[expe:${code}] -> seal phase (faille: ${ex.faille})`);
  broadcast(room, { t: 'xF', faille: ex.faille, sv: now });
}

function launchExpeGame(room, code) {
  const ex = room.expe;
  if (!ex) return;
  const now = Date.now();
  clearExpeAutoTimer(ex);
  ex.finAuto = 0;
  ex.phase = 'jeu';
  ex.graine = Math.floor(Math.random() * 1679615) + 1;
  ex.etage = 1;
  ex.salles.clear();
  ex.tient.clear();
  ex.fin = null;
  for (const j of ex.joueurs.values()) {
    j.salle = null;
    j.etat = 'debout';
    j.pret = false;
  }
  console.log(`[expe:${code}] -> GAME LAUNCH (seed=${ex.graine}, faille=${ex.faille})`);
  broadcast(room, {
    t: 'xG',
    graine: ex.graine,
    faille: ex.faille || 'desert',
    etage: ex.etage,
    joueurs: [...ex.joueurs.values()].map(pubPlayer),
    sv: now,
  });
}

function updateExpeAutoStart(room, code) {
  const ex = room.expe;
  if (!ex || ex.phase !== 'salon') return;
  const active = connectedPlayers(room);
  const readyCount = active.filter((j) => j.pret).length;
  const now = Date.now();

  if (active.length >= 2 && readyCount === active.length) {
    startExpeVote(room, code);
    return;
  }
  if (active.length >= 2 && readyCount >= 1) {
    if (!ex.finAuto) {
      ex.finAuto = now + 15000;
      broadcast(room, { t: 'xauto', fin: ex.finAuto, sv: now });
      clearExpeAutoTimer(ex);
      ex.autoTimer = setTimeout(() => {
        ex.autoTimer = null;
        if (ex.phase === 'salon' && connectedPlayers(room).length >= 2) {
          startExpeVote(room, code);
        }
      }, 15000);
    }
  } else if (ex.finAuto) {
    ex.finAuto = 0;
    clearExpeAutoTimer(ex);
    broadcast(room, { t: 'xauto', fin: 0, sv: now });
  }
}

function handleExpeMessage(room, code, client, msg, now) {
  const ex = room.expe;
  if (!ex) return false;

  // Acknowledge reliable messages (with sequence number n)
  if (typeof msg.n === 'number') {
    client.sendJson({ t: 'xok', n: msg.n, sv: now });
  }

  const j = ex.joueurs.get(client.id);
  if (!j) return true;

  switch (msg.t) {
    case 'xH': {
      if (msg.hero) j.hero = String(msg.hero).slice(0, 32);
      if (typeof msg.skin === 'string') j.skin = msg.skin.slice(0, 32);
      if (msg.langue) j.langue = String(msg.langue).slice(0, 8);
      if (msg.v) j.v = String(msg.v).slice(0, 16);
      j.co = true;
      ensureExpeHost(room);
      broadcast(room, { t: 'xJ', j: pubPlayer(j), hote: room.hote, sv: now });
      client.sendJson(buildExpeSnapshot(room, now));
      return true;
    }
    case 'xpub': {
      if (client.id === room.hote) {
        ex.public = !!msg.ok;
        console.log(`[expe:${code}] public=${ex.public}`);
        broadcast(room, { t: 'xpub', ok: ex.public, sv: now });
      }
      return true;
    }
    case 'xY': {
      j.pret = !!msg.ok;
      broadcast(room, { t: 'xJ', j: pubPlayer(j), hote: room.hote, sv: now });
      updateExpeAutoStart(room, code);
      return true;
    }
    case 'xL': {
      if (ex.phase === 'salon' && client.id === room.hote) {
        startExpeVote(room, code);
      }
      return true;
    }
    case 'xV': {
      const faille = String(msg.faille || 'desert');
      ex.votes.set(client.id, faille);
      broadcast(room, { t: 'xv', id: client.id, faille, sv: now });
      const active = connectedPlayers(room);
      if (ex.phase === 'vote' && active.length > 0 && active.every((p) => ex.votes.has(p.id))) {
        startExpeSeal(room, code, faille);
      }
      return true;
    }
    case 'xS': {
      if (msg.ok) ex.tient.add(client.id);
      else ex.tient.delete(client.id);
      broadcast(room, { t: 'xs', tient: [...ex.tient], sv: now });
      const active = connectedPlayers(room);
      if (ex.phase === 'sceau' && active.length > 0 && active.every((p) => ex.tient.has(p.id))) {
        launchExpeGame(room, code);
      }
      return true;
    }
    case 'xRe': {
      clearExpeAutoTimer(ex);
      ex.phase = 'salon';
      ex.finAuto = 0;
      ex.finVote = 0;
      ex.votes.clear();
      ex.tient.clear();
      ex.salles.clear();
      ex.fin = null;
      for (const p of ex.joueurs.values()) {
        p.pret = false;
        p.etat = 'debout';
        p.salle = null;
      }
      broadcast(room, buildExpeSnapshot(room, now));
      return true;
    }
    case 'xP': {
      const salle = String(msg.salle ?? '');
      j.salle = salle;
      let st = ex.salles.get(salle);
      if (!st) {
        st = { s: salle, auto: j.id, v: 1, videe: false, boss: false };
        ex.salles.set(salle, st);
      } else {
        const autoP = ex.joueurs.get(st.auto);
        if (!autoP || !autoP.co || autoP.salle !== salle) {
          st.auto = j.id;
          st.v = (st.v || 0) + 1;
        }
      }
      broadcast(room, {
        t: 'xA',
        salle,
        auto: st.auto,
        v: st.v,
        videe: st.videe,
        boss: st.boss,
        arrive: j.id,
        sv: now,
      });
      broadcast(room, { t: 'xM', id: j.id, salle, sv: now }, client.id);
      return true;
    }
    case 'xc': {
      const salle = String(msg.salle ?? '');
      let st = ex.salles.get(salle);
      if (!st) {
        st = { s: salle, auto: j.id, v: 1, videe: false, boss: false };
        ex.salles.set(salle, st);
      }
      if (msg.quoi === 'videe') st.videe = true;
      else st.boss = true;
      broadcast(room, { t: 'xC', salle, quoi: msg.quoi, sv: now });
      return true;
    }
    case 'xk': {
      j.etat = 'terre';
      j.fin = now + 30000;
      broadcast(room, { t: 'xK', id: client.id, fin: j.fin, sv: now });
      const active = connectedPlayers(room);
      if (active.length > 0 && active.every((p) => p.etat === 'terre')) {
        ex.phase = 'fin';
        ex.fin = { cause: 'ko' };
        broadcast(room, { t: 'xZ', cause: 'ko', sv: now });
      }
      return true;
    }
    case 'xr': {
      if (msg.fin && msg.cible) {
        const target = ex.joueurs.get(Number(msg.cible));
        if (target) {
          target.etat = 'debout';
          target.releves = (target.releves || 0) + 1;
          broadcast(room, { t: 'xU', id: target.id, sv: now });
        }
      }
      const out = { ...msg, de: client.id, sv: now };
      if (msg.pour) {
        const target = room.clients.get(Number(msg.pour));
        if (target) target.sendJson(out);
      } else {
        broadcast(room, out, client.id);
      }
      return true;
    }
    default:
      return false; // let normal relay forward xa, xb, xd, xf, xg, xm, xp, xt, xB, etc.
  }
}

function attachWsClient(req, socket, head) {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const match = url.pathname.match(/^\/salon\/([^/?#]+)$/);
  if (!match) {
    socket.end('HTTP/1.1 404 Not Found\r\n\r\n');
    return;
  }

  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    return;
  }

  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  socket.setNoDelay(true);

  const code = normalizeRoomCode(decodeURIComponent(match[1]));
  const nom = String(url.searchParams.get('nom') || 'Dresseur').slice(0, 16);
  const jeton = String(url.searchParams.get('jeton') || '').slice(0, 64);
  const rawProto = url.searchParams.get('proto') || '0';
  const isExpe = rawProto === 'expe';
  const proto = isExpe ? 'expe' : (Number(rawProto) | 0);

  const room = getOrCreateRoom(code);
  if (isExpe && !room.expe) {
    room.expe = createExpeState();
    room.proto = 'expe';
  }

  // If the same session token reconnects, close the stale socket cleanly first
  let restoredPlayer = null;
  if (jeton) {
    for (const existing of room.clients.values()) {
      if (existing.jeton === jeton) {
        removeClient(room, code, existing, true);
        existing.close(4002, 'replaced');
      }
    }
    if (isExpe && room.expe) {
      for (const p of room.expe.joueurs.values()) {
        if (p.jeton === jeton) {
          restoredPlayer = p;
          break;
        }
      }
    }
  }

  const limit = maxClientsForRoom(code);
  if (!restoredPlayer && room.clients.size >= limit) {
    const temp = new WsClient(socket, code, nom, jeton, proto);
    temp.sendJson({ t: 'plein', sv: Date.now() });
    temp.close(4002, 'plein');
    return;
  }

  const client = new WsClient(socket, code, nom, jeton, proto);
  client.id = restoredPlayer ? restoredPlayer.id : room.nextId++;
  room.clients.set(client.id, client);
  if (!room.hote || !room.clients.has(room.hote)) {
    room.hote = client.id;
  }

  const now = Date.now();
  let expePlayer = null;
  if (isExpe && room.expe) {
    if (restoredPlayer) {
      expePlayer = restoredPlayer;
      expePlayer.co = true;
      expePlayer.nom = nom;
    } else {
      expePlayer = {
        id: client.id,
        nom,
        hero: '',
        skin: '',
        langue: 'en',
        pret: false,
        co: true,
        etat: 'debout',
        salle: null,
        jeton,
        fin: 0,
        releves: 0,
        tombe: 0,
      };
      room.expe.joueurs.set(client.id, expePlayer);
    }
    ensureExpeHost(room);
  }

  const pairs = [];
  for (const other of room.clients.values()) {
    if (other.id !== client.id) {
      pairs.push({ id: other.id, nom: other.nom });
    }
  }

  console.log(
    `[salon:${code}${isExpe ? '/expe' : ''}] + #${client.id} "${client.nom}"` +
      (restoredPlayer ? ' (reconnected)' : '') +
      ` (players: ${room.clients.size}, hote: #${room.hote})`
  );

  client.sendJson({
    t: 'bienvenue',
    id: client.id,
    hote: room.hote,
    pairs,
    proto,
    sv: now,
  });

  if (isExpe && room.expe) {
    client.sendJson(buildExpeSnapshot(room, now));
    broadcast(room, { t: 'xJ', j: pubPlayer(expePlayer), hote: room.hote, sv: now }, client.id);
    updateExpeAutoStart(room, code);
  }

  broadcast(
    room,
    { t: 'arrive', id: client.id, nom: client.nom, hote: room.hote, sv: now },
    client.id
  );

  const onMessage = (text) => {
    let msg;
    try {
      msg = JSON.parse(text);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;
    const tNow = Date.now();
    if (msg.t === 'ping') {
      client.sendJson({ t: 'pong', sv: tNow });
      return;
    }
    if (isExpe && room.expe && handleExpeMessage(room, code, client, msg, tNow)) {
      return;
    }
    const out = { ...msg, de: client.id, sv: tNow };
    if (msg.pour) {
      const target = room.clients.get(Number(msg.pour));
      if (target) target.sendJson(out);
    } else {
      broadcast(room, out, client.id);
    }
  };

  const processBuffer = () => {
    while (client.buffer.length >= 2) {
      const b0 = client.buffer[0];
      const b1 = client.buffer[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (client.buffer.length < 4) return;
        payloadLen = client.buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (client.buffer.length < 10) return;
        const big = client.buffer.readBigUInt64BE(2);
        if (big > 8n * 1024n * 1024n) {
          client.close(1009, 'frame too large');
          return;
        }
        payloadLen = Number(big);
        offset = 10;
      }

      const maskLen = masked ? 4 : 0;
      if (client.buffer.length < offset + maskLen + payloadLen) return;

      const maskKey = masked ? client.buffer.subarray(offset, offset + 4) : null;
      offset += maskLen;
      const payload = Buffer.from(client.buffer.subarray(offset, offset + payloadLen));
      client.buffer = client.buffer.subarray(offset + payloadLen);

      if (maskKey) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i & 3];
        }
      }

      if (opcode === 0x08) {
        cleanup();
        client.close(1000);
        return;
      }
      if (opcode === 0x09) {
        client.sendPong(payload);
        continue;
      }
      if (opcode === 0x0a) {
        continue;
      }
      if (opcode === 0x00) {
        client.fragChunks.push(payload);
        if (fin) {
          const full = Buffer.concat(client.fragChunks);
          client.fragChunks = [];
          if (client.fragOpcode === 0x01) onMessage(full.toString('utf8'));
          client.fragOpcode = 0;
        }
      } else if (opcode === 0x01) {
        if (fin) {
          onMessage(payload.toString('utf8'));
        } else {
          client.fragOpcode = opcode;
          client.fragChunks = [payload];
        }
      }
    }
  };

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    client.closed = true;
    removeClient(room, code, client);
  };

  if (head && head.length > 0) {
    client.buffer = Buffer.concat([client.buffer, head]);
    processBuffer();
  }

  socket.on('data', (chunk) => {
    client.buffer = Buffer.concat([client.buffer, chunk]);
    processBuffer();
  });
  socket.on('close', cleanup);
  socket.on('end', cleanup);
  socket.on('error', cleanup);
}

function removeClient(room, code, client, replacing = false) {
  if (!room.clients.has(client.id)) return;
  room.clients.delete(client.id);
  const now = Date.now();
  const oldHote = room.hote;

  if (room.expe) {
    const j = room.expe.joueurs.get(client.id);
    if (j) {
      if (replacing) {
        j.co = false;
      } else if (room.expe.phase === 'salon') {
        room.expe.joueurs.delete(client.id);
        room.expe.votes.delete(client.id);
        room.expe.tient.delete(client.id);
      } else {
        j.co = false;
      }
    }
    ensureExpeHost(room);
    if (!replacing) {
      broadcast(room, { t: 'xQ', id: client.id, hote: room.hote, sv: now });
      updateExpeAutoStart(room, code);
    }
  } else if (room.hote === client.id) {
    const next = room.clients.keys().next();
    room.hote = next.done ? 0 : next.value;
  }

  console.log(
    `[salon:${code}] - #${client.id} "${client.nom}" (players: ${room.clients.size}` +
      (oldHote !== room.hote && room.hote ? `, new hote: #${room.hote}` : '') +
      ')'
  );
  if (!replacing) {
    broadcast(room, {
      t: 'part',
      id: client.id,
      hote: room.hote,
      sv: now,
    });
  }

  if (room.clients.size === 0) {
    if (room.expe && room.expe.phase !== 'salon') {
      // Keep room state alive briefly so page reloads (lobby -> expedition) reconnect cleanly
      if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
      room.cleanupTimer = setTimeout(() => {
        if (room.clients.size === 0) {
          clearExpeAutoTimer(room.expe);
          rooms.delete(code);
        }
      }, EXPE_GRACE_MS);
    } else {
      if (room.expe) clearExpeAutoTimer(room.expe);
      rooms.delete(code);
    }
  }
}

// --- Static file serving with Range support ---
function serveFile(req, res, filePath) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME[ext] || 'application/octet-stream';
    const isCode = ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.css' || ext === '.json';
    const headers = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'Cache-Control': isCode ? 'no-store' : 'public, max-age=3600',
    };

    const range = req.headers.range;
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (m) {
        let start = m[1] ? Number(m[1]) : 0;
        let end = m[2] ? Number(m[2]) : stat.size - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
          res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
          res.end();
          return;
        }
        end = Math.min(end, stat.size - 1);
        res.writeHead(206, {
          ...headers,
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Content-Length': end - start + 1,
        });
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }

    res.writeHead(200, { ...headers, 'Content-Length': stat.size });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
}

async function tryProxyAndCache(relPath, targetFile, req, res) {
  try {
    const upstreamUrl = UPSTREAM_BASE + relPath.replace(/^\/+/, '');
    const r = await fetch(upstreamUrl);
    if (!r.ok) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    fs.mkdirSync(path.dirname(targetFile), { recursive: true });
    fs.writeFileSync(targetFile, buf);
    console.log(`[cache+] ${relPath} (${buf.length} bytes)`);
    serveFile(req, res, targetFile);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}

// --- HTTP Server ---
const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Telemetry stub (zero console errors offline)
  if (pathname === '/telemetry' || pathname.startsWith('/telemetry/')) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, getCorsHeaders(req));
      res.end();
      return;
    }
    res.writeHead(204, getCorsHeaders(req));
    res.end();
    return;
  }

  // Account & cloud save API
  if (pathname === '/account' || pathname.startsWith('/account/')) {
    const subPath = pathname.slice('/account'.length) || '/';
    handleAccountApi(req, res, subPath).catch((err) => {
      console.error('[account] error:', err);
      sendJson(req, res, 500, { erreur: 'serveur' });
    });
    return;
  }

  // Gauntlet / Champions arena state & leaderboard endpoints
  const etatMatch = pathname.match(/^\/salon\/([^/]+)\/etat$/);
  if (etatMatch) {
    const code = normalizeRoomCode(etatMatch[1]);
    const room = rooms.get(code);
    sendJson(req, res, 200, {
      n: room ? room.clients.size : 0,
      colo: 'LOCAL',
    });
    return;
  }

  const classMatch = pathname.match(/^\/salon\/([^/]+)\/classement$/);
  if (classMatch) {
    const code = normalizeRoomCode(classMatch[1]);
    const top = leaderboardDb.rooms[code] || [];
    sendJson(req, res, 200, { top });
    return;
  }

  // Co-op room discovery endpoints (used by coopNet-LnkqJZHc.js & coopExpe-CuDpbhec.js)
  if (pathname === '/salons') {
    const salons = [];
    for (const [code, room] of rooms.entries()) {
      if (code.startsWith('ARENE') || !room.expe) continue;
      if (!room.expe.public || room.expe.phase !== 'salon') continue;
      const active = connectedPlayers(room).sort((a, b) => a.id - b.id);
      if (active.length === 0 || active.length >= 4) continue;
      const host = room.expe.joueurs.get(room.hote) || active[0];
      salons.push({
        code,
        n: active.length,
        max: 4,
        hote: host ? host.nom : '',
        langue: host ? host.langue || 'en' : 'en',
        heros: active.map((p) => p.hero || ''),
      });
    }
    sendJson(req, res, 200, { salons });
    return;
  }

  const existeMatch = pathname.match(/^\/existe\/([^/]+)$/);
  if (existeMatch) {
    const code = normalizeRoomCode(decodeURIComponent(existeMatch[1]));
    const room = rooms.get(code);
    sendJson(req, res, 200, { existe: !!room, n: room ? room.clients.size : 0 });
    return;
  }

  // Helper endpoint to inspect active rooms
  if (pathname === '/api/rooms') {
    const list = [];
    for (const [code, room] of rooms.entries()) {
      list.push({
        code,
        players: [...room.clients.values()].map((c) => ({ id: c.id, nom: c.nom })),
        hote: room.hote,
      });
    }
    sendJson(req, res, 200, { rooms: list });
    return;
  }

  // Ignore missing patch.gg wrapper prefix if requested directly
  if (pathname.startsWith('/_patch/')) {
    const stripped = pathname.replace(/^\/_patch\/r\/[^/]+/, '') || '/';
    pathname = stripped;
  }

  // Static files
  let rel = pathname;
  if (rel.endsWith('/')) rel += 'index.html';
  const safePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!safePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(safePath, (err, stat) => {
    if (!err && stat.isDirectory()) {
      serveFile(req, res, path.join(safePath, 'index.html'));
      return;
    }
    if (!err && stat.isFile()) {
      serveFile(req, res, safePath);
      return;
    }
    if (PROXY_MISSING) {
      tryProxyAndCache(rel, safePath, req, res);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
  });
});

server.on('upgrade', (req, socket, head) => {
  attachWsClient(req, socket, head);
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('==============================================');
  console.log('  Pokeborne Offline & Co-op Server running');
  console.log('==============================================');
  console.log(`  Local:   http://localhost:${PORT}`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log(`  LAN:     http://${net.address}:${PORT}`);
      }
    }
  }
  console.log(`  WS Co-op: ws://localhost:${PORT}/salon/<CODE>`);
  if (PROXY_MISSING) {
    console.log('  Mode:    --proxy-missing enabled (auto-caches missing assets)');
  } else {
    console.log('  Mode:    100% offline');
  }
  console.log('==============================================');
  console.log('');
});
