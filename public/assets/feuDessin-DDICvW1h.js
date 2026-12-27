import{Dt as e,Lt as t,U as n,an as r,ar as i,in as a,j as o,jr as s,qt as c,ro as l,ta as u}from"./three.core-Dp-eO7LC.js";var d={sombre:new n(1226842),vif:new n(5041794),clair:new n(12910526),blanc:new n(16187374)},f={sombre:new n(4856460),vif:new n(10116351),clair:new n(14468351),blanc:new n(16512767)},p={sombre:new n(10122306),vif:new n(13214822),clair:new n(15654066),blanc:new n(16774882)},m=`float h1(float x){ return fract(sin(x * 91.7) * 4375.5); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`,h=`if (isnan(o.r) || isnan(o.g) || isnan(o.b) || isnan(o.a)) discard; gl_FragColor = o;`,g=new Map,_=(e,t,n,r=!1,i=!1)=>{let a=t+(r?`+`:``)+(i?`p`:``),o=g.get(a);if(o&&o.length){let e=o.pop();for(let t in n)e.uniforms[t]?e.uniforms[t].value=n[t].value:e.uniforms[t]={value:n[t].value};return e}let s=new u({vertexShader:e,fragmentShader:t,uniforms:n,transparent:!0,depthWrite:!1,side:2,toneMapped:i,blending:r?2:1});return s.userData.cle=a,s},v=e=>{let t=e?.userData?.cle;t&&(g.has(t)||g.set(t,[]),g.get(t).push(e))},ee=`uniform float uT; attribute vec4 aA; attribute vec4 aB; attribute vec3 aC; attribute vec2 aD; varying vec2 vUv; flat varying vec4 vA; flat varying vec4 vB;   /* flat : un hash de la graine interpolée partait en bruit ligne par ligne */
void main(){ vUv = uv; vA = aA; vB = aB;
  vec3 dr = vec3(viewMatrix[0][0], 0., viewMatrix[2][0]); float ld = length(dr); dr = ld > 1e-4 ? dr / ld : vec3(1., 0., 0.);
  float H = aD.x * max(aB.x, 0.) * (1. + .1 * sin(mod(uT * 11., 6.2832) + aA.x * 3.) * step(aB.y, .5)), W = aD.x * (1. + .7 * abs(aA.y)) * mix(.45, 1., clamp(aB.x, 0., 1.));   /* en se rétractant elle s'amincit aussi */
  vec3 w = aC + dr * (uv.x - .5) * 2. * W + vec3(0., uv.y * H * 1.45, 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,y=`uniform float uT; uniform vec3 uSombre; uniform vec3 uVif; uniform vec3 uClair; uniform vec3 uBlanc; varying vec2 vUv; flat varying vec4 vA; flat varying vec4 vB;   /* flat : un hash de la graine interpolée partait en bruit ligne par ligne */
${m}
/* une branche de feu : ligne médiane cx, demi-largeur qui s'effile vers la pointe (y = 1) */
float branche(vec2 q, float cx, float w, float haut){ float y = q.y / haut; if (y > 1. || y < 0.) return -1.;
  float hw = w * pow(1. - y, .95) * smoothstep(-.03, .1, y); return hw - abs(q.x - cx); }
