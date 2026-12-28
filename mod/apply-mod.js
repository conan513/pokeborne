'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
const REVERT = process.argv.includes('--revert');

function log(msg) {
  console.log(`[apply-mod] ${msg}`);
}

function patchFile(filePath, marker, applyFn, revertFn) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing file: ${filePath}`);
  }
  const orig = fs.readFileSync(filePath, 'utf8');
  if (REVERT) {
    if (!orig.includes(marker)) {
      log(`skip revert (not patched): ${path.relative(ROOT, filePath)}`);
      return;
    }
    const next = revertFn(orig);
    fs.writeFileSync(filePath, next, 'utf8');
    log(`reverted: ${path.relative(ROOT, filePath)}`);
    return;
  }
  if (orig.includes(marker)) {
    log(`already patched: ${path.relative(ROOT, filePath)}`);
    return;
  }
  const next = applyFn(orig);
  if (next === orig) {
    throw new Error(`Anchor not found in ${filePath}`);
  }
  fs.writeFileSync(filePath, next, 'utf8');
  log(`patched: ${path.relative(ROOT, filePath)}`);
}

// 1. Copy soulslike-mod.js, bulbizarre-engine.js and rpg-system.js into public/
const srcMod = path.join(__dirname, 'soulslike-mod.js');
const dstMod = path.join(PUBLIC_DIR, 'soulslike-mod.js');
const srcBulb = path.join(__dirname, 'bulbizarre-engine.js');
const dstBulb = path.join(PUBLIC_DIR, 'bulbizarre-engine.js');
const srcRpg = path.join(__dirname, 'rpg-system.js');
const dstRpg = path.join(PUBLIC_DIR, 'rpg-system.js');
if (REVERT) {
  for (const [f, label] of [[dstMod, 'soulslike-mod.js'], [dstBulb, 'bulbizarre-engine.js'], [dstRpg, 'rpg-system.js']]) {
    if (fs.existsSync(f)) {
      fs.unlinkSync(f);
      log(`removed: public/${label}`);
    }
  }
} else {
  fs.copyFileSync(srcMod, dstMod);
  log('copied: mod/soulslike-mod.js -> public/soulslike-mod.js');
  if (fs.existsSync(srcBulb)) {
    fs.copyFileSync(srcBulb, dstBulb);
    log('copied: mod/bulbizarre-engine.js -> public/bulbizarre-engine.js');
  }
  if (fs.existsSync(srcRpg)) {
    fs.copyFileSync(srcRpg, dstRpg);
    log('copied: mod/rpg-system.js -> public/rpg-system.js');
  }
}

// 2. Expose live state object from state-CFZERvZc.js
const stateHook = '/*PB_SOULS_STATE*/window.__pbState={S:e,cam:n,P:r,boss:c,IN:g,camFx:x,hooks:w,exp:m};';
const stateAnchor = 'export{S as C,y as D,';
patchFile(
  path.join(ASSETS_DIR, 'state-CFZERvZc.js'),
  '/*PB_SOULS_STATE*/',
  (txt) => txt.replace(stateAnchor, stateHook + stateAnchor),
  (txt) => txt.replace(stateHook, '')
);

// 3. Add key override hook in input-DLVlRcjF.js (for Shift+LMB Heavy & Expedition Space=Roll)
const inputHook = '/*PB_SOULS_KEY*/if(window.__pbKeyOverride?.(e,t,n))return!0;';
const inputAnchor = 'function H(e,t,n=!1){';
patchFile(
  path.join(ASSETS_DIR, 'input-DLVlRcjF.js'),
  '/*PB_SOULS_KEY*/',
  (txt) => txt.replace(inputAnchor, inputAnchor + inputHook),
  (txt) => txt.replace(inputHook, '')
);

// 4. Inject <script type="module" src="./soulslike-mod.js"> in public/index.html
const htmlHook = '<script type="module" src="./soulslike-mod.js"></script><!--PB_SOULS_SCRIPT-->\n';
patchFile(
  path.join(PUBLIC_DIR, 'index.html'),
  '<!--PB_SOULS_SCRIPT-->',
  (txt) => txt.replace('</body>', htmlHook + '</body>'),
  (txt) => txt.replace(htmlHook, '')
);

// 5. Add unmistakable enemy & boss hit reaction hooks in mobs-CSkD45_y.js
const mobHitOld = 'e.hp-=t,a.dot||(e.hitT=I.t,X7=e,e.hp>0&&Yh(e)),';
const mobHitNew = 'e.hp-=t,a.dot||(e.hitT=I.t,X7=e,e.hp>0&&Yh(e),/*PB_SOULS_MOB_HIT*/window.__pbEnemyHit?.(e,t,n,r,i,a,{spark:(c,l,s,v,d)=>z(c,l,s,v,d),ring:(c,s,k)=>Kr(c,s,k)})),';
const bossHitOld = 'L.hp-=e,ym.touche&&ym.touche(e,n.de||0),';
const bossHitNew = 'L.hp-=e,ym.touche&&ym.touche(e,n.de||0),/*PB_SOULS_BOSS_HIT*/window.__pbBossHit?.(L,e,t||Bp(),n,{spark:(c,l,s,v,d)=>z(c,l,s,v,d),ring:(c,s,k)=>Kr(c,s,k)}),';
const mobFlashOld = 'n.mon.setEmissive(e.flash>0?e.flashCol??16777215:t?.[0]??0,e.flash>0?.7:t?.[1]??0)';
const mobFlashNew = '/*PB_SOULS_MOB_FLASH*/n.mon.setEmissive(e.flash>0?e.flashCol??16777215:t?.[0]??0,e.flash>0?1.35:t?.[1]??0)';
const mobCueOld = 'if(t&&t.cue!=null&&!t.k.special&&t.t<t.wind?';
const mobCueNew = 'if(!(e.flash>.04&&window.__pbSoulsMod?.cfg?.impact>.1)&&t&&t.cue!=null&&!t.k.special&&t.t<t.wind?';
const bossFlashOld = 'Tp.setEmissive(L.flash>0?16777215:5945599,L.flash>0?.9:i)';
const bossFlashNew = 'Tp.setEmissive(L.flash>0?(L.flashCol??16730698):5945599,L.flash>0?1.45:i)';
const guardWalkOld = 'let r=`gw_`+h1[Q.sec],i=j$().mon.clips[r];';
const guardWalkNew = 'let _cl=j$().mon.clips,r=`gw_`+h1[Q.sec],i=_cl[r];if(!i){let _fb=window.__pbPickGuardWalk?.(_cl,h1[Q.sec]);_fb&&(r=_fb,i=_cl[r])}/*PB_SOULS_GW*/';
const grenBuildOld = 'let c=JH(r.mon.scene,e[t],e.sv_00100_run01_loop,i.course);c&&(e[c.name]=c)}catch';
const grenBuildNew = 'let c=JH(r.mon.scene,e[t],e.sv_00100_run01_loop,i.course);c&&(e[c.name]=c);window.__pbBuildGreninjaGuardClips?.(r.mon.scene,e,Ye)/*PB_SOULS_GREN_BUILD*/}catch';
const grenCibleOld = 'm.push({t:e})},cibleVerrou:p,visee:';
const grenCibleNew = 'm.push({t:e})},cibleVerrou:p,cibleGarde:()=>{let _l=p();if(_l)return _l;let _e=o(),_b=null,_bd=10;for(let _x of d()){if(_x.prop)continue;let _d=Math.hypot(_x.x-_e.x,_x.z-_e.z)-(_x.r||0);_d<_bd&&(_bd=_d,_b=_x)}return _b},/*PB_SOULS_GREN_CIBLE*/visee:';
const grenEntryOld = 'd.mode=`garde`,d.t=0,d.nom=`Garde`,d.loco=``,C(),m(CH(`Blocking`),{loop:!0,fondu:.1}),d.loco=`garde`;';
const grenEntryNew = 'd.mode=`garde`,d.t=0,d.nom=`Garde`,d.loco=``,(()=>{let _lk=n.cibleGarde?.()??n.cibleVerrou?.();_lk&&(d.yaw=Math.atan2(_lk.x-d.x,_lk.z-d.z))})(),m(CH(`Blocking`),{loop:!0,fondu:.1}),d.loco=`garde`;/*PB_SOULS_GREN_ENTRY*/';
const grenGuardOld = 'else if(d.mode===`garde`){d.t+=t,C(),d.paradeJ>0&&(d.paradeJ-=t,d.paradeJ<=0&&(m(CH(`Blocking`),{loop:!0,fondu:.1}),d.loco=`garde`));let e=p>.2?2.4*Math.min(1,p):0;d.vit+=(e-d.vit)*Math.min(1,t*sH.accel),d.vit>.2&&p>.2&&(d.x+=c.x/p*d.vit*t,d.z+=c.z/p*d.vit*t),';
const grenGuardNew = 'else if(d.mode===`garde`){/*PB_SOULS_GREN_GW*/d.t+=t;{let _lk=n.cibleGarde?.()??n.cibleVerrou?.();_lk&&(d.yaw+=_(Math.atan2(_lk.x-d.x,_lk.z-d.z)-d.yaw)*Math.min(1,t*sH.virage*1.15))}d.paradeJ>0&&(d.paradeJ-=t);let e=p>.2?2.4*Math.min(1,p):0;d.vit+=(e-d.vit)*Math.min(1,t*sH.accel),d.vit>.2&&p>.2&&(d.x+=c.x/p*d.vit*t,d.z+=c.z/p*d.vit*t),!(d.paradeJ>0)&&(d.vit>.15&&p>.2?(()=>{let _cn=window.__pbPickGreninjaGuardClip?.(c.x/p,c.z/p,d.yaw,a)||TH;d.loco!==_cn&&(d.loco=_cn,m(_cn,{loop:!0,fondu:.18}));let _sp=Math.max(.5,u(_cn)||1.6);f&&(f.timeScale=Math.max(.85,Math.min(1.8,d.vit/_sp)));de(d.vit,t,_sp,_cn,`guard`)})():d.loco!==`garde`&&(m(CH(`Blocking`),{loop:!0,fondu:.18}),d.loco=`garde`)),';

patchFile(
  path.join(ASSETS_DIR, 'mobs-CSkD45_y.js'),
  '/*PB_SOULS_MOB_HIT*/',
  (txt) => txt
    .replace(mobHitOld, mobHitNew)
    .replace(bossHitOld, bossHitNew)
    .replace(mobFlashOld, mobFlashNew)
    .replace(mobCueOld, mobCueNew)
    .replace(bossFlashOld, bossFlashNew)
    .replace(guardWalkOld, guardWalkNew)
    .replace(grenBuildOld, grenBuildNew)
    .replace(grenCibleOld, grenCibleNew)
    .replace(grenEntryOld, grenEntryNew)
    .replace(grenGuardOld, grenGuardNew),
  (txt) => txt
    .replace(mobHitNew, mobHitOld)
    .replace(bossHitNew, bossHitOld)
    .replace(mobFlashNew, mobFlashOld)
    .replace(mobCueNew, mobCueOld)
    .replace(bossFlashNew, bossFlashOld)
    .replace(guardWalkNew, guardWalkOld)
    .replace(grenBuildNew, grenBuildOld)
    .replace(grenCibleNew, grenCibleOld)
    .replace(grenEntryNew, grenEntryOld)
    .replace(grenGuardNew, grenGuardOld)
);

// 6. Follow exec keybinding (F in Soulslike preset) for hardcoded KeyE world interactions & prompt keycaps
const isInt = '(window.__pbIsInteractKey?window.__pbIsInteractKey(e.code):e.code===`KeyE`)';
const notInt = '!(window.__pbIsInteractKey?window.__pbIsInteractKey(e.code):e.code===`KeyE`)';
const intLbl = '${window.__pbInteractKeyLabel?.()||`F`}';

patchFile(
  path.join(ASSETS_DIR, 'atelier-Bi9NnHgl.js'),
  '/*PB_SOULS_INT*/',
  (txt) => txt
    .replace('e.code===`KeyE`&&Yo()', `/*PB_SOULS_INT*/${isInt}&&Yo()`)
    .replace('color:#f1c66a">E</b>${qo(e)}', `color:#f1c66a">${intLbl}</b>\${qo(e)}`),
  (txt) => txt
    .replace(`/*PB_SOULS_INT*/${isInt}&&Yo()`, 'e.code===`KeyE`&&Yo()')
    .replace(`color:#f1c66a">${intLbl}</b>\${qo(e)}`, 'color:#f1c66a">E</b>${qo(e)}')
);

