/* global d3, topojson */
window.createGlobeEngine = function createGlobeEngine(opts) {
  'use strict'

  const { glCanvas, fbCanvas, overlayCanvas, callbacks } = opts
  const overlayCtx = overlayCanvas.getContext('2d')

  const VERT_SRC = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `

  const FRAG_SRC = `
    precision highp float;
    varying vec2 vUv;

    uniform vec2 uRes;
    uniform vec2 uCenter;
    uniform float uScale;
    uniform float uProj;       // 0.0 = 3D ortho, 1.0 = 2D Natural Earth I
    uniform float uLam0;       // radians (-rotLon)
    uniform float uSinPhi0;
    uniform float uCosPhi0;
    uniform vec3 uSunWorld;    // unit vector to sun in geographic 3D
    uniform vec3 uSunCam;      // unit vector to sun in camera space (3D)
    uniform float uTheme;      // 0.0 = dark, 1.0 = light
    uniform float uTerminator; // 0.0 or 1.0
    uniform float uLights;     // 0.0 or 1.0
    uniform float uTime;       // seconds
    uniform vec2 uIdTexel;     // 1.0 / idTexSize
    uniform float uLodBlend;   // 0.0 = lo, 1.0 = hi

    uniform sampler2D uGeoLo;  // R=land AA, G=shelf blur, B=border
    uniform sampler2D uGeoHi;
    uniform sampler2D uIdTex;  // R=countryId/255 (NEAREST, cleaned)
    uniform sampler2D uState;  // 256x1: R=density, G=hasStreams, B=sel/hov, A=pinned

    const float PI = 3.14159265359;
    const float TAU = 6.28318530718;

    float hash31(vec3 p) {
      p = fract(p * 0.1031);
      p += dot(p, p.yzx + 33.33);
      return fract((p.x + p.y) * p.z);
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    float noise3(vec3 p) {
      vec3 i = floor(p);
      vec3 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
      float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
      float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
      float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
      float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
      float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
      float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
      float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
      float nx00 = mix(n000, n100, f.x);
      float nx10 = mix(n010, n110, f.x);
      float nx01 = mix(n001, n101, f.x);
      float nx11 = mix(n011, n111, f.x);
      float nxy0 = mix(nx00, nx10, f.y);
      float nxy1 = mix(nx01, nx11, f.y);
      return mix(nxy0, nxy1, f.z);
    }

    float fbm3(vec3 p) {
      float v = 0.55 * noise3(p);
      v += 0.30 * noise3(p * 2.07 + vec3(11.3, 4.7, 8.1));
      v += 0.15 * noise3(p * 4.31 + vec3(3.1, 17.2, 5.4));
      return v;
    }

    vec3 rampDark(float t) {
      vec3 c0 = vec3(0.133, 0.251, 0.322); // #224052 sea-slate
      vec3 c1 = vec3(0.141, 0.400, 0.463); // #246676 marine teal
      vec3 c2 = vec3(0.204, 0.608, 0.561); // #349b8f vivid verdigris
      vec3 c3 = vec3(0.902, 0.663, 0.220); // #e6a938 radiant gold
      vec3 c4 = vec3(1.000, 0.878, 0.510); // #ffe082 champagne
      float u = clamp(t, 0.0, 1.0) * 4.0;
      if (u < 1.0) return mix(c0, c1, u);
      if (u < 2.0) return mix(c1, c2, u - 1.0);
      if (u < 3.0) return mix(c2, c3, u - 2.0);
      return mix(c3, c4, u - 3.0);
    }

    vec3 rampLight(float t) {
      vec3 c0 = vec3(0.773, 0.831, 0.804); // #c5d4cd sage
      vec3 c1 = vec3(0.408, 0.639, 0.608); // #68a39b coastal teal
      vec3 c2 = vec3(0.871, 0.596, 0.298); // #de984c apricot
      vec3 c3 = vec3(0.769, 0.345, 0.141); // #c45824 terracotta
      vec3 c4 = vec3(0.518, 0.169, 0.059); // #842b0f sienna
      float u = clamp(t, 0.0, 1.0) * 4.0;
      if (u < 1.0) return mix(c0, c1, u);
      if (u < 2.0) return mix(c1, c2, u - 1.0);
      if (u < 3.0) return mix(c2, c3, u - 2.0);
      return mix(c3, c4, u - 3.0);
    }

    float starLayer(vec2 p, float scale, float thresh) {
      vec2 gv = p * scale;
      vec2 id = floor(gv);
      vec2 f = fract(gv) - 0.5;
      float r = hash21(id);
      if (r < thresh) return 0.0;
      vec2 off = vec2(hash21(id + 17.1), hash21(id + 91.7)) - 0.5;
      float d = length(f - off * 0.72);
      float bright = smoothstep(thresh, 1.0, r);
      float tw = 0.78 + 0.22 * sin(uTime * (1.2 + r * 2.8) + r * 62.0);
      float core = smoothstep(0.11, 0.0, d);
      return core * core * bright * tw;
    }

    float sampleCountryId(vec2 uv) {
      float id = floor(texture2D(uIdTex, uv).r * 255.0 + 0.5);
      if (id > 0.5) return id;
      float idR = floor(texture2D(uIdTex, uv + vec2(uIdTexel.x, 0.0)).r * 255.0 + 0.5);
      if (idR > 0.5) return idR;
      float idL = floor(texture2D(uIdTex, uv - vec2(uIdTexel.x, 0.0)).r * 255.0 + 0.5);
      if (idL > 0.5) return idL;
      float idU = floor(texture2D(uIdTex, uv + vec2(0.0, uIdTexel.y)).r * 255.0 + 0.5);
      if (idU > 0.5) return idU;
      return floor(texture2D(uIdTex, uv - vec2(0.0, uIdTexel.y)).r * 255.0 + 0.5);
    }

    void main() {
      vec2 px = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);
      bool isLight = uTheme > 0.5;

      // Backdrop
      vec2 rel = (px - uCenter) / max(min(uRes.x, uRes.y), 1.0);
      float bgDist = length(rel);
      vec3 bgDark = mix(vec3(0.043, 0.094, 0.165), vec3(0.016, 0.031, 0.063), smoothstep(0.1, 1.15, bgDist));
      vec3 bgLight = mix(vec3(0.961, 0.945, 0.914), vec3(0.875, 0.847, 0.796), smoothstep(0.15, 1.25, bgDist));
      vec3 bg = isLight ? bgLight : bgDark;

      if (!isLight && uProj < 0.5) {
        float s1 = starLayer(px, 0.022, 0.992);
        float s2 = starLayer(px + vec2(113.0, 47.0), 0.041, 0.9955) * 0.65;
        vec3 starTint = mix(vec3(0.76, 0.88, 1.0), vec3(1.0, 0.92, 0.78), hash21(floor(px * 0.022) + 5.0));
        bg += starTint * (s1 + s2) * 0.68;
      }

      float lon = 0.0;
      float lat = 0.0;
      float inMask = 0.0;
      float rimMask = 0.0;
      float outerHalo = 0.0;
      float zCam = 1.0;
      vec3 nc = vec3(0.0, 0.0, 1.0);
      vec3 haloColor = vec3(0.32, 0.64, 0.98);

      if (uProj < 0.5) {
        vec2 d = vec2(px.x - uCenter.x, uCenter.y - px.y) / uScale;
        float dist = length(d);
        float aa = 1.15 / max(uScale, 1.0);
        inMask = 1.0 - smoothstep(1.0 - aa, 1.0 + aa * 0.65, dist);
        rimMask = exp(-pow((dist - 1.0) / (aa * 1.6), 2.0));

        // Outer Rayleigh atmosphere halo
        if (dist >= 0.98 && dist < 1.34) {
          float t = clamp((dist - 0.99) / 0.34, 0.0, 1.0);
          vec2 dir2 = dist > 0.0001 ? d / dist : vec2(0.0, 1.0);
          float limbSun = dot(vec3(dir2, 0.0), uSunCam);
          float sunWeight = uTerminator > 0.5 ? mix(0.28, 1.05, smoothstep(-0.45, 0.55, limbSun)) : 0.78;
          float dusk = uTerminator > 0.5 ? exp(-pow(limbSun / 0.34, 2.0)) : 0.0;
          haloColor = isLight
            ? vec3(0.55, 0.73, 0.86)
            : mix(vec3(0.26, 0.60, 0.98), vec3(0.92, 0.54, 0.28), dusk * 0.38);
          outerHalo = pow(1.0 - t, 3.6) * sunWeight * (isLight ? 0.26 : 0.42);
        }

        if (inMask <= 0.0005) {
          gl_FragColor = vec4(bg + haloColor * outerHalo, 1.0);
          return;
        }

        vec2 dc = dist > 0.9999 ? d / dist * 0.9999 : d;
        zCam = sqrt(max(0.0, 1.0 - dot(dc, dc)));
        nc = vec3(dc.x, dc.y, zCam);
        float sinPhi = clamp(uCosPhi0 * dc.y + uSinPhi0 * zCam, -1.0, 1.0);
        lat = asin(sinPhi);
        lon = atan(dc.x, -uSinPhi0 * dc.y + uCosPhi0 * zCam) + uLam0;
      } else {
        vec2 p = vec2(px.x - uCenter.x, uCenter.y - px.y) / uScale;
        float ay = abs(p.y);
        if (ay > 1.445) {
          gl_FragColor = vec4(bg, 1.0);
          return;
        }
        float yc = clamp(p.y, -1.42239, 1.42239);
        float phi = yc;
        for (int i = 0; i < 6; i++) {
          float phi2 = phi * phi;
          float phi4 = phi2 * phi2;
          float fn = phi * (1.007226 + phi2 * (0.015085 + phi4 * (-0.044475 + 0.028874 * phi2 - 0.005916 * phi4))) - yc;
          float df = 1.007226 + phi2 * (0.045255 + phi4 * (-0.311325 + 0.259866 * phi2 - 0.065076 * phi4));
          phi -= fn / df;
        }
        float phi2 = phi * phi;
        float kx = 0.8707 + phi2 * (-0.131979 + phi2 * (-0.013791 + phi2 * phi2 * phi2 * (0.003971 - 0.001529 * phi2)));
        float maxX = PI * kx;
        float edgeX = (maxX - abs(p.x)) * uScale;
        float edgeY = (1.42239 - ay) * uScale;
        float edge = min(edgeX, edgeY);
        if (edge < -16.0) {
          gl_FragColor = vec4(bg, 1.0);
          return;
        }
        // Soft drop shadow / rim outside 2D oval
        float outerD = max(0.0, -edge);
        float ovalHalo = exp(-outerD * 0.22) * (isLight ? 0.14 : 0.24);
        inMask = smoothstep(-0.7, 0.8, edge);
        rimMask = exp(-pow(edge / 1.05, 2.0));
        if (inMask <= 0.0005) {
          vec3 edgeCol = isLight ? vec3(0.18, 0.24, 0.30) : vec3(0.24, 0.54, 0.86);
          gl_FragColor = vec4(mix(bg, edgeCol, ovalHalo), 1.0);
          return;
        }
        lat = clamp(phi, -PI * 0.5, PI * 0.5);
        lon = clamp(p.x / kx, -PI, PI);
      }

      // 3D geographic unit vector (zero seam at antimeridian/poles)
      float cosLat = cos(lat);
      vec3 worldP = vec3(cosLat * cos(lon), sin(lat), cosLat * sin(lon));

      // Sample geometry atlas (blend lo & hi to prevent shimmer when spinning)
      vec2 geoUv = vec2(fract(lon / TAU + 0.5), clamp(0.5 - lat / PI, 0.0005, 0.9995));
      vec3 gLo = texture2D(uGeoLo, geoUv).rgb;
      vec3 gHi = texture2D(uGeoHi, geoUv).rgb;
      vec3 geo = mix(gLo, gHi, uLodBlend);
      float land = geo.r;
      float shelf = geo.g;
      float border = geo.b;

      // Procedural 3D relief (very subtle cartographic hillshade)
      float relief = fbm3(worldP * 7.2);
      float reliefDx = fbm3(worldP * 7.2 + vec3(0.018, 0.0, 0.0)) - relief;
      float reliefDy = fbm3(worldP * 7.2 + vec3(0.0, 0.018, 0.0)) - relief;
      float hill = clamp((reliefDx * -0.7 + reliefDy * 0.7) * 2.8, -0.18, 0.18);

      // Ocean color with glowing continental shelf & faint bathymetry
      float bathy = fbm3(worldP * 3.8 + vec3(2.4, 9.1, 1.3));
      vec3 oceanDark = mix(vec3(0.028, 0.102, 0.188), vec3(0.055, 0.196, 0.325), 0.38 + bathy * 0.62);
      oceanDark = mix(oceanDark, vec3(0.118, 0.388, 0.525), pow(clamp(shelf, 0.0, 1.0), 1.35) * 0.78);
      vec3 oceanLight = mix(vec3(0.616, 0.753, 0.839), vec3(0.733, 0.843, 0.902), 0.35 + bathy * 0.65);
      oceanLight = mix(oceanLight, vec3(0.855, 0.933, 0.965), pow(clamp(shelf, 0.0, 1.0), 1.25) * 0.82);
      vec3 oceanCol = isLight ? oceanLight : oceanDark;

      // Lookup country density & highlight from 256x1 state texture
      vec3 landCol = isLight ? vec3(0.894, 0.871, 0.824) : vec3(0.110, 0.165, 0.224);
      float density = 0.0;
      float hasStreams = 0.0;
      float selHov = 0.0;
      if (land > 0.01) {
        float cid = sampleCountryId(geoUv);
        if (cid > 0.5) {
          vec4 st = texture2D(uState, vec2((cid + 0.5) / 256.0, 0.5));
          density = st.r;
          hasStreams = st.g;
          selHov = st.b;
          if (hasStreams > 0.5) {
            landCol = isLight ? rampLight(density) : rampDark(density);
          }
        }
        // Subtle tactile relief on land
        landCol *= (1.0 + hill * (isLight ? 0.32 : 0.48) + (relief - 0.5) * 0.06);

        // Soft hover / selection tint
        if (selHov > 0.75) {
          landCol = mix(landCol, isLight ? vec3(0.38, 0.12, 0.04) : vec3(1.0, 0.93, 0.74), 0.34);
        } else if (selHov > 0.25) {
          landCol = mix(landCol, isLight ? vec3(0.68, 0.28, 0.08) : vec3(1.0, 0.90, 0.66), 0.24);
        }
      }

      // Adaptive crisp per-pixel graticule
      float degStep = uScale < 420.0 ? 20.0 : (uScale < 1050.0 ? 10.0 : 5.0);
      float radStep = degStep * PI / 180.0;
      float latDist = abs(fract(lat / radStep + 0.5) - 0.5) * radStep * uScale;
      float lonDist = abs(fract(lon / radStep + 0.5) - 0.5) * radStep * max(cosLat, 0.05) * uScale;
      float poleFade = smoothstep(1.42, 1.24, abs(lat));
      float gratLat = 1.0 - smoothstep(0.0, 1.0, latDist);
      float gratLon = (1.0 - smoothstep(0.0, 1.0, lonDist)) * poleFade;
      float grat = max(gratLat, gratLon);
      float eqLine = (1.0 - smoothstep(0.0, 1.15, abs(lat) * uScale)) * 1.4;
      vec3 gratCol = isLight ? vec3(0.14, 0.25, 0.36) : vec3(0.72, 0.86, 1.0);
      float gratAmt = (grat * 0.065 + eqLine * 0.06) * (1.0 - land * 0.62);
      oceanCol = mix(oceanCol, gratCol, gratAmt);

      vec3 col = mix(oceanCol, landCol, land);

      // Crisp interior borders & coastlines
      float borderSoft = clamp(border, 0.0, 1.0);
      float coastMask = clamp(borderSoft * (1.0 - smoothstep(0.55, 0.96, land)), 0.0, 1.0);
      float innerMask = clamp(borderSoft * smoothstep(0.6, 0.96, land), 0.0, 1.0);
      vec3 innerCol = isLight ? vec3(0.96, 0.94, 0.90) : vec3(0.03, 0.07, 0.12);
      vec3 coastCol = isLight ? vec3(0.18, 0.30, 0.40) : vec3(0.62, 0.84, 0.98);
      col = mix(col, innerCol, innerMask * (isLight ? 0.62 : 0.58));
      col = mix(col, coastCol, coastMask * (isLight ? 0.36 : 0.34));

      // Lighting & continuous solar day/night terminator
      float ndotl = dot(worldP, uSunWorld);
      if (uTerminator > 0.5) {
        float day = smoothstep(-0.18, 0.24, ndotl);
        float twilight = exp(-pow((ndotl + 0.02) / 0.15, 2.0));
        if (isLight) {
          col = mix(col * vec3(0.68, 0.74, 0.84), col, day);
          col += vec3(0.95, 0.56, 0.28) * twilight * 0.07;
        } else {
          // Keep night ocean luminous deep sapphire with visible coastal shelf
          vec3 nightOcean = col * vec3(0.42, 0.54, 0.72) + vec3(0.018, 0.062, 0.105) * pow(clamp(shelf, 0.0, 1.0), 1.3);
          // Keep empty night land above ocean brightness so it reads as sculpted slate, never black cutouts
          vec3 nightLandFloor = vec3(0.095, 0.145, 0.205);
          vec3 nightLand = max(col * vec3(0.36, 0.44, 0.56), nightLandFloor);
          // Warm emissive broadcast illumination inside active countries on the night side
          if (hasStreams > 0.5 && uLights > 0.5) {
            float glow = (0.06 + 0.22 * density) * land;
            nightLand += mix(vec3(0.20, 0.68, 0.62), vec3(1.0, 0.74, 0.28), density) * glow;
            // Subtle crisp sparkling broadcast-node clusters on night side
            vec3 cell = worldP * 118.0;
            float n = hash31(floor(cell));
            float cluster = fbm3(worldP * 18.0 + vec3(4.2));
            float spark = smoothstep(0.962 - density * 0.048, 0.999, n) * smoothstep(0.40, 0.74, cluster);
            float sub = 1.0 - smoothstep(0.16, 0.40, length(fract(cell) - 0.5));
            nightLand += vec3(1.0, 0.87, 0.58) * spark * sub * land * (0.55 + 0.65 * density);
          }
          vec3 nightCol = mix(nightOcean, nightLand, land);
          col = mix(nightCol, col, day);
          // Warm golden-coral twilight scatter hugging the sunrise/sunset terminator
          col += vec3(0.98, 0.46, 0.18) * twilight * (0.20 + 0.10 * land);
        }
      } else if (!isLight) {
        // Soft studio spherical key-light when terminator is toggled off
        vec3 studioDir = normalize(vec3(-0.42, 0.48, 0.77));
        float key = 0.76 + 0.30 * max(0.0, dot(nc, studioDir));
        col *= key;
      }

      // 3D specular ocean sun glint & inner Fresnel Rayleigh rim
      if (uProj < 0.5) {
        vec3 lightDir = uTerminator > 0.5 ? uSunCam : normalize(vec3(-0.42, 0.48, 0.77));
        vec3 halfV = normalize(lightDir + vec3(0.0, 0.0, 1.0));
        float spec = pow(max(0.0, dot(nc, halfV)), 44.0) * (1.0 - land);
        float sunVis = uTerminator > 0.5 ? smoothstep(-0.08, 0.35, ndotl) : 0.7;
        col += (isLight ? vec3(1.0, 0.99, 0.96) * 0.24 : vec3(0.86, 0.94, 1.0) * 0.26) * spec * sunVis;

        // Subtle limb darkening + luminous Fresnel atmosphere
        float fres = pow(1.0 - zCam, 3.0);
        float limbLight = uTerminator > 0.5 ? mix(0.26, 1.0, smoothstep(-0.4, 0.5, dot(nc, uSunCam))) : 0.75;
        vec3 rimCol = isLight ? vec3(0.82, 0.92, 0.98) : vec3(0.30, 0.66, 1.0);
        col = mix(col, rimCol, fres * limbLight * (isLight ? 0.36 : 0.48));
        col *= mix(0.84, 1.0, smoothstep(0.0, 0.38, zCam));
      }

      // Crisp 1px perimeter hairline
      vec3 lineCol = isLight ? vec3(0.18, 0.30, 0.40) : vec3(0.54, 0.80, 1.0);
      vec3 outside = bg + haloColor * outerHalo;
      vec3 outCol = mix(outside, col, inMask);
      outCol = mix(outCol, lineCol, rimMask * (isLight ? 0.28 : 0.34));
      gl_FragColor = vec4(outCol, 1.0);
    }
  `

  const OVERLAY_PALETTES = {
    dark: {
      hoverStroke: 'rgba(255, 240, 200, 0.92)',
      selStroke: '#fff5d8',
      arcIn: [244, 184, 72],
      arcOut: [69, 199, 183],
      pinBg: '#060e19',
      pinnedRing: '#45c7b7',
      labelBg: 'rgba(7, 14, 24, 0.88)',
      labelText: '#f4f7fa',
      labelBorder: 'rgba(196, 220, 246, 0.24)',
      mapLabel: 'rgba(240, 246, 252, 0.86)',
      mapLabelHalo: 'rgba(4, 10, 18, 0.85)',
      fbOceanHi: '#154266',
      fbOceanLo: '#07192c',
      fbLandZero: '#1b2938',
      fbRamp: [[34, 64, 82], [36, 102, 118], [52, 155, 143], [230, 169, 56], [255, 224, 130]]
    },
    light: {
      hoverStroke: 'rgba(116, 42, 12, 0.92)',
      selStroke: '#591e06',
      arcIn: [194, 87, 34],
      arcOut: [24, 117, 109],
      pinBg: '#faf7f1',
      pinnedRing: '#18756d',
      labelBg: 'rgba(252, 249, 244, 0.94)',
      labelText: '#131c26',
      labelBorder: 'rgba(18, 30, 44, 0.22)',
      mapLabel: 'rgba(19, 28, 38, 0.84)',
      mapLabelHalo: 'rgba(250, 247, 241, 0.9)',
      fbOceanHi: '#cde1ec',
      fbOceanLo: '#99bdd4',
      fbLandZero: '#e4ded2',
      fbRamp: [[197, 212, 205], [104, 163, 155], [222, 152, 76], [196, 88, 36], [132, 43, 15]]
    }
  }

  let gl = null
  let prog = null
  let uni = {}
  let texState = null
  let useWebGL = false
  let rendererLabel = 'Canvas 2D'
  let fbCtx = null

  let features50 = []
  let features110 = []
  let innerMesh50 = null
  let coastMesh50 = null
  let innerMesh110 = null
  let codeToIdx = new Map()
  let idxToCode = new Array(256).fill('')
  let ctryMap = new Map()

  const PICK_W = 1024
  const PICK_H = 512
  let pickGrid = null

  const curDensity = new Float32Array(256)
  const tgtDensity = new Float32Array(256)
  const hasStreamArr = new Uint8Array(256)
  const pinnedArr = new Uint8Array(256)
  const stateBytes = new Uint8Array(256 * 4)
  let stateAnimating = false

  const cam = {
    width: 1280,
    height: 720,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    proj: '3d',
    theme: 'dark',
    terminator: true,
    lights: true,
    autoRotate: true,
    showArcs: true,
    reducedMotion: false,
    drawerOpen: false,
    rot: [-20, -24, 0],
    zoom3d: 1.0,
    pan2d: [0, 0],
    zoom2d: 1.0,
    offsetX: 0,
    targetOffsetX: 0,
    offsetY: 0,
    targetOffsetY: 0,
    flyAnim: null,
    vel3d: [0, 0],
    isDragging: false,
    settleTimer: null,
    fbSettled: true,
    hoveredCode: null,
    selectedCode: null,
    activeArcs: [],
    playing: null,
    pinnedCodes: new Set(),
    counts: new Map(),
    maxCount: 1,
    baseDirty: true,
    overlayDirty: true,
    lastFrame: 0,
    sunLon: 0,
    sunLat: 0,
    paused: false
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v
  }

  function updateSun() {
    const date = new Date()
    const rad = Math.PI / 180
    const d = (date.getTime() - Date.UTC(2000, 0, 1, 12, 0, 0)) / 86400000
    const g = (357.529 + 0.98560028 * d) * rad
    const q = (280.459 + 0.98564736 * d) % 360
    const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
    const e = (23.439 - 0.00000036 * d) * rad
    const dec = Math.asin(Math.sin(e) * Math.sin(L))
    const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad
    const gmst = (18.697374558 + 24.06570982441908 * d) * 15
    const lonDeg = ((ra - gmst + 540) % 360) - 180
    cam.sunLon = lonDeg * rad
    cam.sunLat = dec
    cam.baseDirty = true
  }

  function compileShader(type, src) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('WebGL shader compile failed:', gl.getShaderInfoLog(s))
      gl.deleteShader(s)
      return null
    }
    return s
  }

  function bakeGeoTexture(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d', { alpha: false })
    const proj = d3.geoEquirectangular().scale(w / (2 * Math.PI)).translate([w / 2, h / 2]).precision(0.12)
    const path = d3.geoPath(proj, ctx)

    // Solid black base
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)

    // 1. Crisp AA land mask into R channel
    ctx.fillStyle = '#ff0000'
    ctx.beginPath()
    for (let i = 0; i < features50.length; i++) path(features50[i])
    ctx.fill()

    // 2. Two-octave soft blurred continental shelf halo into G channel (no ctx.filter dependency!)
    const makeShelf = (sw, sh, alpha) => {
      const tmp = document.createElement('canvas')
      tmp.width = sw
      tmp.height = sh
      const tctx = tmp.getContext('2d')
      tctx.fillStyle = '#000'
      tctx.fillRect(0, 0, sw, sh)
      const tp = d3.geoPath(d3.geoEquirectangular().scale(sw / (2 * Math.PI)).translate([sw / 2, sh / 2]).precision(0.5), tctx)
      tctx.fillStyle = '#00ff00'
      tctx.beginPath()
      const src = sw <= 256 && features110.length ? features110 : features50
      for (let i = 0; i < src.length; i++) tp(src[i])
      tctx.fill()

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = alpha
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(tmp, 0, 0, w, h)
      ctx.restore()
    }
    makeShelf(192, 96, 0.48)
    makeShelf(448, 224, 0.56)

    // 3. Crisp AA interior borders + coastlines into B channel
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    if (innerMesh50) {
      ctx.beginPath()
      path(innerMesh50)
      ctx.strokeStyle = 'rgba(0,0,255,0.72)'
      ctx.lineWidth = w >= 4096 ? 1.55 : w >= 2048 ? 1.15 : 0.85
      ctx.lineJoin = 'round'
      ctx.stroke()
    }
    if (coastMesh50) {
      ctx.beginPath()
      path(coastMesh50)
      ctx.strokeStyle = 'rgba(0,0,255,0.95)'
      ctx.lineWidth = w >= 4096 ? 1.65 : w >= 2048 ? 1.2 : 0.9
      ctx.lineJoin = 'round'
      ctx.stroke()
    }
    ctx.restore()
    return c
  }

  function bakeIdTexture(w, h) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const ctx = c.getContext('2d', { willReadFrequently: true, alpha: false })
    const proj = d3.geoEquirectangular().scale(w / (2 * Math.PI)).translate([w / 2, h / 2]).precision(0.15)
    const path = d3.geoPath(proj, ctx)

    ctx.fillStyle = 'rgb(0,0,0)'
    ctx.fillRect(0, 0, w, h)

    // Draw with parity encoding in G & B so 1px anti-aliased edge blends can be snapped cleanly
    for (let i = 0; i < features50.length; i++) {
      const f = features50[i]
      const id = f._idx
      if (!id) continue
      const g = (id * 73) & 255
      const b = (id * 151) & 255
      ctx.fillStyle = `rgb(${id},${g},${b})`
      ctx.beginPath()
      path(f)
      ctx.fill()
    }

    const img = ctx.getImageData(0, 0, w, h)
    const d = img.data
    const clean = new Uint8Array(w * h)
    const valid = new Uint8Array(w * h)

    for (let p = 0, j = 0; p < clean.length; p++, j += 4) {
      const r = d[j]
      if (d[j + 1] === ((r * 73) & 255) && d[j + 2] === ((r * 151) & 255)) {
        clean[p] = r
        valid[p] = 1
      }
    }
    // Snap blended 1px edge pixels to nearest valid unblended neighbor (preferring non-zero land)
    for (let y = 0; y < h; y++) {
      const row = y * w
      for (let x = 0; x < w; x++) {
        const p = row + x
        if (valid[p]) continue
        const l = row + (x === 0 ? w - 1 : x - 1)
        const r = row + (x === w - 1 ? 0 : x + 1)
        const u = y > 0 ? p - w : p
        const dn = y < h - 1 ? p + w : p
        let best = 0
        if (valid[l] && clean[l]) best = clean[l]
        else if (valid[r] && clean[r]) best = clean[r]
        else if (valid[u] && clean[u]) best = clean[u]
        else if (valid[dn] && clean[dn]) best = clean[dn]
        else if (valid[l]) best = clean[l]
        else if (valid[r]) best = clean[r]
        else if (valid[u]) best = clean[u]
        else if (valid[dn]) best = clean[dn]
        clean[p] = best
      }
    }

    // Write back clean R bytes for WebGL upload
    for (let p = 0, j = 0; p < clean.length; p++, j += 4) {
      d[j] = clean[p]
      d[j + 1] = 0
      d[j + 2] = 0
      d[j + 3] = 255
    }

    // Downsample to PICK_W x PICK_H for 0.001ms CPU hover picking
    pickGrid = new Uint8Array(PICK_W * PICK_H)
    const sx = w / PICK_W
    const sy = h / PICK_H
    for (let py = 0; py < PICK_H; py++) {
      const srcY = Math.min(h - 1, Math.floor((py + 0.5) * sy)) * w
      const dstY = py * PICK_W
      for (let px = 0; px < PICK_W; px++) {
        const srcX = Math.min(w - 1, Math.floor((px + 0.5) * sx))
        pickGrid[dstY + px] = clean[srcY + srcX]
      }
    }

    return img
  }

  function makeTexture(unit, filter, wrapS, wrapT) {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT)
    return t
  }

  function initWebGL() {
    try {
      gl = glCanvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false
      })
      if (!gl) return false

      const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC)
      const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC)
      if (!vs || !fs) return false

      prog = gl.createProgram()
      gl.attachShader(prog, vs)
      gl.attachShader(prog, fs)
      gl.linkProgram(prog)
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.warn('WebGL program link failed:', gl.getProgramInfoLog(prog))
        return false
      }
      gl.useProgram(prog)

      const buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const aPos = gl.getAttribLocation(prog, 'aPos')
      gl.enableVertexAttribArray(aPos)
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

      const names = [
        'uRes', 'uCenter', 'uScale', 'uProj', 'uLam0', 'uSinPhi0', 'uCosPhi0',
        'uSunWorld', 'uSunCam', 'uTheme', 'uTerminator', 'uLights', 'uTime',
        'uIdTexel', 'uLodBlend', 'uGeoLo', 'uGeoHi', 'uIdTex', 'uState'
      ]
      for (const n of names) uni[n] = gl.getUniformLocation(prog, n)

      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048
      const isCompact = Math.min(window.innerWidth, window.innerHeight) <= 540
      const hiW = maxTex >= 4096 && !isCompact ? 4096 : 2048
      const hiH = hiW / 2
      const idW = maxTex >= 2048 ? 2048 : 1024
      const idH = idW / 2

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)

      const loCanvas = bakeGeoTexture(1024, 512)
      makeTexture(0, gl.LINEAR, gl.REPEAT, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, loCanvas)
      gl.uniform1i(uni.uGeoLo, 0)

      const hiCanvas = bakeGeoTexture(hiW, hiH)
      makeTexture(1, gl.LINEAR, gl.REPEAT, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, hiCanvas)
      gl.uniform1i(uni.uGeoHi, 1)

      const idImg = bakeIdTexture(idW, idH)
      makeTexture(2, gl.NEAREST, gl.REPEAT, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, idImg)
      gl.uniform1i(uni.uIdTex, 2)
      gl.uniform2f(uni.uIdTexel, 1 / idW, 1 / idH)

      texState = makeTexture(3, gl.NEAREST, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, stateBytes)
      gl.uniform1i(uni.uState, 3)

      glCanvas.addEventListener('webglcontextlost', e => {
        e.preventDefault()
        useWebGL = false
        glCanvas.hidden = true
        fbCanvas.hidden = false
        fbCtx = fbCanvas.getContext('2d')
        rendererLabel = 'Canvas 2D (fallback)'
        cam.baseDirty = true
        resize()
      })

      useWebGL = true
      glCanvas.hidden = false
      fbCanvas.hidden = true
      rendererLabel = `WebGL GPU · ${hiW}×${hiH} atlas`
      return true
    } catch (err) {
      console.warn('WebGL unavailable, falling back to Canvas 2D:', err)
      return false
    }
  }

  function initFallback2D() {
    useWebGL = false
    glCanvas.hidden = true
    fbCanvas.hidden = false
    fbCtx = fbCanvas.getContext('2d')
    bakeIdTexture(1024, 512) // still builds fast CPU pickGrid!
    rendererLabel = 'Canvas 2D (110m/50m LOD)'
  }

  function uploadStateTexture() {
    if (!useWebGL || !gl || !texState) return
    const hovIdx = cam.hoveredCode ? (codeToIdx.get(cam.hoveredCode) || 0) : 0
    const selIdx = cam.selectedCode ? (codeToIdx.get(cam.selectedCode) || 0) : 0
    for (let i = 0; i < 256; i++) {
      const o = i * 4
      stateBytes[o] = Math.round(clamp(curDensity[i], 0, 1) * 255)
      stateBytes[o + 1] = hasStreamArr[i] ? 255 : 0
      stateBytes[o + 2] = i === selIdx ? 255 : i === hovIdx ? 128 : 0
      stateBytes[o + 3] = pinnedArr[i] ? 255 : 0
    }
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, texState)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, stateBytes)
  }

  function baseRadius3d() {
    const availW = Math.max(240, cam.width + cam.offsetX * 2)
    const availH = cam.width <= 768 ? cam.height - 150 : cam.height - 110
    const mult = cam.width <= 540 ? 0.46 : 0.445
    return Math.max(120, Math.min(availW, availH) * mult)
  }

  function baseScale2d() {
    const availW = Math.max(240, cam.width + cam.offsetX * 2)
    const availH = cam.width <= 768 ? cam.height - 160 : cam.height - 128
    return Math.max(85, Math.min(availW / 5.75, availH / 3.16))
  }

  function stageCenter() {
    const cx = cam.width / 2 + cam.offsetX
    const baseY = cam.width <= 768 ? -16 : (cam.height > 680 ? 8 : 0)
    const cy = cam.height / 2 + cam.offsetY + baseY
    return [cx, cy]
  }

  function makeProjection() {
    const [cx, cy] = stageCenter()
    if (cam.proj === '3d') {
      return d3.geoOrthographic().translate([cx, cy]).scale(baseRadius3d() * cam.zoom3d).clipAngle(90).rotate(cam.rot).precision(0.5)
    }
    return d3.geoNaturalEarth1().translate([cx + cam.pan2d[0], cy + cam.pan2d[1]]).scale(baseScale2d() * cam.zoom2d).precision(0.5)
  }

  function isVisible3d(lonLat) {
    return d3.geoDistance(lonLat, [-cam.rot[0], -cam.rot[1]]) <= Math.PI / 2 - 0.005
  }

  function projectElevated3d(lonLat, alt, cx, cy, r) {
    const rad = Math.PI / 180
    const lam = (lonLat[0] + cam.rot[0]) * rad
    const phi = lonLat[1] * rad
    const phi0 = -cam.rot[1] * rad
    const cosPhi = Math.cos(phi)
    const sinPhi = Math.sin(phi)
    const cosLam = Math.cos(lam)
    const sinLam = Math.sin(lam)
    const cosPhi0 = Math.cos(phi0)
    const sinPhi0 = Math.sin(phi0)
    const x = cosPhi * sinLam
    const y = cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosLam
    const z = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosLam
    const sr = r * alt
    return [cx + x * sr, cy - y * sr, z]
  }

  function renderWebGL(now) {
    if (!gl || !prog) return
    const [cx, cy] = stageCenter()
    const is2d = cam.proj === '2d'
    const drawCx = is2d ? cx + cam.pan2d[0] : cx
    const drawCy = is2d ? cy + cam.pan2d[1] : cy
    const scale = is2d ? baseScale2d() * cam.zoom2d : baseRadius3d() * cam.zoom3d

    const rad = Math.PI / 180
    const lam0 = -cam.rot[0] * rad
    const phi0 = -cam.rot[1] * rad
    const sinPhi0 = Math.sin(phi0)
    const cosPhi0 = Math.cos(phi0)

    const swx = Math.cos(cam.sunLat) * Math.cos(cam.sunLon)
    const swy = Math.sin(cam.sunLat)
    const swz = Math.cos(cam.sunLat) * Math.sin(cam.sunLon)

    const slam = cam.sunLon - lam0
    const scx = Math.cos(cam.sunLat) * Math.sin(slam)
    const scy = cosPhi0 * Math.sin(cam.sunLat) - sinPhi0 * Math.cos(cam.sunLat) * Math.cos(slam)
    const scz = sinPhi0 * Math.sin(cam.sunLat) + cosPhi0 * Math.cos(cam.sunLat) * Math.cos(slam)

    // Smoothly blend 1024x512 -> 4096x2048 so slow spinning has zero shimmer
    const lod = clamp((scale - 220) / 380, 0.15, 1.0)

    gl.viewport(0, 0, glCanvas.width, glCanvas.height)
    gl.uniform2f(uni.uRes, cam.width, cam.height)
    gl.uniform2f(uni.uCenter, drawCx, drawCy)
    gl.uniform1f(uni.uScale, scale)
    gl.uniform1f(uni.uProj, is2d ? 1.0 : 0.0)
    gl.uniform1f(uni.uLam0, lam0)
    gl.uniform1f(uni.uSinPhi0, sinPhi0)
    gl.uniform1f(uni.uCosPhi0, cosPhi0)
    gl.uniform3f(uni.uSunWorld, swx, swy, swz)
    gl.uniform3f(uni.uSunCam, scx, scy, scz)
    gl.uniform1f(uni.uTheme, cam.theme === 'light' ? 1.0 : 0.0)
    gl.uniform1f(uni.uTerminator, cam.terminator ? 1.0 : 0.0)
    gl.uniform1f(uni.uLights, cam.lights ? 1.0 : 0.0)
    gl.uniform1f(uni.uTime, now * 0.001)
    gl.uniform1f(uni.uLodBlend, lod)

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    cam.baseDirty = false
  }

  function rampFallback(t, stops) {
    const u = clamp(t, 0, 1) * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(u))
    const f = u - i
    const a = stops[i]
    const b = stops[i + 1]
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`
  }

  const graticule = d3.geoGraticule().step([20, 20])()
  const sphereObj = { type: 'Sphere' }

  function renderFallback2D() {
    if (!fbCtx) return
    const ctx = fbCtx
    const pal = OVERLAY_PALETTES[cam.theme]
    ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0)
    ctx.clearRect(0, 0, cam.width, cam.height)

    const proj = makeProjection()
    const moving = cam.isDragging || Boolean(cam.flyAnim) || Math.abs(cam.vel3d[0]) > 0.02
    if (moving) proj.precision(2.2)
    const path = d3.geoPath(proj, ctx)
    const [cx, cy] = proj.translate()
    const r = proj.scale()

    ctx.save()
    ctx.beginPath()
    if (cam.proj === '3d') {
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.32, r * 0.1, cx, cy, r * 1.04)
      g.addColorStop(0, pal.fbOceanHi)
      g.addColorStop(1, pal.fbOceanLo)
      ctx.fillStyle = g
    } else {
      path(sphereObj)
      ctx.fillStyle = pal.fbOceanLo
    }
    ctx.fill()
    ctx.clip()

    ctx.beginPath()
    path(graticule)
    ctx.strokeStyle = cam.theme === 'light' ? 'rgba(20,40,60,0.08)' : 'rgba(190,220,250,0.06)'
    ctx.lineWidth = 0.7
    ctx.stroke()

    const useHi = !moving && cam.fbSettled && features50.length
    const list = useHi ? features50 : (features110.length ? features110 : features50)
    for (let i = 0; i < list.length; i++) {
      const f = list[i]
      const idx = f._idx || 0
      ctx.beginPath()
      path(f)
      ctx.fillStyle = idx && hasStreamArr[idx] ? rampFallback(curDensity[idx], pal.fbRamp) : pal.fbLandZero
      ctx.fill()
    }

    const mesh = useHi ? innerMesh50 : innerMesh110
    if (mesh) {
      ctx.beginPath()
      path(mesh)
      ctx.strokeStyle = cam.theme === 'light' ? 'rgba(255,255,255,0.75)' : 'rgba(4,10,18,0.65)'
      ctx.lineWidth = 0.65
      ctx.stroke()
    }

    if (cam.terminator) {
      const sunDegLon = cam.sunLon * (180 / Math.PI)
      const sunDegLat = cam.sunLat * (180 / Math.PI)
      const anti = [sunDegLon > 0 ? sunDegLon - 180 : sunDegLon + 180, -sunDegLat]
      const steps = moving ? 4 : 10
      const circle = d3.geoCircle().center(anti)
      ctx.fillStyle = cam.theme === 'light' ? `rgba(18,28,42,${0.2 / steps})` : `rgba(2,6,14,${0.42 / steps})`
      for (let i = 0; i < steps; i++) {
        ctx.beginPath()
        path(circle.radius(96 - (18 * i) / (steps - 1))())
        ctx.fill()
      }
    }
    ctx.restore()

    ctx.beginPath()
    if (cam.proj === '3d') ctx.arc(cx, cy, r, 0, Math.PI * 2)
    else path(sphereObj)
    ctx.strokeStyle = cam.theme === 'light' ? 'rgba(20,40,60,0.22)' : 'rgba(130,195,255,0.28)'
    ctx.lineWidth = 1
    ctx.stroke()
    cam.baseDirty = false
  }

  function getSmallPins(proj) {
    const zoom = cam.proj === '3d' ? cam.zoom3d : cam.zoom2d
    const areaThresh = 0.00038 / (zoom * zoom)
    const center = [-cam.rot[0], -cam.rot[1]]
    const pins = []
    for (const [code, info] of ctryMap.entries()) {
      const count = cam.counts.get(code)?.total || 0
      const isPinned = cam.pinnedCodes.has(code)
      const focus = code === cam.selectedCode || code === cam.hoveredCode || isPinned
      if (count <= 0 && !focus) continue
      if (!info.centroid) continue
      if (info.hasPoly && info.area >= areaThresh && !isPinned) continue
      let alpha = 1
      if (cam.proj === '3d') {
        const dist = d3.geoDistance(info.centroid, center)
        if (dist > Math.PI / 2 - 0.015) continue
        const cosA = Math.cos(dist)
        if (!focus && cosA < 0.14) continue
        alpha = focus ? 1 : clamp((cosA - 0.14) / 0.22, 0.25, 1)
      }
      const pt = proj(info.centroid)
      if (!pt || !Number.isFinite(pt[0])) continue
      pins.push({ code, x: pt[0], y: pt[1], count, info, alpha, isPinned })
    }
    return pins
  }

  function drawArc(ctx, arc, proj, pal, now, emphasis) {
    const interp = d3.geoInterpolate(arc.from, arc.to)
    const dist = d3.geoDistance(arc.from, arc.to)
    if (dist < 0.005) return
    const rgb = arc.dir === 'in' ? pal.arcIn : pal.arcOut
    const steps = 38
    const weight = emphasis ? 2.3 : clamp(0.9 + Math.log1p(arc.count) * 0.34, 0.95, 2.3)
    const alpha = emphasis ? 0.92 : clamp(0.32 + Math.log1p(arc.count) * 0.1, 0.34, 0.74)

    if (cam.proj === '3d') {
      const [cx, cy] = proj.translate()
      const r = proj.scale()
      const peak = clamp(0.055 + (dist / Math.PI) * 0.25, 0.06, 0.29)
      ctx.beginPath()
      let started = false
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const [x, y, z] = projectElevated3d(interp(t), 1 + peak * Math.sin(Math.PI * t), cx, cy, r)
        const vis = z >= 0 || (x - cx) ** 2 + (y - cy) ** 2 >= r * r
        if (vis) {
          if (!started) { ctx.moveTo(x, y); started = true }
          else ctx.lineTo(x, y)
        } else started = false
      }
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`
      ctx.lineWidth = weight
      ctx.stroke()

      if (!cam.reducedMotion) {
        const t = (now * (emphasis ? 0.00038 : 0.00024) + arc.phase) % 1
        const [px, py, pz] = projectElevated3d(interp(t), 1 + peak * Math.sin(Math.PI * t), cx, cy, r)
        if (pz >= 0 || (px - cx) ** 2 + (py - cy) ** 2 >= r * r) {
          const fade = Math.sin(Math.PI * t)
          ctx.beginPath()
          ctx.arc(px, py, emphasis ? 3.5 : 2.4, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${0.35 + fade * 0.65})`
          ctx.fill()
        }
      }
    } else {
      const lift = clamp(dist * 26 * Math.sqrt(cam.zoom2d), 10, 72)
      const pts = []
      for (let i = 0; i <= steps; i++) {
        const t = i / steps
        const p = proj(interp(t))
        pts.push(p ? [p[0], p[1] - lift * Math.sin(Math.PI * t)] : null)
      }
      ctx.beginPath()
      let prev = null
      for (let i = 0; i <= steps; i++) {
        const p = pts[i]
        if (!p) { prev = null; continue }
        if (!prev || Math.abs(p[0] - prev[0]) > cam.width * 0.4) ctx.moveTo(p[0], p[1])
        else ctx.lineTo(p[0], p[1])
        prev = p
      }
      ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`
      ctx.lineWidth = weight
      ctx.stroke()

      if (!cam.reducedMotion) {
        const t = (now * (emphasis ? 0.00038 : 0.00024) + arc.phase) % 1
        const p = pts[Math.floor(t * steps)]
        if (p) {
          ctx.beginPath()
          ctx.arc(p[0], p[1], emphasis ? 3.2 : 2.2, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.95)`
          ctx.fill()
        }
      }
    }
  }

  function drawPillLabel(ctx, text, x, y, pal) {
    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    const padX = 8
    const h = 22
    const w = ctx.measureText(text).width + padX * 2
    const lx = clamp(x - w / 2, 12, cam.width - w - 12)
    const ly = clamp(y - h - 11, 68, cam.height - h - 12)
    ctx.fillStyle = pal.labelBg
    ctx.strokeStyle = pal.labelBorder
    ctx.lineWidth = 1
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(lx, ly, w, h, 6)
    else ctx.rect(lx, ly, w, h)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = pal.labelText
    ctx.textBaseline = 'middle'
    ctx.fillText(text, lx + padX, ly + h / 2 + 0.5)
    return { x1: lx - 4, y1: ly - 4, x2: lx + w + 4, y2: ly + h + 4 }
  }

  function fmtCompact(n) {
    return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n)
  }

  function renderOverlay(now) {
    const ctx = overlayCtx
    const pal = OVERLAY_PALETTES[cam.theme]
    ctx.setTransform(cam.dpr, 0, 0, cam.dpr, 0, 0)
    ctx.clearRect(0, 0, cam.width, cam.height)

    const proj = makeProjection()
    const path = d3.geoPath(proj, ctx)

    // Crisp vector outlines ONLY for hovered & selected country (0.2ms, razor-sharp at any zoom!)
    if (cam.hoveredCode && cam.hoveredCode !== cam.selectedCode) {
      const hInfo = ctryMap.get(cam.hoveredCode)
      if (hInfo?.feature) {
        ctx.beginPath()
        path(hInfo.feature)
        ctx.strokeStyle = pal.hoverStroke
        ctx.lineWidth = 1.4
        ctx.stroke()
      }
    }

    if (cam.selectedCode) {
      const sInfo = ctryMap.get(cam.selectedCode)
      if (sInfo?.feature) {
        ctx.beginPath()
        path(sInfo.feature)
        ctx.strokeStyle = pal.selStroke
        ctx.lineWidth = 1.9
        ctx.stroke()
      }
    }

    // Small-territory & pinned-country signal pins
    const pins = getSmallPins(proj)
    for (const p of pins) {
      const isSel = p.code === cam.selectedCode
      const isHov = p.code === cam.hoveredCode
      const rad = isSel ? 5.0 : isHov ? 4.5 : p.isPinned ? 4.0 : clamp(1.9 + Math.log1p(p.count) * 0.35, 2.0, 3.3)
      ctx.save()
      ctx.globalAlpha = p.alpha
      if (p.isPinned) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, rad + 3.2, 0, Math.PI * 2)
        ctx.strokeStyle = pal.pinnedRing
        ctx.lineWidth = 1.3
        ctx.stroke()
      }
      ctx.beginPath()
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2)
      ctx.fillStyle = isSel ? pal.selStroke : p.isPinned ? pal.pinnedRing : `rgb(${pal.arcIn.join(',')})`
      ctx.fill()
      ctx.strokeStyle = pal.pinBg
      ctx.lineWidth = isSel || isHov ? 1.5 : 1.0
      ctx.stroke()
      ctx.restore()
    }

    // Cross-border broadcast arcs for selected country
    if (cam.showArcs && cam.activeArcs.length) {
      for (const arc of cam.activeArcs) {
        drawArc(ctx, arc, proj, pal, now, false)
        const ep = arc.dir === 'in' ? arc.from : arc.to
        if (cam.proj === '2d' || isVisible3d(ep)) {
          const pt = proj(ep)
          if (pt) {
            const rgb = arc.dir === 'in' ? pal.arcIn : pal.arcOut
            ctx.beginPath()
            ctx.arc(pt[0], pt[1], 2.4, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0.9)`
            ctx.fill()
          }
        }
      }
    }

    // Playing stream arc & live ripple beacon
    if (cam.playing) {
      const hInfo = ctryMap.get(cam.playing.host)
      const oInfo = ctryMap.get(cam.playing.origin)
      if (cam.playing.cross && hInfo?.centroid && oInfo?.centroid) {
        drawArc(ctx, { from: oInfo.centroid, to: hInfo.centroid, count: 99, dir: 'in', phase: 0 }, proj, pal, now, true)
        if (cam.proj === '2d' || isVisible3d(oInfo.centroid)) {
          const op = proj(oInfo.centroid)
          if (op) {
            ctx.beginPath()
            ctx.arc(op[0], op[1], 4.2, 0, Math.PI * 2)
            ctx.fillStyle = `rgb(${pal.arcOut.join(',')})`
            ctx.fill()
            ctx.strokeStyle = pal.pinBg
            ctx.lineWidth = 1.5
            ctx.stroke()
          }
        }
      }
      if (hInfo?.centroid && (cam.proj === '2d' || isVisible3d(hInfo.centroid))) {
        const hp = proj(hInfo.centroid)
        if (hp) {
          if (!cam.reducedMotion) {
            const pulse = (now % 1800) / 1800
            ctx.beginPath()
            ctx.arc(hp[0], hp[1], 4 + pulse * 16, 0, Math.PI * 2)
            ctx.strokeStyle = `rgba(${pal.arcIn.join(',')},${(1 - pulse) * 0.8})`
            ctx.lineWidth = 1.6
            ctx.stroke()
          }
          ctx.beginPath()
          ctx.arc(hp[0], hp[1], 4.4, 0, Math.PI * 2)
          ctx.fillStyle = pal.selStroke
          ctx.fill()
          ctx.strokeStyle = pal.pinBg
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
      }
    }

    // Selected country crisp pill + collision-culled zoomed-in map labels
    const placed = []
    if (cam.selectedCode) {
      const sInfo = ctryMap.get(cam.selectedCode)
      if (sInfo?.centroid && (cam.proj === '2d' || isVisible3d(sInfo.centroid))) {
        const pt = proj(sInfo.centroid)
        if (pt) {
          const n = cam.counts.get(sInfo.code)?.total || 0
          placed.push(drawPillLabel(ctx, `${sInfo.name} · ${fmtCompact(n)}`, pt[0], pt[1], pal))
        }
      }
    }

    const zoom = cam.proj === '3d' ? cam.zoom3d : cam.zoom2d
    if (zoom >= 2.0 && !cam.isDragging) {
      const maxX = cam.drawerOpen && cam.width > 680 ? cam.width - (cam.width <= 1120 ? 396 : 452) : cam.width - 16
      const center = [-cam.rot[0], -cam.rot[1]]
      ctx.font = '500 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineJoin = 'round'
      ctx.lineWidth = 3

      // Collect visible active countries ranked by stream count
      const cands = []
      for (const [code, st] of cam.counts.entries()) {
        if (st.total <= 0 || code === cam.selectedCode) continue
        const info = ctryMap.get(code)
        if (!info?.centroid) continue
        if (cam.proj === '3d' && d3.geoDistance(info.centroid, center) > Math.PI / 2 - 0.12) continue
        const pt = proj(info.centroid)
        if (!pt || pt[0] < 36 || pt[0] > maxX || pt[1] < 76 || pt[1] > cam.height - 72) continue
        cands.push({ name: info.name, x: pt[0], y: pt[1], n: st.total })
      }
      cands.sort((a, b) => b.n - a.n)

      let drawn = 0
      for (const c of cands) {
        if (drawn >= 22) break
        const w = ctx.measureText(c.name).width + 10
        const rect = { x1: c.x - w / 2, y1: c.y - 8, x2: c.x + w / 2, y2: c.y + 8 }
        let hit = false
        for (const r of placed) {
          if (rect.x1 < r.x2 && rect.x2 > r.x1 && rect.y1 < r.y2 && rect.y2 > r.y1) { hit = true; break }
        }
        if (hit) continue
        placed.push(rect)
        ctx.strokeStyle = pal.mapLabelHalo
        ctx.strokeText(c.name, c.x, c.y)
        ctx.fillStyle = pal.mapLabel
        ctx.fillText(c.name, c.x, c.y)
        drawn++
      }
      ctx.textAlign = 'left'
    }

    cam.overlayDirty = false
  }

  function pickAt(x, y, isTouch = false) {
    const proj = makeProjection()
    const pins = getSmallPins(proj)
    let bestPin = null
    const pinR = isTouch || cam.width <= 768 ? 22 : 12
    let bestD2 = pinR * pinR
    for (const p of pins) {
      const d2 = (p.x - x) ** 2 + (p.y - y) ** 2
      if (d2 < bestD2) { bestD2 = d2; bestPin = p.code }
    }
    if (bestPin) return bestPin

    if (cam.proj === '3d') {
      const [cx, cy] = proj.translate()
      const r = proj.scale()
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) return null
    }
    const lonLat = proj.invert([x, y])
    if (!lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1])) return null
    if (lonLat[0] < -180 || lonLat[0] > 180 || lonLat[1] < -90 || lonLat[1] > 90) return null

    if (pickGrid) {
      const u = ((lonLat[0] / 360 + 0.5) % 1 + 1) % 1
      const v = clamp(0.5 - lonLat[1] / 180, 0, 0.9999)
      const px = Math.min(PICK_W - 1, Math.floor(u * PICK_W))
      const py = Math.min(PICK_H - 1, Math.floor(v * PICK_H))
      const id = pickGrid[py * PICK_W + px]
      if (id > 0 && idxToCode[id]) return idxToCode[id]
    }
    return null
  }

  function flyTo(lon, lat, zoom, duration = 640) {
    cam.vel3d = [0, 0]
    if (cam.reducedMotion || duration <= 0) {
      if (cam.proj === '3d') {
        cam.rot = [-lon, clamp(-lat, -82, 82), 0]
        cam.zoom3d = clamp(zoom, 0.82, 14)
      } else {
        cam.zoom2d = clamp(zoom, 0.95, 16)
        const ref = d3.geoNaturalEarth1().translate([0, 0]).scale(baseScale2d() * cam.zoom2d)
        const p = ref([lon, lat])
        cam.pan2d = p ? [-p[0], -p[1]] : [0, 0]
      }
      cam.baseDirty = true
      cam.overlayDirty = true
      return
    }
    if (cam.proj === '3d') {
      const sLon = -cam.rot[0]
      const sLat = -cam.rot[1]
      const dLon = ((lon - sLon + 540) % 360) - 180
      cam.flyAnim = { proj: '3d', t0: performance.now(), dur: duration, sLon, dLon, sLat, eLat: clamp(lat, -82, 82), sZoom: cam.zoom3d, eZoom: clamp(zoom, 0.82, 14) }
    } else {
      const eZoom = clamp(zoom, 0.95, 16)
      const ref = d3.geoNaturalEarth1().translate([0, 0]).scale(baseScale2d() * eZoom)
      const p = ref([lon, lat])
      cam.flyAnim = { proj: '2d', t0: performance.now(), dur: duration, sPan: [...cam.pan2d], ePan: p ? [-p[0], -p[1]] : [0, 0], sZoom: cam.zoom2d, eZoom }
    }
  }

  function updateTargetOffset() {
    const appEl = document.getElementById('app')
    const attr = appEl ? appEl.getAttribute('data-mobile') : null
    const isMobile = attr ? attr === 'true' : cam.width <= 768
    const dw = cam.width <= 1120 ? 376 : 428
    cam.targetOffsetX = !isMobile && cam.drawerOpen ? -(dw + 24) / 2 : 0
    cam.targetOffsetY = isMobile && cam.drawerOpen ? -Math.min(cam.height * 0.25, 200) : 0
  }

  function resize() {
    cam.width = document.documentElement.clientWidth || window.innerWidth
    cam.height = document.documentElement.clientHeight || window.innerHeight
    // Cap DPR slightly on WebGL at 2.0 (crisp on Retina, ~60-120fps even on 4K)
    cam.dpr = Math.min(window.devicePixelRatio || 1, 2)
    for (const c of [glCanvas, fbCanvas, overlayCanvas]) {
      c.width = Math.round(cam.width * cam.dpr)
      c.height = Math.round(cam.height * cam.dpr)
    }
    updateTargetOffset()
    cam.offsetX = cam.targetOffsetX
    cam.offsetY = cam.targetOffsetY
    cam.baseDirty = true
    cam.overlayDirty = true
  }

  function scheduleSettle() {
    if (useWebGL) return
    cam.fbSettled = false
    clearTimeout(cam.settleTimer)
    cam.settleTimer = setTimeout(() => {
      cam.fbSettled = true
      cam.baseDirty = true
    }, 110)
  }

  function bindPointer() {
    const pointers = new Map()
    let dragMoved = false
    let downPt = null
    let lastPt = null
    let pinchDist = 0
    let pinchZoom = 1
    let pinchLastMid = null
    let lastTap = { t: 0, x: 0, y: 0 }

    overlayCanvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      overlayCanvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      cam.flyAnim = null
      cam.vel3d = [0, 0]
      if (pointers.size === 1) {
        cam.isDragging = true
        dragMoved = false
        downPt = { x: e.clientX, y: e.clientY }
        lastPt = { x: e.clientX, y: e.clientY }
        overlayCanvas.classList.add('is-dragging')
        callbacks.onHover(null, 0, 0)
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]
        pinchDist = Math.hypot(b.x - a.x, b.y - a.y)
        pinchZoom = cam.proj === '3d' ? cam.zoom3d : cam.zoom2d
        pinchLastMid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 }
        dragMoved = true
      }
    })

    overlayCanvas.addEventListener('pointermove', e => {
      const rect = overlayCanvas.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (pointers.has(e.pointerId)) {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
        if (pointers.size === 2 && pinchDist > 0) {
          const [a, b] = [...pointers.values()]
          const curDist = Math.hypot(b.x - a.x, b.y - a.y)
          const factor = curDist / pinchDist
          const mid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 }
          if (cam.proj === '3d') {
            cam.zoom3d = clamp(pinchZoom * factor, 0.82, 14)
          } else {
            const [cx, cy] = stageCenter()
            const prev = cam.zoom2d
            const next = clamp(pinchZoom * factor, 0.95, 16)
            const ratio = next / prev
            const mx = mid.x - rect.left - cx
            const my = mid.y - rect.top - cy
            const mdx = pinchLastMid ? mid.x - pinchLastMid.x : 0
            const mdy = pinchLastMid ? mid.y - pinchLastMid.y : 0
            const maxX = baseScale2d() * next * 2.5
            const maxY = baseScale2d() * next * 1.3
            cam.pan2d = [
              clamp(mx - (mx - cam.pan2d[0]) * ratio + mdx, -maxX, maxX),
              clamp(my - (my - cam.pan2d[1]) * ratio + mdy, -maxY, maxY)
            ]
            cam.zoom2d = next
          }
          pinchLastMid = mid
          cam.baseDirty = true
          cam.overlayDirty = true
          scheduleSettle()
          return
        }
        if (cam.isDragging && lastPt) {
          const dx = e.clientX - lastPt.x
          const dy = e.clientY - lastPt.y
          const tapTol = e.pointerType === 'mouse' ? 3 : 9
          if (!dragMoved && downPt && Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > tapTol) {
            dragMoved = true
          }
          if (dragMoved) {
            if (cam.proj === '3d') {
              const sens = (e.pointerType === 'mouse' ? 0.28 : 0.34) / Math.sqrt(cam.zoom3d)
              const dl = dx * sens
              const dp = -dy * sens
              cam.rot[0] = (cam.rot[0] + dl) % 360
              cam.rot[1] = clamp(cam.rot[1] + dp, -82, 82)
              cam.vel3d = [dl * 0.72, dp * 0.72]
            } else {
              const maxX = baseScale2d() * cam.zoom2d * 2.5
              const maxY = baseScale2d() * cam.zoom2d * 1.3
              cam.pan2d = [clamp(cam.pan2d[0] + dx, -maxX, maxX), clamp(cam.pan2d[1] + dy, -maxY, maxY)]
            }
            cam.baseDirty = true
            cam.overlayDirty = true
            scheduleSettle()
          }
          lastPt = { x: e.clientX, y: e.clientY }
        }
        return
      }
      if (e.pointerType === 'mouse') {
        const hit = pickAt(x, y, false)
        if (hit !== cam.hoveredCode) {
          cam.hoveredCode = hit
          overlayCanvas.classList.toggle('is-hovering', Boolean(hit))
          uploadStateTexture()
          if (useWebGL) cam.baseDirty = true
          cam.overlayDirty = true
        }
        callbacks.onHover(hit, e.clientX, e.clientY)
      }
    })

    const end = e => {
      if (!pointers.has(e.pointerId)) return
      pointers.delete(e.pointerId)
      if (pointers.size === 1) {
        // Transition cleanly from 2-finger pinch back to 1-finger pan without jumping
        const rem = pointers.values().next().value
        lastPt = { x: rem.x, y: rem.y }
        pinchDist = 0
        pinchLastMid = null
        dragMoved = true
        return
      }
      if (pointers.size === 0) {
        const wasClick = cam.isDragging && !dragMoved && e.type !== 'pointercancel'
        cam.isDragging = false
        pinchDist = 0
        pinchLastMid = null
        overlayCanvas.classList.remove('is-dragging')
        if (wasClick) {
          const rect = overlayCanvas.getBoundingClientRect()
          const rx = e.clientX - rect.left
          const ry = e.clientY - rect.top
          const isTouch = e.pointerType !== 'mouse'
          const hit = pickAt(rx, ry, isTouch)
          const now = performance.now()
          if (!hit && isTouch && !cam.drawerOpen && now - lastTap.t < 300 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 32) {
            lastTap.t = 0
            if (cam.proj === '3d') flyTo(-cam.rot[0], -cam.rot[1], cam.zoom3d * 1.7, 240)
            else {
              cam.zoom2d = clamp(cam.zoom2d * 1.7, 0.95, 16)
              cam.baseDirty = true
              cam.overlayDirty = true
            }
          } else {
            lastTap = { t: now, x: e.clientX, y: e.clientY }
            callbacks.onClick(hit)
          }
        } else {
          scheduleSettle()
          cam.overlayDirty = true
        }
      }
    }
    overlayCanvas.addEventListener('pointerup', end)
    overlayCanvas.addEventListener('pointercancel', end)
    overlayCanvas.addEventListener('pointerleave', () => {
      if (!cam.isDragging && cam.hoveredCode) {
        cam.hoveredCode = null
        overlayCanvas.classList.remove('is-hovering')
        uploadStateTexture()
        if (useWebGL) cam.baseDirty = true
        cam.overlayDirty = true
        callbacks.onHover(null, 0, 0)
      }
    })

    overlayCanvas.addEventListener('wheel', e => {
      e.preventDefault()
      cam.flyAnim = null
      const factor = Math.exp(-e.deltaY * 0.0014)
      if (cam.proj === '3d') {
        cam.zoom3d = clamp(cam.zoom3d * factor, 0.82, 14)
      } else {
        const [cx, cy] = stageCenter()
        const rect = overlayCanvas.getBoundingClientRect()
        const mx = e.clientX - rect.left - cx
        const my = e.clientY - rect.top - cy
        const prev = cam.zoom2d
        const next = clamp(prev * factor, 0.95, 16)
        const ratio = next / prev
        cam.pan2d = [mx - (mx - cam.pan2d[0]) * ratio, my - (my - cam.pan2d[1]) * ratio]
        cam.zoom2d = next
      }
      cam.baseDirty = true
      cam.overlayDirty = true
      scheduleSettle()
    }, { passive: false })
  }

  function tick(now) {
    requestAnimationFrame(tick)
    if (cam.paused) {
      cam.lastFrame = now
      return
    }
    const dt = cam.lastFrame ? Math.min(now - cam.lastFrame, 50) : 16
    cam.lastFrame = now

    if (stateAnimating) {
      const k = cam.reducedMotion ? 1 : 1 - Math.pow(0.00015, dt / 1000)
      let still = false
      for (let i = 1; i < 256; i++) {
        const diff = tgtDensity[i] - curDensity[i]
        if (Math.abs(diff) > 0.004) {
          curDensity[i] += diff * k
          still = true
        } else {
          curDensity[i] = tgtDensity[i]
        }
      }
      stateAnimating = still
      uploadStateTexture()
      cam.baseDirty = true
    }

    if (Math.abs(cam.offsetX - cam.targetOffsetX) > 0.35 || Math.abs(cam.offsetY - cam.targetOffsetY) > 0.35) {
      const k = cam.reducedMotion ? 1 : 1 - Math.pow(0.0005, dt / 1000)
      cam.offsetX += (cam.targetOffsetX - cam.offsetX) * k
      cam.offsetY += (cam.targetOffsetY - cam.offsetY) * k
      cam.baseDirty = true
      cam.overlayDirty = true
    } else if (cam.offsetX !== cam.targetOffsetX || cam.offsetY !== cam.targetOffsetY) {
      cam.offsetX = cam.targetOffsetX
      cam.offsetY = cam.targetOffsetY
      cam.baseDirty = true
      cam.overlayDirty = true
    }

    if (cam.flyAnim) {
      const a = cam.flyAnim
      if (a.proj !== cam.proj) {
        cam.flyAnim = null
      } else {
        const raw = clamp((now - a.t0) / a.dur, 0, 1)
        const e = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2
        if (a.proj === '3d') {
          cam.rot = [-(a.sLon + a.dLon * e), -(a.sLat + (a.eLat - a.sLat) * e), 0]
          cam.zoom3d = a.sZoom + (a.eZoom - a.sZoom) * e
        } else {
          cam.zoom2d = a.sZoom + (a.eZoom - a.sZoom) * e
          cam.pan2d = [a.sPan[0] + (a.ePan[0] - a.sPan[0]) * e, a.sPan[1] + (a.ePan[1] - a.sPan[1]) * e]
        }
        cam.baseDirty = true
        cam.overlayDirty = true
        if (raw >= 1) {
          cam.flyAnim = null
          scheduleSettle()
        }
      }
    } else if (!cam.isDragging && cam.proj === '3d') {
      if (Math.abs(cam.vel3d[0]) > 0.008 || Math.abs(cam.vel3d[1]) > 0.008) {
        cam.rot[0] += cam.vel3d[0] * (dt / 16)
        cam.rot[1] = clamp(cam.rot[1] + cam.vel3d[1] * (dt / 16), -82, 82)
        const decay = Math.pow(0.89, dt / 16)
        cam.vel3d[0] *= decay
        cam.vel3d[1] *= decay
        cam.baseDirty = true
        cam.overlayDirty = true
        scheduleSettle()
      } else if (cam.autoRotate && !cam.selectedCode && !cam.hoveredCode && !cam.reducedMotion) {
        cam.rot[0] = (cam.rot[0] + 0.042 * (dt / 16)) % 360
        cam.baseDirty = true
        cam.overlayDirty = true
      }
    }

    if (!cam.reducedMotion && ((cam.showArcs && cam.activeArcs.length > 0) || cam.playing)) {
      cam.overlayDirty = true
    }

    if (cam.baseDirty) {
      if (useWebGL) renderWebGL(now)
      else renderFallback2D()
    }
    if (cam.overlayDirty) renderOverlay(now)
  }

  return {
    init({ topo50, topo110, numToCode, ctry, reducedMotion }) {
      ctryMap = ctry
      cam.reducedMotion = Boolean(reducedMotion)
      const fc50 = topojson.feature(topo50, topo50.objects.countries)
      innerMesh50 = topojson.mesh(topo50, topo50.objects.countries, (a, b) => a !== b)
      coastMesh50 = topojson.mesh(topo50, topo50.objects.countries, (a, b) => a === b)

      let nextIdx = 1
      features50 = []
      for (const f of fc50.features) {
        let code = f.id != null ? (numToCode[String(f.id).padStart(3, '0')] || '') : ''
        if (!code && f.properties?.name === 'Kosovo') code = 'XK'
        f._code = code
        f._area = d3.geoArea(f)
        if (code && !codeToIdx.has(code) && nextIdx < 255) {
          codeToIdx.set(code, nextIdx)
          idxToCode[nextIdx] = code
          nextIdx++
        }
        f._idx = code ? (codeToIdx.get(code) || 0) : 0
        features50.push(f)

        if (code) {
          let entry = ctryMap.get(code)
          if (!entry) {
            entry = { code, name: f.properties?.name || code, flag: '', tz: 'UTC', centroid: null, feature: null, area: 0, hasPoly: false }
            ctryMap.set(code, entry)
          }
          entry.feature = f
          entry.area = f._area
          entry.hasPoly = true
          if (!entry.centroid) {
            const c = d3.geoCentroid(f)
            if (Number.isFinite(c[0]) && Number.isFinite(c[1])) entry.centroid = c
          }
        }
      }

      if (topo110) {
        const fc110 = topojson.feature(topo110, topo110.objects.countries)
        innerMesh110 = topojson.mesh(topo110, topo110.objects.countries, (a, b) => a !== b)
        features110 = fc110.features.map(f => {
          let code = f.id != null ? (numToCode[String(f.id).padStart(3, '0')] || '') : ''
          if (!code && f.properties?.name === 'Kosovo') code = 'XK'
          f._idx = code ? (codeToIdx.get(code) || 0) : 0
          return f
        })
      }

      updateSun()
      if (!initWebGL()) initFallback2D()
      resize()
      bindPointer()
      requestAnimationFrame(tick)
    },
    getRendererLabel: () => rendererLabel,
    isWebGL: () => useWebGL,
    resize,
    updateSun,
    setPaused(p) {
      cam.paused = Boolean(p)
      if (!p) { cam.baseDirty = true; cam.overlayDirty = true }
    },
    setTheme(theme) {
      cam.theme = theme
      cam.baseDirty = true
      cam.overlayDirty = true
    },
    setOptions({ terminator, lights, autoRotate, showArcs }) {
      if (terminator !== undefined) { cam.terminator = terminator; cam.baseDirty = true }
      if (lights !== undefined) { cam.lights = lights; cam.baseDirty = true }
      if (autoRotate !== undefined) cam.autoRotate = autoRotate
      if (showArcs !== undefined) { cam.showArcs = showArcs; cam.overlayDirty = true }
    },
    setDrawerOpen(open) {
      cam.drawerOpen = open
      updateTargetOffset()
    },
    setProj(proj) {
      if (cam.proj === proj) return
      let center = null
      const oldProj = makeProjection()
      if (cam.proj === '3d') center = [-cam.rot[0], -cam.rot[1]]
      else if (oldProj.invert) center = oldProj.invert(stageCenter())
      cam.proj = proj
      cam.flyAnim = null
      cam.vel3d = [0, 0]
      updateTargetOffset()
      cam.offsetX = cam.targetOffsetX
      cam.offsetY = cam.targetOffsetY
      if (proj === '2d') {
        cam.zoom2d = 1.0
        cam.pan2d = [0, 0]
      } else if (center && Number.isFinite(center[0])) {
        cam.rot = [-center[0], clamp(-center[1], -80, 80), 0]
        cam.zoom3d = 1.0
      }
      cam.baseDirty = true
      cam.overlayDirty = true
      scheduleSettle()
    },
    setSelection(code, arcs) {
      cam.selectedCode = code
      cam.activeArcs = arcs || []
      uploadStateTexture()
      if (useWebGL) cam.baseDirty = true
      cam.overlayDirty = true
    },
    setPlaying(stream) {
      cam.playing = stream
      cam.overlayDirty = true
    },
    setPinnedCodes(set) {
      cam.pinnedCodes = set
      pinnedArr.fill(0)
      for (const code of set) {
        const idx = codeToIdx.get(code)
        if (idx) pinnedArr[idx] = 1
      }
      uploadStateTexture()
      cam.overlayDirty = true
    },
    setCounts(counts, maxCount, instant = false) {
      cam.counts = counts
      cam.maxCount = Math.max(1, maxCount)
      const logMax = Math.log1p(cam.maxCount)
      hasStreamArr.fill(0)
      tgtDensity.fill(0)
      for (const [code, st] of counts.entries()) {
        if (st.total <= 0) continue
        const idx = codeToIdx.get(code)
        if (!idx) continue
        hasStreamArr[idx] = 1
        tgtDensity[idx] = Math.pow(Math.log1p(st.total) / logMax, 0.86)
      }
      if (instant || cam.reducedMotion || !useWebGL) {
        curDensity.set(tgtDensity)
        stateAnimating = false
        uploadStateTexture()
        cam.baseDirty = true
      } else {
        stateAnimating = true
      }
      cam.overlayDirty = true
    },
    flyTo,
    zoomBy(factor) {
      if (cam.proj === '3d') flyTo(-cam.rot[0], -cam.rot[1], cam.zoom3d * factor, 200)
      else {
        cam.zoom2d = clamp(cam.zoom2d * factor, 0.95, 16)
        if (cam.zoom2d <= 1.02) cam.pan2d = [0, 0]
        cam.baseDirty = true
        cam.overlayDirty = true
        scheduleSettle()
      }
    },
    idealZoomFor(info) {
      if (!info?.hasPoly || info.area <= 0) return cam.proj === '3d' ? 4.8 : 5.5
      if (info.area > 0.25) return 1.65
      if (info.area > 0.08) return 2.15
      if (info.area > 0.025) return 2.85
      if (info.area > 0.006) return 3.6
      if (info.area > 0.0015) return 4.6
      return 5.8
    },
    isDaytime(lonLat) {
      if (!lonLat) return true
      const rad = Math.PI / 180
      const lon = lonLat[0] * rad
      const lat = lonLat[1] * rad
      const ndotl =
        Math.cos(lat) * Math.cos(lon) * Math.cos(cam.sunLat) * Math.cos(cam.sunLon) +
        Math.sin(lat) * Math.sin(cam.sunLat) +
        Math.cos(lat) * Math.sin(lon) * Math.cos(cam.sunLat) * Math.sin(cam.sunLon)
      return ndotl > -0.05
    },
    dayIcon(lonLat) {
      if (!lonLat) return ''
      const rad = Math.PI / 180
      const lon = lonLat[0] * rad
      const lat = lonLat[1] * rad
      const ndotl =
        Math.cos(lat) * Math.cos(lon) * Math.cos(cam.sunLat) * Math.cos(cam.sunLon) +
        Math.sin(lat) * Math.sin(cam.sunLat) +
        Math.cos(lat) * Math.sin(lon) * Math.cos(cam.sunLat) * Math.sin(cam.sunLon)
      if (ndotl > 0.14) return '☀'
      if (ndotl > -0.14) return '◐'
      return '☾'
    }
  }
}