void main(){
  float s = vA.x, b = vA.y, c = vA.z, w = vA.w, st = vB.y, k = vB.x;
  if (k <= 0.) discard;
  float X = 1. + .7 * abs(b);
  vec2 q = vec2((vUv.x - .5) * 2. * X, vUv.y * 1.45); float y = q.y, yy = clamp(y, 0., 1.);
  float t = mod(uT * (1.5 + .9 * h1(s)), 62.8318) + s;   /* phase bornée : sin() d'un grand argument part en bruit d'une ligne à l'autre */
  float side = b >= 0. ? 1. : -1.;
  /* ligne médiane : penchée, ondulation rapide qui monte (le feu « lèche »), crochet à la pointe */
  float cx = b * .45 * yy * yy + c * .3 * pow(smoothstep(.55, 1., yy), 2.) + .07 * sin(yy * 7. - mod(t * 7., 6.2832)) * yy;
  if (st > 1.5) cx = b * .9 * yy;
  float d;
  if (st > 2.5) d = branche(q, cx + .03 * sin(yy * 9. - mod(t * 6., 6.2832)), w * (1. + .3 * smoothstep(.0, .25, yy) - .3 * yy), 1.);   /* colonne : fuseau */
  else if (st > 1.5) d = branche(q, cx, w * .8, 1.);                                   /* éclaboussure */
  else if (st > .5) d = branche(q, cx, w, 1.);                                    /* pic : une seule pointe droite */
  else {
    /* corps puis fourche : deux pointes (une longue, une courte), parfois trois */
    float f = smoothstep(.35, .8, yy);
    float c1 = cx - side * f * w * .9, c2 = cx + side * f * w * 1.1 + .05 * sin(mod(t * 9., 6.2832)) * f;
    float d1 = branche(q, c1, w * mix(1., .62, f), 1.);
    float d2 = branche(q, c2, w * mix(1., .5, f), .7 + .1 * sin(mod(t * 5., 6.2832) + s));
    float d3 = h1(s + 3.) > .55 ? branche(q, cx - side * f * w * 2.1, w * mix(1., .4, f), .5 + .08 * sin(mod(t * 6., 6.2832))) : -1.;
    d = max(max(d1, d2), d3);
  }
  /* langue détachée au-dessus de la pointe : elle monte et s'amincit */
  if (vB.z < -.5) { float yl = (y - 1.05 - .1 * fract(t * .9)) / .3; if (yl > 0. && yl < 1.) { float hl = w * .35 * sin(3.14159 * yl) * (1. - yl * .5); d = max(d, hl - abs(q.x - cx - c * .3 - b * .1)); } }
  float halo = .05;
  vec3 col; float a = 1.;
  if (d < -halo) discard;
  float fw = max(fwidth(d), 1e-4), cov = clamp(d / fw + .5, 0., 1.);              /* bord lissé au pixel près (le seuil d'un shader échappe au MSAA) */
  float r = max(d, 0.) / max(w * pow(max(0., 1. - yy), .95), .001);               /* 1 au centre, 0 au bord */
  float chaud = r * 1.5 - yy * 1. + .3;                                           /* plus chaud au centre et en bas : le blanc domine */
  vec3 plein = st > 2.5 ? (chaud > .15 ? uBlanc : uClair) : st > 1.5 ? uBlanc : chaud > .8 ? uBlanc : chaud > .3 ? uClair : chaud > .08 ? uVif : uSombre;
  float g = clamp(1. + d / halo, 0., 1.), ah = st > 1.5 ? 0. : .45 * g * g;
  col = mix(uVif * 1.15, plein, cov); a = max(cov, ah);
  a *= smoothstep(0., .12, k);
  vec4 o = vec4(col * (1. + .5 * max(vB.z, 0.)), a); ${h} }`,te=`attribute vec4 aE; attribute vec3 aP; varying vec2 vUv; varying float vK;
void main(){ vUv = uv; vK = aE.x;
  vec3 dr = vec3(viewMatrix[0][0], 0., viewMatrix[2][0]); float ld = length(dr); dr = ld > 1e-4 ? dr / ld : vec3(1., 0., 0.);
  float L = aE.y * aE.x, W = aE.y * .22 * aE.x;
  vec3 w = aP + dr * (uv.x - .5) * 2. * W + vec3(0., (uv.y - .5) * 2. * L, 0.);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,ne=`uniform vec3 uClair; uniform vec3 uBlanc; varying vec2 vUv; varying float vK;
void main(){ vec2 p = (vUv - .5) * 2.; float d = 1. - abs(p.x) - abs(p.y); if (vK <= 0. || d < 0.) discard;
  vec4 o = vec4(d > .5 ? uBlanc : uClair, 1.); ${h} }`,re=`uniform float uTaille; varying vec2 vP; void main(){ vec3 p = position * uTaille; vP = p.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,ie=`uniform float uT; uniform float uK; uniform float uR; uniform float uE; uniform float uS; uniform vec3 uSombre; uniform vec3 uVif; uniform vec3 uClair; varying vec2 vP;
${m}
void main(){ float r = length(vP), a = atan(vP.y, vP.x);
  float dent = pow(abs(fract(a * 3.8197 * 5. + uT * 1.5 + uS) - .5) * 2., 3.) * .12;   /* 30 dents qui tournent */
  float e = uE * uK, d = e - abs(r - uR) - dent * uR * .3;
  float trou = n2(vec2(a * 6. + uS, uT * 2.)); if (trou > .62 + .35 * uK) d = -1.;     /* l'anneau se déchire en s'effaçant */
  if (d < -.04) discard;
  vec3 c = d < 0. ? uVif : (r > uR ? uClair : uVif); float al = d < 0. ? .4 * (1. + d / .04) : 1.;
  vec4 o = vec4(c, al * min(1., uK * 3.)); ${h} }`,ae=`uniform float uT; uniform float uK; uniform float uR; uniform float uS; uniform float uFiss; uniform vec3 uSombre; uniform vec3 uVif; uniform vec3 uClair; varying vec2 vP;
${m}
vec2 vor(vec2 p){ vec2 i = floor(p), f = fract(p); float m1 = 9., m2 = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = vec2(h2(i + g + uS), h2(i + g + uS + 7.)); float d = length(g + o - f); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; }
  return vec2(m1, m2); }