patchFile(
  path.join(ASSETS_DIR, 'boutique-BeTfxreT.js'),
  '/*PB_SOULS_INT*/',
  (txt) => txt.replace('e.code!==`KeyE`||g.menu', `/*PB_SOULS_INT*/${notInt}||g.menu`),
  (txt) => txt.replace(`/*PB_SOULS_INT*/${notInt}||g.menu`, 'e.code!==`KeyE`||g.menu')
);

patchFile(
  path.join(ASSETS_DIR, 'coopPortes-B0S2gL8a.js'),
  '/*PB_SOULS_INT*/',
  (txt) => txt.replace('e.code!==`KeyE`||e.repeat', `/*PB_SOULS_INT*/${notInt}||e.repeat`),
  (txt) => txt.replace(`/*PB_SOULS_INT*/${notInt}||e.repeat`, 'e.code!==`KeyE`||e.repeat')
);

patchFile(
  path.join(ASSETS_DIR, 'portails-BPl4DyXn.js'),
  '/*PB_SOULS_INT*/',
  (txt) => txt
    .replace('e.code===`KeyE`&&!e.repeat&&k.on&&jd&&ff()', `/*PB_SOULS_INT*/${isInt}&&!e.repeat&&k.on&&jd&&ff()`)
    .replace('e.code===`KeyE`&&!e.repeat&&Lm()', `/*PB_SOULS_INT*/${isInt}&&!e.repeat&&Lm()`)
    .replace('if(!Q.vue){e.code===`KeyE`&&cw()&&lw()', `if(!Q.vue){${isInt}&&cw()&&lw()`)
    .replace('yw(`kkKbdTirer`).innerHTML=a?m(h()):`E`', 'yw(`kkKbdTirer`).innerHTML=a?m(h()):(window.__pbInteractKeyLabel?.()||`F`)'),
  (txt) => txt
    .replace(`/*PB_SOULS_INT*/${isInt}&&!e.repeat&&k.on&&jd&&ff()`, 'e.code===`KeyE`&&!e.repeat&&k.on&&jd&&ff()')
    .replace(`/*PB_SOULS_INT*/${isInt}&&!e.repeat&&Lm()`, 'e.code===`KeyE`&&!e.repeat&&Lm()')
    .replace(`if(!Q.vue){${isInt}&&cw()&&lw()`, 'if(!Q.vue){e.code===`KeyE`&&cw()&&lw()')
    .replace('yw(`kkKbdTirer`).innerHTML=a?m(h()):(window.__pbInteractKeyLabel?.()||`F`)', 'yw(`kkKbdTirer`).innerHTML=a?m(h()):`E`')
);

