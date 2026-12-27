// Pont entre le sélecteur de failles (cette page, dans un cadre par-dessus le jeu) et le jeu (accueil/expeFailles.ts).
// Le jeu passe dans l'adresse : héros, pépites, pseudo, niveau, avatar. La page lui répond par postMessage :
//   { failles: 'retour' }  : retour au choix du héros (bouton ‹, « Changer », Échap, B) ;
//   { failles: 'partir', monde } : le sceau est brisé, la Ball a plongé : le jeu enchaîne sur son écran de chargement.
(() => {
  // Sur patch.gg, la page est chargée en srcdoc (le site refuse qu'un jeu s'encadre lui-même) : l'adresse est about:srcdoc,
  // les paramètres arrivent par window.__faillesQs et location.origin vaut « null » (window.origin garde la vraie origine).
  const ORIG = window.origin && window.origin !== 'null' ? window.origin : location.origin;
  const q = new URLSearchParams(location.search || window.__faillesQs || ''), $ = (s) => document.querySelector(s);
  const dire = (failles, extra) => { try { parent.postMessage(Object.assign({ failles }, extra || {}), ORIG); } catch (e) { /* hors cadre */ } };
  const txt = (s, v) => { const e = $(s); if (e && v != null) e.textContent = v; };
  txt('#pepN', q.get('pep') || '0'); txt('#pepT', q.get('pepT')); txt('#pseudo', q.get('nom') || ''); txt('#niv', q.get('niv') || '');
  const av = $('#avatar'); if (av) { if (q.get('av')) av.src = '/assets/profil/' + q.get('av') + '.webp'; else av.remove(); }
  const hero = q.get('hero') || 'malvalame', hi = $('#herosImg'); if (hi) hi.src = '/assets/portraits/' + hero + '.webp';
  txt('#herosNom', q.get('heroNom') || hero); txt('#herosT', q.get('herosT')); txt('#changer', q.get('changerT'));
  let parti = false;
  const retour = (e) => { if (e) e.preventDefault(); if (!parti) dire('retour'); };
  $('#entete .bt')?.addEventListener('click', retour); $('#changer')?.addEventListener('click', retour);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Backspace') retour(e); });
  // la page appelle __charger quand la Ball a plongé dans la faille
  // (9 déc., « on voit encore une partie de la faille avant le chargement ») juste après cet appel, la page remet la faille à zéro :
  // un voile de la couleur de l'éclair la couvre d'abord, et le jeu pose son écran de chargement par-dessus
  // (13 déc., « pendant l'animation du rift, retour en arrière ramène au sélecteur ») dès que la Ball plonge, le jeu ignore le retour
  new MutationObserver(() => { if (!parti && document.body.classList.contains('plonge')) { parti = true; dire('lance'); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.__charger = () => { parti = true; const v = document.createElement('div'); v.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;pointer-events:none';
    document.body.appendChild(v); dire('partir', { monde: 'desert' }); };
  // manette (9 déc., « le menu n'est pas manette compatible ») : croix ou stick haut / bas = faille, gauche / droite = région,
  // A maintenu = briser le sceau (relâché avant la fin : rien), B = retour. Manette Nintendo : A et B à l'est et au sud.
  const M = () => window.__monde, FAM = () => window.FAMILLES || [];
  let prec = [], cool = 0, tenu = false;
  const pad = () => { requestAnimationFrame(pad); const g = [...(navigator.getGamepads?.() || [])].find((x) => x && x.connected); if (!g || !M()) return;
    const nin = /057e|nintendo|pro controller|joy-con/i.test(g.id), OKB = nin ? 1 : 0, RET = nin ? 0 : 1;
    const b = (i) => !!g.buttons[i]?.pressed, front = (i) => b(i) && !prec[i];
    const ax = g.axes[0] || 0, ay = g.axes[1] || 0; cool -= 1 / 60;
    let dx = front(15) ? 1 : front(14) ? -1 : 0, dy = front(13) ? 1 : front(12) ? -1 : 0;
    if (!dx && !dy && cool <= 0 && Math.max(Math.abs(ax), Math.abs(ay)) > .6) { if (Math.abs(ax) > Math.abs(ay)) dx = Math.sign(ax); else dy = Math.sign(ay); cool = .28; }
    if (Math.max(Math.abs(ax), Math.abs(ay)) < .3) cool = 0;
    if (!parti && !tenu) { const S = M().ST, F = FAM();
      if (dx && F.length) M().choisir((S.f + dx + F.length) % F.length, 0);
      else if (dy) { const n = F[S.f]?.mondes?.length || 1; M().choisir(S.f, (S.m + dy + n) % n); } }
    if (b(OKB) !== tenu && !parti) { tenu = b(OKB); M().tenir(tenu); }
    if (front(RET) && !tenu) retour();
    prec = g.buttons.map((x) => x.pressed); };
  requestAnimationFrame(pad);
  // (17 déc.) coop : le même sceau, pour le groupe. Un appui suffit (un second annule) ; le jeu dit qui appuie, et le sceau se
  // remplit au rythme du groupe (window.__plafond, lu par la page) ; il ne cède qu'au départ donné par le serveur (tous ont appuyé).
  // Le jeu → la page : { coopEtat: { joueurs: [{ nom, hero, coul, tient, toi, hote }], phase, depart } } ; la page → le jeu : sceau, quitter.
  if (q.has('coop')) {
    const T = (k, d) => q.get(k) || d, css = document.createElement('style');
    css.textContent = `#heros{display:none!important}
#go span.l::before{content:attr(data-cap)!important}#go em{display:none!important}
#coopEtat{margin:2px 0 6px;font:600 13px Inter,sans-serif;color:var(--dim);text-align:right}#coopEtat b{color:var(--paper)}
#equipe{display:flex;gap:12px;align-items:flex-start;margin:2px 0 4px}
#equipe .j{position:relative;width:52px;display:flex;flex-direction:column;align-items:center;gap:5px;font:600 11px Inter,sans-serif;color:var(--dim)}
#equipe .j img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#16213f;box-shadow:0 0 0 2px var(--c),0 0 0 4px rgba(0,0,0,.6);filter:saturate(.75) brightness(.8);transition:filter .25s,box-shadow .25s}
#equipe .j.tient img{filter:none;box-shadow:0 0 0 2px var(--c),0 0 0 4px rgba(0,0,0,.6),0 0 18px 4px color-mix(in srgb,var(--c) 70%,transparent)}
#equipe .j span{max-width:58px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#equipe .j.toi span{color:var(--paper)}
#equipe .j i{position:absolute;top:30px;right:0;width:18px;height:18px;border-radius:50%;background:#5ae08a;color:#0b1a10;font:900 12px/18px Inter,sans-serif;text-align:center;font-style:normal;transform:scale(0);transition:transform .2s cubic-bezier(.3,1.6,.5,1)}
#equipe .j.tient i{transform:scale(1)}
#equipe .j b{position:absolute;top:-9px;left:50%;transform:translateX(-50%);font-size:12px;line-height:1}
#equipe .j.part{opacity:.35}
#go.tenu{box-shadow:0 0 0 1px #000,0 0 0 2px #5ae08a,0 0 24px rgba(90,224,138,.35)}`;
    document.head.appendChild(css);
    const eq = document.createElement('div'); eq.id = 'equipe'; $('#heros')?.after(eq);
    const etat = document.createElement('p'); etat.id = 'coopEtat'; ($('#go') || eq).before(etat);
    // le bouton ‹ de l'en-tête quitte le salon (Échap et B ne le font pas : trop facile à presser par mégarde)
    const bt = $('#entete .bt'); if (bt) { bt.setAttribute('aria-label', T('quitterT', 'Quitter le salon')); bt.title = T('quitterT', 'Quitter le salon');
      bt.addEventListener('click', (e) => { e.preventDefault(); e.stopImmediatePropagation(); if (!parti) dire('quitter'); }, true); }
    // les touches du bas : « A appuyer », plus de « B retour »
    for (const sp of document.querySelectorAll('#touches span')) { const k = sp.querySelector('kbd')?.textContent;
      if (k === 'B') sp.remove(); else if (k === 'A') { const kb = sp.querySelector('kbd'); sp.textContent = ''; sp.append(kb, T('toucheT', 'appuyer pour briser le sceau')); } }
    const ech = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let E = { joueurs: [], phase: 'vote', depart: false }, moiTient = false, dernierAppui = 0;
    const desert = () => { const F = FAM(); for (let f = 0; f < F.length; f++) { const k = (F[f].mondes || []).findIndex((m) => m.biome === 'Désert en ruines'); if (k >= 0) return [f, k]; } return [0, 0]; };
    window.__tenirCoop = (on, ouverte) => {   // la page appelle ceci à l'appui (on) et au relâchement : on ne compte que l'appui
      if (!on || parti || E.depart) return; const t = performance.now(); if (t - dernierAppui < 250) return; dernierAppui = t;
      if (E.phase !== 'sceau') return; if (!ouverte) { const [f, m] = desert(); M()?.choisir(f, m); }
      moiTient = !moiTient; dire('sceau', { ok: moiTient }); peindre(); };
    const peindre = () => {
      const J = E.joueurs || [], n = J.filter((j) => j.tient).length, tot = Math.max(1, J.filter((j) => j.co !== false).length);
      moiTient = !!J.find((j) => j.toi)?.tient;
      eq.innerHTML = J.map((j) => `<div class="j${j.tient ? ' tient' : ''}${j.toi ? ' toi' : ''}${j.co === false ? ' part' : ''}" style="--c:${ech(j.coul)}">${j.hote ? '<b>👑</b>' : ''}<img src="/assets/portraits/${ech(j.hero)}.webp" alt=""><i>✓</i><span>${ech(j.nom)}</span></div>`).join('');
      const go = $('#go'), gt = $('#goT'), gs = $('#goS');
      go?.classList.toggle('tenu', moiTient && !E.depart);
      if (gt) gt.textContent = !E.depart && moiTient ? T('tenuT', 'Sceau tenu') + ' ✓' : T('goT', 'Briser le sceau');
      go?.querySelector('span.l')?.setAttribute('data-cap', E.depart ? '' : moiTient ? T('annulerT', 'Annuler') : T('capT', 'Appuyer'));
      const txt = E.phase !== 'sceau' ? T('voteT', 'le groupe choisit la faille…') : E.depart ? '' : moiTient ? T('attenteT', 'en attente du groupe · {n} / {t}').replace('{n}', n).replace('{t}', tot) : T('appuieT', 'appuie · il cède quand tout le groupe a appuyé');
      if (gs) gs.textContent = txt; etat.textContent = txt;
      const S = M()?.ST; if (!S) return;
      window.__plafond = E.depart ? 1 : E.phase === 'sceau' ? Math.min(.9, n / tot * .9) : 0;
      if (E.depart && !S.plonge) { const [f, m] = desert(); if (S.f !== f || S.m !== m) M().choisir(f, m); }
      if (!S.plonge) S.tient = surDesert(S); };
    // la page remet « tient » à faux d'elle-même (relâchement, changement de faille) : on le tient, le plafond fait le reste
    const surDesert = (S) => { const [f, m] = desert(); return S.f === f && S.m === m; };
    const garder = () => { requestAnimationFrame(garder); const S = M()?.ST; if (S && !S.plonge && !parti) S.tient = surDesert(S); }; requestAnimationFrame(garder);
    addEventListener('message', (e) => { if (e.origin !== ORIG || !e.data?.coopEtat) return; E = e.data.coopEtat; peindre(); });
    // Échap ne quitte pas le salon par mégarde (le bouton « Quitter le salon » le fait)
    addEventListener('keydown', (e) => { if (e.key === 'Escape' || e.key === 'Backspace') e.stopImmediatePropagation(); }, true);
  }
  dire('pret');
})();
