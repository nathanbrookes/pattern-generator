/* Space style: Solar Flares. See space.js for the framework. */
(function () {
  const M = (PG.spaceModes = PG.spaceModes || []);
  const g = (stops) => ({ stops, mode: 'smooth' });

  // ---------------------------------------------------------------------------------------------- Solar Flares
  // Colours measured on telescope pictures, position = brightness. One ramp runs from the sky through corona and surface to the flares.
  const FIRE = g([[0, '#000000'], [0.07, '#320402'], [0.165, '#6c1002'], [0.26, '#9f1f02'], [0.35, '#c53404'], [0.45, '#df4f04'], [0.54, '#ed7005'], [0.64, '#f59406'], [0.73, '#fbb907'], [0.81, '#fdd80e'], [0.88, '#fdee50'], [0.94, '#fefab0'], [1, '#fffff4']]);
  const HELIUM = g([[0, '#000000'], [0.07, '#3a0000'], [0.16, '#8a0101'], [0.26, '#ba1101'], [0.35, '#d03001'], [0.45, '#e64c02'], [0.54, '#fc6905'], [0.64, '#fd8c18'], [0.73, '#feab4c'], [0.82, '#fdc987'], [0.92, '#fee5c3'], [1, '#fffef5']]);
  const TEAL = g([[0, '#000000'], [0.07, '#021a18'], [0.17, '#04403a'], [0.28, '#08665a'], [0.4, '#149074'], [0.52, '#36b684'], [0.64, '#70d69a'], [0.76, '#aeeeb4'], [0.88, '#e2fcd4'], [1, '#fffff4']]);
  const BLUE = g([[0, '#000000'], [0.07, '#040c2e'], [0.17, '#0a2468'], [0.28, '#1246a0'], [0.4, '#2470cc'], [0.52, '#4a9cea'], [0.64, '#82c4f8'], [0.76, '#b6e0fd'], [0.88, '#e2f5ff'], [1, '#ffffff']]);
  M.push({
    key: 'solar', label: 'Solar Flares', order: 1.5, uses: ['bg'],
    params: [
      { type: 'heading', label: 'Sun' },
      { id: 'solarErupt', label: 'Eruptions', min: 0, max: 2, default: 1, step: 0.01, random: [0.7, 1.7], help: 'Explosions of plasma: flares on the surface, blasts and arcs off the edge (0 = calm)' },
      { id: 'solarRegions', label: 'Active regions', type: 'int', min: 0, max: 5, default: 3, random: [2, 4], help: 'Bright magnetic knots' },
      { id: 'solarLoops', label: 'Magnetic loops', min: 0, max: 2, default: 1, step: 0.01, random: [0.7, 1.5], help: 'Brightness of the glowing threads that join the knots' },
      { id: 'solarReach', label: 'Loop size', min: 0.5, max: 1.8, default: 1, step: 0.01, random: [0.8, 1.3], help: 'Size of the active regions and of the eruptions' },
      { id: 'solarDark', label: 'Dark channels', min: 0, max: 2, default: 1, step: 0.01, random: [0.6, 1.5], help: 'Cool, torn filaments, mostly around the active regions' },
      { id: 'solarRough', label: 'Surface contrast', min: 0, max: 2, default: 1, step: 0.01, random: [0.7, 1.4] },
      { id: 'solarCells', label: 'Texture size', min: 0.4, max: 2.5, default: 1, step: 0.01, scale: 'log', random: [0.6, 1.4] },
      { id: 'solarHeat', label: 'Heat', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.42, 0.62], help: 'Brightness of the surface' },
      { id: 'solarCorona', label: 'Corona', min: 0, max: 2, default: 1, step: 0.01, random: [0.7, 1.5], help: 'The glow around the edge' },
      { id: 'solarEdge', label: 'Move to the edge', min: 0, max: 1, default: 0, step: 0.01, random: [0, 0], help: '0 = whole sun, 1 = its edge crosses the middle of the picture (nice with a larger Scale)' },
      { id: 'solarGradient', label: 'Colors', type: 'gradient', default: FIRE, random: [FIRE, FIRE, HELIUM, TEAL, BLUE], help: 'Sky → corona → surface → flares' },
    ],
    presets: [
      { name: 'Solar Flares', values: { bg: '#000000' } },
      { name: 'Quiet Sun', values: { bg: '#000000', solarErupt: 0.45, solarRegions: 4, solarLoops: 0.35, solarReach: 0.7, solarDark: 0.25, solarRough: 1.3, solarCells: 0.42, solarHeat: 0.63, solarCorona: 1.7, solarGradient: HELIUM } },
      { name: 'Plasma Eruption', values: { bg: '#000000', size: 1.75, solarEdge: 0.85, solarErupt: 2, solarRegions: 2, solarLoops: 1.4, solarCorona: 1.2 } },
      { name: 'Ultraviolet Flares', values: { bg: '#000000', solarErupt: 1.3, solarRegions: 4, solarLoops: 1.5, solarDark: 1.4, solarHeat: 0.42, solarGradient: TEAL } },
    ],
    glsl: /* glsl */ `
uvec3 sp_solarH(vec3 i) { return pg_pcg3d(uvec3(ivec3(i)) + uvec3(uint(u_seed) * 747796405u + 91u, 7u, 13u)); }
// 3D simplex noise: xyz = three independent smooth fields, w = gradient noise; all roughly [-1, 1].
vec4 sp_solarN(vec3 p) {
  vec3 s = floor(p + (p.x + p.y + p.z) / 3.0);
  vec3 x = p - s + (s.x + s.y + s.z) / 6.0;
  vec3 e = step(vec3(0.0), x - x.yzx);
  vec3 i1 = e * (1.0 - e.zxy), i2 = 1.0 - e.zxy * (1.0 - e);
  vec3 x1 = x - i1 + 1.0 / 6.0, x2 = x - i2 + 1.0 / 3.0, x3 = x - 0.5;
  vec4 k = max(0.6 - vec4(dot(x, x), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  k *= k; k *= k;
  const float c = 2.0 / 4294967296.0;
  vec3 a = vec3(sp_solarH(s)) * c - 1.0, b = vec3(sp_solarH(s + i1)) * c - 1.0;
  vec3 d = vec3(sp_solarH(s + i2)) * c - 1.0, f = vec3(sp_solarH(s + 1.0)) * c - 1.0;
  float g = k.x * dot(a, x) + k.y * dot(b, x1) + k.z * dot(d, x2) + k.w * dot(f, x3);
  return vec4((a * k.x + b * k.y + d * k.z + f * k.w) * 12.0, g * 30.0);
}
// Light 2D version of sp_n for the many octaves of the surface (no integer maths). The seed is set once per sample.
vec3 sp_solarSeed = vec3(0.0);
vec2 sp_solarHash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973) + sp_solarSeed);
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float sp_solarNoise(vec2 p) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(sp_solarHash(i) * 2.0 - 1.0, f);
  float b = dot(sp_solarHash(i + vec2(1.0, 0.0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(sp_solarHash(i + vec2(0.0, 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(sp_solarHash(i + vec2(1.0, 1.0)) * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return 1.7 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
// Mottled plasma on one flat map of the ball, m = position in ball radii. Every octave is pushed around by the coarser ones,
// which pulls it into fibers; every other one is folded, for dark cracks between bright lumps.
// x = brightness, y = dark fibers, z = wide bright and dark areas, w = tiny bright points.
vec4 sp_solarFace(vec2 m, float w, vec2 wob) {
  const mat2 M = mat2(1.5, 1.2, -1.2, 1.5);
  float ks = 6.5 / u_solarCells, ww = w * ks, s = 0.0, a = 0.42, rid = 0.0, dots = 0.0;
  vec2 p = m * ks, d = sp_t * vec2(0.06, 0.035);
  for (int i = 0; i < 6; i++) {
    float k = clamp(1.5 - 2.2 * ww, 0.0, 1.0);
    if (k <= 0.0) break;
    float v = sp_solarNoise(p + d), c = 1.9 * abs(v) - 0.5;
    s += a * k * (i == 1 || i == 3 ? 0.35 * v + 0.75 * c : v);
    if (i < 4) rid += a * k * (0.45 - 2.4 * abs(v));
    p = M * (p + 0.15 * vec2(v, -v)) + 17.13;
    d = -1.35 * d.yx; a *= 0.73; ww *= 1.92;
  }
  float big = sp_solarNoise(m * 1.9 + 7.7) + 0.6 * sp_solarNoise(m * 4.3 + 0.5 * wob + 31.0);
  vec2 bp = m * 17.0, bi = floor(bp);
  vec3 h = pg_hash32(bi + 0.5);
  if (h.z < 0.35) {
    vec2 e = (bp - bi - 0.3 - 0.4 * h.xy) * mat2(1.0, 0.5, -0.3, 1.4);
    dots = h.z / 0.35 * exp(-dot(e, e) * 60.0) * (0.6 + 0.4 * sin(sp_t * 1.3 + 40.0 * h.x)) * clamp(1.5 - 30.0 * w, 0.0, 1.0);
  }
  return vec4(s, rid, big, dots);
}
vec2 sp_solarMul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }

// Smooth random value on a strip that closes on itself after n cells in x.
float sp_solarStrip(vec2 q, float n, float key) {
  vec2 i = floor(q), f = q - i;
  f = f * f * (3.0 - 2.0 * f);
  vec2 x = mod(vec2(i.x, i.x + 1.0), n) + key * 1024.0;
  return mix(mix(pg_hash12(vec2(x.x, i.y)), pg_hash12(vec2(x.y, i.y)), f.x), mix(pg_hash12(vec2(x.x, i.y + 1.0)), pg_hash12(vec2(x.y, i.y + 1.0)), f.x), f.y);
}
// Threads along field lines. a = which line (closes after 1), b = position along it, dens = lines per p unit.
// The number of threads follows the spacing of the lines, so they stay equally fine near the feet and far out.
float sp_solarThreads(float a, float b, float dens, float key) {
  float lv = clamp(log2(1.0 / (max(0.0105, 5.0 * sp_px) * max(dens, 1e-4) * 6.0)), 1.6, 9.0);
  float l = floor(lv), fr = lv - l, s = 0.0;
  for (int j = 0; j < 3; j++) {
    float e = l + float(j) - 1.0, n = 6.0 * exp2(e);
    float v = sp_solarStrip(vec2((a + 0.5) * n, b * (0.55 + 0.06 * e)), n, key + e);
    s += (j == 0 ? 0.8 - 0.8 * fr : j == 1 ? 1.0 - 0.2 * fr : fr) * v * v * v * (0.6 + v);
  }
  return s * 0.5;
}
// Family of arches over two feet at (-a, 0) and (a, 0): height of the arch that passes through d.
float sp_solarArch(vec2 d, float a) {
  float c = (dot(d, d) - a * a) / (2.0 * max(d.y, 1e-4));
  return c + sqrt(c * c + a * a);
}

// An explosion at s = 0 thrown upwards (+y): ragged streams of plasma that all stretch out from one point.
// The picture is fixed in distance / age, so every clump keeps flying outward and slows down; age 0..1, sz = final reach.
float sp_solarBlast(vec2 s, float w, float cone, float age, float sz, float sd) {
  float d = length(s), grown = sz * (1.0 - exp(-6.0 * age)) * (0.85 + 0.2 * age) + 1e-3, x = d / grown;
  if (x > 1.36 || (d > 0.0 && acos(clamp(s.y / d, -1.0, 1.0)) > 2.0 * cone + x)) return 0.0;
  // the streams bend and break up more and more on their way out
  vec2 g = s / grown, k = clamp(1.5 - vec2(30.0, 75.0) * w / max(d, 1e-4), 0.0, 1.0);
  float n0 = sp_solarNoise(g * 1.8 + sd), n1 = sp_solarNoise(g * 6.5 + sd + 5.0);
  vec2 a = pg_rot(x * (0.45 * n0 + 0.17 * n1 + 0.7 * (fract(sd * 0.37) - 0.5))) * s / max(d, 1e-5), sc = a * (1.0 + 0.7 * x);
  float n2 = sp_solarNoise(sc * 6.0 + 0.5 * n0 + sd + 9.0), n3 = k.x > 0.0 ? k.x * sp_solarNoise(sc * 17.0 + 0.8 * n2 + sd + 27.0) : 0.0, n4 = k.y > 0.0 ? k.y * sp_solarNoise(sc * 43.0 + 1.3 * n1 + sd + 41.0) : 0.0;
  float side = acos(clamp(a.y, -1.0, 1.0)) / cone;
  float reach = 0.7 + 0.2 * sin(5.0 * a.x + sd) * cos(4.0 * a.y + 2.0 * sd) + 0.22 * n2 + 0.12 * n1;      // some streams get further than others
  float body = exp(-side * side) * (1.0 - smoothstep(0.25 * reach, reach + 0.12, x));
  float str = max(0.58 + smoothstep(0.03, 0.3, x) * (0.6 * n2 + 0.5 * n3 + 0.45 * n4 + 0.3 * n1), 0.0);
  return body * (0.25 + 0.2 * n1 + str * str) * (0.7 + 2.2 * exp(-4.5 * x)) * smoothstep(0.6 * age - 0.2, 0.9 * age, x + 0.1 * n2);      // it leaves the edge in the end
}

vec3 sp_solar(vec2 p) {
  const float R = 0.82;      // radius of the ball
  p += vec2(0.25, 1.0) * (R * u_solarEdge);
  float t = sp_t, w = sp_px;
  float r = length(p), rn = r / R;
  if (r > 3.0) return u_bg;
  sp_solarSeed = pg_hash32(vec2(3.0, 57.0));
  vec2 dir = p / max(r, 1e-5);
  float lr = log(max(rn, 1e-3)), th = atan(p.y, p.x);
  vec3 W1 = sp_solarN(vec3(p * 2.6, 3.0 + 0.05 * t)).xyz, W2 = sp_solarN(vec3(p * 7.5, 9.0 + 0.09 * t)).xyz;
  vec2 wob = 0.6 * W1.xy + 0.12 * W2.xy;
  float cov = sp_cov(r - R, w), edgy = u_solarEdge * u_solarEdge * (3.0 - 2.0 * u_solarEdge);

  // the ball: axis leaning a little, turning slowly
  const mat3 LEAN = mat3(0.985, -0.171, 0.02, 0.17, 0.978, 0.118, -0.04, -0.113, 0.993);
  float T = 0.0, light = 0.0, near = 0.0, moss = 0.0;
  vec4 face = vec4(0.0);
  if (rn < 1.02) {
    float z = sqrt(max(1.0 - rn * rn, 0.0));
    vec3 P = LEAN * vec3(p / R, z);
    float lat = asin(clamp(P.y, -1.0, 1.0)), turn = 0.02 * t;
    // two maps: longitude and latitude round the middle, a view from above on the poles
    float ws = w / R / sqrt(max(z, 0.02)), cap = smoothstep(0.72, 0.9, abs(lat));
    if (cap < 1.0) face += sqrt(1.0 - cap) * sp_solarFace(vec2((atan(P.x, P.z + 1e-6) - turn) * 0.87, lat), ws, wob);
    if (cap > 0.0) face += sqrt(cap) * sp_solarFace(pg_rot(turn) * P.xz * 2.0 / (1.0 + abs(P.y)) + 14.0 * sign(P.y), ws, wob);
  }

  // ---- active regions
  vec2 flip = sign(pg_hash22(vec2(4.0, 88.0)) - 0.5);
  int nReg = int(u_solarRegions + 0.5);
  for (int k = 0; k < 5; k++) {
    if (k >= nReg) break;
    float fk = float(k);
    float cy = t / 36.0 + 0.2 + 0.236 * fk, c = floor(cy), f = cy - c;
    vec3 h = pg_hash32(vec2(3.0 + 7.0 * fk, c)), h2 = pg_hash32(vec2(5.0 + 7.0 * fk, c + 91.0));
    float life = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.86, 1.0, f));
    float an = 2.6 + 2.4 * fk + 0.7 * (h.x - 0.5), rd = (k == 0 ? 0.4 : k == 1 ? 0.46 : 0.72) + 0.12 * (h.y - 0.5);
    float lat = asin(clamp(rd * sin(an) * flip.y, -0.8, 0.8)), lon = asin(clamp(rd * cos(an) * flip.x / cos(lat), -0.95, 0.95)) + 0.72 * (f - 0.5);
    // when the camera sits at the edge, spread them over the part of the ball that is in view
    lat = mix(lat, 0.52 + 0.3 * fract(0.5 * fk + 0.25 * h.y), edgy);
    lon = mix(lon, 2.0 * fract(0.18 + (nReg < 3 ? 0.5 : 0.4) * fk + 0.12 * h.x) - 0.95 + 0.72 * (f - 0.5), edgy);
    vec3 C = vec3(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat));
    float S = (0.25 + 0.12 * h.z) * R * u_solarReach;
    vec2 d = p - C.xy * R;
    if (dot(d, d) > 6.5 * S * S) continue;
    // squeeze towards the edge of the ball, only partly because the loops stand up
    vec2 cu = C.xy / max(length(C.xy), 1e-4);
    d += cu * dot(d, cu) * (1.0 / mix(1.0, max(C.z, 0.15), 0.6) - 1.0);
    d = pg_rot(-(h2.x - 0.5) * 2.4) * d / S;
    float far = length(d);
    d += 0.17 * wob * (0.35 + 0.65 * smoothstep(0.0, 0.8, far));
    float out3 = 1.0 - smoothstep(1.3, 2.2, far);
    if (out3 <= 0.0) continue;
    d = pg_rot((h2.y < 0.5 ? 0.45 : -0.45) * far) * d;      // open lines bend away instead of running straight out

    // charges at the feet: the angle of the product of the distances is the stream function of the field
    float sep = mix(0.6, 1.0, life);
    vec2 a1 = d - vec2(-0.5, 0.0) * sep, b1 = d - vec2(0.5, 0.0) * sep;
    vec2 o = vec2(h2.y - 0.5, h2.y < 0.5 ? 0.62 : -0.62) * sep, od = vec2(0.17, 0.3 * (h2.z - 0.5)) * sep;
    vec2 a2 = d - o - od, b2 = d - o + od;
    float ra = dot(a1, a1) + 1e-5, rb = dot(b1, b1) + 1e-5, rc = dot(a2, a2) + 1e-5, rd2 = dot(b2, b2) + 1e-5;
    vec2 Z = sp_solarMul(sp_solarMul(a1, a2), vec2(b1.x, -b1.y));
    vec2 G = a1 / ra - b1 / rb + a2 / rc;
    float ph = log(ra * rc / rb);
    if (h2.x > 0.4) { Z = sp_solarMul(Z, vec2(b2.x, -b2.y)); G -= b2 / rd2; ph -= log(rd2); } else rd2 = 9.0;
    float psi = atan(Z.y, Z.x + 1e-9) / PG_TAU, dens = length(G) / (PG_TAU * S);

    float th3 = sp_solarThreads(psi, 0.5 * ph - 0.35 * t, dens, 11.0 + 40.0 * fk);
    float bun = sp_solarStrip(vec2((psi + 0.5) * 10.0, 0.35 * ph + 3.0 - 0.05 * t), 10.0, 7.0 + 40.0 * fk);
    bun = smoothstep(0.3, 0.85, bun);
    float fan = sp_solarStrip(vec2((psi + 0.5) * 5.0, 0.5), 5.0, 9.0 + 40.0 * fk);      // rays round a foot, long on one side only
    float mr = min(min(ra, rb), min(rc, rd2)), close = exp(-mix(17.0, 4.0, fan) * sqrt(mr));
    float env = exp(-1.4 * far * far / (0.6 + 0.4 * u_solarLoops));
    th3 = mix(0.3, th3, smoothstep(0.02, 0.11, sqrt(mr)) * smoothstep(0.05, 0.4, length(G)));      // no threads in the middle of a foot or where the field is zero
    light += life * out3 * u_solarLoops * (th3 * (env * (0.1 + 3.6 * bun) + 3.6 * fan * close) + 0.12 * env * bun);

    // knots: torn smears along the loops, each flickering on its own
    float fl = 0.8 + 0.35 * sin(t * 2.1 + 17.0 * h.x) * sin(t * 3.7 + 9.0 * h.y);
    vec4 rr = vec4(ra, rb, rc, rd2) + 1.6 * vec4(a1.y * a1.y, b1.y * b1.y, a2.y * a2.y, b2.y * b2.y);
    rr = sqrt(rr) * clamp(1.0 + 0.7 * W2.z + 0.3 * W1.z - 0.5 * face.x, 0.5, 1.8);
    vec4 kn = vec4(1.0, 0.95, 0.6, 0.6) * (3.2 * exp(-rr * rr * 260.0) + 0.8 * exp(-rr * 8.0));
    light += life * fl * (kn.x + kn.y + kn.z + kn.w) * (1.0 - smoothstep(0.98, 1.03, rn));
    moss += life * exp(-3.0 * far * far);
    near = max(near, life * out3 * exp(-0.55 * far * far));

    // the flare: every few seconds an arch swells up over the two main feet and plasma sprays out of one of them
    float bt = t / 5.5 + 0.2 + fk / float(nReg), bc = floor(bt), b = bt - bc;
    vec3 hb = pg_hash32(vec2(bc, 17.0 + fk));
    float amp = u_solarErupt * life * smoothstep(0.0, 0.05, b) * (1.0 - b) * (1.0 - b) * (0.6 + 1.1 * hb.x);
    vec2 e = vec2(d.x, hb.y < 0.5 ? d.y : -d.y);
    float H = 0.15 + 1.8 * (1.0 - exp(-2.6 * b)), eta = sp_solarArch(e, 0.5 * sep);
    float ring = log(max(eta, 1e-3) / H);
    ring = exp(-ring * ring * (ring > 0.0 ? 60.0 : 7.0)) * smoothstep(0.0, 0.12, e.y);
    vec2 fo = hb.z < 0.5 ? a1 : b1;
    float fr = length(fo), front = 0.05 + 2.0 * (1.0 - exp(-3.0 * b));
    float spray = 1.3 * max(1.0 - fr / front, 0.0) * (0.4 + bun) * smoothstep(-0.2, 0.7, dot(fo, vec2(cos(hb.x * 40.0), sin(hb.x * 40.0))) / max(fr, 1e-3));
    light += amp * out3 * (ring * (0.12 + 3.6 * th3) + spray * 4.0 * th3 + 2.0 * exp(-fr * 5.0) + 6.0 * exp(-fr * 14.0) * exp(-b * 7.0));
    if (amp > 0.01) light += 1.6 * amp * out3 * sp_solarBlast(pg_rot(0.5 * PG_PI - hb.x * 40.0) * fo, w / S, 0.5 + 0.5 * hb.y, b, 1.5, 19.0 * fk + 5.0 * mod(bc, 97.0));
  }

  // ---- surface: orange everywhere, only the active regions get past yellow
  if (rn < 1.02) {
    float rough = 0.15 + 0.85 * u_solarRough, fx = face.x;
    T = 0.43 + 0.3 * (u_solarHeat - 0.5) + 0.09 * pow(rn, 5.0) + 0.33 * rough * fx + 0.06 * face.z;
    T -= u_solarDark * (0.22 * smoothstep(0.0, 0.9, 0.9 * face.y - face.z) + near * (0.08 + 0.26 * smoothstep(-0.4, 0.4, wob.x - fx - 0.4 * face.z)));
    T = 0.1 + 0.5 * (T - 0.1 + sqrt((T - 0.1) * (T - 0.1) + 0.012));       // soft floor
    T -= 0.6 * max(T - 0.6, 0.0);
    T += min(moss, 1.2) * 0.95 * max(fx + 0.12, 0.0) + 0.35 * face.w;
  }

  // ---- corona: a glow with short fine rays, much deeper over a few hot stretches of the edge
  float h = max(rn - 1.0, 0.0), halo = 0.0, glow = 0.0;
  if (rn > 0.88) {
    vec4 c1 = sp_solarN(vec3(dir * 1.5, 0.03 * t)), c2 = sp_solarN(vec3(dir * 7.0 + 0.4 * W1.xy, 2.5 * lr - 0.22 * t)), c3 = sp_solarN(vec3(dir * 24.0 + W1.xy, 4.0 * lr - 0.3 * t));
    float bulge = smoothstep(0.1, 0.7, c1.y), wide = max(u_solarCorona - 1.0, 0.0), rays = smoothstep(0.0, 0.08, h) * (1.0 - 0.8 * wide) * smoothstep(-0.7, 0.5, c1.z);
    float line = 0.14 * max(0.6 + 1.3 * c1.z, 0.0) * (1.0 - 0.8 * wide) * exp(-pow((rn - 1.0) / 0.009, 2.0));
    float edge = 0.62 + 0.12 * c1.x + 0.1 * bulge + 0.05 * W2.y + line;
    T = mix(T, edge, 0.95 * pow(smoothstep(0.93 - 0.05 * bulge, 1.0, rn), 3.0 - c1.x));
    float L = 0.075 * (1.0 + 0.35 * c1.x + 0.9 * bulge) * (1.0 + 0.1 * c2.w + (0.26 * c2.w + 0.16 * c3.w) * rays) * (0.35 + 0.65 * u_solarCorona);
    halo = edge * (1.0 - 0.75 * wide) * exp(-pow(h / max(L, 0.004), 1.4)) * min(1.0, 0.5 + 0.5 * u_solarCorona);
    halo += (1.0 - halo) * 0.38 * wide * exp(-h / 0.24) * (1.0 + 0.4 * c1.x + 0.15 * W1.y);

    // ---- eruptions off the edge, in (angle, log radius): there the edge is a straight line
    if (u_solarErupt > 0.0 && lr > -0.05 && lr < 1.0) {
      vec2 flow = W1.xy * (0.05 * smoothstep(-0.05, 0.2, lr) + 0.05 * min(max(lr, 0.0), 0.5)) + 0.008 * W2.xy;
      float torn = clamp(0.85 + 0.9 * c2.w, 0.25, 1.7) * (0.45 + 1.1 * smoothstep(-0.4, 0.5, W2.x));
      for (int k = 0; k < 3; k++) {
        float fk = float(k), cy = t / 7.5 + 0.12 + fk / 3.0, c = floor(cy), f = cy - c;
        vec3 h1 = pg_hash32(vec2(c, 31.0 + fk)), h2 = pg_hash32(vec2(c, 67.0 + fk));
        // whole sun: left or right (top or bottom in a tall window), where the picture has room; at the edge: along the arc in view
        float at = PG_PI * mod(c + fk, 2.0) + 1.7 * (h1.x - 0.5) + (u_res.y > u_res.x ? 0.5 * PG_PI : 0.0);
        at += edgy * (mod(1.33 + 1.7 * ((fk + h1.x) / 3.0 - 0.5) - at + PG_PI, PG_TAU) - PG_PI);
        float x = mod(th - at + PG_PI, PG_TAU) - PG_PI;
        if (abs(x) > 1.2) continue;
        float big = fract(0.618034 * (3.0 * c - fk) + 0.37);      // small and large ones take turns
        float amp = min(u_solarErupt, 1.0 + 0.4 * u_solarErupt) * (0.9 + 0.3 * big) * (1.0 - smoothstep(0.3, 0.88, f));
        if (amp <= 0.0) continue;
        // two feet and a third one with open lines, seen from the side; one in three gets a fourth foot that closes the big arches
        bool closed = h2.y < 0.34;
        float a = (0.05 + 0.05 * h1.y + 0.05 * big) * u_solarReach, side = h2.x < 0.5 ? -1.0 : 1.0, boom = 1.0 - exp(-3.0 * f), sec = 7.5 * f;
        vec2 q = vec2(x, max(lr, 0.0));
        float mound = exp(-x * x / (7.0 * a * a)), high = a * (0.4 + 0.7 * boom) * mound * (1.0 + 0.45 * c2.w + 0.2 * c3.w) + 0.004;
        glow += amp * smoothstep(0.0, 0.1, f) * 1.4 * min(mound * 1.5, 1.0) * exp(-pow(q.y / high, 1.5));
        float ql = length(q + vec2(0.0, 0.01));
        glow += amp * smoothstep(0.0, 0.35, sec) * exp(-sec * 2.0) * (7.0 * exp(-ql * 24.0) + 1.5 * exp(-ql * 10.0));      // the flash
        q = vec2((q.x + 0.8 * (h2.x - 0.5) * q.y) * side, q.y + 0.012);
        float reach = (0.23 + 0.23 * big * big) * (1.0 - 0.6 * abs(h1.x - 0.5) * (1.0 - edgy)) * (0.5 + 0.5 * min(u_solarErupt, 1.6)) * u_solarReach;
        glow += amp * smoothstep(0.0, 0.02, f) * (closed ? 1.3 : 1.9) * sp_solarBlast(q, w / r, closed ? 0.35 : 0.3 + 0.4 * h2.z, f, 1.7 * reach, 17.0 * fk + 3.0 * mod(c, 97.0));
        q += flow;
        ql = length(q);
        float front = 0.8 * reach * boom + 0.02;
        if (ql > max(2.0 * front, 3.6 * a) + 0.03) continue;
        amp *= smoothstep(0.0, 0.15, f);
        vec2 a1 = q + vec2(a, 0.0), b1 = q - vec2(a, 0.0), a2 = q + vec2(a * (1.5 + 0.8 * h2.x), 0.0);
        float ra = dot(a1, a1) + 1e-6, rb = dot(b1, b1) + 1e-6, rc = dot(a2, a2) + 1e-6, ph = log(ra * rc / rb);
        vec2 Z = sp_solarMul(sp_solarMul(a1, a2), vec2(b1.x, -b1.y));
        vec2 G = a1 / ra + a2 / rc - b1 / rb;
        if (closed) {
          vec2 b2 = q - vec2(a * (1.6 + 1.2 * h2.z), 0.0);
          float rd = dot(b2, b2) + 1e-6;
          Z = sp_solarMul(Z, vec2(b2.x, -b2.y)); G -= b2 / rd; ph -= log(rd);
        }
        float psi = atan(Z.y, Z.x + 1e-9) / PG_TAU, dens = length(G) / (PG_TAU * r);
        float th3 = mix(0.3, sp_solarThreads(psi, 0.5 * ph - 0.9 * t, dens, 301.0 + 40.0 * fk), smoothstep(0.05, 0.4, a * length(G)));
        float bun = sp_solarStrip(vec2((psi + 0.5) * 14.0, 0.5 * ph - 1.1 * t), 14.0, 297.0 + 40.0 * fk);
        float end = front * (0.35 + 1.3 * sp_solarStrip(vec2((psi + 0.5) * 11.0, 0.5), 11.0, 294.0 + 40.0 * fk));      // every strand ends at its own height
        glow += (closed ? 1.7 : 1.0) * amp * torn * th3 * (0.6 + 2.6 * bun * bun) * (1.0 - smoothstep(0.35 * end, end, ql)) * (0.7 + 1.6 * exp(-ql / (0.4 * front)));
      }
      glow *= smoothstep(-0.03, 0.01, lr) * (1.0 - smoothstep(0.7, 1.0, lr));
    }
  }
  light = 3.0 * (1.0 - exp(-light / 3.0));       // the hottest parts keep their threads instead of burning out
  glow = 2.8 * (1.0 - exp(-glow / 2.8));
  float To = 1.0 - (1.0 - halo) * exp(-glow);
  To = 1.0 - (1.0 - To) * exp(-0.75 * light);
  T = 1.0 - (1.0 - max(T, 0.0)) * exp(-light - glow * smoothstep(0.96, 1.0, rn));
  vec3 sky = pg_grad(u_solarGradient, To) * smoothstep(0.0, 0.05, To);
  sky = u_bg + sky * (1.0 - u_bg);
  return mix(sky, pg_grad(u_solarGradient, T), cov);
}
`,
  });
})();