patchFile(
  path.join(ASSETS_DIR, 'run-B_bEJ6R7.js'),
  '/*PB_SOULS_INT*/',
  (txt) => txt
    .replace('if(e.code!==`KeyE`||e.repeat||!qc.g', `/*PB_SOULS_INT*/if(${notInt}||e.repeat||!qc.g`)
    .replace('if(e.code!==`KeyE`||e.repeat||!VG.g', `/*PB_SOULS_INT*/if(${notInt}||e.repeat||!VG.g`)
    .replace('`<span class="kc">E</span>`', `\`<span class="kc">${intLbl}</span>\``),
  (txt) => txt
    .replace(`/*PB_SOULS_INT*/if(${notInt}||e.repeat||!qc.g`, 'if(e.code!==`KeyE`||e.repeat||!qc.g')
    .replace(`/*PB_SOULS_INT*/if(${notInt}||e.repeat||!VG.g`, 'if(e.code!==`KeyE`||e.repeat||!VG.g')
    .replace(`\`<span class="kc">${intLbl}</span>\``, '`<span class="kc">E</span>`')
);

// 7. Replace email+code login modal with simple local username+password auth & strip Patch.gg UI
const authOld = 'function K(){G=``,W(_(`Ton compte`),';
const authNew = 'function K(){/*PB_SOULS_AUTH*/if(window.__pbRenderLocalAuth?.(z,W,()=>U(),()=>Le(),De(),()=>Oe(()=>K()),V))return;G=``,W(_(`Ton compte`),';
const connRowTarget = '<div class="cpt-id"><span>${_(`Connexion`)}</span><b>${[n.google&&`Google`,n.patch&&`patch`,n.email&&L(n.email)].filter(Boolean).join(` · `)}</b>${n.patch?n.email?``:`<button type="button" class="lien ajoutM">${_(`Ajouter un e-mail`)}</button>`:`<button type="button" class="lien lierP">${_(`Relier à patch`)}</button>`}</div>';
const connRowNew = '<div class="cpt-id"><span>Helyi fiók</span><b>Felhasználónév + jelszó</b></div>';
const patchRouteOld = 'n===`patch`?p()?Ne():q():';
const patchRouteNew = 'n===`patch`?p()?X():K():';

