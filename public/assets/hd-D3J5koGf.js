import{a as e}from"./url-zDqMDfmh.js";import{$r as t,E as n,Ja as r,Rn as i,U as a,Wi as o,Xa as s,Yt as c,_r as l,ar as u,bt as d,ct as f,do as p,dr as m,ft as h,io as g,ir as _,jr as v,no as y,or as b,qa as x,qt as S,ro as C,ta as w,yt as T}from"./three.core-Dp-eO7LC.js";import{a as E,i as D,o as O,r as ee}from"./UnrealBloomPass-DE-JrRhX.js";import{$ as te,L as k,M as A,P as ne,_ as j,a as M,g as N,lt as P,mt as re,pt as ie,w as ae}from"./render-BTZRGU_W.js";import{m as F}from"./arena-ByyEQJfC.js";var I=matchMedia(`(pointer: coarse)`).matches?56:90;function L(e=256,n=3){let r=n,a=()=>(r=r*16807%2147483647)/2147483647,s=[8,16,32,64].map(e=>{let t=new Float32Array(e*e);for(let e=0;e<t.length;e++)t[e]=a();return{n:e,g:t}}),c=new Uint8Array(e*e*4),l=e=>e*e*(3-2*e);for(let t=0;t<e;t++)for(let n=0;n<e;n++){let r=0,i=.5,a=0;for(let{n:o,g:c}of s){let s=n/e*o,u=t/e*o,d=Math.floor(s),f=Math.floor(u),p=l(s-d),m=l(u-f),h=(e,t)=>c[(t+o)%o*o+(e+o)%o],g=h(d,f)*(1-p)+h(d+1,f)*p,_=h(d,f+1)*(1-p)+h(d+1,f+1)*p;r+=(g*(1-m)+_*m)*i,a+=i,i*=.5}let o=Math.round(r/a*255),u=(t*e+n)*4;c[u]=c[u+1]=c[u+2]=o,c[u+3]=255}let u=new h(c,e,e,t);return u.wrapS=u.wrapT=o,u.magFilter=u.minFilter=i,u.needsUpdate=!0,u}var R=L(),oe=6,z={uTint:{value:new C(1,1,1)},uT:{value:0},uFlash:{value:0},uBreath:{value:1},uCam:{value:new C},uRests:{value:Array.from({length:oe},()=>new g(0,0,0,0))}};function B(e,t,n,r,i,o=4,s=.3){let c=new w({transparent:!0,depthWrite:!1,fog:!1,side:2,uniforms:{...z,uN:{value:R},uCut:{value:s},uAmp:{value:o},uY:{value:e},uOp:{value:t},uScale:{value:n},uDrift:{value:r},uCol:{value:new a(i)}},vertexShader:`uniform sampler2D uN; uniform float uT, uAmp, uScale; uniform vec2 uDrift; varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position, 1.);
        float h = texture2D(uN, w.xz * uScale * .35 + uDrift * uT * .5).r * .7 + texture2D(uN, w.xz * uScale * .9 - uDrift.yx * uT).r * .3;
        w.y += (h - .5) * 2. * uAmp; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,fragmentShader:`uniform sampler2D uN; uniform float uT, uFlash, uBreath, uY, uOp, uScale, uCut; uniform vec2 uDrift; uniform vec3 uCol, uCam, uTint; uniform vec4 uRests[${oe}]; varying vec3 vW;
      void main(){
        vec2 p = vW.xz * uScale;
        float n = texture2D(uN, p + uDrift * uT).r * .5 + texture2D(uN, p * 2.3 + vec2(.37, .71) - uDrift.yx * uT * 1.7).r * .3 + texture2D(uN, p.yx * 5.1 + uDrift * uT * 2.6).r * .2;
        float a = smoothstep(uCut, uCut + .48, n) * uOp * uBreath;
        // on ne voit pas le plan « par la tranche » : fondu quand la caméra le traverse, et au loin
        float dy = abs(uCam.y - vW.y); a *= smoothstep(.4, 4., dy);
        float d = length(vW.xz - uCam.xz); a *= 1. - smoothstep(110., 250., d);
        // la brume s'écarte autour des points de repos
        for (int i = 0; i < ${oe}; i++) { vec4 r = uRests[i]; if (r.w > 0.) a *= mix(1., smoothstep(r.w * .35, r.w, length(vW.xz - r.xy)), step(abs(vW.y - r.z), 12.)); }
        vec3 c = uCol * uTint * (1. + uFlash * 1.8) * (.75 + n * .5);
        gl_FragColor = vec4(c, a);
      }`});c.forceSinglePass=!0;let l=new u(new v(560,560,I,I),c);return l.rotation.x=-Math.PI/2,l.position.y=e,l.renderOrder=2,l.frustumCulled=!1,l.userData.op=t,l}var V={group:null,tint:z.uTint.value};function se(e){if(V.group)for(let t of V.group.children)t.visible=!(e>=3&&t.userData.op<.15)}ae.push(se);function ce(t=[],n=``){let r=new S;if(r.name=`brume`,n===`ascension`){for(let[e,t,n,i]of[[-172,.9,.0035,[.004,.002]],[-162,.8,.0045,[-.003,.004]],[-153,.62,.0055,[.005,-.002]]])r.add(B(e,t,n,i,2765904,8));for(let[e,t,n,i,a]of[[-128,.42,.006,[.006,.003],.42],[-108,.32,.008,[-.007,.004],.5],[-86,.2,.01,[.008,-.005],.56],[-64,.14,.011,[-.006,.007],.6],[-44,.1,.012,[.009,.004],.62],[-24,.08,.013,[-.008,-.005],.64]])r.add(B(e,t,n,i,5003382,3.5,a));return P.add(r),V.group=r,se(N.palier),r}for(let[e,t,n,i]of[[-92,.85,.004,[.004,.002]],[-80,.75,.005,[-.003,.004]],[-70,.6,.006,[.005,-.002]]])r.add(B(e,t,n,i,2897486,7));for(let[e,t,n,i]of[[-59.1,.38,.012,[.008,.003]],[-57.6,.3,.016,[-.006,.006]],[-55.4,.2,.02,[.01,-.004]]])r.add(B(e,t,n,i,5595258,1.6));if(r.add(B(-44,.14,.008,[.006,.006],4871536,5)),new URLSearchParams(e()).get(`brume`)===`hq`)for(let e=-94;e<=-61;e+=3)r.add(B(e,.22,.006+(e+94)*1e-4,[.004*Math.sin(e),.003*Math.cos(e)],3424346));return t.slice(0,oe).forEach((e,t)=>z.uRests.value[t].set(e.x,e.z,e.y,9)),P.add(r),V.group=r,se(N.palier),r}function le(e,t){if(V.group){z.uT.value=e,z.uFlash.value=t,z.uBreath.value=.85+.15*Math.sin(e*.11)+.08*Math.sin(e*.37),z.uCam.value.copy(A.position);for(let e of V.group.children)e.position.x=A.position.x,e.position.z=A.position.z}}var H={name:`GTAOShader`,defines:{PERSPECTIVE_CAMERA:1,SAMPLES:16,NORMAL_VECTOR_TYPE:1,DEPTH_SWIZZLING:`x`,SCREEN_SPACE_RADIUS:0,SCREEN_SPACE_RADIUS_SCALE:100,SCENE_CLIP_BOX:0},uniforms:{tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new y},cameraNear:{value:null},cameraFar:{value:null},cameraProjectionMatrix:{value:new _},cameraProjectionMatrixInverse:{value:new _},cameraWorldMatrix:{value:new _},radius:{value:.25},distanceExponent:{value:1},thickness:{value:1},distanceFallOff:{value:1},scale:{value:1},sceneBoxMin:{value:new C(-1,-1,-1)},sceneBoxMax:{value:new C(1,1,1)}},vertexShader:`

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		varying vec2 vUv;
		uniform highp sampler2D tNormal;
		uniform highp sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform float cameraNear;
		uniform float cameraFar;
		uniform mat4 cameraProjectionMatrix;
		uniform mat4 cameraProjectionMatrixInverse;
		uniform mat4 cameraWorldMatrix;
		uniform float radius;
		uniform float distanceExponent;
		uniform float thickness;
		uniform float distanceFallOff;
		uniform float scale;
		#if SCENE_CLIP_BOX == 1
			uniform vec3 sceneBoxMin;
			uniform vec3 sceneBoxMax;
		#endif

		#include <common>
		#include <packing>

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(vec3(ao), 1.)
		#endif

		vec3 getViewPosition( const in vec2 screenPosition, const in float depth ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				vec4 clipSpacePosition = vec4( vec2( screenPosition ) * 2.0 - 1.0, depth, 1.0 );
			#else
				vec4 clipSpacePosition = vec4( vec3( screenPosition, depth ) * 2.0 - 1.0, 1.0 );
			#endif
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}

		float getDepth(const vec2 uv) {
			return textureLod(tDepth, uv.xy, 0.0).DEPTH_SWIZZLING;
		}

		float fetchDepth(const ivec2 uv) {
			return texelFetch(tDepth, uv.xy, 0).DEPTH_SWIZZLING;
		}

		float getViewZ(const in float depth) {
			#if PERSPECTIVE_CAMERA == 1
				return perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
			#else
				return orthographicDepthToViewZ(depth, cameraNear, cameraFar);
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ? ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz : -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ? ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz : -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
			#if NORMAL_VECTOR_TYPE == 2
				return normalize(textureLod(tNormal, uv, 0.).rgb);
			#elif NORMAL_VECTOR_TYPE == 1
				return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
			#else
				return computeNormalFromDepth(uv);
			#endif
		}

		vec3 getSceneUvAndDepth(vec3 sampleViewPos) {
			vec4 sampleClipPos = cameraProjectionMatrix * vec4(sampleViewPos, 1.);
			vec2 sampleUv = sampleClipPos.xy / sampleClipPos.w * 0.5 + 0.5;
			float sampleSceneDepth = getDepth(sampleUv);
			return vec3(sampleUv, sampleSceneDepth);
		}

		void main() {
			float depth = getDepth(vUv.xy);

			#ifdef USE_REVERSED_DEPTH_BUFFER
				if (depth <= 0.0) {
					discard;
					return;
				}
			#else
				if (depth >= 1.0) {
					discard;
					return;
				}
			#endif
			
			vec3 viewPos = getViewPosition(vUv, depth);
			vec3 viewNormal = getViewNormal(vUv);

			float radiusToUse = radius;
			float distanceFalloffToUse = thickness;
			#if SCREEN_SPACE_RADIUS == 1
				float radiusScale = getViewPosition(vec2(0.5 + float(SCREEN_SPACE_RADIUS_SCALE) / resolution.x, 0.0), depth).x;
				radiusToUse *= radiusScale;
				distanceFalloffToUse *= radiusScale;
			#endif

			#if SCENE_CLIP_BOX == 1
				vec3 worldPos = (cameraWorldMatrix * vec4(viewPos, 1.0)).xyz;
				float boxDistance = length(max(vec3(0.0), max(sceneBoxMin - worldPos, worldPos - sceneBoxMax)));
				if (boxDistance > radiusToUse) {
					discard;
					return;
				}
			#endif

			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
			vec3 randomVec = noiseTexel.xyz * 2.0 - 1.0;
			vec3 tangent = normalize(vec3(randomVec.xy, 0.));
			vec3 bitangent = vec3(-tangent.y, tangent.x, 0.);
			mat3 kernelMatrix = mat3(tangent, bitangent, vec3(0., 0., 1.));

			const int DIRECTIONS = SAMPLES < 30 ? 3 : 5;
			const int STEPS = (SAMPLES + DIRECTIONS - 1) / DIRECTIONS;
			float ao = 0.0;
			for (int i = 0; i < DIRECTIONS; ++i) {

				float angle = float(i) / float(DIRECTIONS) * PI;
				vec4 sampleDir = vec4(cos(angle), sin(angle), 0., 0.5 + 0.5 * noiseTexel.w);
				sampleDir.xyz = normalize(kernelMatrix * sampleDir.xyz);

				vec3 viewDir = normalize(-viewPos.xyz);
				vec3 sliceBitangent = normalize(cross(sampleDir.xyz, viewDir));
				vec3 sliceTangent = cross(sliceBitangent, viewDir);
				vec3 normalInSlice = normalize(viewNormal - sliceBitangent * dot(viewNormal, sliceBitangent));

				vec3 tangentToNormalInSlice = cross(normalInSlice, sliceBitangent);
				vec2 cosHorizons = vec2(dot(viewDir, tangentToNormalInSlice), dot(viewDir, -tangentToNormalInSlice));

				for (int j = 0; j < STEPS; ++j) {
					vec3 sampleViewOffset = sampleDir.xyz * radiusToUse * sampleDir.w * pow(float(j + 1) / float(STEPS), distanceExponent);

					vec3 sampleSceneUvDepth = getSceneUvAndDepth(viewPos + sampleViewOffset);
					vec3 sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					vec3 viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.x += max(0., (sampleCosHorizon - cosHorizons.x) * mix(1., 2. / float(j + 2), distanceFallOff));
					}

					sampleSceneUvDepth = getSceneUvAndDepth(viewPos - sampleViewOffset);
					sampleSceneViewPos = getViewPosition(sampleSceneUvDepth.xy, sampleSceneUvDepth.z);
					viewDelta = sampleSceneViewPos - viewPos;
					if (abs(viewDelta.z) < thickness) {
						float sampleCosHorizon = dot(viewDir, normalize(viewDelta));
						cosHorizons.y += max(0., (sampleCosHorizon - cosHorizons.y) * mix(1., 2. / float(j + 2), distanceFallOff));
					}
				}

				vec2 sinHorizons = sqrt(1. - cosHorizons * cosHorizons);
				float nx = dot(normalInSlice, sliceTangent);
				float ny = dot(normalInSlice, viewDir);
				float nxb = 1. / 2. * (acos(cosHorizons.y) - acos(cosHorizons.x) + sinHorizons.x * cosHorizons.x - sinHorizons.y * cosHorizons.y);
				float nyb = 1. / 2. * (2. - cosHorizons.x * cosHorizons.x - cosHorizons.y * cosHorizons.y);
				float occlusion = nx * nxb + ny * nyb;
				ao += occlusion;
			}

			ao = clamp(ao / float(DIRECTIONS), 0., 1.);
		#if SCENE_CLIP_BOX == 1
			ao = mix(ao, 1., smoothstep(0., radiusToUse, boxDistance));
		#endif
			ao = pow(ao, scale);

			gl_FragColor = FRAGMENT_OUTPUT;
		}`},U={name:`GTAODepthShader`,defines:{PERSPECTIVE_CAMERA:1},uniforms:{tDepth:{value:null},cameraNear:{value:null},cameraFar:{value:null}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		uniform sampler2D tDepth;
		uniform float cameraNear;
		uniform float cameraFar;
		varying vec2 vUv;

		#include <packing>

		float getLinearDepth( const in vec2 screenPosition ) {
			#if PERSPECTIVE_CAMERA == 1
				float fragCoordZ = texture2D( tDepth, screenPosition ).x;
				float viewZ = perspectiveDepthToViewZ( fragCoordZ, cameraNear, cameraFar );
				return viewZToOrthographicDepth( viewZ, cameraNear, cameraFar );
			#else
				return texture2D( tDepth, screenPosition ).x;
			#endif
		}

		void main() {
			float depth = getLinearDepth( vUv );
			gl_FragColor = vec4( vec3( 1.0 - depth ), 1.0 );

		}`},ue={name:`GTAOBlendShader`,uniforms:{tDiffuse:{value:null},intensity:{value:1}},vertexShader:`
		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`
		uniform float intensity;
		uniform sampler2D tDiffuse;
		varying vec2 vUv;

		void main() {
			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = vec4(mix(vec3(1.), texel.rgb, intensity), texel.a);
		}`};function de(e=5){let t=Math.floor(e)%2==0?Math.floor(e)+1:Math.floor(e),n=fe(t),r=n.length,i=new Uint8Array(r*4);for(let e=0;e<r;++e){let t=n[e],a=2*Math.PI*t/r,o=new C(Math.cos(a),Math.sin(a),0).normalize();i[e*4]=(o.x*.5+.5)*255,i[e*4+1]=(o.y*.5+.5)*255,i[e*4+2]=127,i[e*4+3]=255}let a=new h(i,t,t);return a.wrapS=o,a.wrapT=o,a.needsUpdate=!0,a}function fe(e){let t=Math.floor(e)%2==0?Math.floor(e)+1:Math.floor(e),n=t*t,r=Array(n).fill(0),i=Math.floor(t/2),a=t-1;for(let e=1;e<=n;)i===-1&&a===t?(a=t-2,i=0):(a===t&&(a=0),i<0&&(i=t-1)),r[i*t+a]===0?(r[i*t+a]=e++,a++,i--):(a-=2,i++);return r}var W={name:`PoissonDenoiseShader`,defines:{SAMPLES:16,SAMPLE_VECTORS:pe(16,2,1),NORMAL_VECTOR_TYPE:1,DEPTH_VALUE_SOURCE:0},uniforms:{tDiffuse:{value:null},tNormal:{value:null},tDepth:{value:null},tNoise:{value:null},resolution:{value:new y},cameraProjectionMatrixInverse:{value:new _},lumaPhi:{value:5},depthPhi:{value:5},normalPhi:{value:5},radius:{value:4},index:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {
			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
		}`,fragmentShader:`

		varying vec2 vUv;

		uniform sampler2D tDiffuse;
		uniform sampler2D tNormal;
		uniform sampler2D tDepth;
		uniform sampler2D tNoise;
		uniform vec2 resolution;
		uniform mat4 cameraProjectionMatrixInverse;
		uniform float lumaPhi;
		uniform float depthPhi;
		uniform float normalPhi;
		uniform float radius;
		uniform int index;

		#include <common>
		#include <packing>

		#ifndef SAMPLE_LUMINANCE
		#define SAMPLE_LUMINANCE dot(vec3(0.2125, 0.7154, 0.0721), a)
		#endif

		#ifndef FRAGMENT_OUTPUT
		#define FRAGMENT_OUTPUT vec4(denoised, 1.)
		#endif

		float getLuminance(const in vec3 a) {
			return SAMPLE_LUMINANCE;
		}

		const vec3 poissonDisk[SAMPLES] = SAMPLE_VECTORS;

		vec3 getViewPosition( const in vec2 screenPosition, const in float depth ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				vec4 clipSpacePosition = vec4( vec2( screenPosition ) * 2.0 - 1.0, depth, 1.0 );
			#else
				vec4 clipSpacePosition = vec4( vec3( screenPosition, depth ) * 2.0 - 1.0, 1.0 );
			#endif
			vec4 viewSpacePosition = cameraProjectionMatrixInverse * clipSpacePosition;
			return viewSpacePosition.xyz / viewSpacePosition.w;
		}

		float getDepth(const vec2 uv) {
		#if DEPTH_VALUE_SOURCE == 1
			return textureLod(tDepth, uv.xy, 0.0).a;
		#else
			return textureLod(tDepth, uv.xy, 0.0).r;
		#endif
		}

		float fetchDepth(const ivec2 uv) {
			#if DEPTH_VALUE_SOURCE == 1
				return texelFetch(tDepth, uv.xy, 0).a;
			#else
				return texelFetch(tDepth, uv.xy, 0).r;
			#endif
		}

		vec3 computeNormalFromDepth(const vec2 uv) {
			vec2 size = vec2(textureSize(tDepth, 0));
			ivec2 p = ivec2(uv * size);
			float c0 = fetchDepth(p);
			float l2 = fetchDepth(p - ivec2(2, 0));
			float l1 = fetchDepth(p - ivec2(1, 0));
			float r1 = fetchDepth(p + ivec2(1, 0));
			float r2 = fetchDepth(p + ivec2(2, 0));
			float b2 = fetchDepth(p - ivec2(0, 2));
			float b1 = fetchDepth(p - ivec2(0, 1));
			float t1 = fetchDepth(p + ivec2(0, 1));
			float t2 = fetchDepth(p + ivec2(0, 2));
			float dl = abs((2.0 * l1 - l2) - c0);
			float dr = abs((2.0 * r1 - r2) - c0);
			float db = abs((2.0 * b1 - b2) - c0);
			float dt = abs((2.0 * t1 - t2) - c0);
			vec3 ce = getViewPosition(uv, c0).xyz;
			vec3 dpdx = (dl < dr) ?  ce - getViewPosition((uv - vec2(1.0 / size.x, 0.0)), l1).xyz
									: -ce + getViewPosition((uv + vec2(1.0 / size.x, 0.0)), r1).xyz;
			vec3 dpdy = (db < dt) ?  ce - getViewPosition((uv - vec2(0.0, 1.0 / size.y)), b1).xyz
									: -ce + getViewPosition((uv + vec2(0.0, 1.0 / size.y)), t1).xyz;
			return normalize(cross(dpdx, dpdy));
		}

		vec3 getViewNormal(const vec2 uv) {
		#if NORMAL_VECTOR_TYPE == 2
			return normalize(textureLod(tNormal, uv, 0.).rgb);
		#elif NORMAL_VECTOR_TYPE == 1
			return unpackRGBToNormal(textureLod(tNormal, uv, 0.).rgb);
		#else
			return computeNormalFromDepth(uv);
		#endif
		}

		void denoiseSample(in vec3 center, in vec3 viewNormal, in vec3 viewPos, in vec2 sampleUv, inout vec3 denoised, inout float totalWeight) {
			vec4 sampleTexel = textureLod(tDiffuse, sampleUv, 0.0);
			float sampleDepth = getDepth(sampleUv);
			vec3 sampleNormal = getViewNormal(sampleUv);
			vec3 neighborColor = sampleTexel.rgb;
			vec3 viewPosSample = getViewPosition(sampleUv, sampleDepth);

			float normalDiff = dot(viewNormal, sampleNormal);
			float normalSimilarity = pow(max(normalDiff, 0.), normalPhi);
			float lumaDiff = abs(getLuminance(neighborColor) - getLuminance(center));
			float lumaSimilarity = max(1.0 - lumaDiff / lumaPhi, 0.0);
			float depthDiff = abs(dot(viewPos - viewPosSample, viewNormal));
			float depthSimilarity = max(1. - depthDiff / depthPhi, 0.);
			float w = lumaSimilarity * depthSimilarity * normalSimilarity;

			denoised += w * neighborColor;
			totalWeight += w;
		}

		void main() {
			float depth = getDepth(vUv.xy);
			vec3 viewNormal = getViewNormal(vUv);
			if (depth == 1. || dot(viewNormal, viewNormal) == 0.) {
				discard;
				return;
			}
			vec4 texel = textureLod(tDiffuse, vUv, 0.0);
			vec3 center = texel.rgb;
			vec3 viewPos = getViewPosition(vUv, depth);

			vec2 noiseResolution = vec2(textureSize(tNoise, 0));
			vec2 noiseUv = vUv * resolution / noiseResolution;
			vec4 noiseTexel = textureLod(tNoise, noiseUv, 0.0);
      		vec2 noiseVec = vec2(sin(noiseTexel[index % 4] * 2. * PI), cos(noiseTexel[index % 4] * 2. * PI));
    		mat2 rotationMatrix = mat2(noiseVec.x, -noiseVec.y, noiseVec.x, noiseVec.y);

			float totalWeight = 1.0;
			vec3 denoised = texel.rgb;
			for (int i = 0; i < SAMPLES; i++) {
				vec3 sampleDir = poissonDisk[i];
				vec2 offset = rotationMatrix * (sampleDir.xy * (1. + sampleDir.z * (radius - 1.)) / resolution);
				vec2 sampleUv = vUv + offset;
				denoiseSample(center, viewNormal, viewPos, sampleUv, denoised, totalWeight);
			}

			if (totalWeight > 0.) {
				denoised /= totalWeight;
			}
			gl_FragColor = FRAGMENT_OUTPUT;
		}`};function pe(e,t,n){let r=me(e,t,n),i=`vec3[SAMPLES](`;for(let t=0;t<e;t++){let n=r[t];i+=`vec3(${n.x}, ${n.y}, ${n.z})${t<e-1?`,`:`)`}`}return i}function me(e,t,n){let r=[];for(let i=0;i<e;i++){let a=2*Math.PI*t*i/e,o=(i/(e-1))**n;r.push(new C(Math.cos(a),Math.sin(a),o))}return r}var he=class{constructor(e=Math){this.grad3=[[1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],[1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],[0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]],this.grad4=[[0,1,1,1],[0,1,1,-1],[0,1,-1,1],[0,1,-1,-1],[0,-1,1,1],[0,-1,1,-1],[0,-1,-1,1],[0,-1,-1,-1],[1,0,1,1],[1,0,1,-1],[1,0,-1,1],[1,0,-1,-1],[-1,0,1,1],[-1,0,1,-1],[-1,0,-1,1],[-1,0,-1,-1],[1,1,0,1],[1,1,0,-1],[1,-1,0,1],[1,-1,0,-1],[-1,1,0,1],[-1,1,0,-1],[-1,-1,0,1],[-1,-1,0,-1],[1,1,1,0],[1,1,-1,0],[1,-1,1,0],[1,-1,-1,0],[-1,1,1,0],[-1,1,-1,0],[-1,-1,1,0],[-1,-1,-1,0]],this.p=[];for(let t=0;t<256;t++)this.p[t]=Math.floor(e.random()*256);this.perm=[];for(let e=0;e<512;e++)this.perm[e]=this.p[e&255];this.simplex=[[0,1,2,3],[0,1,3,2],[0,0,0,0],[0,2,3,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,3,0],[0,2,1,3],[0,0,0,0],[0,3,1,2],[0,3,2,1],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,3,2,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[1,2,0,3],[0,0,0,0],[1,3,0,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,3,0,1],[2,3,1,0],[1,0,2,3],[1,0,3,2],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,3,1],[0,0,0,0],[2,1,3,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[2,0,1,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,0,1,2],[3,0,2,1],[0,0,0,0],[3,1,2,0],[2,1,0,3],[0,0,0,0],[0,0,0,0],[0,0,0,0],[3,1,0,2],[0,0,0,0],[3,2,0,1],[3,2,1,0]]}noise(e,t){let n,r,i,a=.5*(Math.sqrt(3)-1),o=(e+t)*a,s=Math.floor(e+o),c=Math.floor(t+o),l=(3-Math.sqrt(3))/6,u=(s+c)*l,d=s-u,f=c-u,p=e-d,m=t-f,h,g;p>m?(h=1,g=0):(h=0,g=1);let _=p-h+l,v=m-g+l,y=p-1+2*l,b=m-1+2*l,x=s&255,S=c&255,C=this.perm[x+this.perm[S]]%12,w=this.perm[x+h+this.perm[S+g]]%12,T=this.perm[x+1+this.perm[S+1]]%12,E=.5-p*p-m*m;E<0?n=0:(E*=E,n=E*E*this._dot(this.grad3[C],p,m));let D=.5-_*_-v*v;D<0?r=0:(D*=D,r=D*D*this._dot(this.grad3[w],_,v));let O=.5-y*y-b*b;return O<0?i=0:(O*=O,i=O*O*this._dot(this.grad3[T],y,b)),70*(n+r+i)}noise3d(e,t,n){let r,i,a,o,s=(e+t+n)*(1/3),c=Math.floor(e+s),l=Math.floor(t+s),u=Math.floor(n+s),d=1/6,f=(c+l+u)*d,p=c-f,m=l-f,h=u-f,g=e-p,_=t-m,v=n-h,y,b,x,S,C,w;g>=_?_>=v?(y=1,b=0,x=0,S=1,C=1,w=0):g>=v?(y=1,b=0,x=0,S=1,C=0,w=1):(y=0,b=0,x=1,S=1,C=0,w=1):_<v?(y=0,b=0,x=1,S=0,C=1,w=1):g<v?(y=0,b=1,x=0,S=0,C=1,w=1):(y=0,b=1,x=0,S=1,C=1,w=0);let T=g-y+d,E=_-b+d,D=v-x+d,O=g-S+2*d,ee=_-C+2*d,te=v-w+2*d,k=g-1+3*d,A=_-1+3*d,ne=v-1+3*d,j=c&255,M=l&255,N=u&255,P=this.perm[j+this.perm[M+this.perm[N]]]%12,re=this.perm[j+y+this.perm[M+b+this.perm[N+x]]]%12,ie=this.perm[j+S+this.perm[M+C+this.perm[N+w]]]%12,ae=this.perm[j+1+this.perm[M+1+this.perm[N+1]]]%12,F=.6-g*g-_*_-v*v;F<0?r=0:(F*=F,r=F*F*this._dot3(this.grad3[P],g,_,v));let I=.6-T*T-E*E-D*D;I<0?i=0:(I*=I,i=I*I*this._dot3(this.grad3[re],T,E,D));let L=.6-O*O-ee*ee-te*te;L<0?a=0:(L*=L,a=L*L*this._dot3(this.grad3[ie],O,ee,te));let R=.6-k*k-A*A-ne*ne;return R<0?o=0:(R*=R,o=R*R*this._dot3(this.grad3[ae],k,A,ne)),32*(r+i+a+o)}noise4d(e,t,n,r){let i=this.grad4,a=this.simplex,o=this.perm,s=(Math.sqrt(5)-1)/4,c=(5-Math.sqrt(5))/20,l,u,d,f,p,m=(e+t+n+r)*s,h=Math.floor(e+m),g=Math.floor(t+m),_=Math.floor(n+m),v=Math.floor(r+m),y=(h+g+_+v)*c,b=h-y,x=g-y,S=_-y,C=v-y,w=e-b,T=t-x,E=n-S,D=r-C,O=w>T?32:0,ee=w>E?16:0,te=T>E?8:0,k=w>D?4:0,A=T>D?2:0,ne=+(E>D),j=O+ee+te+k+A+ne,M=+(a[j][0]>=3),N=+(a[j][1]>=3),P=+(a[j][2]>=3),re=+(a[j][3]>=3),ie=+(a[j][0]>=2),ae=+(a[j][1]>=2),F=+(a[j][2]>=2),I=+(a[j][3]>=2),L=+(a[j][0]>=1),R=+(a[j][1]>=1),oe=+(a[j][2]>=1),z=+(a[j][3]>=1),B=w-M+c,V=T-N+c,se=E-P+c,ce=D-re+c,le=w-ie+2*c,H=T-ae+2*c,U=E-F+2*c,ue=D-I+2*c,de=w-L+3*c,fe=T-R+3*c,W=E-oe+3*c,pe=D-z+3*c,me=w-1+4*c,he=T-1+4*c,G=E-1+4*c,K=D-1+4*c,q=h&255,J=g&255,Y=_&255,X=v&255,ge=o[q+o[J+o[Y+o[X]]]]%32,Z=o[q+M+o[J+N+o[Y+P+o[X+re]]]]%32,_e=o[q+ie+o[J+ae+o[Y+F+o[X+I]]]]%32,ve=o[q+L+o[J+R+o[Y+oe+o[X+z]]]]%32,ye=o[q+1+o[J+1+o[Y+1+o[X+1]]]]%32,be=.6-w*w-T*T-E*E-D*D;be<0?l=0:(be*=be,l=be*be*this._dot4(i[ge],w,T,E,D));let Q=.6-B*B-V*V-se*se-ce*ce;Q<0?u=0:(Q*=Q,u=Q*Q*this._dot4(i[Z],B,V,se,ce));let xe=.6-le*le-H*H-U*U-ue*ue;xe<0?d=0:(xe*=xe,d=xe*xe*this._dot4(i[_e],le,H,U,ue));let Se=.6-de*de-fe*fe-W*W-pe*pe;Se<0?f=0:(Se*=Se,f=Se*Se*this._dot4(i[ve],de,fe,W,pe));let $=.6-me*me-he*he-G*G-K*K;return $<0?p=0:($*=$,p=$*$*this._dot4(i[ye],me,he,G,K)),27*(l+u+d+f+p)}_dot(e,t,n){return e[0]*t+e[1]*n}_dot3(e,t,n,r){return e[0]*t+e[1]*n+e[2]*r}_dot4(e,t,n,r,i){return e[0]*t+e[1]*n+e[2]*r+e[3]*i}},G=class e extends E{constructor(e,t,n=512,r=512,i,o,s){super(),this.width=n,this.height=r,this.clear=!0,this.camera=t,this.scene=e,this.output=0,this._renderGBuffer=!0,this._visibilityCache=[],this.blendIntensity=1,this.pdRings=2,this.pdRadiusExponent=2,this.pdSamples=16,this.gtaoNoiseTexture=de(),this.pdNoiseTexture=this._generateNoise(),this.gtaoRenderTarget=new p(this.width,this.height,{type:c,depthBuffer:!1}),this.pdRenderTarget=this.gtaoRenderTarget.clone(),this.gtaoMaterial=new w({defines:Object.assign({},H.defines),uniforms:x.clone(H.uniforms),vertexShader:H.vertexShader,fragmentShader:H.fragmentShader,blending:0,depthTest:!1,depthWrite:!1}),this.gtaoMaterial.defines.PERSPECTIVE_CAMERA=+!!this.camera.isPerspectiveCamera,this.gtaoMaterial.uniforms.tNoise.value=this.gtaoNoiseTexture,this.gtaoMaterial.uniforms.resolution.value.set(this.width,this.height),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.normalMaterial=new m,this.normalMaterial.blending=0,this.pdMaterial=new w({defines:Object.assign({},W.defines),uniforms:x.clone(W.uniforms),vertexShader:W.vertexShader,fragmentShader:W.fragmentShader,depthTest:!1,depthWrite:!1}),this.pdMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.pdMaterial.uniforms.tNoise.value=this.pdNoiseTexture,this.pdMaterial.uniforms.resolution.value.set(this.width,this.height),this.pdMaterial.uniforms.lumaPhi.value=10,this.pdMaterial.uniforms.depthPhi.value=2,this.pdMaterial.uniforms.normalPhi.value=3,this.pdMaterial.uniforms.radius.value=8,this.depthRenderMaterial=new w({defines:Object.assign({},U.defines),uniforms:x.clone(U.uniforms),vertexShader:U.vertexShader,fragmentShader:U.fragmentShader,blending:0}),this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this.copyMaterial=new w({uniforms:x.clone(O.uniforms),vertexShader:O.vertexShader,fragmentShader:O.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blendSrc:208,blendDst:200,blendEquation:100,blendSrcAlpha:206,blendDstAlpha:200,blendEquationAlpha:100}),this.blendMaterial=new w({uniforms:x.clone(ue.uniforms),vertexShader:ue.vertexShader,fragmentShader:ue.fragmentShader,transparent:!0,depthTest:!1,depthWrite:!1,blending:5,blendSrc:208,blendDst:200,blendEquation:100,blendSrcAlpha:206,blendDstAlpha:200,blendEquationAlpha:100}),this._fsQuad=new D(null),this._originalClearColor=new a,this.setGBuffer(i?i.depthTexture:void 0,i?i.normalTexture:void 0),o!==void 0&&this.updateGtaoMaterial(o),s!==void 0&&this.updatePdMaterial(s)}setSize(e,t){this.width=e,this.height=t,this.gtaoRenderTarget.setSize(e,t),this.normalRenderTarget.setSize(e,t),this.pdRenderTarget.setSize(e,t),this.gtaoMaterial.uniforms.resolution.value.set(e,t),this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.pdMaterial.uniforms.resolution.value.set(e,t),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse)}dispose(){this.gtaoNoiseTexture.dispose(),this.pdNoiseTexture.dispose(),this.normalRenderTarget.dispose(),this.gtaoRenderTarget.dispose(),this.pdRenderTarget.dispose(),this.normalMaterial.dispose(),this.pdMaterial.dispose(),this.copyMaterial.dispose(),this.depthRenderMaterial.dispose(),this._fsQuad.dispose()}get gtaoMap(){return this.pdRenderTarget.texture}setGBuffer(e,t){e===void 0?(this.depthTexture=new d,this.depthTexture.format=T,this.depthTexture.type=s,this.normalRenderTarget=new p(this.width,this.height,{minFilter:l,magFilter:l,type:c,depthTexture:this.depthTexture}),this.normalTexture=this.normalRenderTarget.texture,this._renderGBuffer=!0):(this.depthTexture=e,this.normalTexture=t,this._renderGBuffer=!1);let n=+!!this.normalTexture,r=this.depthTexture===this.normalTexture?`w`:`x`;this.gtaoMaterial.defines.NORMAL_VECTOR_TYPE=n,this.gtaoMaterial.defines.DEPTH_SWIZZLING=r,this.gtaoMaterial.uniforms.tNormal.value=this.normalTexture,this.gtaoMaterial.uniforms.tDepth.value=this.depthTexture,this.pdMaterial.defines.NORMAL_VECTOR_TYPE=n,this.pdMaterial.defines.DEPTH_SWIZZLING=r,this.pdMaterial.uniforms.tNormal.value=this.normalTexture,this.pdMaterial.uniforms.tDepth.value=this.depthTexture,this.depthRenderMaterial.uniforms.tDepth.value=this.normalRenderTarget.depthTexture}setSceneClipBox(e){e?(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX!==1,this.gtaoMaterial.defines.SCENE_CLIP_BOX=1,this.gtaoMaterial.uniforms.sceneBoxMin.value.copy(e.min),this.gtaoMaterial.uniforms.sceneBoxMax.value.copy(e.max)):(this.gtaoMaterial.needsUpdate=this.gtaoMaterial.defines.SCENE_CLIP_BOX===0,this.gtaoMaterial.defines.SCENE_CLIP_BOX=0)}updateGtaoMaterial(e){e.radius!==void 0&&(this.gtaoMaterial.uniforms.radius.value=e.radius),e.distanceExponent!==void 0&&(this.gtaoMaterial.uniforms.distanceExponent.value=e.distanceExponent),e.thickness!==void 0&&(this.gtaoMaterial.uniforms.thickness.value=e.thickness),e.distanceFallOff!==void 0&&(this.gtaoMaterial.uniforms.distanceFallOff.value=e.distanceFallOff,this.gtaoMaterial.needsUpdate=!0),e.scale!==void 0&&(this.gtaoMaterial.uniforms.scale.value=e.scale),e.samples!==void 0&&e.samples!==this.gtaoMaterial.defines.SAMPLES&&(this.gtaoMaterial.defines.SAMPLES=e.samples,this.gtaoMaterial.needsUpdate=!0),e.screenSpaceRadius!==void 0&&+!!e.screenSpaceRadius!==this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS&&(this.gtaoMaterial.defines.SCREEN_SPACE_RADIUS=+!!e.screenSpaceRadius,this.gtaoMaterial.needsUpdate=!0)}updatePdMaterial(e){let t=!1;e.lumaPhi!==void 0&&(this.pdMaterial.uniforms.lumaPhi.value=e.lumaPhi),e.depthPhi!==void 0&&(this.pdMaterial.uniforms.depthPhi.value=e.depthPhi),e.normalPhi!==void 0&&(this.pdMaterial.uniforms.normalPhi.value=e.normalPhi),e.radius!==void 0&&e.radius!==this.radius&&(this.pdMaterial.uniforms.radius.value=e.radius),e.radiusExponent!==void 0&&e.radiusExponent!==this.pdRadiusExponent&&(this.pdRadiusExponent=e.radiusExponent,t=!0),e.rings!==void 0&&e.rings!==this.pdRings&&(this.pdRings=e.rings,t=!0),e.samples!==void 0&&e.samples!==this.pdSamples&&(this.pdSamples=e.samples,t=!0),t&&(this.pdMaterial.defines.SAMPLES=this.pdSamples,this.pdMaterial.defines.SAMPLE_VECTORS=pe(this.pdSamples,this.pdRings,this.pdRadiusExponent),this.pdMaterial.needsUpdate=!0)}render(t,n,r){switch(this._renderGBuffer&&(this._overrideVisibility(),this._renderOverride(t,this.normalMaterial,this.normalRenderTarget,7829503,1),this._restoreVisibility()),this.gtaoMaterial.uniforms.cameraNear.value=this.camera.near,this.gtaoMaterial.uniforms.cameraFar.value=this.camera.far,this.gtaoMaterial.uniforms.cameraProjectionMatrix.value.copy(this.camera.projectionMatrix),this.gtaoMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this.gtaoMaterial.uniforms.cameraWorldMatrix.value.copy(this.camera.matrixWorld),this._renderPass(t,this.gtaoMaterial,this.gtaoRenderTarget,16777215,1),this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(this.camera.projectionMatrixInverse),this._renderPass(t,this.pdMaterial,this.pdRenderTarget,16777215,1),this.output){case e.OUTPUT.Off:break;case e.OUTPUT.Diffuse:this.copyMaterial.uniforms.tDiffuse.value=r.texture,this.copyMaterial.blending=0,this._renderPass(t,this.copyMaterial,this.renderToScreen?null:n);break;case e.OUTPUT.AO:this.copyMaterial.uniforms.tDiffuse.value=this.gtaoRenderTarget.texture,this.copyMaterial.blending=0,this._renderPass(t,this.copyMaterial,this.renderToScreen?null:n);break;case e.OUTPUT.Denoise:this.copyMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this.copyMaterial.blending=0,this._renderPass(t,this.copyMaterial,this.renderToScreen?null:n);break;case e.OUTPUT.Depth:this.depthRenderMaterial.uniforms.cameraNear.value=this.camera.near,this.depthRenderMaterial.uniforms.cameraFar.value=this.camera.far,this._renderPass(t,this.depthRenderMaterial,this.renderToScreen?null:n);break;case e.OUTPUT.Normal:this.copyMaterial.uniforms.tDiffuse.value=this.normalRenderTarget.texture,this.copyMaterial.blending=0,this._renderPass(t,this.copyMaterial,this.renderToScreen?null:n);break;case e.OUTPUT.Default:this.copyMaterial.uniforms.tDiffuse.value=r.texture,this.copyMaterial.blending=0,this._renderPass(t,this.copyMaterial,this.renderToScreen?null:n),this.blendMaterial.uniforms.intensity.value=this.blendIntensity,this.blendMaterial.uniforms.tDiffuse.value=this.pdRenderTarget.texture,this._renderPass(t,this.blendMaterial,this.renderToScreen?null:n);break;default:console.warn(`THREE.GTAOPass: Unknown output type.`)}}_renderPass(e,t,n,r,i){e.getClearColor(this._originalClearColor);let a=e.getClearAlpha(),o=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,r!=null&&(e.setClearColor(r),e.setClearAlpha(i||0),e.clear()),this._fsQuad.material=t,this._fsQuad.render(e),e.autoClear=o,e.setClearColor(this._originalClearColor),e.setClearAlpha(a)}_renderOverride(e,t,n,r,i){e.getClearColor(this._originalClearColor);let a=e.getClearAlpha(),o=e.autoClear;e.setRenderTarget(n),e.autoClear=!1,r=t.clearColor||r,i=t.clearAlpha||i,r!=null&&(e.setClearColor(r),e.setClearAlpha(i||0),e.clear()),this.scene.overrideMaterial=t,e.render(this.scene,this.camera),this.scene.overrideMaterial=null,e.autoClear=o,e.setClearColor(this._originalClearColor),e.setClearAlpha(a)}_overrideVisibility(){let e=this.scene,t=this._visibilityCache;e.traverse(function(e){(e.isPoints||e.isLine||e.isLine2)&&e.visible&&(e.visible=!1,t.push(e))})}_restoreVisibility(){let e=this._visibilityCache;for(let t=0;t<e.length;t++)e[t].visible=!0;e.length=0}_generateNoise(e=64){let n=new he,i=e*e*4,a=new Uint8Array(i);for(let t=0;t<e;t++)for(let r=0;r<e;r++){let i=t,o=r;a[(t*e+r)*4]=(n.noise(i,o)*.5+.5)*255,a[(t*e+r)*4+1]=(n.noise(i+e,o)*.5+.5)*255,a[(t*e+r)*4+2]=(n.noise(i,o+e)*.5+.5)*255,a[(t*e+r)*4+3]=(n.noise(i+e,o+e)*.5+.5)*255}let s=new h(a,e,e,t,r);return s.wrapS=o,s.wrapT=o,s.needsUpdate=!0,s}};G.OUTPUT={Off:-1,Default:0,Diffuse:1,Depth:2,Normal:3,AO:4,Denoise:5};var K={ink:null,ao:null,on:!1,rays:null,occRT:null,beams:[],wetMats:[]},q=new C(-7,14,6).normalize(),J=q.clone(),Y=new C(0,1,0),X=0;function ge(){if(M.orient!==X){X=M.orient,J.copy(q).applyAxisAngle(Y,X);for(let e of K.beams)e.quaternion.setFromUnitVectors(Y,J)}}var Z={uMoonV:{value:new C},uUpV:{value:new C},uWet:{value:0}};function _e(){let t=new URLSearchParams(e()).get(`hd`);return t===`1`||t!==`0`&&!matchMedia(`(pointer: coarse)`).matches}var ve=new b({color:0,fog:!1}),ye={uniforms:{tDiffuse:{value:null},tOcc:{value:null},uDepth:{value:0},uSun:{value:new y(.5,1.2)},uOn:{value:1},uCol:{value:new a(10467583)},uAmt:{value:.6}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,fragmentShader:`uniform sampler2D tDiffuse, tOcc; uniform vec2 uSun; uniform float uOn, uAmt, uDepth; uniform vec3 uCol; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec2 d = (vUv - uSun) / 48. * .9; vec2 p = vUv; float acc = 0., w = 1.;
      for (int i = 0; i < 48; i++) { p -= d; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) break; acc += (uDepth > .5 ? step(.99999, texture2D(tOcc, p).x) : texture2D(tOcc, p).r) * w; w *= .965; }
      acc /= 26.;
      float glow = exp(-length((vUv - uSun) * vec2(1.4, 1.)) * 1.5);       // les rayons naissent du côté de la lune
      gl_FragColor = vec4(c.rgb + uCol * acc * glow * uAmt * uOn, c.a);
    }`};function be(t=[],n=[]){Te(n);for(let e of t)e.onBeforeCompile=e=>{e.uniforms.uMoonV=Z.uMoonV,e.uniforms.uUpV=Z.uUpV,e.uniforms.uWet=Z.uWet,e.fragmentShader=`uniform vec3 uMoonV, uUpV; uniform float uWet;
`+e.fragmentShader.replace(`#include <opaque_fragment>`,`{ // éclats fins sur les arêtes et les faces inclinées seulement : sur un sol plat, l'éclat formait une tache qui suivait la caméra
           vec3 Vv = normalize(vViewPosition); vec3 Hh = normalize(uMoonV + Vv); float sp = pow(max(dot(normal, Hh), 0.), 160.);
           float incl = 1. - smoothstep(.75, .92, abs(dot(normal, uUpV)));
           float lum = dot(diffuseColor.rgb, vec3(.33)); outgoingLight += vec3(.55, .66, .9) * smoothstep(.5, .62, sp) * incl * uWet * (.3 + lum); }
         #include <opaque_fragment>`)},e.needsUpdate=!0,K.wetMats.push(e);if(K.on=_e(),K.on){if(Z.uWet.value=.35,te(4096),ie(34),new URLSearchParams(e()).get(`ao`)!==`0`){let t=new G(P,A,innerWidth,innerHeight);t.output=G.OUTPUT.Default,t.blendIntensity=.9,t.updateGtaoMaterial({radius:1.1,distanceExponent:1.3,thickness:1.6,scale:1.15,samples:12,distanceFallOff:1}),t.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,rings:2,samples:12});{let e=t.setSize.bind(t);t.setSize=(n,r)=>{e(n,r);let i=Math.max(1,Math.round(n/2)),a=Math.max(1,Math.round(r/2));t.gtaoRenderTarget.setSize(i,a),t.pdRenderTarget.setSize(i,a),t.gtaoMaterial.uniforms.resolution.value.set(i,a),t.pdMaterial.uniforms.resolution.value.set(i,a)}}let n=t.render.bind(t),r=[],i=0,a=-1;if(t.render=(...e)=>{let t=P.children.length;(i++%30==0||t!==a)&&(a=t,r.length=0,P.traverse(e=>{let t=e.material;(e.isSprite||e.isPoints||e.isLine||t&&(Array.isArray(t)?t[0]?.transparent:t.transparent||t===re))&&r.push(e)}));let o=r.map(e=>e.visible);for(let e of r)e.visible=!1;n(...e),r.forEach((e,t)=>{e.visible=o[t]})},k.insertPass(t,1),K.ao=t,new URLSearchParams(e()).get(`encre`)!==`0`){let e=new ee(Se);e.uniforms.tDepth.value=t.depthTexture,e.uniforms.tNormal.value=t.normalTexture,e.uniforms.uNear.value=A.near,e.uniforms.uFar.value=A.far,k.insertPass(e,2),K.ink=e}}K.occRT=new p(256,256,{depthBuffer:!0}),K.rays=new ee(ye),K.rays.uniforms.tOcc.value=K.occRT.texture,K.ao&&(K.rays.uniforms.tOcc.value=K.ao.depthTexture,K.rays.uniforms.uDepth.value=1),k.insertPass(K.rays,k.passes.length-1)}}var Q=new C,xe=new a,Se={uniforms:{tDiffuse:{value:null},tDepth:{value:null},tNormal:{value:null},uRes:{value:new y(1,1)},uNear:{value:.1},uFar:{value:400},uInk:{value:new a(.012,.016,.032)},uK:{value:.82},uPx:{value:1}},vertexShader:`varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,fragmentShader:`#include <packing>
    uniform sampler2D tDiffuse, tDepth, tNormal; uniform vec2 uRes; uniform float uNear, uFar, uK, uPx; uniform vec3 uInk; varying vec2 vUv;
    float lz(vec2 uv){ float d = texture2D(tDepth, uv).x; return d >= 1. ? 1e5 : -perspectiveDepthToViewZ(d, uNear, uFar); }
    vec3 nn(vec2 uv){ return texture2D(tNormal, uv).xyz * 2. - 1.; }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 o = uPx / uRes; float z = lz(vUv); vec3 n = nn(vUv);
      float zd = 0., nd = 0.;
      for (int i = 0; i < 4; i++) { vec2 dd = i == 0 ? vec2(o.x, 0.) : i == 1 ? vec2(-o.x, 0.) : i == 2 ? vec2(0., o.y) : vec2(0., -o.y);
        float zz = lz(vUv + dd); zd = max(zd, (zz - z) / max(z, .5)); nd = max(nd, 1. - dot(n, nn(vUv + dd))); }
      float e = max(smoothstep(.06, .16, zd), smoothstep(.2, .45, nd) * .85);
      e *= 1. - smoothstep(35., 85., z);
      gl_FragColor = vec4(mix(c.rgb, c.rgb * .18 + uInk, e * uK), c.a); }`},$=new n;function Ce(e,t,n){ge();let r=Math.max(0,1-t*1.2)*(1-Math.min(1,n*1.5));if(Q.copy(J).transformDirection(A.matrixWorldInverse),Z.uMoonV.value.copy(Q),Z.uUpV.value.set(0,1,0).transformDirection(A.matrixWorldInverse),Z.uWet.value=K.on?.35*r:0,Ee(e,r),!K.on)return;if(K.ink){let e=new y;j.getDrawingBufferSize(e),K.ink.uniforms.uRes.value.copy(e),K.ink.uniforms.uPx.value=Math.max(1,j.getPixelRatio()*.9),K.ink.uniforms.uFar.value=A.far}if(K.ao){let e=A.position;$.min.set(e.x-55,e.y-35,e.z-55),$.max.set(e.x+55,e.y+30,e.z+55),K.ao.setSceneClipBox($)}Q.copy(A.position).addScaledVector(J,300).project(A),K.rays.uniforms.uSun.value.set(Q.x*.5+.5,Q.y*.5+.5);let i=Math.hypot(Q.x,Q.y);if(K.rays.uniforms.uOn.value=+(Q.z<1)*Math.max(0,Math.min(1,(2.6-i)/1.4))*r*(.85+.15*Math.sin(e*.23)),K.rays.enabled=K.rays.uniforms.uOn.value>.002,K.ao)return;let a=[P.children.find(e=>e.material===re),...ne,F,V.group,...K.beams].filter(Boolean),o=a.map(e=>e.visible);a.forEach(e=>{e.visible=!1});let s=P.background,c=P.fog,l=j.getClearColor(xe).clone(),u=j.getClearAlpha();P.overrideMaterial=ve,P.background=null,P.fog=null,j.setClearColor(16777215,1),j.setRenderTarget(K.occRT),j.clear(),j.render(P,A),j.setRenderTarget(null),P.overrideMaterial=null,P.background=s,P.fog=c,j.setClearColor(l,u),a.forEach((e,t)=>{e.visible=o[t]})}var we=()=>new w({transparent:!0,depthWrite:!1,fog:!1,blending:2,side:2,uniforms:{uT:{value:0},uI:{value:.1},uCol:{value:new a(11126015)}},vertexShader:`varying vec3 vN, vV; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,fragmentShader:`uniform float uT, uI; uniform vec3 uCol; varying vec3 vN, vV; varying vec2 vUv;
    void main(){
      float core = pow(abs(dot(vN, vV)), 1.6);                       // plein au centre, fondu sur les bords
      float len = smoothstep(0., .05, vUv.y) * smoothstep(1., .45, vUv.y); // fondu doux au sol, disparaît vers les nuages
      float dust = .75 + .25 * sin(vUv.y * 40. - uT * .6 + sin(vUv.x * 18.) * 2.);
      gl_FragColor = vec4(uCol * core * len * dust * uI, 1.);
    }`});function Te(e){for(let[t,n,r,i]of e){let e=new f(i*.55,i,70,28,1,!0);e.translate(0,35,0);let a=new u(e,we());a.position.set(t,n,r),a.quaternion.setFromUnitVectors(new C(0,1,0),J),a.renderOrder=3,a.frustumCulled=!1,a.userData.ph=Math.random()*6.28,P.add(a),K.beams.push(a)}}function Ee(e,t){for(let n of K.beams){let r=n.material.uniforms;r.uT.value=e;let i=Math.max(0,Math.sin(e*.07+n.userData.ph)*.6+.5);r.uI.value=(K.on?.16:.1)*t*i,n.visible=r.uI.value>.004}}export{be as a,V as c,_e as i,ce as l,J as n,Ce as o,q as r,G as s,K as t,le as u};