void main(){ float r = length(vP) / uR; if (r > 1.) discard;
  float bord = smoothstep(1., .55, r);
  vec4 o;
  if (uFiss > .5) { vec2 v = vor(vP / uR * 3.2); float f = v.y - v.x;                 /* fissures : arêtes du voronoï */
    float pul = .75 + .25 * sin(mod(uT * 7., 6.2832) + h2(floor(vP * 2.)) * 6.);
    float l = smoothstep(.09, .02, f) * bord * uK * pul;
    float brule = .55 * bord * uK;                                                   /* sol roussi, assombri */
    if (l > .3) o = vec4(l > .7 ? uClair : uVif, 1.);
    else o = vec4(uSombre * .35, brule * .75);
  } else { float g = (1. - r) * (1. - r) * uK; o = vec4(mix(uVif, uClair, g) * g * 1.6, g); }       /* lueur additive au pied */
  ${h} }`,b=`uniform float uA0; uniform float uSpan; uniform float uRi; uniform float uRo; varying vec2 vUv;
void main(){ vUv = uv; float ang = uA0 + uv.x * uSpan, rad = mix(uRi * .9, uRo * 1.1, uv.y);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(ang) * rad, 0., cos(ang) * rad, 1.); }`,x=`uniform float uT; uniform float uP; uniform float uL; uniform float uS; uniform float uRi; uniform float uRo; uniform float uEp; uniform vec3 uSombre; uniform vec3 uVif; uniform vec3 uClair; uniform vec3 uBlanc; varying vec2 vUv;
${m}
void main(){ float a = vUv.x, r = mix(uRi * .9, uRo * 1.1, vUv.y) / uRo;
  if (a > uP + .015) discard;
  float k = clamp((a - (uP - uL)) / max(uL, .01), 0., 1.);                        /* 0 queue, 1 tête */
  float ep = uEp * pow(max(0., sin(3.14159 * k)), .6) * smoothstep(0., .3, k);    /* effilé aux deux bouts */
  float crochet = .1 * pow(max(0., 1. - k / .25), 2.);                             /* la queue s'enroule vers l'intérieur */
  float dent = pow(abs(fract(a * 15. + uS) - .5) * 2., 4.) * ep * .55;             /* dents vers l'intérieur */
  float ext = 1. - crochet, inn = ext - ep - dent;
  float d = min(ext - r, r - inn);
  float db = min(ext + .05 - r, r - (inn - .04));                                  /* couche sombre, un peu plus large */
  float dech = n2(vec2(a * 30. + uS, r * 12.)); if (k < .3 && dech > k / .3 + .25) { d = -1.; db = -1.; }   /* la queue se déchire */
  vec3 c; float al = 1.;
  if (d > 0.) c = (ext - r) < ep * .16 ? uBlanc : ((ext - r) < ep * .45 ? uClair : uVif);   /* fil blanc, clair, aplat vers l'intérieur */
  else if (db > 0.) c = uSombre;
  else { float e = max(d, db); if (e < -.04) discard; float g = 1. + e / .04; c = uVif; al = .4 * g * g; }
  vec4 o = vec4(c, al); ${h} }`,oe=`uniform float uT; uniform float uK; uniform float uR; uniform float uS; uniform vec3 uSombre; uniform vec3 uVif; uniform vec3 uClair; uniform vec3 uBlanc; varying vec2 vP;
${m}
void main(){ float r = length(vP), a = atan(vP.y, vP.x) + uT * 9.;                  /* elle tourne */
  float n = 7., u = a / 6.28318 * n, id = floor(u), f = fract(u);
  float hk = .55 + .45 * h1(id + uS);
  float lg = pow(max(0., 1. - f), 1.6) * hk;                                       /* langues en dents de scie, couchées dans le sens du tour */
  float r0 = uR * .62, r1 = r0 + uR * .55 * lg * uK;
  float d = min(r - r0, r1 - r) / uR;
  float db = min(r - r0 * .9, r1 * 1.08 + .04 * uR - r) / uR;
  float coeur = min(r - r0, r0 + uR * .12 - r) / uR;
  vec3 c; float al = 1.;
  if (coeur > 0.) c = uBlanc; else if (d > 0.) c = f < .35 ? uClair : uVif; else if (db > 0.) c = uSombre;
  else { float e = max(d, db); if (e < -.05) discard; float g = 1. + e / .05; c = uVif; al = .4 * g * g; }
  vec4 o = vec4(c, al * min(1., uK * 2.5)); ${h} }`,se=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,ce=`uniform float uK; uniform float uCh; uniform float uS; uniform vec3 uSombre; uniform vec3 uVif; uniform vec3 uClair; uniform vec3 uBlanc; varying vec2 vUv;