patchFile(
  path.join(ASSETS_DIR, 'compteUi-ElqubH2d.js'),
  '/*PB_SOULS_AUTH*/',
  (txt) => txt
    .replace(authOld, authNew)
    .replace(connRowTarget, connRowNew)
    .replace(patchRouteOld, patchRouteNew),
  (txt) => txt
    .replace(authNew, authOld)
    .replace(connRowNew, connRowTarget)
    .replace(patchRouteNew, patchRouteOld)
);

// 8. Disable Patch SDK completely in compte-CMQLtlUd.js
const patchSdkOld = 'O=()=>window.patch||null';
const patchSdkNew = '/*PB_SOULS_NOPATCH*/O=()=>null';
patchFile(
  path.join(ASSETS_DIR, 'compte-CMQLtlUd.js'),
  '/*PB_SOULS_NOPATCH*/',
  (txt) => txt.replace(patchSdkOld, patchSdkNew),
  (txt) => txt.replace(patchSdkNew, patchSdkOld)
);

// 9. Point share URL in appli-CdZQY6Lq.js to local origin instead of patch.gg
const shareUrlOld = 's=`https://patch.gg/games/dfazage/pokeborne`';
const shareUrlNew = '/*PB_SOULS_LOCALURL*/s=(location.origin+location.pathname)';
patchFile(
  path.join(ASSETS_DIR, 'appli-CdZQY6Lq.js'),
  '/*PB_SOULS_LOCALURL*/',
  (txt) => txt.replace(shareUrlOld, shareUrlNew),
  (txt) => txt.replace(shareUrlNew, shareUrlOld)
);

