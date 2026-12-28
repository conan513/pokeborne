'use strict';

/**
 * Pokeborne Runtime Mod Overlay — Declarative In-Memory Patches
 *
 * Applied dynamically by server.js when serving files from public/ so that
 * upstream game files inside public/ NEVER need to be modified on disk.
 * Update public/ freely anytime — all mods live strictly under mod/.
 *
 * Matches files by logical prefix regex (hash-independent where possible)
 * so patches survive Vite asset hash changes across updates when anchors match.
 */

const isInt = '(window.__pbIsInteractKey?window.__pbIsInteractKey(e.code):e.code===`KeyE`)';
const notInt = '!(window.__pbIsInteractKey?window.__pbIsInteractKey(e.code):e.code===`KeyE`)';
const intLbl = '${window.__pbInteractKeyLabel?.()||`F`}';

const PATCHES = [
  // 1. Entry HTML: inject mod modules
  {
    name: 'index-scripts',
    match: /^index\.html$/,
    ops: [
      {
        from: '</body>',
        to:
          '<script type="module" src="./pre-evo-anims.js"></script><!--PB_PRE_EVO_ANIMS_SCRIPT-->\n' +
          '<script type="module" src="./bulbizarre-engine.js"></script><!--PB_BULB_SCRIPT-->\n' +
          '<script type="module" src="./stage-moves.js"></script><!--PB_STAGE_MOVES_SCRIPT-->\n' +
          '<script type="module" src="./hero-evo.js"></script><!--PB_HERO_EVO_SCRIPT-->\n' +
          '<script type="module" src="./rpg-system.js"></script><!--PB_RPG_SCRIPT-->\n' +
          '<script type="module" src="./ragdoll.js"></script><!--PB_RAGDOLL_SCRIPT-->\n' +
          '<script type="module" src="./soulslike-mod.js"></script><!--PB_SOULS_SCRIPT-->\n</body>',
      },
    ],
  },

  // 2. Expose live state object for Soulslike & RPG mods
  {
    name: 'state-hook',
    match: /^assets\/state-[^/]+\.js$/,
    ops: [
      {
        from: 'export{S as C,y as D,',
        to: '/*PB_SOULS_STATE*/window.__pbState={S:e,cam:n,P:r,boss:c,IN:g,camFx:x,hooks:w,exp:m};export{S as C,y as D,',
      },
    ],
  },

  // 2b. Expose real Three.js PerspectiveCamera, Scene & WebGLRenderer for native shader VFX
  {
    name: 'render-hook',
    match: /^assets\/render-[^/]+\.js$/,
    ops: [
      {
        from: 'addEventListener(`resize`,Y),Y();',
        to: 'addEventListener(`resize`,Y),Y();/*PB_RENDER_HOOK*/window.__pbRender={cam:T,scene:w,renderer:h};',
      },
    ],
  },

  // 3. Input override hook (Shift+LMB heavy, Expedition Space=Roll / C,Ctrl=Jump)
  {
    name: 'input-hook',
    match: /^assets\/input-[^/]+\.js$/,
    ops: [
      {
        from: 'function H(e,t,n=!1){',
        to: 'function H(e,t,n=!1){/*PB_SOULS_KEY*/if(window.__pbKeyOverride?.(e,t,n))return!0;',
      },
    ],
  },

  // 4. Combat impact VFX, Greninja 8-way GuardWalk & auto-facing, Bulbasaur loader/engine
  {
    name: 'mobs-hooks',
    match: /^assets\/mobs-[^/]+\.js$/,
    ops: [
      {
        from: 'e.hp-=t,a.dot||(e.hitT=I.t,X7=e,e.hp>0&&Yh(e)),',
        to: 'e.hp-=t,a.dot||(e.hitT=I.t,X7=e,e.hp>0&&Yh(e),/*PB_SOULS_MOB_HIT*/window.__pbEnemyHit?.(e,t,n,r,i,a,{spark:(c,l,s,v,d)=>z(c,l,s,v,d),ring:(c,s,k)=>Kr(c,s,k)})),',
      },
      {
        from: 'L.hp-=e,ym.touche&&ym.touche(e,n.de||0),',
        to: 'L.hp-=e,ym.touche&&ym.touche(e,n.de||0),/*PB_SOULS_BOSS_HIT*/window.__pbBossHit?.(L,e,t||Bp(),n,{spark:(c,l,s,v,d)=>z(c,l,s,v,d),ring:(c,s,k)=>Kr(c,s,k)}),',
      },
      {
        from: 'n.mon.setEmissive(e.flash>0?e.flashCol??16777215:t?.[0]??0,e.flash>0?.7:t?.[1]??0)',
        to: '/*PB_SOULS_MOB_FLASH*/n.mon.setEmissive(e.flash>0?e.flashCol??16777215:t?.[0]??0,e.flash>0?1.35:t?.[1]??0)',
      },
      {
        from: 'if(t&&t.cue!=null&&!t.k.special&&t.t<t.wind?',
        to: 'if(!(e.flash>.04&&window.__pbSoulsMod?.cfg?.impact>.1)&&t&&t.cue!=null&&!t.k.special&&t.t<t.wind?',
      },
      {
        from: 'Tp.setEmissive(L.flash>0?16777215:5945599,L.flash>0?.9:i)',
        to: 'Tp.setEmissive(L.flash>0?(L.flashCol??16730698):5945599,L.flash>0?1.45:i)',
      },
      {
        from: 'Q.flashFg=Q.flash>0||A2.k>0}}else{',
        to: 'Q.flashFg=Q.flash>0||A2.k>0};/*PB_HERO_EVO_S1*/window.__pbCombat=window.__pbCombat||c1(),window.__pbCollide=window.__pbCollide||{step:si,single:Di,push:li,floor:Bi,blocked:mi},window.__pbHeroEvoTick?.(k$,x,t?0:e,ur,fr,Q)}else{',
      },
      // Native Verlet skeleton+polygon ragdoll for ALL enemy deaths + player death API
      {
        from: 'var nj={recul:6.5,monte:5.5,vrille:4,epais:.45,gravite:24,iter:6,amorti:.985,frotte:.55,rebond:.25,raide:.35,duree:1.8}',
        to: '/*PB_RAG_CFG*/var nj={recul:6.6,monte:3.8,vrille:2.4,epais:.18,gravite:24,iter:10,amorti:.96,frotte:.38,rebond:.12,raide:.20,duree:2.4}',
      },
      {
        from: 'if(t.t+=n,t.t>(t.duree??nj.duree))return;',
        to: '/*PB_RAG_SLEEP*/if(t.t+=n,t.done||t.t>(t.duree??nj.duree))return;',
      },
      {
        from: 'function vte(e){let t=e.pr,n=t&&pj(e,X.position);return n?(t.ko={rag:n,t:0,ground:!0,rest:0,gone:0,poof:!1,y:0},!0):!1}',
        to: '/*PB_RAG_VTE*/function vte(e){let t=e.pr,b=window.__pbGetRagdollBlow?.(e),n=t&&pj(e,b?.origin||X.position,b?.force||1.15);return n?(t.ko={rag:n,t:0,ground:!0,rest:0,gone:0,poof:!1,y:0},!0):!1}window.__pbNativeRagdoll={create:pj,step:mj,cfg:nj,groundY:rj};',
      },
      {
        from: 'let t=!!(e.d.duel||e.d.koAnim||e.koAnim)&&_te(e);t||j7(e,`ddamage`,{loop:!1,force:!0,fade:.05}),mo(!!e.d.boss),jh(e),Qh(e),!t&&!(e.ragdoll&&vte(e))&&Oj(e),',
        to: '/*PB_RAG_G7*/let _rg=!!(e.pr&&vte(e)),t=!_rg&&!!(e.d.duel||e.d.koAnim||e.koAnim)&&_te(e);!_rg&&!t&&j7(e,`ddamage`,{loop:!1,force:!0,fade:.05}),mo(!!e.d.boss),jh(e),Qh(e),!_rg&&!t&&Oj(e),',
      },
      {
        from: 'r.pr?.ko||Oj(r)),r.st===`dead`){r.lueurOn&&U9(r),r.sink=0,M7(r),r.L.mon.update(e),r.L.root.visible&&D7(r),r.L.root.visible&&bte(r,e,D9,w9)&&(r.sink=3)',
        to: '/*PB_RAG_LOOP*/r.pr?.ko||vte(r)||Oj(r)),r.st===`dead`){r.lueurOn&&U9(r),r.sink=0,M7(r),r.pr?.ko?.rag||(r.L.mon.update(e),r.L.root.visible&&D7(r)),r.L.root.visible&&bte(r,e,D9,w9)&&(r.sink=3)',
      },
      {
        from: 'oj.copy(n).sub(a).multiplyScalar(r.amorti),a.copy(n),n.add(oj),n.y-=r.gravite*i*i}',
        to: '/*PB_RAG_DAMP*/oj.copy(n).sub(a).multiplyScalar(t.t>.9?Math.max(.78,r.amorti-(t.t-.9)*.18):r.amorti),a.copy(n),oj.lengthSq()<2e-5&&oj.set(0,0,0),n.add(oj),n.y-=r.gravite*i*i}',
      },
      {
        from: 'let n=t.p[e],i=rj(n.x,n.z)+t.epais;if(n.y<i){let a=t.prev[e];n.y=i,a.x=n.x-(n.x-a.x)*r.frotte,a.z=n.z-(n.z-a.z)*r.frotte,a.y<i-.001&&(a.y=i+(i-a.y)*r.rebond*.1)}',
        to: '/*PB_RAG_FLOOR*/let n=t.p[e],i=rj(n.x,n.z)+t.epais+(t.solBias||0);if(n.y<i){let a=t.prev[e],_dn=a.y-n.y;n.y=i,a.x=n.x-(n.x-a.x)*r.frotte,a.z=n.z-(n.z-a.z)*r.frotte,a.y=_dn>.085?i-_dn*r.rebond:i;Math.abs(n.x-a.x)<.004&&Math.abs(n.z-a.z)<.004&&(a.x=n.x,a.z=n.z)}',
      },
      {
        from: 'if(t===1/0)return;let i=rj(n,r)+.02-t;if(i<=0)return;for(let t=0;t<e.n;t++)e.p[t].y+=i,e.prev[t].y+=i;',
        to: '/*PB_RAG_OTE*/if(t===1/0)return;let i=rj(n,r)+.02-t;if(i<=.015)return;e.solBias=Math.min(.55,(e.solBias||0)+Math.min(.14,i*.75));if(e.t>.55){let _mv=0;for(let k=0;k<e.n;k++){let d=e.p[k].distanceToSquared(e.prev[k]);d>_mv&&(_mv=d)}_mv<1.5e-4&&(e.done=!0)}',
      },
      {
        from: 'function E2(){F.hp=0,I.dead=1,I.deadT=0,ja(),u1(p1(`mt_dead01`)?`mt_dead01`:`fall`,{loop:!1,force:!0}),',
        to: '/*PB_RAG_PDEATH*/function E2(){F.hp=0,I.dead=1,I.deadT=0,ja(),window.__pbOnPlayerDeath?.()||u1(p1(`mt_dead01`)?`mt_dead01`:`fall`,{loop:!1,force:!0}),',
      },
      {
        from: 'X.mega?.05+.03*Math.sin(I.t*6):0);let a=!Q.act&&Q.combo===1',
        to: 'X.mega?.05+.03*Math.sin(I.t*6):0);/*PB_HERO_EVO_BR*/window.__pbCombat=window.__pbCombat||c1(),window.__pbHeroEvoTick?.(k$,x,t?0:e,ur,fr,Q);let a=!Q.act&&Q.combo===1',
      },
      {
        from: 'async function Z$(e,t,n,r){q$.bufs=[e,t,n,r],{BASE:k$,MEGAF:A$}=await J$(e,t,n,r,x,Ji(x.id)),l1(),',
        to: 'async function Z$(e,t,n,r){q$.bufs=[e,t,n,r],{BASE:k$,MEGAF:A$}=await J$(e,t,n,r,x,Ji(x.id)),l1(),/*PB_COMBAT_CTX*/window.__pbCombat=c1(),window.__pbCollide={step:si,single:Di,push:li,floor:Bi,blocked:mi},',
      },
      // Substep airborne wall collision every 0.2m so jump-dashes & attacks can never tunnel through thin walls
      {
        from: 'li(r,i.y,.45),(mi(r.x,r.z,i.y)||Bi(r.x,r.z,i.y)===null)&&(!mi(r.x,i.z,i.y)&&Bi(r.x,i.z,i.y)!==null?r.z=i.z:!mi(i.x,r.z,i.y)&&Bi(i.x,r.z,i.y)!==null?r.x=i.x:(r.x=i.x,r.z=i.z));',
        to: '/*PB_AIR_COLLIDE*/(()=>{let _dx=r.x-i.x,_dz=r.z-i.z,_dl=Math.hypot(_dx,_dz);if(_dl>.2&&_dl<=15){let _sn=Math.ceil(_dl/.2),_cx=i.x,_cz=i.z,_t={x:0,z:0};for(let _k=1;_k<=_sn;_k++){_t.x=i.x+_dx*(_k/_sn);_t.z=i.z+_dz*(_k/_sn);li(_t,i.y,.52);if(mi(_t.x,_t.z,i.y)||Bi(_t.x,_t.z,i.y)===null){if(!mi(_t.x,_cz,i.y)&&Bi(_t.x,_cz,i.y)!==null)_t.z=_cz;else if(!mi(_cx,_t.z,i.y)&&Bi(_cx,_t.z,i.y)!==null)_t.x=_cx;else break}_cx=_t.x;_cz=_t.z}r.x=_cx;r.z=_cz}else{li(r,i.y,.52),(mi(r.x,r.z,i.y)||Bi(r.x,r.z,i.y)===null)&&(!mi(r.x,i.z,i.y)&&Bi(r.x,i.z,i.y)!==null?r.z=i.z:!mi(i.x,r.z,i.y)&&Bi(i.x,r.z,i.y)!==null?r.x=i.x:(r.x=i.x,r.z=i.z))}})();',
      },
      {
        from: 'let r=`gw_`+h1[Q.sec],i=j$().mon.clips[r];',
        to: 'let _cl=j$().mon.clips,r=`gw_`+h1[Q.sec],i=_cl[r];if(!i){let _fb=window.__pbPickGuardWalk?.(_cl,h1[Q.sec]);_fb&&(r=_fb,i=_cl[r])}/*PB_SOULS_GW*/',
      },
      {
        from: 'let c=JH(r.mon.scene,e[t],e.sv_00100_run01_loop,i.course);c&&(e[c.name]=c)}catch',
        to: 'let c=JH(r.mon.scene,e[t],e.sv_00100_run01_loop,i.course);c&&(e[c.name]=c);window.__pbBuildGreninjaGuardClips?.(r.mon.scene,e,Ye)/*PB_SOULS_GREN_BUILD*/}catch',
      },
      {
        from: 'm.push({t:e})},cibleVerrou:p,visee:',
        to: 'm.push({t:e})},cibleVerrou:p,cibleGarde:()=>{let _l=p();if(_l)return _l;let _e=o(),_b=null,_bd=10;for(let _x of d()){if(_x.prop)continue;let _d=Math.hypot(_x.x-_e.x,_x.z-_e.z)-(_x.r||0);_d<_bd&&(_bd=_d,_b=_x)}return _b},/*PB_SOULS_GREN_CIBLE*/visee:',
      },
      {
        from: 'd.mode=`garde`,d.t=0,d.nom=`Garde`,d.loco=``,C(),m(CH(`Blocking`),{loop:!0,fondu:.1}),d.loco=`garde`;',
        to: 'd.mode=`garde`,d.t=0,d.nom=`Garde`,d.loco=``,(()=>{let _lk=n.cibleGarde?.()??n.cibleVerrou?.();_lk&&(d.yaw=Math.atan2(_lk.x-d.x,_lk.z-d.z))})(),m(CH(`Blocking`),{loop:!0,fondu:.1}),d.loco=`garde`;/*PB_SOULS_GREN_ENTRY*/',
      },
      {
        from: 'else if(d.mode===`garde`){d.t+=t,C(),d.paradeJ>0&&(d.paradeJ-=t,d.paradeJ<=0&&(m(CH(`Blocking`),{loop:!0,fondu:.1}),d.loco=`garde`));let e=p>.2?2.4*Math.min(1,p):0;d.vit+=(e-d.vit)*Math.min(1,t*sH.accel),d.vit>.2&&p>.2&&(d.x+=c.x/p*d.vit*t,d.z+=c.z/p*d.vit*t),',
        to: 'else if(d.mode===`garde`){/*PB_SOULS_GREN_GW*/d.t+=t;{let _lk=n.cibleGarde?.()??n.cibleVerrou?.();_lk&&(d.yaw+=_(Math.atan2(_lk.x-d.x,_lk.z-d.z)-d.yaw)*Math.min(1,t*sH.virage*1.15))}d.paradeJ>0&&(d.paradeJ-=t);let e=p>.2?2.4*Math.min(1,p):0;d.vit+=(e-d.vit)*Math.min(1,t*sH.accel),d.vit>.2&&p>.2&&(d.x+=c.x/p*d.vit*t,d.z+=c.z/p*d.vit*t),!(d.paradeJ>0)&&(d.vit>.15&&p>.2?(()=>{let _cn=window.__pbPickGreninjaGuardClip?.(c.x/p,c.z/p,d.yaw,a)||TH;d.loco!==_cn&&(d.loco=_cn,m(_cn,{loop:!0,fondu:.18}));let _sp=Math.max(.5,u(_cn)||1.6);f&&(f.timeScale=Math.max(.85,Math.min(1.8,d.vit/_sp)));de(d.vit,t,_sp,_cn,`guard`)})():d.loco!==`garde`&&(m(CH(`Blocking`),{loop:!0,fondu:.18}),d.loco=`garde`)),',
      },
      {
        from: 'if(i.moteur===`cizayox`){let t=await IQ(e,i);return{BASE:t,MEGAF:t}}',
        to: 'if(i.moteur===`cizayox`){let t=await IQ(e,i);return{BASE:t,MEGAF:t}}/*PB_BULB_Y*/if(i.moteur===`bulbizarre`){let t=await window.__pbLoadBulbizarre(e,i,ur,fr);return{BASE:t,MEGAF:t}}',
      },
      {
        from: 'x.moteur===`cizayox`&&(s1=zQ(k$,c1()))',
        to: 'x.moteur===`cizayox`?s1=zQ(k$,c1()):/*PB_BULB_Z*/x.moteur===`bulbizarre`&&(s1=window.__pbCreateBulbizarre(k$,c1()))',
      },
      {
        from: 'n.moteur===`cizayox`?IQ:nM',
        to: 'n.moteur===`cizayox`?IQ:/*PB_BULB_E*/n.moteur===`bulbizarre`?(a,b)=>window.__pbLoadBulbizarre(a,b,ur,fr):nM',
      },
    ],
  },

  // 5. Dynamic interact key (F in Soulslike preset) & keycap labels
  {
    name: 'atelier-interact',
    match: /^assets\/atelier-[^/]+\.js$/,
    ops: [
      { from: 'e.code===`KeyE`&&Yo()', to: `/*PB_SOULS_INT*/${isInt}&&Yo()` },
      { from: 'color:#f1c66a">E</b>${qo(e)}', to: `color:#f1c66a">${intLbl}</b>\${qo(e)}` },
    ],
  },
  {
    name: 'boutique-interact',
    match: /^assets\/boutique-[^/]+\.js$/,
    ops: [
      { from: 'e.code!==`KeyE`||g.menu', to: `/*PB_SOULS_INT*/${notInt}||g.menu` },
    ],
  },
  {
    name: 'coopPortes-interact',
    match: /^assets\/coopPortes-[^/]+\.js$/,
    ops: [
      { from: 'e.code!==`KeyE`||e.repeat', to: `/*PB_SOULS_INT*/${notInt}||e.repeat` },
    ],
  },
  {
    name: 'portails-interact',
    match: /^assets\/portails-[^/]+\.js$/,
    ops: [
      { from: 'e.code===`KeyE`&&!e.repeat&&k.on&&jd&&ff()', to: `/*PB_SOULS_INT*/${isInt}&&!e.repeat&&k.on&&jd&&ff()` },
      { from: 'e.code===`KeyE`&&!e.repeat&&Lm()', to: `/*PB_SOULS_INT*/${isInt}&&!e.repeat&&Lm()` },
      { from: 'if(!Q.vue){e.code===`KeyE`&&cw()&&lw()', to: `if(!Q.vue){${isInt}&&cw()&&lw()` },
      { from: 'yw(`kkKbdTirer`).innerHTML=a?m(h()):`E`', to: 'yw(`kkKbdTirer`).innerHTML=a?m(h()):(window.__pbInteractKeyLabel?.()||`F`)' },
    ],
  },
  {
    name: 'run-interact-and-bulbizarre',
    match: /^assets\/run-[^/]+\.js$/,
    ops: [
      { from: 'if(e.code!==`KeyE`||e.repeat||!qc.g', to: `/*PB_SOULS_INT*/if(${notInt}||e.repeat||!qc.g` },
      { from: 'if(e.code!==`KeyE`||e.repeat||!VG.g', to: `/*PB_SOULS_INT*/if(${notInt}||e.repeat||!VG.g` },
      { from: '`<span class="kc">E</span>`', to: `\`<span class="kc">${intLbl}</span>\`` },
      {
        from: 'NE={malvalame:[Si.Feu,Si.Spectre],cizayox:[Si.Insecte,Si.Acier]}',
        to: 'NE={malvalame:[Si.Feu,Si.Spectre],cizayox:[Si.Insecte,Si.Acier],/*PB_BULB*/bulbizarre:[Si.Plante,Si.Poison]}',
      },
      {
        from: 'camHautHeros:{cizayox:1.1,amphinobi:1.1,sarmurai:1,forgelina:1},camHeros:{sarmurai:1.37,brasegali:1.1,forgelina:1.56,lucario:1.07,amphinobi:1.1,cizayox:1.1},ctsHeros:{sarmurai:[{id:`dard_nuee`,cd:6},{id:`fend_la_mer`,cd:18}],brasegali:[{id:`lance_flammes`,cd:6},{id:`pied_voltige_br`,cd:18}],forgelina:[{id:`calinerie`,cd:8},{id:`home_run`,cd:18}],lucario:[{id:`aurasphere`,cd:6},{id:`vitesse_extreme`,cd:18}],amphinobi:[{id:`vibraqua`,cd:30},{id:`pluie_sheauriken`,cd:18}],cizayox:[{id:`danse_lames_cz`,cd:4},{id:`lame_ultime`,cd:18}]}',
        to: 'camHautHeros:{cizayox:1.1,amphinobi:1.1,sarmurai:1,forgelina:1,bulbizarre:.95},camHeros:{sarmurai:1.37,brasegali:1.1,forgelina:1.56,lucario:1.07,amphinobi:1.1,cizayox:1.1,bulbizarre:1.15},ctsHeros:{sarmurai:[{id:`dard_nuee`,cd:6},{id:`fend_la_mer`,cd:18}],brasegali:[{id:`lance_flammes`,cd:6},{id:`pied_voltige_br`,cd:18}],forgelina:[{id:`calinerie`,cd:8},{id:`home_run`,cd:18}],lucario:[{id:`aurasphere`,cd:6},{id:`vitesse_extreme`,cd:18}],amphinobi:[{id:`vibraqua`,cd:30},{id:`pluie_sheauriken`,cd:18}],cizayox:[{id:`danse_lames_cz`,cd:4},{id:`lame_ultime`,cd:18}],bulbizarre:[{id:`fouet_lianes_bb`,cd:7},{id:`bombe_beurk_bb`,cd:18}]}',
      },
    ],
  },

  // 6. Local username+password auth & strip Patch.gg UI
  {
    name: 'compteUi-auth',
    match: /^assets\/compteUi-[^/]+\.js$/,
    ops: [
      {
        from: 'function K(){G=``,W(_(`Ton compte`),',
        to: 'function K(){/*PB_SOULS_AUTH*/if(window.__pbRenderLocalAuth?.(z,W,()=>U(),()=>Le(),De(),()=>Oe(()=>K()),V))return;G=``,W(_(`Ton compte`),',
      },
      {
        from: '<div class="cpt-id"><span>${_(`Connexion`)}</span><b>${[n.google&&`Google`,n.patch&&`patch`,n.email&&L(n.email)].filter(Boolean).join(` · `)}</b>${n.patch?n.email?``:`<button type="button" class="lien ajoutM">${_(`Ajouter un e-mail`)}</button>`:`<button type="button" class="lien lierP">${_(`Relier à patch`)}</button>`}</div>',
        to: '<div class="cpt-id"><span>Helyi fiók</span><b>Felhasználónév + jelszó</b></div>',
      },
      {
        from: 'n===`patch`?p()?Ne():q():',
        to: 'n===`patch`?p()?X():K():',
      },
    ],
  },
  {
    name: 'compte-nopatch',
    match: /^assets\/compte-[^/]+\.js$/,
    ops: [
      { from: 'O=()=>window.patch||null', to: '/*PB_SOULS_NOPATCH*/O=()=>null' },
    ],
  },
  {
    name: 'appli-localurl',
    match: /^assets\/appli-[^/]+\.js$/,
    ops: [
      { from: 's=`https://patch.gg/games/dfazage/pokeborne`', to: '/*PB_SOULS_LOCALURL*/s=(location.origin+location.pathname)' },
    ],
  },

  // 7. Playable Bulbasaur (bulbizarre) hero registry
  {
    name: 'heroes-bulbizarre',
    match: /^assets\/heroes-[^/]+\.js$/,
    ops: [
      {
        from: 'ctDepart:`pisto_poing`,cts:[]}},a=(e,t)=>',
        to: "ctDepart:`pisto_poing`,cts:[]},/*PB_BULB*/bulbizarre:{id:`bulbizarre`,nom:t(`BULBASAUR`),nomMega:t(`BULBASAUR`),moteur:`bulbizarre`,sansMega:!0,expeditionSeul:!0,gemmeManque:t(`PAS DE MÉGA`),gemmeManqueHud:t(`pas de Méga`),devise:t(`la graine s'éveille`),desc:t(`Starter Plante/Poison : combo Tackle + Vine Whip, charge Solar Slam, garde Leaf Guard et Bombe-Beurk en zone.`),gemme:{nom:t(`Bulbasaur`),titre:t(`BULBASAUR`),sprite:`blazikenite`},files:{base:`bulbizarre`,mega:`bulbizarre`,anims:null,animsMega:null},taille:1.25,pv:95,couleurs:{coup:`#58d86b`,coup2:`#a8f57a`,mega:`#58d86b`,trail2:`#c0ffaa`},palette:`aura`,flammesMembres:!1,talentFeu:!1,fxScale:.6,cts:[`fouet_lianes_bb`,`bombe_beurk_bb`]}},a=(e,t)=>",
      },
    ],
  },
  {
    name: 'herosExpe-bulbizarre',
    match: /^assets\/herosExpe-[^/]+\.js$/,
    ops: [
      {
        from: 'var e=[',
        to: 'var _pbPre={malvalame:{nom:`Charcadet`,pitch:`Flame Charge · Clear Smog · Will-O-Wisp · Flare Blitz → Ceruledge (Lv.25).`,kit:[[`LMB`,`Flame Charge`,`leger`],[`RMB`,`Clear Smog`,`lourd`],[`Q`,`Will-O-Wisp`,`psycho_coupe`],[`E`,`Flare Blitz`,`tranche_nuit_mv`]]},sarmurai:{nom:`Wimpod`,pitch:`Skitter Smack · Sand Attack · Struggle Bug · Leech Life → Golisopod (Lv.30).`,kit:[[`LMB`,`Skitter Smack`,`leger`],[`RMB`,`Sand Attack`,`lourd`],[`Q`,`Struggle Bug`,`fend_la_mer`],[`E`,`Leech Life`,`dard_nuee`]]},brasegali:{nom:`Torchic`,pitch:`Scratch · Double Kick · Flame Charge · Flamethrower → Combusken (Lv.16) → Blaziken (Lv.36).`,kit:[[`LMB`,`Scratch`,`leger`],[`RMB`,`Double Kick`,`lourd`],[`Q`,`Flame Charge`,`lance_flammes`],[`E`,`Flamethrower`,`pied_voltige_br`]]},forgelina:{nom:`Tinkatink`,pitch:`Astonish · Brutal Swing · Draining Kiss · Play Rough → Tinkatuff (Lv.24) → Tinkaton (Lv.38).`,kit:[[`LMB`,`Astonish`,`leger`],[`RMB`,`Brutal Swing`,`lourd`],[`Q`,`Draining Kiss`,`calinerie`],[`E`,`Play Rough`,`home_run`]]},lucario:{nom:`Riolu`,pitch:`Quick Attack · Force Palm · Detect · Reversal → Lucario (Lv.25).`,kit:[[`LMB`,`Quick Attack`,`leger`],[`RMB`,`Force Palm`,`lourd`],[`Q`,`Detect`,`aurasphere`],[`E`,`Reversal`,`vitesse_extreme`]]},amphinobi:{nom:`Froakie`,pitch:`Pound · Water Pulse · Quick Attack · Liquidation → Frogadier (Lv.16) → Greninja (Lv.36).`,kit:[[`LMB`,`Pound`,`leger`],[`RMB`,`Water Pulse`,`lourd`],[`Q`,`Quick Attack`,`vibraqua`],[`E`,`Liquidation`,`pluie_sheauriken`]]},cizayox:{nom:`Scyther`,pitch:`Quick Attack · Wing Attack · Swords Dance · X-Scissor → Scizor (Lv.25).`,kit:[[`LMB`,`Quick Attack`,`leger`],[`RMB`,`Wing Attack`,`lourd`],[`Q`,`Swords Dance`,`danse_lames_cz`],[`E`,`X-Scissor`,`lame_ultime`]]}};var e=[',
      },
      {
        from: '[`CT`,`Lame Ultime`,`lame_ultime`]]}];export{e as t};',
        to: "[`CT`,`Lame Ultime`,`lame_ultime`]]},/*PB_BULB*/{id:`bulbizarre`,nom:`Bulbasaur`,diff:1,diffNom:`Accessible`,pitch:`Vine Whip · Razor Leaf · Leech Seed · Seed Bomb → Ivysaur (Lv.16) → Venusaur (Lv.32).`,meca:`Leaf Guard`,mecaD:`Garde qui se tourne automatiquement vers l'ennemi le plus proche, et parade parfaite au bon timing.`,kit:[[`LMB`,`Vine Whip`,`leger`],[`RMB`,`Razor Leaf`,`lourd`],[`Q`,`Leech Seed`,`fouet_lianes_bb`],[`E`,`Seed Bomb`,`bombe_beurk_bb`]]}];for(let _h of e){let _o=_pbPre[_h.id];_o&&Object.assign(_h,_o)}export{e as t};",
      },
    ],
  },
  {
    name: 'expeHeros-bulbizarre',
    match: /^assets\/expeHeros-[^/]+\.js$/,
    ops: [
      {
        from: 'M={brasegali:{base:`blaziken_za`,attente:`za_00001_battlewait01_loop`,entree:`za_00300_roar01`},lucario:{base:`lucario_za`,attente:`sv_battlewait01_loop`,entree:`sv_roar01`},amphinobi:{base:`amphinobi_za`,attente:`sv_battlewait01_loop`,entree:`sv_roar01`},cizayox:{base:`cizayox_za`,attente:`sv_battlewait01_loop`,entree:`sv_appeal01`}};',
        to: 'M={brasegali:{base:`torchic`,attente:`idle`,entree:`idle`,pre:!0},forgelina:{base:`tinkatink`,glbQ:`?v=2`,attente:`idle`,entree:`idle`,pre:!0},lucario:{base:`riolu`,attente:`idle`,entree:`idle`,pre:!0},amphinobi:{base:`froakie`,attente:`idle`,entree:`idle`,pre:!0},sarmurai:{base:`wimpod`,attente:`idle`,entree:`idle`,pre:!0},cizayox:{base:`scyther`,attente:`idle`,entree:`idle`,pre:!0},/*PB_BULB*/bulbizarre:{base:`bulbizarre`,attente:`model_skeleton|001aidle`,entree:`model_skeleton|001fight_b`,pre:!0}};',
      },
      {
        from: 'largeurMax:2.6,modeles:M}),q=null,J=(e=!0)=>{let t=S[L];',
        to: 'largeurMax:2.6,modeles:M}),q=null,J=(e=!0)=>{let t=S[L];window.__pbSelectPreview={api:K,modeles:M,heroId:t?.id||``,refresh:()=>J(!1)};/*PB_SEL_EVO*/',
      },
      {
        from: 'W(`.xhFiche`).innerHTML=Ae(),U(),',
        to: 'W(`.xhFiche`).innerHTML=Ae(),window.__pbRenderFicheCard?.(t?.id||``),U(),/*PB_SEL_SYNC*/',
      },
      {
        from: 'return`<div class="xhTitre"><h1>${w(r(e.nom))}</h1>',
        to: 'return`<div class="pbFicheBody"><div class="xhTitre"><h1>${w(r(e.nom))}</h1>',
      },
      {
        from: '      <div class="xhBtns">',
        to: '      </div><div class="xhBtns">',
      },
      {
        all: true,
        from: 'assets/portraits/${e.id}.webp',
        to: 'assets/portraits/${({bulbizarre:`bulbizarre`,brasegali:`torchic`,lucario:`riolu`,forgelina:`tinkatink`,amphinobi:`froakie`,malvalame:`charcadet`,carmadura:`charcadet`,sarmurai:`wimpod`,cizayox:`scyther`}[e.id]||e.id)}.png',
      },
    ],
  },
  {
    name: 'scene-pre-evo',
    match: /^assets\/scene-[^/]+\.js$/,
    ops: [
      {
        from: '+(n?.base??r.base)+`.glb`',
        to: '+(n?.base??r.base)+`.glb`+(n?.glbQ||``)',
      },
      {
        from: 'if(a.sv){let e=await(await fetch(`assets/anims/`+a.sv+`.json`)).json();',
        to: 'if(a.sv&&!o?.pre){let e=await(await fetch(`assets/anims/`+a.sv+`.json`)).json();',
      },
      {
        from: 'r===`amphinobi`&&x(d.scene)',
        to: 'r===`amphinobi`&&!o?.pre&&x(d.scene)',
      },
      {
        from: 'let h=z(r);d.play(h.attente,{fade:0}),d.update(.4),',
        to: 'let h=z(r);o?.pre&&o.base!==`bulbizarre`?window.__pbAttachPreviewAnim?.(o.base,d):(d.play(h.attente,{fade:0}),d.update(.4)),/*PB_PRE_PREVIEW_ATTACH*/',
      },
      {
        from: 'if(Y=e,V&&V.mon.update(t),F)',
        to: 'if(Y=e,V&&(V.mon.update(t),window.__pbTickPreviewAnim?.(V.mon,t)),F)/*PB_PRE_PREVIEW_TICK*/',
      },
      {
        from: 'K=(r,i=j.skin?.(r)||``)=>{let a=r+`|`+i;return B.has(a)||',
        to: 'K=(r,i=j.skin?.(r)||``)=>{let a=r+`|`+i+`|`+(j.modeles?.[r]?.base||``);return B.has(a)||',
      },
      {
        from: 'new Audio(`assets/audio/cry_`+H+`.m4a`)',
        to: 'new Audio(j.modeles?.[H]?.cry||(`assets/audio/cry_`+({bulbizarre:`bulbizarre`,brasegali:`torchic`,lucario:`riolu`,forgelina:`tinkatink`,amphinobi:`froakie`,malvalame:`charcadet`,carmadura:`charcadet`,sarmurai:`wimpod`,cizayox:`scyther`}[H]||H)+`.ogg`))/*PB_PRE_CRY*/',
      },
      {
        from: 'let s=n&&t.mon.clips[n]?t.mon.play(n,{loop:!1,fade:.15}):null;return this.crier(j.criRugir??1),s?t.mon.clips[n].duration:0',
        to: 'let s=n&&t.mon.clips[n]?t.mon.play(n,{loop:!1,fade:.15}):null,_pc=window.__pbTriggerPreviewCry?.(t.mon)||0;return this.crier(j.criRugir??1),_pc||(s?t.mon.clips[n].duration:0)/*PB_PRE_CRY_ANIM*/',
      },
      {
        from: 't&&this.crier(j.criChoix??1)},preparer(e)',
        to: 'window.__pbTriggerPreviewCry?.(s.mon),t&&this.crier(j.criChoix??1)},preparer(e)/*PB_PRE_SHOW_CRY*/',
      },
    ],
  },
  {
    name: 'icons-bulbizarre',
    match: /^assets\/icons-[^/]+\.js$/,
    ops: [
      {
        from: 'pluie_sheauriken:{id:`pluie_sheauriken`,nom:e(`Pluie de Sheauriken`),type:`eau`,pp:1,role:`risque`,effet:e(`il bondit et fait pleuvoir ses Sheauriken sur les ennemis proches`),tranche:2,pour:`amphinobi_expe`},',
        to: 'pluie_sheauriken:{id:`pluie_sheauriken`,nom:e(`Pluie de Sheauriken`),type:`eau`,pp:1,role:`risque`,effet:e(`il bondit et fait pleuvoir ses Sheauriken sur les ennemis proches`),tranche:2,pour:`amphinobi_expe`},/*PB_BULB*/fouet_lianes_bb:{id:`fouet_lianes_bb`,nom:e(`Vine Cyclone`),type:`plante`,pp:8,role:`deg`,effet:e(`tourbillon de lianes à 360° autour de lui`),tranche:1,pour:`bulbizarre_expe`},bombe_beurk_bb:{id:`bombe_beurk_bb`,nom:e(`Sludge Bomb`),type:`poison`,pp:3,role:`risque`,effet:e(`explosion toxique de zone autour de la cible`),tranche:2,pour:`bulbizarre_expe`},',
      },
    ],
  },
  {
    name: 'accueilExpe-bulbizarre',
    match: /^assets\/accueilExpe-[^/]+\.js$/,
    ops: [
      {
        from: 'G=e=>`assets/portraits/${e}.webp`',
        to: 'G=e=>`assets/portraits/${({bulbizarre:`bulbizarre`,brasegali:`torchic`,lucario:`riolu`,forgelina:`tinkatink`,amphinobi:`froakie`,malvalame:`charcadet`,carmadura:`charcadet`,sarmurai:`wimpod`,cizayox:`scyther`}[e]||e)}.${/^(bulbizarre|brasegali|lucario|forgelina|amphinobi|malvalame|carmadura|sarmurai|cizayox)$/.test(e)?`png`:`webp`}`/*PB_BULB*/',
      },
      { all: true, from: 'src="assets/portraits/${e}.webp"', to: 'src="assets/portraits/${({bulbizarre:`bulbizarre`,brasegali:`torchic`,lucario:`riolu`,forgelina:`tinkatink`,amphinobi:`froakie`,malvalame:`charcadet`,carmadura:`charcadet`,sarmurai:`wimpod`,cizayox:`scyther`}[e]||e)}.${/^(bulbizarre|brasegali|lucario|forgelina|amphinobi|malvalame|carmadura|sarmurai|cizayox)$/.test(e)?`png`:`webp`}"' },
      { all: true, from: 'src="assets/portraits/${Z(E.hero)}.webp"', to: 'src="assets/portraits/${({bulbizarre:`bulbizarre`,brasegali:`torchic`,lucario:`riolu`,forgelina:`tinkatink`,amphinobi:`froakie`,malvalame:`charcadet`,carmadura:`charcadet`,sarmurai:`wimpod`,cizayox:`scyther`}[Z(E.hero)]||Z(E.hero))}.${/^(bulbizarre|brasegali|lucario|forgelina|amphinobi|malvalame|carmadura|sarmurai|cizayox)$/.test(Z(E.hero))?`png`:`webp`}"' },
      { all: true, from: 'assets/portraits/${e.id}.webp', to: 'assets/portraits/${({bulbizarre:`bulbizarre`,brasegali:`torchic`,lucario:`riolu`,forgelina:`tinkatink`,amphinobi:`froakie`,malvalame:`charcadet`,carmadura:`charcadet`,sarmurai:`wimpod`,cizayox:`scyther`}[e.id]||e.id)}.${/^(bulbizarre|brasegali|lucario|forgelina|amphinobi|malvalame|carmadura|sarmurai|cizayox)$/.test(e.id)?`png`:`webp`}' },
      { from: 'assets/portraits/brasegali.webp', to: 'assets/portraits/torchic.png' },
      { from: 'assets/portraits/lucario.webp', to: 'assets/portraits/riolu.png' },
      { from: 'assets/portraits/carmadura.webp', to: 'assets/portraits/charcadet.png' },
      { from: 'assets/portraits/forgelina.webp', to: 'assets/portraits/tinkatink.png' },
    ],
  },
  {
    name: 'iconesExpe-bulbizarre',
    match: /^assets\/iconesExpe-[^/]+\.js$/,
    ops: [
      {
        from: 'n=t=>`${e}${t}.webp`,r=n=>t[n]?`<span class="ctx"><i class="v"></i><i class="a"></i><img src="${e}${n}_nue.webp" decoding="sync" alt=""></span>`:``',
        to: 'n=t=>`${e}${t}.${/^(fouet_lianes_bb|bombe_beurk_bb)$/.test(t)?`svg`:`webp`}`/*PB_BULB*/,r=n=>t[n]?`<span class="ctx"><i class="v"></i><i class="a"></i><img src="${e}${n}_nue.webp" decoding="sync" alt=""></span>`:`${/^(fouet_lianes_bb|bombe_beurk_bb)$/.test(n)?`<span class="ctx"><i class="v"></i><i class="a"></i><img src="${e}${n}.svg" decoding="sync" alt=""></span>`:``}`',
      },
    ],
  },
];

function findMatchingPatches(relPath) {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  return PATCHES.filter((p) => p.match.test(norm));
}

function applyPatches(relPath, content) {
  const matched = findMatchingPatches(relPath);
  if (matched.length === 0) return { content, applied: 0, missed: [] };

  let out = content;
  let applied = 0;
  const missed = [];
  for (const patch of matched) {
    // Skip tiny Vite re-export stub chunks that share the same filename prefix
    if (content.length < 500) continue;
    for (const op of patch.ops) {
      if (out.includes(op.to)) {
        // Already applied (e.g. legacy disk patch still present) — skip cleanly
        continue;
      }
      if (!out.includes(op.from)) {
        missed.push(`${patch.name}: anchor not found`);
        continue;
      }
      out = op.all ? out.split(op.from).join(op.to) : out.replace(op.from, op.to);
      applied++;
    }
  }
  return { content: out, applied, missed };
}

module.exports = { PATCHES, findMatchingPatches, applyPatches };
