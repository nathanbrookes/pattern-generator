/* Space style: Moon Craters. See space.js for the framework. */
(function () {
  const M = (PG.spaceModes = PG.spaceModes || []);
  const g = (stops) => ({ stops, mode: 'smooth' });

  // ---------------------------------------------------------------------------------------------- Moon
  const LUNAR = g([[0, '#0f0f10'], [0.25, '#434344'], [0.5, '#818181'], [0.75, '#b2b1af'], [1, '#f2f0ec']]);
  const MARS = g([[0, '#280f07'], [0.12, '#4a230e'], [0.3, '#6e4224'], [0.5, '#925934'], [0.63, '#ab6c43'], [0.76, '#d09462'], [0.88, '#eeb98a'], [1, '#fdd8ae']]);
  const ICE = g([[0, '#122342'], [0.17, '#284464'], [0.36, '#6b8dab'], [0.52, '#9ebcd0'], [0.7, '#cbdfea'], [0.88, '#f0f7fb'], [1, '#ffffff']]);
  const GOLD = g([[0, '#0a0502'], [0.25, '#4a2c0a'], [0.5, '#a8721e'], [0.75, '#e8bc5a'], [1, '#fff4cc']]);
  M.push({
    key: 'moon', label: 'Moon Craters', order: 6, uses: [],
    params: [
      { type: 'heading', label: 'Craters' },
      { id: 'moonCraters', label: 'Craters', min: 0, max: 1, default: 0.8, step: 0.01, random: [0.4, 0.95], help: 'How many craters cover the ground' },
      { id: 'moonSize', label: 'Crater size', min: 0.4, max: 2, default: 1, step: 0.01, scale: 'log', random: [0.6, 1.4] },
      { id: 'moonRelief', label: 'Depth', min: 0, max: 2, default: 1, step: 0.01, random: [0.9, 1.4] },
      { id: 'moonWear', label: 'Wear', min: 0, max: 1, default: 0.3, step: 0.01, random: [0, 0.7], help: '0 = fresh and sharp, 1 = worn down, filled with dust and cut by dry channels' },
      { id: 'moonRough', label: 'Rough ground', min: 0, max: 1, default: 0.6, step: 0.01, random: [0.3, 0.8] },
      { id: 'moonSun', label: 'Sun direction', min: -180, max: 180, default: 52, step: 1, unit: '°', random: [25, 155], help: '90 = from above. Lit from below, craters look like domes' },
      { id: 'moonSunHeight', label: 'Sun height', min: 6, max: 45, default: 27, step: 1, unit: '°', random: [14, 32], help: 'Low sun = long shadows' },
      { id: 'moonTurn', label: 'Moving sun', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.2, 0.8], help: 'The sun swings to and fro and the shadows creep along. Used when Animate is on' },
      { id: 'moonSeas', label: 'Dark seas', min: 0, max: 1, default: 0.25, step: 0.01, random: [0, 0.6], help: 'Smooth dark plains and crater floors. On worn ground: drifts of dark sand' },
      { id: 'moonRays', label: 'Bright rays', min: 0, max: 1, default: 0, step: 0.01, random: [0, 0.5], help: 'Bright dust thrown out by a few young craters' },
      { id: 'moonCracks', label: 'Ice cracks', min: 0, max: 1, default: 0, step: 0.01, random: false, help: 'Long bright fractures, as on the moons of Saturn' },
      { id: 'moonGradient', label: 'Colors', type: 'gradient', default: LUNAR, random: [LUNAR, LUNAR, MARS, ICE, GOLD], help: 'Shadow → sunlight' },
    ],
    presets: [
      { name: 'Moon Craters', values: {} },
      { name: 'Red Planet', values: { moonCraters: 0.65, moonSize: 0.75, moonRelief: 1.5, moonWear: 0.8, moonRough: 0.65, moonSun: 140, moonSunHeight: 32, moonSeas: 0.4, moonGradient: MARS } },
      { name: 'Ice Moon', values: { moonCraters: 0.95, moonSize: 0.75, moonRelief: 0.85, moonWear: 0.05, moonRough: 0.8, moonSun: 40, moonSunHeight: 31, moonSeas: 0, moonCracks: 0.6, moonGradient: ICE } },
      { name: 'Low Sun', values: { moonCraters: 0.65, moonWear: 0.2, moonSun: 32, moonSunHeight: 14, moonSeas: 0 } },
    ],
    glsl: /* glsl */ `
// Noise with its slope: x = value, yz = derivative.
vec3 sp_moonN(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 a = pg_hash22(i) * 2.0 - 1.0, b = pg_hash22(i + vec2(1.0, 0.0)) * 2.0 - 1.0, c = pg_hash22(i + vec2(0.0, 1.0)) * 2.0 - 1.0, d = pg_hash22(i + 1.0) * 2.0 - 1.0;
  float va = dot(a, f), vb = dot(b, f - vec2(1.0, 0.0)), vc = dot(c, f - vec2(0.0, 1.0)), vd = dot(d, f - 1.0), k = va - vb - vc + vd;
  return 1.7 * vec3(va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k,
                    a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d) + du * (u.yx * k + vec2(vb, vc) - va));
}
// The ground so far: s = slope, rough = how lumpy it stays, sh = shadow, shT = how far away the rim is that casts it, dark = dark lava or sand
// cut = young crater that broke through a crack
struct sp_moonG { vec2 s; float rough; float sh; float shT; float dark; float cut; };

// Adds the shadow inside a new crater. Older shadow stays there, unless the new crater broke the rim that cast it.
void sp_moonShade(inout sp_moonG g, vec2 d, float r, float l, float t, float sh, float vis, vec2 sun, float near) {
  g.sh *= 1.0 - vis * smoothstep(1.15, 1.0, l) * smoothstep(near, near - 0.25, length(d + sun * g.shT / r));
  if (sh > g.sh) { g.sh = sh; g.shT = t * r; }
}
// Length of a shadow in crater radii. It never swallows the whole bowl: the wall that faces the sun stays lit.
float sp_moonLen(float x) { float a = x / 1.35; a *= a; return x * inversesqrt(sqrt(1.0 + a * a)); }

// One crater, replacing the ground under it. d = offset from its centre in crater radii, r = radius, w = one sample in crater radii,
// h = random numbers, age 0..1, reach = where its skirt has to end, vis = fades craters that are too small to draw,
// sun = direction towards the sun, te = tan(sun height) / depth, nz = noise at the size of the crater, n3 = small lumps.
void sp_moonCrater(inout sp_moonG g, vec2 d, float r, float w, vec3 h, float age, float reach, float vis, vec2 sun, float te, float nz, float n3) {
  float l = length(d);
  vec2 dir = d / max(l, 1e-4);
  float big = smoothstep(0.035, 0.13, r * min(u_size, 1.0)), wear = u_moonWear;
  // wide craters are flat inside; dust fills the old ones up, but their walls stay steep
  float fl = mix(0.25 * h.y, 0.5 + 0.18 * h.x, big);
  fl = mix(fl, 0.82 + 0.07 * h.x, clamp(1.5 * wear * (0.55 + 0.7 * age) * (0.6 + 0.4 * big), 0.0, 1.0));
  float soft = age * mix(0.6, 0.45, wear);
  float M = mix(0.48, 0.85, smoothstep(0.0, 0.6, fl)) * (1.0 - 0.55 * soft), dep = M * (1.0 - fl), Hr = mix(0.09, 0.11, big) * (1.0 - 0.5 * soft) * (1.0 - 0.1 * wear);
  float cv = mix(1.0, 0.5, big), n1 = nz, n2 = 0.0;

  // t = how far away the rim is towards the sun. Its height, the terraces and the gaps vary round the crater.
  // n1 = where the shadow starts, n2 = round the crater
  float bs = dot(d, sun), t = l < 1.0 ? sqrt(max(1.0 - l * l + bs * bs, 0.0)) - bs : 0.0;
  if (big > 0.25) {
    n2 = sp_n(dir * 2.6 + l * 1.5 + 57.0 * h.yz);
    if (l < 1.0) n1 = sp_n((d + t * sun) * 2.4 + 91.0 * h.xy);
  }

  float flat0 = fl;
  fl = min(fl * (1.0 + 0.2 * n2 + 0.08 * n3), 0.91);
  float u = clamp((l - fl) / (1.0 - fl), 0.0, 1.0), W = u * (1.0 - cv + cv * u);
  float si = M * (1.0 - cv + 2.0 * cv * u) * smoothstep(0.0, 0.12, u);
  // terraces: the wall slumps in broken steps
  float st = fract(2.4 * u + 0.8 * n2 + 0.5 * n3 + 3.0 * h.z);
  si *= mix(1.0, 0.45 + 1.1 * smoothstep(0.4, 0.6, st) * smoothstep(1.0, 0.8, st) + 0.8 * n3, clamp(0.7 + 1.2 * n2, 0.2, 1.0) * big * (1.0 - soft) * smoothstep(0.02, 0.2, u) * smoothstep(1.0, 0.85, u));
  float K = mix(4.0, 6.0, wear);
  float out0 = max(l - 1.0, 0.0), fade = vis * smoothstep(reach, 0.7 * reach, l);
  float so = -Hr * K * exp(-K * out0) * min(1.0 + 0.6 * n2 + 0.9 * n3, 1.4);
  float wr = mix(0.02, 0.1, soft) + 0.04 * wear * wear + 0.6 * w;
  float own = mix(si, so, smoothstep(-wr, wr, l - 1.0)) * mix(1.0, clamp(0.85 + 0.8 * n2 + 1.1 * n3, 0.0, 1.7), max(soft, 0.8 * wear));
  float m = (l < 1.0 ? 1.0 : 0.92 * exp(-6.0 * out0)) * fade;

  // cast shadow: compare the height of the rim above this point with what the sun ray climbs on its way there
  float eps = 0.015 + 0.02 * wear + w;
  float sh = l < 1.0 ? vis * (1.0 - 0.12 * soft) * smoothstep(-eps, eps, sp_moonLen(max(dep * (1.0 - W) * (1.0 - 0.3 * soft) + (0.35 * Hr * n1 + 0.02 * n3) * (1.0 - 0.5 * soft), 0.0) / te) - t - eps) : 0.0;

  vec2 s = dir * own * fade;
  float dark = 0.0;
  if (big > 0.3 && l < 1.0) {
    // central peaks: lumpy little mountains with their own shadow
    if (l < 0.45 && soft < 0.4 && h.y < 0.7 - 0.6 * wear) {
      float hp = 0.1 * big * (1.0 - soft);
      for (int k = 0; k < 2; k++) {
        vec2 b = d - 0.2 * (k == 0 ? h.xy - 0.5 : 0.8 - 1.5 * h.zx);
        b += 0.03 * vec2(sp_n(d * 12.0 + 70.0 * h.x), sp_n(d * 12.0 + 31.0));
        float lp = length(b), pw = k == 0 ? 0.17 : 0.12, hk = k == 0 ? hp : 0.6 * hp, v = max(1.0 - lp / pw, 0.0);
        s -= b / max(lp, 1e-3) * hk / pw * 1.5 * smoothstep(0.0, 0.4, v);
        float al = -dot(b, sun), ac = abs(b.x * sun.y - b.y * sun.x);
        sh = max(sh, vis * smoothstep(0.0, 0.05, (hk * (1.0 - ac / pw - v)) / te - al) * step(0.0, al));
      }
    }
    // some floors are flooded with dark lava, or hold a drift of dark sand when they are worn
    if (h.z < u_moonSeas) {
      float lava = smoothstep(fl + 0.05, fl - 0.08, l + 0.12 * nz + 0.1 * n2), sand = 0.0;
      if (wear > 0.4 && h.z < 0.8 * u_moonSeas) {
        // the wind blows sand against one wall: sharp on that side, a soft tail behind
        float a = dot(d, vec2(0.6, -0.8)) - flat0 + 0.3 + 0.12 * h.y, c = dot(d, vec2(0.8, 0.6)) - 0.5 * (h.x - 0.5), e = 0.05 + 0.15 * smoothstep(0.0, -0.35, a);
        float sd = length(vec2(a * (a < 0.0 ? 0.75 : 1.2), 1.2 * c)) - 0.16 - 0.12 * h.x + 0.18 * sp_n(vec2(3.5 * a, 6.0 * c) + 40.0 * h.x) + 0.16 * n3 + 0.08 * nz;
        sand = (1.6 * smoothstep(e, -e, sd) + 0.45 * smoothstep(0.4, -0.05, sd)) * smoothstep(fl + 0.05, fl - 0.05, l);
      }
      dark = big * mix((0.2 + 0.4 * h.y) * lava, sand + 0.2 * lava, smoothstep(0.4, 0.7, wear));
    }
  }

  sp_moonShade(g, d, r, l, t, sh, vis, sun, 1.2);
  g.s = g.s * (1.0 - m) + s;
  g.rough = mix(g.rough, l < 1.0 ? mix(0.55, 1.6, smoothstep(fl - 0.05, fl + 0.05, l)) : 1.0 + (1.5 + wear) * exp(-3.0 * out0), m);
  g.dark = mix(g.dark, dark, m);
}
// The same for the many small ones: a plain bowl with a shadow and a sharp rim.
void sp_moonPit(inout sp_moonG g, vec2 d, float r, float w, float age, float vis, vec2 sun, float te, float nz) {
  float l = length(d), wear = u_moonWear, rs = r * min(u_size, 1.0), sz = smoothstep(0.02, 0.08, rs);
  float fl = min(max(0.8 * wear * (0.5 + 0.4 * age) * min(25.0 * rs, 1.0), 0.5 * sz) * (1.0 + 0.35 * nz), 0.85), M = (0.85 + 0.4 * fl) * (1.0 - 0.7 * age) * (1.0 - 0.35 * wear), u = max(l - fl, 0.0) / (1.0 - fl);
  float bs = dot(d, sun), t = sqrt(max(1.0 - l * l + bs * bs, 0.0)) - bs, e = exp(-mix(4.0, 10.0, wear) * max(l - 1.0, 0.0)), eps = 0.015 + 0.9 * w;
  float wr = 0.05 + (0.2 - 0.11 * sz) * age + w, own = mix(M * (1.5 + wear * (1.6 * u - 0.6)) * smoothstep(0.0, 0.5, u), -0.3 * (1.0 - 0.7 * age) * (1.0 + 2.2 * wear) * clamp(1.0 + 1.3 * nz, 0.0, 1.8) * smoothstep(0.35, 0.1, w) * e, smoothstep(-wr, wr, l - 1.0)) * (1.0 + 0.5 * nz);
  float m = vis * (l < 1.0 ? 1.0 : e * smoothstep(1.5, 1.1, l));
  float sh = l < 1.0 ? smoothstep(-eps, eps, sp_moonLen(max(M * (1.0 - fl) * (1.0 - u * u) + 0.04 * nz, 0.0) / te) - t - eps) * vis : 0.0;
  sp_moonShade(g, d, r, l, t, sh, vis, sun, 0.85);
  g.s = g.s * (1.0 - m) + d / max(l, 1e-4) * own * m;
  g.dark *= 1.0 - 0.3 * m;
  if (age < 0.12) g.cut = max(g.cut, vis * smoothstep(1.15, 0.95, l));
}
// Sets of cracks along x: a long jagged main one and a fan of thin ones that leave it and come back to it.
// x = distance to the main crack, y = its width 0..1, z = distance to the nearest thin one, w = its width.
vec4 sp_moonCrack(vec2 c, float gap, float salt, bool fan) {
  float k = floor(c.y / gap), y = c.y - (k + 0.5) * gap;
  if (!fan && abs(y) > 0.3 * gap) return vec4(9.0, 0.0, 9.0, 0.0);
  float i = floor(c.x * 1.3), j = floor(c.x * 6.0);
  vec3 a0 = pg_hash32(vec2(i, k + salt)), a1 = pg_hash32(vec2(i + 1.0, k + salt)), a = mix(a0, a1, c.x * 1.3 - i);
  float z0 = pg_hash12(vec2(j, k - salt)), z1 = pg_hash12(vec2(j + 1.0, k - salt)), lean = 0.45 * gap * 1.3 * (a1.x - a0.x) + 0.45 * (z1 - z0);
  float v = y - 0.45 * gap * (a.x - 0.5) - 0.075 * (mix(z0, z1, c.x * 6.0 - j) - 0.5), e = 0.03 + 0.12 * a.z;
  float edge = smoothstep(0.5, 0.42, abs(y) / gap), sq = inversesqrt(1.0 + lean * lean);
  if (!fan) return vec4(v * sq, edge * smoothstep(0.25, 0.6, a.y), 9.0, 0.0);
  float n = floor(v / e + 0.5), x = c.x * 4.5 + 13.7 * n, xi = floor(x);
  vec3 b = mix(pg_hash32(vec2(xi, n + 31.0 * k + salt)), pg_hash32(vec2(xi + 1.0, n + 31.0 * k + salt)), x - xi);
  return vec4(v * sq, edge * smoothstep(0.25, 0.6, a.y), (v - e * (n + 0.8 * (b.x - 0.5))) * sq, edge * smoothstep(0.32, 0.68, b.y) * smoothstep(4.0, 1.5, abs(n)) * step(0.5, abs(n)) * smoothstep(0.1, 0.4, a.y));
}

// A smooth wave between -1 and 1, period 1.
float sp_moonWave(float x) { x = abs(fract(x) * 2.0 - 1.0); return x * x * (6.0 - 4.0 * x) - 1.0; }

vec3 sp_moon(vec2 q) {
  // the sun swings to and fro round the chosen direction, and rises and sinks a little
  float az = radians(u_moonSun + 30.0 * u_moonTurn * sin(0.13 * sp_t)), el = radians(min(u_moonSunHeight * (1.0 + 0.35 * u_moonTurn * sin(0.19 * sp_t)), 86.0));
  vec2 sun = vec2(cos(az), sin(az));
  // the ground curves away very gently: slopes that face away from the sun are darker, with longer shadows
  vec3 broad = sp_moonN(q * 0.55 + 31.0) * clamp(1.5 - 3.0 * sp_px, 0.0, 1.0);
  float tilt = clamp(dot(broad.yz, sun), -1.2, 1.2);
  float te = tan(el) / max(u_moonRelief, 1e-3) * (1.0 - 0.2 * tilt);
  sp_moonG g = sp_moonG(vec2(0.0), 1.0, 0.0, 0.0, 0.0, 0.0);
  // centre and radius of a large young crater of each of the first three layers
  vec3 y0 = vec3(1e3, 0.0, 1.0), y1 = y0, y2 = y0;
  const mat2 turn = mat2(0.36, 0.932952, -0.932952, 0.36);
  mat2 rot = mat2(1.0);
  float f = 2.2, C = 1.4, lo = 0.0, last = 0.0, ray = 0.0;
  vec2 bend = vec2(0.0);
  vec3 n = sp_moonN(q * f);
  // the fifth layer of lumps, computed before its turn because the rims of the big craters need it too
  vec3 knob = sp_px < 0.0085 ? sp_moonN(turn * turn * turn * turn * q * 35.2 + 38.8) : vec3(0.0);
  for (int o = 0; o < 11; o++) {
    float O = float(o), K = o < 2 ? 1.6 : 2.5;
    float vn = clamp(1.4 - 5.0 * sp_px * f, 0.0, 1.0);
    if (vn <= 0.0) break;
    // n = this layer of lumps, nn = the next finer one. Both bend the outlines of the craters
    mat2 rn = turn * rot;
    vec3 nn = o == 3 ? knob : 5.0 * sp_px * f * K < 1.4 ? sp_moonN(rn * q * f * K + 9.7 * (O + 1.0) + 0.18 * n.yz) : vec3(0.0);
    vec2 slope = n.yz * rot;
    g.s += g.rough * u_moonRough * vn * (o < 3 ? 0.08 - 0.035 * u_moonWear : 0.1) * (1.0 + 0.8 * last) * slope;
    if (u_moonWear > 0.4 && (o == 2 || o == 3)) {
      // worn ground is wrinkled: thin broken ridges
      float e = n.x / 0.09;
      g.s -= 0.4 * u_moonRough * smoothstep(0.4, 0.8, u_moonWear) * g.rough * smoothstep(-0.1, 0.5, lo) * e * exp(-e * e) * slope;
    }
    last = n.x;
    lo += n.x / (1.0 + O);
    if (o < 5) bend += slope / pow(f, 0.8);
    if (o == 3) g.rough *= 0.55 + 1.6 * smoothstep(-0.1, 0.8, lo + 0.5 * broad.x);      // rugged and calm areas
    float cs = C * u_moonSize, vis = clamp(0.055 * cs / sp_px - 1.35, 0.0, 1.0);
    if (vis > 0.0) {
      vec2 p = rot * q / cs + (o < 3 ? 1.0 : 1.7) * (0.012 * n.yz + 0.005 * nn.yz) / max(u_moonSize, 1.0) + 17.3 * O, base = floor(p - 0.5);
      // one crater of this layer: the youngest whose rim is round this point, else the nearest, measured in its own radii
      float best = 9.0, L2 = 9.0, next = 9.0, R = 0.1;
      vec3 H = vec3(0.0);
      vec2 D = vec2(9.0);
      float amount = 1.3 * u_moonCraters * (o < 1 ? 0.6 : o < 3 ? 1.0 : sqrt(u_moonCraters)) * (o > 4 ? 0.7 : 1.0) * (o > 3 ? 1.0 - 0.45 * u_moonWear : 1.0), clump = 1.0 - 0.7 * u_moonCraters;
      for (int k = 0; k < 4; k++) {
        vec2 id = base + vec2(float(k & 1), float(k >> 1));
        vec3 h = pg_hash32(id + vec2(541.0, 541.0 * O));
        // clusters and chains with calmer plains between them
        float P = amount;
        if (o > 0) {
          float w2 = sp_moonWave(id.y * 0.097 + 0.16 * O), w1 = sp_moonWave(id.x * 0.132 + 0.29 * w2);
          P = min(P * max(1.0 + clump * (o < 3 ? 1.6 * w1 : 1.3 * w2 - 0.3 + 2.0 * smoothstep(0.3, 0.1, abs(w1 + 0.4 * w2))), 0.04), 1.0);
        }
        if (h.z >= P) continue;
        float s = 1.0 - h.z / P, r = (o < 2 ? 0.14 : 0.08 + 0.1 * u_moonCraters * u_moonCraters) + 0.17 * s * s;
        vec2 d = (p - id - 0.5 - 0.76 * (h.xy - 0.5)) / r, a = (o < 3 ? 0.1 : 0.17) * (fract(h.yx * 57.0) - 0.5);
        d = vec2(d.x * (1.0 + a.x) + d.y * a.y, d.x * a.y + d.y * (1.0 - a.x));      // slightly oval, each in its own way
        float l2 = dot(d, d);
        float key = l2 < 1.1 ? h.y : l2;
        if (key < best) { next = min(next, L2); best = key; L2 = l2; D = d; H = h; R = r; } else next = min(next, l2);
      }
      float reach = o < 3 ? min(0.55 / R, 1.8) : 1.5;
      if (L2 < reach * reach) {
        vis *= mix(1.0, smoothstep(0.0, 0.6, next - L2), smoothstep(1.1, 1.5, L2));      // no seam halfway to its neighbour
        float age = fract(H.z * 4391.0);
        age = mix(age * age, sqrt(age), u_moonWear);
        if (o > 2) age = mix(age, 1.0, 0.45 * smoothstep(0.8, 1.0, u_moonCraters));      // crowded ground is churned
        D = D * rot;
        R *= cs;
        if (o < 3) {
          sp_moonCrater(g, D, R, sp_px / R, fract(H * 797.0), o < 1 ? 0.2 + 0.8 * age : age, reach, vis, sun, te, nn.x, knob.x);
          if (age < 0.35) { vec3 y = vec3(q - D * R, R); if (o < 1) y0 = y; else if (o < 2) y1 = y; else y2 = y; }
        } else {
          // hardly any pits on the clean floor of a young crater
          if (fract(H.x * 797.0) < 0.75) { vec2 c = q - D * R; vis *= smoothstep(0.8, 1.1, min(min(length(c - y0.xy) / y0.z, length(c - y1.xy) / y1.z), length(c - y2.xy) / y2.z)); }
          sp_moonPit(g, D, R, sp_px / R, age, vis, sun, te, nn.x);
        }
      }
    }
    if (o == 2) {
      // seas: smooth dark plains
      float sx = broad.x + 0.3 * lo + 0.08 * nn.x - 0.5 + 0.9 * u_moonSeas - 0.35 * smoothstep(0.4, 0.8, u_moonWear), on = smoothstep(0.0, 0.1, u_moonSeas), sea = on * smoothstep(0.05, 0.12, sx);
      g.s *= 1.0 - 0.5 * sea; g.rough *= 1.0 - 0.6 * sea;
      g.dark = max(g.dark, (0.35 + 0.5 * u_moonSeas) * on * smoothstep(0.0, 0.25, sx));
      if (u_moonRays > 0.0) {
        // a few young craters with rays of bright dust
        vec2 p = q / 1.8 + 0.003 * slope + 5.5, base = floor(p - 0.5), D = vec2(0.0);
        float best = 99.0, next = 99.0, R = 0.1;
        vec3 H = vec3(0.0);
        for (int k = 0; k < 4; k++) {
          vec2 id = base + vec2(float(k & 1), float(k >> 1));
          vec3 h = pg_hash32(id + vec2(0.0, 7919.0));
          if (h.z > 0.65) continue;
          float r = 0.03 + 0.04 * fract(h.z * 797.0);
          vec2 d = (p - id - 0.5 - 0.76 * (h.xy - 0.5)) / r;
          float l = length(d) / (0.62 / r);
          if (l < best) { next = best; best = l; D = d; H = h; R = r; } else if (l < next) next = l;
        }
        if (best < 1.0) {
          float l = length(D);
          vec2 dir = D / max(l, 1e-3);
          float a = sp_n(dir * 5.0 + 31.0 * H.xy + 0.03 * l) + 0.6 * sp_n(dir * 13.0 + 11.0 * H.yx + 0.06 * l);
          ray = (smoothstep(-0.1, 0.8, a + 0.3 * n.x) * exp(-0.15 * l) + 0.8 * exp(-0.9 * max(l - 1.0, 0.0))) * smoothstep(1.0, 0.5, best) * smoothstep(0.0, 0.3, next - best) * smoothstep(0.7, 1.1, l);
          if (l < 1.7) sp_moonPit(g, D, R * 1.8, sp_px / (R * 1.8), 0.0, 1.0, sun, te, nn.x);
        }
      }
    }
    n = nn; rot = rn; f *= K; C /= K;
  }

  vec2 white = vec2(0.0);      // x = the cracks, y = the haze round them
  if (u_moonCracks > 0.0 || u_moonWear > 0.4) {
    vec2 c = q + 0.035 * bend;
    vec4 a = sp_moonCrack(pg_rot(-0.85) * c, 0.95, 401.0, true), b = u_moonCracks > 0.0 ? sp_moonCrack(pg_rot(-0.25) * c + 7.0, 2.6, 907.0, false) : vec4(9.0, 0.0, 9.0, 0.0);
    // ice: bright fractures in braided sets, clearer in some places than in others
    float k = u_moonCracks, w = 1.5 * sp_px;
    white.x = max(max(sp_line(a.x, 0.0078 * a.y * k, w), sp_line(a.z, 0.0048 * a.w * k, w)), sp_line(b.x, 0.008 * b.y * k, w));
    white.x *= (0.8 + 0.5 * clamp(0.6 * lo + 0.5 * last, -0.5, 0.4)) * (1.0 - 0.9 * g.cut);
    white.y = 0.6 * k * clamp(1.5 - 30.0 * sp_px, 0.0, 1.0) * (a.y * exp(-abs(a.x) / 0.025) + b.y * exp(-abs(b.x) / 0.025) + 0.6 * a.w * exp(-abs(a.z) / 0.012));
    // worn ground: narrow dry channels
    float e = a.z / 0.007;
    if (u_moonWear > 0.4) g.s += vec2(-0.75, 0.66) * e * exp(-e * e) * a.w * 1.6 * clamp(1.5 - 100.0 * sp_px, 0.0, 1.0) * smoothstep(0.45, -0.1, broad.x) * smoothstep(0.4, 0.9, u_moonWear) * (1.0 - u_moonCracks);
  }

  vec3 nr = normalize(vec3(-g.s * u_moonRelief, 1.0));
  float B = max(dot(nr, vec3(sun * cos(el), sin(el))), 0.0) / sin(el);
  g.dark *= min(3.0 * u_moonRelief, 1.0);      // no dark discs on ground without craters
  float T = 1.0 - exp(-0.72 * pow(B, 1.25));
  T *= (1.0 + 0.13 * lo - (1.0 - 0.5 * u_moonWear) * tilt * (0.17 + 0.05 * tilt)) * (1.0 - min(0.55 * g.dark, 0.9));
  T += 1.1 * u_moonRays * min(ray, 1.2) * T * (1.1 - T);
  T += 0.5 * u_moonCracks * smoothstep(0.25, 0.8, min(2.0 * u_moonRelief, 1.0) * length(g.s)) * T * (1.0 - T);      // fresh walls of ice are bright
  T += white.y * T * (1.0 - T);
  T = mix(T, 0.02 + 0.04 * T, g.sh);
  T = mix(T, 0.66 + 0.35 * T, white.x * (1.0 - 0.7 * g.sh));
  return pg_grad(u_moonGradient, T);
}
`,
  });
})();