// 10. Playable Bulbasaur (bulbizarre) prototype hero registration
const bulbHtmlHook = '<script type="module" src="./bulbizarre-engine.js"></script><!--PB_BULB_SCRIPT-->\n';
patchFile(
  path.join(PUBLIC_DIR, 'index.html'),
  '<!--PB_BULB_SCRIPT-->',
  (txt) => txt.replace('<script type="module" src="./soulslike-mod.js"></script><!--PB_SOULS_SCRIPT-->', bulbHtmlHook + '<script type="module" src="./soulslike-mod.js"></script><!--PB_SOULS_SCRIPT-->'),
  (txt) => txt.replace(bulbHtmlHook, '')
);

const bulbHeroOld = 'ctDepart:`pisto_poing`,cts:[]}},a=(e,t)=>';
const bulbHeroNew = 'ctDepart:`pisto_poing`,cts:[]},/*PB_BULB*/bulbizarre:{id:`bulbizarre`,nom:t(`BULBASAUR`),nomMega:t(`BULBASAUR`),moteur:`bulbizarre`,sansMega:!0,expeditionSeul:!0,gemmeManque:t(`PAS DE MÉGA`),gemmeManqueHud:t(`pas de Méga`),devise:t(`la graine s\'éveille`),desc:t(`Starter Plante/Poison : combo Tackle + Vine Whip, charge Solar Whip, garde Leaf Guard et Bombe-Beurk en zone.`),gemme:{nom:t(`Bulbasaur`),titre:t(`BULBASAUR`),sprite:`blazikenite`},files:{base:`bulbizarre`,mega:`bulbizarre`,anims:null,animsMega:null},taille:1.25,pv:95,couleurs:{coup:`#58d86b`,coup2:`#a8f57a`,mega:`#58d86b`,trail2:`#c0ffaa`},palette:`aura`,flammesMembres:!1,talentFeu:!1,fxScale:.6,cts:[`fouet_lianes_bb`,`bombe_beurk_bb`]}},a=(e,t)=>';
patchFile(
  path.join(ASSETS_DIR, 'heroes-DemCd5Ov.js'),
  '/*PB_BULB*/',
  (txt) => txt.replace(bulbHeroOld, bulbHeroNew),
  (txt) => txt.replace(bulbHeroNew, bulbHeroOld)
);

