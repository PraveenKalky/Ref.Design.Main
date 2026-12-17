export const BG_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const BG_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec3 uBase;
uniform float uTime;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  float dist = clamp(length(vUv - 0.5) * 1.41421356, 0.0, 1.0);
  vec3 col = uBase * (1.0 + 0.25 * (1.0 - dist));
  float grain = (hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 100.0) - 0.5) * 0.012;
  col = clamp(col + grain, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const CARD_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
varying vec2 vCardSize;

uniform float uX;
uniform vec2 uRes;
uniform float uS;
uniform float uGrid;
uniform vec4 uGR;
uniform float uMobile;

void main() {
  vUv = uv;
  float W = uRes.x;
  float H = uRes.y;
  float distMul = uMobile > 0.5 ? 1.6 : 1.0;

  float cardW = 0.174 * W * uS;
  float stripX = W * (0.5 + uX) + position.x * cardW;
  float dxn = (stripX - 0.5 * W) / W;

  float topBase = uMobile > 0.5 ? 0.26 : 0.217;
  float botBase = uMobile > 0.5 ? 0.60 : 0.659;

  float topY = H * (topBase - 0.03 * smoothstep(0.30, 0.45, abs(dxn) * distMul));
  float botY = H * (botBase - 0.135 * smoothstep(0.12, 0.39, abs(uX) * distMul));

  float cy = 0.5 * (topY + botY);
  float cardH = (botY - topY) * uS;
  float stripY = cy - position.y * cardH;

  vec2 gridSize = uGR.zw * uS;
  vec2 gridPos = vec2(
    uGR.x + position.x * gridSize.x,
    uGR.y - position.y * gridSize.y
  );

  vec2 finalPos = mix(vec2(stripX, stripY), gridPos, uGrid);
  vCardSize = mix(vec2(cardW, cardH), gridSize, uGrid);

  gl_Position = projectionMatrix * modelViewMatrix * vec4(finalPos, 0.0, 1.0);
}
`;

export const CARD_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec2 vCardSize;

uniform sampler2D uTex;
uniform float uTexAspect;
uniform float uLoaded;
uniform float uRev;
uniform float uSeed;
uniform float uHover;
uniform float uAlpha;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 coverUv(vec2 uv, float cardAspect, float texAspect) {
  vec2 outUv = uv;
  if (cardAspect > texAspect) {
    float scale = texAspect / cardAspect;
    outUv.y = (uv.y - 0.5) * scale + 0.5;
  } else {
    float scale = cardAspect / texAspect;
    outUv.x = (uv.x - 0.5) * scale + 0.5;
  }
  return outUv;
}

void main() {
  if (uAlpha <= 0.001) discard;

  // Rounded-corner SDF in real CSS pixels
  vec2 p = (vUv - 0.5) * vCardSize;
  float r = 0.048 * vCardSize.x;
  vec2 q = abs(p) - (0.5 * vCardSize - r);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float edgeAlpha = (1.0 - smoothstep(-0.8, 0.8, d)) * uAlpha;
  if (edgeAlpha <= 0.001) discard;

  if (uLoaded < 0.5) {
    gl_FragColor = vec4(vec3(0.05), edgeAlpha);
    return;
  }

  float cardAspect = max(vCardSize.x / max(vCardSize.y, 1.0), 0.01);
  vec2 texUv = coverUv(vUv, cardAspect, max(uTexAspect, 0.01));
  vec3 col = texture2D(uTex, texUv).rgb;

  // 5x7 block-reveal glitch
  vec2 grid = vec2(5.0, 7.0);
  vec2 cell = floor(clamp(vUv, 0.0, 0.9999) * grid);
  float cellThreshold = hash21(cell + uSeed) * 0.92 + 0.04;

  if (cellThreshold > uRev) {
    col = vec3(0.043, 0.043, 0.058);
  } else if (cellThreshold > uRev - 0.12) {
    vec2 cellCenterUv = (cell + 0.5) / grid;
    vec2 pixUv = coverUv(cellCenterUv, cardAspect, max(uTexAspect, 0.01));
    vec3 pixCol = texture2D(uTex, pixUv).rgb * 0.8;
    col = mix(col, pixCol, 0.85);
  }

  // Hover brighten by 8%
  col *= 1.0 + 0.08 * uHover;

  gl_FragColor = vec4(col, edgeAlpha);
}
`;

export const GLASS_VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const GLASS_FRAGMENT_SHADER = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uTime;
uniform float uLightTheme;

float boxSdf(vec2 p, vec2 hs, float rad) {
  vec2 q = abs(p - hs) - (hs - rad);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rad;
}

void main() {
  vec2 px = vUv * uRes;
  vec2 hs = 0.5 * uRes;
  float minDim = min(uRes.x, uRes.y);
  float rad = 0.22 * minDim;

  float sdf = boxSdf(px, hs, rad);
  float d = max(-sdf, 0.0);

  float rim = 0.17 * minDim * (1.0 + 0.30 * smoothstep(0.25, 0.0, vUv.y));
  float t = clamp(1.0 - d / max(rim, 1.0), 0.0, 1.0);

  // Outward normal via finite differences of SDF
  float eps = 1.5;
  vec2 n = vec2(
    boxSdf(px + vec2(eps, 0.0), hs, rad) - boxSdf(px - vec2(eps, 0.0), hs, rad),
    boxSdf(px + vec2(0.0, eps), hs, rad) - boxSdf(px - vec2(0.0, eps), hs, rad)
  );
  float nLen = length(n);
  n = nLen > 1e-5 ? (n / nLen) : vec2(0.0);
  vec2 tangent = vec2(-n.y, n.x);

  // Inward refraction + 5-tap tangent RGB dispersion
  float baseDisp = t * t * rim * 0.46;
  float spread = t * t * t * 0.003 * minDim;

  vec3 col = vec3(0.0);
  for (int i = -2; i <= 2; i++) {
    vec2 tp = tangent * (float(i) * spread);
    vec2 uvR = clamp((px - n * (baseDisp * 1.06) + tp) / uRes, 0.001, 0.999);
    vec2 uvG = clamp((px - n * (baseDisp * 1.00) + tp) / uRes, 0.001, 0.999);
    vec2 uvB = clamp((px - n * (baseDisp * 0.94) + tp) / uRes, 0.001, 0.999);

    col.r += texture2D(uScene, uvR).r;
    col.g += texture2D(uScene, uvG).g;
    col.b += texture2D(uScene, uvB).b;
  }
  col /= 5.0;

  // Three independent drifting R, G, B edge light patches
  float ang = atan((px.y - hs.y) / uRes.y, (px.x - hs.x) / uRes.x);
  float T = uTime;

  float lr = 0.5 + 0.5 * (0.62 * sin(2.0 * ang + 0.55 * T) + 0.38 * sin(3.0 * ang - 0.41 * T + 1.7));
  float lg = 0.5 + 0.5 * (0.62 * sin(2.0 * ang - 0.47 * T + 2.3) + 0.38 * sin(ang - 0.33 * T + 4.1));
  float lb = 0.5 + 0.5 * (0.62 * sin(ang + 0.38 * T + 4.6) + 0.38 * sin(3.0 * ang + 0.52 * T + 0.9));

  lr = smoothstep(0.32, 0.9, lr);
  lg = smoothstep(0.32, 0.9, lg);
  lb = smoothstep(0.32, 0.9, lb);
  lg *= (1.0 - 0.65 * lr);

  float xEdge = min(px.x, uRes.x - px.x);
  float bottom = px.y;
  float top = uRes.y - px.y;
  float k = clamp(
    min(xEdge / (0.12 * uRes.x), min(bottom / (0.19 * uRes.y), top / (0.09 * uRes.y))),
    0.0,
    1.0
  );
  float mask = pow(1.0 - k, 1.7);

  vec3 light = vec3(lr, lg, lb) + vec3(0.16, 0.15, 0.34);
  float luma = dot(light, vec3(0.299, 0.587, 0.114));
  light = mix(light, vec3(luma), 0.12);

  // Dark theme: additive pastel border glow; Light theme: subtle chromatic tint without washing out
  vec3 darkLit = col + light * mask * 0.34;
  vec3 lightPastel = clamp(light * 0.68, 0.0, 1.0);
  vec3 lightLit = mix(col, lightPastel, mask * 0.24);
  col = mix(darkLit, lightLit, uLightTheme);

  gl_FragColor = vec4(col, 1.0);
}
`;