${m}
void main(){ vec2 p = (vUv - .5) * 2.4; float d = -1.;
  for (int i = 0; i < 7; i++) { float fi = float(i); vec2 c = vec2(h1(uS + fi) - .5, h1(uS + fi + 9.) * .9 - .35) * (i == 0 ? 0. : 1.1);
    float r = (i == 0 ? .62 : .3 + .25 * h1(uS + fi + 4.)); d = max(d, r - length(p - c)); }     /* silhouette en chou-fleur */
  float trou = n2(p * 3.2 + uS) * .8 + .2; if (trou < 1. - uK) d = min(d, -1.);    /* il se troue en se dissipant */
  float halo = .14; if (d < -halo) discard;
  float fw = max(fwidth(d), 1e-4), cov = clamp(d / fw + .5, 0., 1.);
  vec2 l = normalize(vec2(-.5, .85)); float ec = dot(p, l) * .35 + d * 1.4;          /* éclairé du haut, chaud au cœur */
  float ch = uCh + ec * .6;
  vec3 c = ch > .85 ? uBlanc : ch > .55 ? uClair : ch > .3 ? uVif : uSombre;
  float g = clamp(1. + d / halo, 0., 1.);
  vec4 o = vec4(mix(uVif, c, cov), max(cov, .5 * g * g) * clamp(uK * 2., 0., 1.)); ${h} }`,le=`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,ue=`uniform float uT; uniform float uK; uniform float uS; uniform vec3 uVif; uniform vec3 uClair; uniform vec3 uBlanc; varying vec2 vUv;
${m}
void main(){ float u = vUv.x, v = vUv.y;
  float tir = fract(u * 9. - mod(uT * 1.6, 1.) + h1(floor(u * 9.) + uS) * .3);     /* tirets de longueurs inégales qui défilent */
  float ep = .5 - abs(v - .5); float d = min(ep * .5 - .05, (.7 - tir) * .25);
  if (u > uK || u < uK - .75) d = -1.; if (d < -.04) discard;
  float cov = clamp(d / max(fwidth(d), 1e-4) + .5, 0., 1.);
  vec3 c = ep > .32 ? uBlanc : uClair;
  vec4 o = vec4(mix(uVif, c, cov), max(cov, .45 * pow(clamp(1. + d / .04, 0., 1.), 2.))); ${h} }`,S=new s(1,1),C=new s(2,2),w=new s(1,1,64,8).translate(.5,.5,0),T=new s(1,1,48,6).translate(.5,.5,0),de=new Set([S,C,w,T]);new n(1924677),new n(3841648),new n(7783575),new n(11132092);function E(n,u,f=d,p={}){let m=(e,t,n,r=!1)=>_(e,t,n,!p.pate&&r,!!p.pate),h=(e={})=>({uT:{value:0},uSombre:{value:f.sombre},uVif:{value:f.vif},uClair:{value:f.clair},uBlanc:{value:f.blanc},...e}),g=h(),E=[],D=new r;{let e=new s(1,1).translate(.5,.5,0);D.index=e.index,D.setAttribute(`position`,e.attributes.position),D.setAttribute(`uv`,e.attributes.uv)}let O=new a(new Float32Array(3600),4),k=new a(new Float32Array(3600),4),A=new a(new Float32Array(2700),3),j=new a(new Float32Array(1800),2);for(let[t,n]of[[`aA`,O],[`aB`,k],[`aC`,A],[`aD`,j]])n.setUsage(e),D.setAttribute(t,n);D.instanceCount=900;let M=new i(D,m(ee,y,g));M.frustumCulled=!1,M.renderOrder=5,n.add(M);let N=Array.from({length:900},()=>({on:!1})),P=0;function F(e,t,n,r,i={}){let a=N[P];return P=(P+1)%900,Object.assign(a,{on:!0,t:0,x:e,y:t,z:n,taille:r,seed:Math.random()*6.2832,bend:i.bend??0,curl:i.curl??0,larg:i.larg??.26,vie:i.vie??.6,monte:i.monte??.08,style:i.style??0,pointes:i.pointes??.35,goutte:!!i.goutte,eclat:i.eclat??0,vy:i.vy??0}),a}let I=new r;{let e=new s(1,1).translate(.5,.5,0);I.index=e.index,I.setAttribute(`position`,e.attributes.position),I.setAttribute(`uv`,e.attributes.uv)}let L=new a(new Float32Array(2e3),4),R=new a(new Float32Array(1500),3);for(let[t,n]of[[`aE`,L],[`aP`,R]])n.setUsage(e),I.setAttribute(t,n);I.instanceCount=500;let z=new i(I,m(te,ne,g));z.frustumCulled=!1,z.renderOrder=6,n.add(z);let B=Array.from({length:500},()=>({on:!1})),V=0;function H(e,t,n,r,i,a,o=.12,s=.5){let c=B[V];V=(V+1)%500,Object.assign(c,{on:!0,t:0,x:e,y:t,z:n,vx:r,vy:i,vz:a,taille:o,vie:s})}function U(e,t,n,r=!1){let a=new i(S,m(re,e,h({uTaille:{value:n*2.4},uK:{value:0},uR:{value:n},uS:{value:Math.random()*30},...t}),r));return a.frustumCulled=!1,a}let W=()=>Math.random(),G=()=>W()<.5?-1:1,K=new l,fe=new l,q=()=>(K.setFromMatrixColumn(u.matrixWorld,0),K.y=0,K.normalize()),J=(e,t,n,r=.5)=>{let i=q(),a=e*i.x+t*i.z;return Math.max(-1,Math.min(1,r*Math.sign(a||1)*Math.min(1,Math.abs(a)/(n*.5+.01))+(W()-.5)*.6))};function pe(e,t,n,r,i,a=.7){let o=Math.round(8+r*6);for(let s=0;s<o;s++){let o=W()*6.28,s=r*(.55+W()*.5),c=e+Math.sin(o)*s,l=n+Math.cos(o)*s,u=W(),d=u<.2?1:u<.55?.62:.36,f=J(c-e,l-n,r);F(c,t,l,i*d*(.8+W()*.4),{bend:f,curl:(W()<.55?-1:1)*Math.sign(f)*(.4+W()*.6),larg:d>.9?.2:d>.5?.22:.24,vie:a*(.7+W()*.5),monte:.05+W()*.07,goutte:d>.5&&W()<.45,pointes:.3+W()*.25})}for(let s=0;s<Math.round(o*.7);s++){let o=W()*6.28,s=r*(.95+W()*.2),c=e+Math.sin(o)*s,l=n+Math.cos(o)*s;F(c,t,l,i*(.16+W()*.1),{style:2,bend:J(c-e,l-n,r,1.2),larg:.22,vie:a*.55,monte:.04})}for(let a=0;a<18;a++){let a=W()*6.28,o=r*W();H(e+Math.sin(a)*o,t+W()*i*.4,n+Math.cos(a)*o,(W()-.5)*1.5,3+W()*4,(W()-.5)*1.5,.1+W()*.08,.5+W()*.5)}Q(e,t,n,r*1.4,a*.9,!1)}function me(e,t,n,r,i,a=.6){let o=Math.round(10+r*8),s=G()*.25;for(let c=0;c<o;c++){let o=W()*6.28,c=r*Math.sqrt(W())*.9,l=e+Math.sin(o)*c,u=n+Math.cos(o)*c,d=1-c/r;F(l,t,u,i*(.3+.9*d*d+W()*.25),{style:1,bend:J(l-e,u-n,r,.45)+s,curl:0,larg:.2+W()*.08,vie:a*(.6+W()*.5),monte:.04+W()*.05,pointes:.5})}for(let a=0;a<24;a++)H(e+(W()-.5)*r,t+W()*i*.5,n+(W()-.5)*r,(W()-.5)*3,4+W()*5,(W()-.5)*3,.09+W()*.07,.4+W()*.4);Q(e,t,n,r*1.5,a,!1)}function he(e,t,n,r,i,a=.9){F(e,t,n,i,{bend:G()*.15,curl:G()*.8,larg:.32,vie:a,monte:.07,goutte:!0,pointes:.45,eclat:.3}),F(e+.15,t,n-.1,i*.7,{bend:G()*.4,curl:G()*.6,larg:.3,vie:a*.9,monte:.06});for(let o=0;o<10;o++){let o=W()*6.28,s=r*(.5+W()*.5),c=e+Math.sin(o)*s,l=n+Math.cos(o)*s;F(c,t,l,i*(.2+W()*.2),{bend:J(c-e,l-n,r),curl:G()*.5,larg:.3,vie:a*.7,monte:.05})}Z(e,t+i*.45,n,r*.55,a*.8,1.2),Z(e,t+i*.25,n,r*.8,a*.7,.8);for(let r=0;r<20;r++)H(e+(W()-.5)*.6,t+W()*i,n+(W()-.5)*.6,(W()-.5)*2,3+W()*5,(W()-.5)*2,.1,.7);Q(e,t,n,r*1.3,a,!1)}function Y(e,t,r,a,o,s=0,c=1.2){let l=new i(C,m(se,ce,h({uK:{value:1},uCh:{value:1},uS:{value:W()*6.28}})));l.renderOrder=6,l.frustumCulled=!1,l.visible=!1,n.add(l),E.push({m:l,t:-s,vie:o,maj(n,i){if(n.t<0)return;l.visible=!0;let o=n.t/n.vie,s=l.material.uniforms;l.quaternion.copy(u.quaternion),l.position.set(e,t+c*n.t,r),l.scale.setScalar(a*(.3+.7*(1-(1-Math.min(1,o*3.5))**3))*(1+.15*o)),s.uCh.value=1.05-o*1.1,s.uK.value=o<.55?1:1-(o-.55)/.45}})}let ge=Y;function X(e,r,a,s,c,l,u=1.6,d=1){let f=[],p=[],g=[];for(let e=0;e<=80;e++){let t=e/80,n=t*u*6.283*d,r=s*(1-.35*t),i=t*c;for(let e of[0,1])f.push(Math.sin(n)*r,i+(e-.5)*.22,Math.cos(n)*r),p.push(t,e);if(e<80){let t=e*2;g.push(t,t+1,t+2,t+1,t+3,t+2)}}let _=new o;_.setAttribute(`position`,new t(f,3)),_.setAttribute(`uv`,new t(p,2)),_.setIndex(g);let v=new i(_,m(le,ue,h({uK:{value:0},uS:{value:W()*6}})));v.position.set(e,r,a),v.frustumCulled=!1,v.renderOrder=6,n.add(v),E.push({m:v,t:0,vie:l,maj(e,t){let n=e.t/e.vie,r=v.material.uniforms;r.uT.value=e.t,r.uK.value=Math.min(1.75,n*2.6),v.rotation.y+=2.5*d*t,v.scale.setScalar(1+n*.4)}})}function _e(e,t,n,r,i,a=.9){F(e,t,n,i,{style:3,bend:0,curl:0,larg:.13,vie:a,monte:.07,pointes:0});for(let o=0;o<6;o++){let s=o/6*6.28+W()*.6,c=r*(.18+W()*.15);F(e+Math.sin(s)*c,t,n+Math.cos(s)*c,i*(.45+W()*.3),{bend:(W()-.5)*.5,curl:G()*.6,larg:.3,vie:a*(.75+W()*.3),monte:.05,goutte:W()<.5})}for(let o=0;o<16;o++){let o=W()*6.28,s=r*(.55+W()*.4),c=e+Math.sin(o)*s,l=n+Math.cos(o)*s;F(c,t,l,i*(.12+W()*.14),{style:1,bend:J(c-e,l-n,r,.8),larg:.2,vie:a*(.5+W()*.3),monte:.03})}X(e,t+i*.05,n,r*.55,i*.9,a*.85,1.7,1),X(e,t+i*.1,n,r*.7,i*.7,a*.75,1.3,-1);for(let i=0;i<5;i++){let i=W()*6.28,o=r*(.4+W()*.4);Y(e+Math.sin(i)*o,t+r*.2,n+Math.cos(i)*o,r*(.3+W()*.2),a*(.6+W()*.3),W()*.08,.4)}for(let a=0;a<24;a++)H(e+(W()-.5)*r*.5,t+W()*i*.7,n+(W()-.5)*r*.5,(W()-.5)*2,4+W()*6,(W()-.5)*2,.1+W()*.07,.6+W()*.5);Q(e,t,n,r*1.1,a*1.2,!0),Q(e,t,n,r*2.2,a,!1)}function ve(e,t,n,r,i,a=.7){Y(e,t+r*.45,n,r*.9,a,0,.6);for(let i=0;i<7;i++){let i=W()*6.28,o=r*(.25+W()*.35);Y(e+Math.sin(i)*o,t+r*(.25+W()*.6),n+Math.cos(i)*o,r*(.4+W()*.3),a*(.7+W()*.5),W()*.07,.5+W()*.8)}for(let o=0;o<12;o++){let s=o/12*6.28+W()*.3,c=r*.3,l=e+Math.sin(s)*c,u=n+Math.cos(s)*c;F(l,t,u,i*(.4+W()*.6),{style:1,bend:J(l-e,u-n,r*.4,1.6),larg:.18,vie:a*(.35+W()*.25),monte:.03})}Z(e,t+.15,n,r*.5,a*.5,0);let o=E[E.length-1],s=o.maj;o.maj=(e,t)=>{s(e,t),o.m.scale.setScalar(1+e.t/e.vie*2.6)};for(let r=0;r<34;r++){let r=W()*6.28,a=4+W()*6;H(e,t+.3+W()*i*.3,n,Math.sin(r)*a,2+W()*5,Math.cos(r)*a,.1+W()*.07,.45+W()*.35)}Q(e,t,n,r*1.3,a*1.4,!0),Q(e,t,n,r*2.4,a*.8,!1)}function Z(e,t,r,i,a,o=0){let s=U(ie,{uE:{value:i*.09}},i);s.rotation.x=-Math.PI/2,s.position.set(e,t,r),n.add(s),E.push({m:s,t:0,vie:a,maj(e,t){let n=e.t/e.vie;s.material.uniforms.uK.value=n<.15?n/.15:1-(n-.15)/.85,s.position.y+=o*t,s.scale.setScalar(1+n*.35)}})}function Q(e,t,r,i,a,o,s=!1){let c=U(ae,{uFiss:{value:+!!o}},i,!o);c.rotation.x=-Math.PI/2,c.position.set(e,t+.02,r),c.renderOrder=o?3:2,n.add(c);let l={m:c,t:0,vie:a,tenu:s,fin:-1,maj(e){let t=e.tenu?e.fin<0?Math.min(1,e.t/.2):1-(e.t-e.fin)/.4:e.t<.08?e.t/.08:1-(e.t-.08)/(e.vie-.08);c.material.uniforms.uK.value=Math.max(0,t),e.tenu&&e.fin>=0&&e.t-e.fin>.4&&(e.mort=!0)}};return E.push(l),l}function $(e,t,n,r){let i=Q(e,t,n,r,99,!0,!0),a=Q(e,t,n,r*1.2,99,!1,!0),o=0,s=!1;return E.push({t:0,vie:999,maj(i,a){if(s)i.mort=!0;else for(o+=a*(6+r*6);o>1;){o--;let i=W()*6.28,a=r*Math.sqrt(W())*.85,s=e+Math.sin(i)*a,c=n+Math.cos(i)*a;F(s,t,c,.35+W()*.45*(1-a/r),{bend:J(s-e,c-n,r,.5),curl:G()*.5,larg:.3,vie:.35+W()*.3,monte:.05,pointes:.3}),W()<.3&&H(s,t+.2,c,0,2+W()*2,0,.08,.5)}}}),{eteindre(){s=!0,i.fin=i.t,a.fin=a.t}}}function ye(e,t,n,r){let i=Q(e,t,n,r*1.3,99,!1,!0),a=0,o=!1;return E.push({t:0,vie:999,maj(i,s){if(o)i.mort=!0;else for(a+=s*(10+r*8);a>1;){a--;let i=W()*6.28,o=r*(.7+W()*.3),s=e+Math.sin(i)*o,c=n+Math.cos(i)*o,l=J(s-e,c-n,r,1);F(s,t,c,.4+W()*.5,{bend:l,curl:-Math.sign(l)*(.6+W()*.4),larg:.28,vie:.4+W()*.35,monte:.06,goutte:W()<.25})}}}),{eteindre(){o=!0,i.fin=i.t}}}function be(e,t,r,a,o,s,c=2.4,l=1,u=.34,d=0,f=!1,p=0){let g=(o,s,u,f,g)=>{let _=new i(w,m(b,x,h({uA0:{value:-c/2},uSpan:{value:c},uRi:{value:o},uRo:{value:s},uP:{value:0},uL:{value:.6},uS:{value:W()*30},uEp:{value:u}})));_.position.set(e,t,r),_.rotation.set(d,a,p,`YXZ`),l<0&&(_.scale.x=-1),_.frustumCulled=!1,_.renderOrder=5,n.add(_),E.push({m:_,t:-f,vie:g,maj(n){let i=Math.max(0,n.t)/n.vie,o=_.material.uniforms;if(_.visible=n.t>=0,o.uT.value=performance.now()/1e3,o.uP.value=Math.min(1,i/.4),o.uL.value=i<.4?.6:Math.max(0,.6*(1-(i-.4)/.6)),n.t>=0&&i<.45&&W()<.5&&p){let e=-c/2+o.uP.value*c,t=s*.95,n=_.localToWorld(fe.set(Math.sin(e)*t,0,Math.cos(e)*t)),r=_.position;H(n.x,n.y,n.z,(n.x-r.x)*2,(n.y-r.y)*2+1,(n.z-r.z)*2,.09,.35)}else if(n.t>=0&&i<.45&&W()<.5){let n=a-c/2*l+o.uP.value*c*l,i=s*.95;H(e+Math.sin(n)*i,t+(W()-.5)*.3,r+Math.cos(n)*i,Math.sin(n)*3,1+W()*2,Math.cos(n)*3,.09,.35)}}})};g(o,s,.42,0,u),f&&g(o*.8,s*.82,.3,.05,u*.9)}function xe(e,t,r,a,o,s=`A`){let l=new c;l.position.set(e,t,r),l.rotation.y=a,n.add(l);let u=-1;if(s===`B`){let e=U(oe,{},o);l.add(e)}else for(let e=0;e<3;e++)for(let[t,n,r]of[[o*.5,o,.4],[o*.42,o*.8,.3]]){let a=new i(T,m(b,x,h({uA0:{value:e*2.094+(n<o?.5:0)},uSpan:{value:1.8},uRi:{value:t},uRo:{value:n},uP:{value:1},uL:{value:.95},uS:{value:W()*30},uEp:{value:r}})));a.rotation.x=Math.PI/2,a.frustumCulled=!1,a.renderOrder=5,l.add(a)}let d={t:0,vie:999,maj(e,t){let n=u<0?Math.min(1,e.t/.12):Math.max(0,1-(e.t-u)/.15);if(s===`B`){let t=l.children[0].material.uniforms;t.uK.value=n,t.uT.value=e.t}else l.rotation.z-=15*t,l.children.forEach(t=>{t.material.uniforms.uT.value=e.t,t.scale.setScalar(.6+.4*n)});if(W()<.5*n){let e=W()*6.28,t=q(),n=l.position;H(n.x+t.x*Math.cos(e)*o,n.y+Math.sin(e)*o,n.z+t.z*Math.cos(e)*o,t.x*Math.cos(e+1.57)*4,Math.sin(e+1.57)*4,t.z*Math.cos(e+1.57)*4,.09,.3)}u>=0&&n<=0&&(e.mort=!0)},m:l};return E.push(d),{g:l,eteindre(){u<0&&(u=d.t)}}}function Se(e){g.uT.value+=e;for(let t=0;t<900;t++){let n=N[t];if(!n.on){k.setX(t,0),j.setX(t,0);continue}n.t+=e;let r=n.t/n.vie;if(r>=1){n.on=!1,k.setX(t,0),j.setX(t,0);continue}n.y+=n.vy*e;let i=1-(1-Math.min(1,n.t/n.monte))**3,a=r>.5?1-((r-.5)/.5)**1.5:1,o=n.t<n.monte*1.6?1+.18*Math.sin(Math.min(1,n.t/(n.monte*1.6))*Math.PI):1;O.setXYZW(t,n.seed,n.bend,n.curl,n.larg),k.setXYZW(t,i*a*o,n.style,n.goutte&&r<.7?-1:n.eclat*(1-r),n.pointes),A.setXYZ(t,n.x,n.y,n.z),j.setXY(t,n.taille,1)}O.needsUpdate=k.needsUpdate=A.needsUpdate=j.needsUpdate=!0;for(let t=0;t<500;t++){let n=B[t];if(!n.on){L.setX(t,0);continue}n.t+=e;let r=n.t/n.vie;r>=1?(n.on=!1,L.setX(t,0)):(n.vy-=2*e,n.x+=n.vx*e,n.y+=n.vy*e,n.z+=n.vz*e,L.setXY(t,1-r*r,n.taille*(1+Math.min(2,Math.abs(n.vy)*.25))),R.setXYZ(t,n.x,n.y,n.z))}L.needsUpdate=R.needsUpdate=!0;for(let t=E.length-1;t>=0;t--){let r=E[t];r.t+=e,r.maj?.(r,e),(r.mort||!r.tenu&&r.vie<900&&r.t>r.vie)&&(r.m&&(n.remove(r.m),r.m.traverse?.(e=>{e.material&&v(e.material),e.geometry&&!de.has(e.geometry)&&e.geometry.dispose()})),E.splice(t,1))}}return{maj:Se,langue:F,etincelle:H,pilier:_e,explosion:ve,fumee:ge,nuage:Y,ruban:X,eruptionS:pe,eruptionPics:me,colonne:he,anneau:Z,sol:Q,flaqueFissures:$,flaqueCouronne:ye,croissant:be,roue:xe,mL:M,mE:z}}export{f as n,E as r,p as t};