const bulbExpeOld = '[`CT`,`Lame Ultime`,`lame_ultime`]]}];export{e as t};';
const bulbExpeNew = '[`CT`,`Lame Ultime`,`lame_ultime`]]},/*PB_BULB*/{id:`bulbizarre`,nom:`Bulbasaur`,diff:1,diffNom:`Accessible`,pitch:`Starter Plante/Poison : combo au corps à corps, Vine Whip balayant et Bombe-Beurk de zone.`,meca:`Leaf Guard`,mecaD:`Garde qui se tourne automatiquement vers l\'ennemi le plus proche, et parade parfaite au bon timing.`,kit:[[`LÉGER`,`Tackle / Vine Lash`,`leger`],[`LOURD`,`Solar Whip`,`lourd`],[`CT`,`Vine Whip`,`fouet_lianes_bb`],[`CT`,`Sludge Bomb`,`bombe_beurk_bb`]]}];export{e as t};';
patchFile(
  path.join(ASSETS_DIR, 'herosExpe-Ch9rZNzx.js'),
  '/*PB_BULB*/',
  (txt) => txt.replace(bulbExpeOld, bulbExpeNew),
  (txt) => txt.replace(bulbExpeNew, bulbExpeOld)
);

const bulbPreviewOld = 'cizayox:{base:`cizayox_za`,attente:`sv_battlewait01_loop`,entree:`sv_appeal01`}};';
const bulbPreviewNew = 'cizayox:{base:`cizayox_za`,attente:`sv_battlewait01_loop`,entree:`sv_appeal01`},/*PB_BULB*/bulbizarre:{base:`bulbizarre`,attente:`model_skeleton|001aidle`,entree:`model_skeleton|001fight_b`}};';
const bulbPorOld = 'assets/portraits/${e.id}.webp';
const bulbPorNew = 'assets/portraits/${e.id}.${e.id===`bulbizarre`?`png`:`webp`}';
patchFile(
  path.join(ASSETS_DIR, 'expeHeros-3Qz_4Q-F.js'),
  '/*PB_BULB*/',
  (txt) => txt.replace(bulbPreviewOld, bulbPreviewNew).split(bulbPorOld).join(bulbPorNew),
  (txt) => txt.replace(bulbPreviewNew, bulbPreviewOld).split(bulbPorNew).join(bulbPorOld)
);

const bulbIconOld = 'pluie_sheauriken:{id:`pluie_sheauriken`,nom:e(`Pluie de Sheauriken`),type:`eau`,pp:1,role:`risque`,effet:e(`il bondit et fait pleuvoir ses Sheauriken sur les ennemis proches`),tranche:2,pour:`amphinobi_expe`},';
const bulbIconNew = bulbIconOld + '/*PB_BULB*/fouet_lianes_bb:{id:`fouet_lianes_bb`,nom:e(`Vine Whip`),type:`plante`,pp:8,role:`deg`,effet:e(`large coup de lianes devant soi avec recul`),tranche:1,pour:`bulbizarre_expe`},bombe_beurk_bb:{id:`bombe_beurk_bb`,nom:e(`Sludge Bomb`),type:`poison`,pp:3,role:`risque`,effet:e(`explosion toxique de zone autour de la cible`),tranche:2,pour:`bulbizarre_expe`},';
patchFile(
  path.join(ASSETS_DIR, 'icons-dPa5BFqA.js'),
  '/*PB_BULB*/',
  (txt) => txt.replace(bulbIconOld, bulbIconNew),
  (txt) => txt.replace(bulbIconNew, bulbIconOld)
);

