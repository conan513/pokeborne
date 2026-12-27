import{A as e,U as t,qa as n,ta as r}from"./three.core-Dp-eO7LC.js";import{n as i}from"./three.module-CeBcbHWR.js";var a={fond:666163,corps:1329242,ecume:5209987,bord:.14,trainees:.4,vitesse:.045,iles:.93},o={value:0};function s(e){o.value=e}function c(t){let n=t.attributes.position.count,r=new Float32Array(n);for(let e=1;e<n;e++)r[e]=1;return t.setAttribute(`aBord`,new e(r,1)),t}function l(e={}){let s=e=>new t(e),c=new r({transparent:!0,depthWrite:!1,fog:!0,polygonOffset:!0,polygonOffsetFactor:-3,uniforms:n.merge([i.fog,{uFond:{value:s(e.fond??a.fond)},uCorps:{value:s(e.corps??a.corps)},uEcume:{value:s(a.ecume)},uBord:{value:a.bord},uTr:{value:a.trainees},uV:{value:a.vitesse},uOp:{value:e.opacite??.92},uVolt:{value:0},uT:{value:0},uIles:{value:a.iles}}]),vertexShader:`attribute float aBord; varying float vBord; varying vec3 vW;
#include <fog_pars_vertex>
      void main(){ vBord = aBord; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
      }`,fragmentShader:`uniform vec3 uFond, uCorps, uEcume; uniform float uBord, uTr, uV, uOp, uVolt, uT, uIles; varying float vBord; varying vec3 vW;
#include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec2 p = vW.xz;
        // corps : deux tons (le plus sombre en taches lentes)
        // (bruit tordu sur deux octaves : un seul bruit de valeur coupait la flaque d'une ligne presque droite)
        vec2 wp = p * .45 + vec2(n(p * .7 + 3.1), n(p * .7 + 8.7)) * 1.8 + uT * uV * .6;
        float b = n(wp) * .65 + n(wp * 2.3 + 1.7) * .35;
        vec3 col = mix(uFond, uCorps, smoothstep(.4, .47, b));
        // traînées d'écume : bruit étiré qui dérive, seuillé net
        vec2 q = vec2(p.x * .9 + p.y * .35, p.y * 2.6 - p.x * .2) + vec2(uT * uV, uT * uV * .4);
        float s = n(q * 1.3) * .65 + n(q * 3.1 + 7.) * .35;
        float tr = step(1. - uTr * .32, s) * (1. - step(1. - uTr * .32 + .05, s));       // filaments (bord du seuil)
        tr += step(uIles, n(q * 2.2 + 3.)) * .9;                                          // petites îles d'écume
        // liseré d'écume : suit le contour, ondulé
        float wob = (n(p * 2.5 + uT * .25) - .5) * .12;
        float bord = step(1. - uBord + wob, vBord);
        float ec = clamp(max(tr * step(vBord, .9), bord), 0., 1.);
        // électrifiée (câbles) : toujours en aplats nets — l'eau s'éclaircit d'un ton, l'écume vire au cyan, des arcs crépitent
        float v = step(.01, uVolt); col = mix(col, mix(vec3(.04, .26, .36), vec3(.07, .38, .5), step(.5, n(p * 1.4 + uT * 3.))), v);
        col = mix(col, mix(uEcume, vec3(.42, .94, 1.), v), ec);
        float arc = 1. - step(.04, abs(n(p * 3.2 + vec2(uT * 9., -uT * 7.)) - .5));       // lignes nettes qui sautent
        arc = max(arc, step(.9, n(p * 7. + uT * 25.)));                                    // étincelles en points
        col = mix(col, vec3(.9, 1., 1.), arc * v * step(.25, h(floor(vec2(uT * 18.)))));
        gl_FragColor = vec4(col, uOp);
#include <fog_fragment>
      }`});return c.uniforms.uT=o,c}export{l as n,s as r,c as t};