const bulbRunNeOld = 'NE={malvalame:[Si.Feu,Si.Spectre],cizayox:[Si.Insecte,Si.Acier]}';
const bulbRunNeNew = 'NE={malvalame:[Si.Feu,Si.Spectre],cizayox:[Si.Insecte,Si.Acier],/*PB_BULB*/bulbizarre:[Si.Plante,Si.Poison]}';
const bulbRunCamOld = 'camHautHeros:{cizayox:1.1,amphinobi:1.1,sarmurai:1,forgelina:1},camHeros:{sarmurai:1.37,brasegali:1.1,forgelina:1.56,lucario:1.07,amphinobi:1.1,cizayox:1.1},ctsHeros:{sarmurai:[{id:`dard_nuee`,cd:6},{id:`fend_la_mer`,cd:18}],brasegali:[{id:`lance_flammes`,cd:6},{id:`pied_voltige_br`,cd:18}],forgelina:[{id:`calinerie`,cd:8},{id:`home_run`,cd:18}],lucario:[{id:`aurasphere`,cd:6},{id:`vitesse_extreme`,cd:18}],amphinobi:[{id:`vibraqua`,cd:30},{id:`pluie_sheauriken`,cd:18}],cizayox:[{id:`danse_lames_cz`,cd:4},{id:`lame_ultime`,cd:18}]}';
const bulbRunCamNew = 'camHautHeros:{cizayox:1.1,amphinobi:1.1,sarmurai:1,forgelina:1,bulbizarre:.95},camHeros:{sarmurai:1.37,brasegali:1.1,forgelina:1.56,lucario:1.07,amphinobi:1.1,cizayox:1.1,bulbizarre:1.15},ctsHeros:{sarmurai:[{id:`dard_nuee`,cd:6},{id:`fend_la_mer`,cd:18}],brasegali:[{id:`lance_flammes`,cd:6},{id:`pied_voltige_br`,cd:18}],forgelina:[{id:`calinerie`,cd:8},{id:`home_run`,cd:18}],lucario:[{id:`aurasphere`,cd:6},{id:`vitesse_extreme`,cd:18}],amphinobi:[{id:`vibraqua`,cd:30},{id:`pluie_sheauriken`,cd:18}],cizayox:[{id:`danse_lames_cz`,cd:4},{id:`lame_ultime`,cd:18}],bulbizarre:[{id:`fouet_lianes_bb`,cd:7},{id:`bombe_beurk_bb`,cd:18}]}';
patchFile(
  path.join(ASSETS_DIR, 'run-B_bEJ6R7.js'),
  '/*PB_BULB*/',
  (txt) => txt.replace(bulbRunNeOld, bulbRunNeNew).replace(bulbRunCamOld, bulbRunCamNew),
  (txt) => txt.replace(bulbRunNeNew, bulbRunNeOld).replace(bulbRunCamNew, bulbRunCamOld)
);

const bulbMobsYOld = 'if(i.moteur===`cizayox`){let t=await IQ(e,i);return{BASE:t,MEGAF:t}}';
const bulbMobsYNew = bulbMobsYOld + '/*PB_BULB_Y*/if(i.moteur===`bulbizarre`){let t=await window.__pbLoadBulbizarre(e,i,ur,fr);return{BASE:t,MEGAF:t}}';
const bulbMobsZOld = 'x.moteur===`cizayox`&&(s1=zQ(k$,c1()))';
const bulbMobsZNew = 'x.moteur===`cizayox`?s1=zQ(k$,c1()):/*PB_BULB_Z*/x.moteur===`bulbizarre`&&(s1=window.__pbCreateBulbizarre(k$,c1()))';
const bulbMobsEOld = 'n.moteur===`cizayox`?IQ:nM';
const bulbMobsENew = 'n.moteur===`cizayox`?IQ:/*PB_BULB_E*/n.moteur===`bulbizarre`?(a,b)=>window.__pbLoadBulbizarre(a,b,ur,fr):nM';
patchFile(
  path.join(ASSETS_DIR, 'mobs-CSkD45_y.js'),
  '/*PB_BULB_Y*/',
  (txt) => txt.replace(bulbMobsYOld, bulbMobsYNew).replace(bulbMobsZOld, bulbMobsZNew).replace(bulbMobsEOld, bulbMobsENew),
  (txt) => txt.replace(bulbMobsYNew, bulbMobsYOld).replace(bulbMobsZNew, bulbMobsZOld).replace(bulbMobsENew, bulbMobsEOld)
);

const bulbAccGOld = 'G=e=>`assets/portraits/${e}.webp`';
const bulbAccGNew = 'G=e=>`assets/portraits/${e}.${e===`bulbizarre`?`png`:`webp`}`/*PB_BULB*/';
const bulbAccPairs = [
  ['src="assets/portraits/${e}.webp"', 'src="assets/portraits/${e}.${e===`bulbizarre`?`png`:`webp`}"'],
  ['src="assets/portraits/${Z(E.hero)}.webp"', 'src="assets/portraits/${Z(E.hero)}.${Z(E.hero)===`bulbizarre`?`png`:`webp`}"'],
  ['assets/portraits/${e.id}.webp', 'assets/portraits/${e.id}.${e.id===`bulbizarre`?`png`:`webp`}'],
];
patchFile(
  path.join(ASSETS_DIR, 'accueilExpe-BtQCYye0.js'),
  '/*PB_BULB*/',
  (txt) => bulbAccPairs.reduce((acc, [a, b]) => acc.split(a).join(b), txt.replace(bulbAccGOld, bulbAccGNew)),
  (txt) => bulbAccPairs.reduce((acc, [a, b]) => acc.split(b).join(a), txt.replace(bulbAccGNew, bulbAccGOld))
);

const bulbIconExOld = 'n=t=>`${e}${t}.webp`,r=n=>t[n]?`<span class="ctx"><i class="v"></i><i class="a"></i><img src="${e}${n}_nue.webp" decoding="sync" alt=""></span>`:``';
const bulbIconExNew = 'n=t=>`${e}${t}.${/^(fouet_lianes_bb|bombe_beurk_bb)$/.test(t)?`svg`:`webp`}`/*PB_BULB*/,r=n=>t[n]?`<span class="ctx"><i class="v"></i><i class="a"></i><img src="${e}${n}_nue.webp" decoding="sync" alt=""></span>`:`${/^(fouet_lianes_bb|bombe_beurk_bb)$/.test(n)?`<span class="ctx"><i class="v"></i><i class="a"></i><img src="${e}${n}.svg" decoding="sync" alt=""></span>`:``}`';
patchFile(
  path.join(ASSETS_DIR, 'iconesExpe-BrhRFZJK.js'),
  '/*PB_BULB*/',
  (txt) => txt.replace(bulbIconExOld, bulbIconExNew),
  (txt) => txt.replace(bulbIconExNew, bulbIconExOld)
);

// 11. Run-scoped Level / Evolution / EV / IV RPG system (F10 panel, PokeAPI data)
const rpgHtmlHook = '<script type="module" src="./rpg-system.js"></script><!--PB_RPG_SCRIPT-->\n';
patchFile(
  path.join(PUBLIC_DIR, 'index.html'),
  '<!--PB_RPG_SCRIPT-->',
  (txt) => txt.replace('<script type="module" src="./soulslike-mod.js"></script><!--PB_SOULS_SCRIPT-->', rpgHtmlHook + '<script type="module" src="./soulslike-mod.js"></script><!--PB_SOULS_SCRIPT-->'),
  (txt) => txt.replace(rpgHtmlHook, '')
);

log(REVERT ? 'Mod reverted cleanly.' : 'Soulslike Controls & Combat Impact Mod applied!');
