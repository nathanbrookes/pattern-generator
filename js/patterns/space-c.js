/* Space styles (c): Planets, Star Chart, Hyperspace. See space.js for the framework. */
(function () {
  const M = (PG.spaceModes = PG.spaceModes || []);

  // ---------------------------------------------------------------------------------------------- Planets
  const RETRO = ['#f2a65a', '#e4572e', '#76b7b2', '#f4e1b0', '#8a5a9e', '#3f7cac', '#d98e9c'];
  const COSMIC = ['#ff6f61', '#ffd166', '#06d6a0', '#5a8cf4', '#c77dff', '#f8f0e3'];
  const POSTER = ['#e9c46a', '#e76f51', '#2a9d8f', '#f4f1de', '#81b29a', '#f2cc8f'];
  const SILVER = ['#c9ccd4', '#8f95a3', '#e8e6df', '#6c7386', '#b6a998'];
  M.push({
    key: 'planets', label: 'Planets', order: 8, uses: ['stars', 'bg'],
    params: [
      { type: 'heading', label: 'Planets' },
      { id: 'planetsKind', label: 'What', type: 'select', options: [['mix', 'Planets'], ['phases', 'Moon phases']], default: 'mix', random: ['mix', 'mix', 'phases'] },
      { id: 'planetsAcross', label: 'Across', min: 1, max: 14, default: 3.6, step: 0.1, scale: 'log', random: [2.4, 5.5], help: 'How many fit across the shorter side of the screen' },
      { id: 'planetsFill', label: 'Planet size', min: 0.3, max: 1.5, default: 1, step: 0.01, random: [0.8, 1.2] },
      { id: 'planetsMess', label: 'Scatter', min: 0, max: 1, default: 0.6, step: 0.01, random: [0, 1], help: 'Uneven sizes and positions. 0 = a neat grid' },
      { id: 'planetsRings', label: 'Rings', min: 0, max: 1, default: 0.35, step: 0.01, random: [0.2, 0.6], showIf: (v) => v.planetsKind === 'mix', help: 'How many planets have rings' },
      { id: 'planetsMoons', label: 'Little moons', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.2, 0.8], showIf: (v) => v.planetsKind === 'mix' },
      { id: 'planetsSun', label: 'Sun direction', min: -180, max: 180, default: 135, step: 1, unit: '°', random: [-180, 180], showIf: (v) => v.planetsKind === 'mix' },
      { id: 'planetsShade', label: 'Shading', min: 0, max: 1, default: 0.85, step: 0.01, random: [0.3, 1], help: '0 = flat, like a poster' },
      { id: 'planetsColors', label: 'Colors', type: 'palette', min: 2, max: 10, default: RETRO, random: [RETRO, COSMIC, POSTER, SILVER] },
    ],
    presets: [
      { name: 'Planets', values: { bg: '#0b0f24' } },
      { name: 'Retro Planets', values: { planetsMess: 0.15, planetsShade: 0.12, planetsAcross: 3.2, planetsFill: 1.15, planetsRings: 0.5, planetsColors: POSTER, bg: '#264653', stars: 0.35, twinkle: 0.3 } },
      { name: 'Moon Phases', values: { planetsKind: 'phases', planetsMess: 0, planetsAcross: 4, planetsFill: 1.05, planetsColors: ['#efe9d8', '#b9b2a0'], bg: '#0a0d1c', stars: 0.45 } },
    ],
    glsl: /* glsl */ `
vec3 sp_planets(vec2 p) {
  float cs = 2.0 / u_planetsAcross, w = sp_px / cs;
  vec3 col = u_bg + sp_stars(p, sp_px, u_stars * 0.8);
  vec2 g = p / cs + 0.5;
  bool phases = u_planetsKind == PLANETSKIND_PHASES;
  float row = floor(g.y);
  if (!phases) g.x += 0.5 * mod(row, 2.0);                    // every other row shifted by half a cell
  vec2 id = vec2(floor(g.x), row), f = g - id - 0.5;
  vec3 h = pg_hash32(id + vec2(23.0, 5.0)), h2 = pg_hash32(id + vec2(61.0, 83.0)), h3 = pg_hash32(id + vec2(11.0, 137.0));
  bool ringed = !phases && h2.x < u_planetsRings;
  float R = (phases ? 0.36 : mix(0.27, 0.13 + 0.19 * h.z, u_planetsMess)) * u_planetsFill;
  if (ringed) R = min(R, 0.24);
  R = min(R, 0.47);
  vec2 off = (h.xy - 0.5) * u_planetsMess * max(0.94 - 2.0 * R * (ringed ? 2.0 : 1.0), 0.0);
  f -= off;
  float r = length(f);
  vec3 cA = u_planetsColors[pg_wrapi(int(h2.y * 97.0), u_planetsColors_count)], cB = u_planetsColors[pg_wrapi(int(h2.y * 97.0) + 1 + int(h2.z * 2.99), u_planetsColors_count)];
  vec2 e = f / R;
  vec3 nrm = vec3(e, sqrt(max(1.0 - dot(e, e), 0.0)));
  float ax = (h3.x - 0.5) * 1.1;                              // lean of the planet's axis
  vec2 a = pg_rot(-ax) * e;
  float spin = sp_t * (0.05 + 0.08 * h3.y);
  // spherical-ish surface coordinates: x wraps round the ball, y runs pole to pole
  vec2 s = vec2(asin(clamp(a.x / sqrt(max(1.0 - a.y * a.y, 1e-3)), -1.0, 1.0)) + spin, asin(clamp(a.y, -1.0, 1.0)));
  float sd = h3.z * 60.0, ws = w / R, m;
  vec3 pc;
  if (phases) {
    float craters = 0.0;
    for (int o = 0; o < 3; o++) {
      vec2 cp = a * (2.6 + 2.4 * float(o)) + 8.0 * float(o), ci = floor(cp);
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 cid = ci + vec2(float(x), float(y));
        vec3 q = pg_hash32(cid + 300.0 + 40.0 * float(o));
        if (q.z > 0.55) continue;
        float l = length(cp - cid - 0.5 - (q.xy - 0.5) * 0.6) / (0.14 + 0.45 * q.z);
        craters += (smoothstep(1.0, 0.8, l) * -0.5 + 0.55 * exp(-pow((l - 1.0) * 6.0, 2.0))) * clamp(1.4 - 9.0 * ws, 0.0, 1.0);
      }
    }
    cA = u_planetsColors[0]; cB = u_planetsColors[1 % u_planetsColors_count];
    pc = mix(cA, cB, clamp(0.35 + 1.1 * sp_fbm(a * 1.6 + 30.0, 4, ws * 1.6) - 0.5 * craters, 0.0, 1.0));
  } else if (h.y < 0.42) {
    // striped gas planet
    float b = s.y * (4.0 + 5.0 * h3.y) + 0.35 * sp_n(vec2(s.x * 1.6, s.y * 5.0) + sd);
    m = smoothstep(-0.25, 0.25, sp_n(vec2(0.3 + sd, b * 0.9)) + 0.4 * sp_n(vec2(5.0 + sd, b * 2.3)));
    pc = mix(cA, cB, m);
    pc = mix(pc, mix(cA, vec3(1.0), 0.45), 0.6 * smoothstep(0.35, 0.6, sp_n(vec2(9.0 + sd, b * 1.7))));
  } else if (h.y < 0.74) {
    // continents and seas, with ice caps
    float n = sp_fbm(s * 1.5 + sd, 5, ws * 1.5);
    float k = max(0.02, 2.0 * ws);
    pc = mix(cA, cB, smoothstep(-k, k, n - 0.04));
    pc = mix(pc, mix(cA, cB, 0.5) * 0.85, smoothstep(0.2, 0.45, n));
    pc = mix(pc, vec3(0.97, 0.97, 0.95), smoothstep(0.0, 0.06, abs(a.y) - 0.86 + 0.12 * n));
  } else {
    // cratered world
    pc = cA * (0.94 + 0.16 * sp_n(s * 3.0 + sd));
    for (int o = 0; o < 2; o++) {
      vec2 cp = s * (1.7 + 2.0 * float(o)) + sd, ci = floor(cp);
      vec3 q = pg_hash32(ci + 200.0 + 50.0 * float(o));
      float cr = 0.14 + 0.22 * q.z;
      float l = length(cp - ci - 0.5 - (q.xy - 0.5) * (1.0 - 2.0 * cr));
      pc = mix(pc, cB * 0.9, 0.75 * smoothstep(cr + 0.02, cr - 0.02, l));
    }
  }
  float la = radians(u_planetsSun);
  vec3 L = normalize(vec3(cos(la), sin(la), 0.55));
  float shade;
  if (phases) {
    // full → crescent → new → crescent, one step per column; it advances slowly when animated
    float ph = (id.x + (row * 2.0) + sp_t * 0.25) / 8.0 * PG_TAU;
    L = vec3(sin(ph), 0.0, cos(ph));
    float lit = smoothstep(-0.03, 0.14, dot(nrm, L));
    pc = pc * mix(0.07, 1.0, lit) * mix(1.0, 0.78 + 0.3 * nrm.z, u_planetsShade);
  } else {
    float lam = dot(nrm, L);
    vec3 soft = pc * (0.1 + 1.05 * smoothstep(-0.12, 0.95, lam));
    soft += mix(cA, vec3(1.0), 0.5) * pow(1.0 - nrm.z, 3.5) * smoothstep(-0.1, 0.6, lam) * 0.55;            // bright edge of the air
    // flat: one clean shadow edge, like a screen print
    float k = 2.0 * ws;
    vec3 flat1 = pc * mix(0.72, 1.0, smoothstep(-k, k, dot(e, L.xy) + 0.5 - 0.35 * dot(e, e)));
    pc = mix(flat1, soft, u_planetsShade);
  }
  float body = sp_cov(r - R, w);
  float ry = 0.0, ringM = 0.0;
  vec3 rc = vec3(0.0);
  if (ringed) {
    // rings: an ellipse in the planet's equator plane; the far half passes behind
    vec2 q = pg_rot(-ax) * f;
    float sq = 0.2 + 0.22 * h3.y;
    float rr = length(vec2(q.x, q.y / sq)) / R, wr = w / R / sq * 0.7;
    ringM = sp_cov(1.28 - rr, wr) * sp_cov(rr - 1.95, wr);
    ringM *= 1.0 - 0.9 * sp_line(rr - 1.66, 0.035, wr);
    ringM *= mix(0.95, 0.65 + 0.35 * sp_n(vec2(rr * 13.0, sd)), u_planetsShade);
    rc = mix(cB, vec3(1.0), 0.3) * mix(1.0, 0.75 + 0.35 * sp_n(vec2(rr * 9.0, 4.0 + sd)), u_planetsShade);
    // the planet's shadow falls across the rings
    float sh = smoothstep(1.02, 0.94, length(vec2(dot(e, vec2(-L.y, L.x)), 0.0))) * step(dot(e, L.xy), 0.0);
    rc *= 1.0 - 0.7 * sh * (0.3 + 0.7 * u_planetsShade);
    ry = q.y;
    if (ry > 0.0) col = mix(col, rc, ringM);
  }
  // a little moon on a leaning orbit that stays inside the cell; behind the planet for half of it
  bool moonOn = !phases && !ringed && h3.x < u_planetsMoons;
  float oa = sp_t * (0.25 + 0.3 * h.x) + h.y * PG_TAU, moonM = 0.0;
  vec3 mc = vec3(0.0);
  if (moonOn) {
    float mr = R * (0.1 + 0.09 * h3.y), orb = min(R * (1.38 + 0.25 * h2.z), 0.49 - max(abs(off.x), abs(off.y)) - mr);
    vec2 md = f - pg_rot(ax) * (orb * vec2(cos(oa), 0.36 * sin(oa)));
    mc = mix(cB, vec3(1.0), 0.35) * mix(1.0, 0.25 + 0.95 * smoothstep(-0.7, 0.7, dot(md, L.xy) / mr), u_planetsShade);
    moonM = sp_cov(length(md) - mr, w);
    if (sin(oa) > 0.0) col = mix(col, mc, moonM);
  }
  // soft glow of the atmosphere
  col += (1.0 - body) * cA * exp(-max(r - R, 0.0) / R * 9.0) * 0.28 * u_planetsShade * (phases ? 0.4 : clamp(0.4 + dot(e, L.xy) * 0.6, 0.0, 1.0));
  col = mix(col, pc, body);
  if (ringed && ry <= 0.0) col = mix(col, rc, ringM);
  if (moonOn && sin(oa) <= 0.0) col = mix(col, mc, moonM);
  return col;
}
`,
  });

  // ---------------------------------------------------------------------------------------------- Star chart
  M.push({
    key: 'chart', label: 'Star Chart', order: 9, uses: [],
    params: [
      { type: 'heading', label: 'Chart' },
      { id: 'chartStars', label: 'Constellations', min: 0, max: 1, default: 0.6, step: 0.01, random: [0.4, 0.85], help: 'How many stars are joined up' },
      { id: 'chartSpread', label: 'Star spacing', min: 0.12, max: 0.8, default: 0.27, step: 0.01, random: [0.2, 0.38] },
      { id: 'chartGrid', label: 'Sky grid', min: 0, max: 1, default: 0.55, step: 0.01, random: [0.3, 0.8], help: 'Circles and spokes around the pole star' },
      { id: 'chartDust', label: 'Milky Way', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.2, 0.8], help: 'A band of tiny dots' },
      { id: 'chartLine', label: 'Line width', min: 0.3, max: 3, default: 1, step: 0.01, random: [0.8, 1.4] },
      { id: 'chartInk', label: 'Ink', type: 'color', default: '#e9cf95', random: 'light' },
      { id: 'chartInk2', label: 'Grid ink', type: 'color', default: '#6f93c4', random: 'mid' },
      { id: 'chartPaper', label: 'Paper', type: 'color', default: '#0e1b3d', random: 'dark' },
    ],
    presets: [
      { name: 'Star Chart', values: { grain: 0.1 } },
      { name: 'Antique Chart', values: { chartPaper: '#efe2c2', chartInk: '#3a2a1c', chartInk2: '#a8623c', chartDust: 0.7, chartSpread: 0.31, grain: 0.3 } },
    ],
    glsl: /* glsl */ `
// Ink star with n points (0 = a round dot).
float sp_chStar(vec2 d, float r, float pts, float rot, float w) {
  float l = length(d), a = atan(d.y, d.x) + rot;
  float k = pts < 1.0 ? 1.0 : 0.34 + 0.66 * pow(abs(cos(a * pts * 0.5)), 5.0);
  return sp_cov((l - r * k) * 0.8, w);
}
vec2 sp_chNode(vec2 id) { return id + 0.5 + (pg_hash22(id + vec2(17.0, 171.0)) - 0.5) * 0.84; }

vec3 sp_chart(vec2 p) {
  float w = sp_px, lw = 0.0022 * u_chartLine;
  p = pg_rot(0.012 * sp_t) * p;                       // the sky turns round the pole star
  vec3 col = u_chartPaper;
  col *= 1.0 + 0.1 * sp_fbm(p * 1.4 + 3.0, 4, w * 1.4);
  float r = length(p), a = atan(p.y, p.x);

  // milky way: dots, denser along a wandering band
  if (u_chartDust > 0.0) {
    float band = p.y * 0.8 - p.x * 0.45 + 0.32 * sp_fbm(p * 1.1 + 8.0, 4, w);
    float dn = exp(-band * band * 16.0) * (0.75 + 0.8 * sp_fbm(p * 3.2 + 20.0, 4, w * 3.2)), dots = 0.0;
    for (int k = 0; k < 2; k++) {
      vec2 g = p * (54.0 + 41.0 * float(k)) + 9.0 * float(k), id = floor(g);
      vec3 h = pg_hash32(id + 90.0 * float(k + 1));
      float gs = 54.0 + 41.0 * float(k), rr = (0.1 + 0.16 * h.z * h.z);
      if (h.z < dn * u_chartDust * 1.25) dots = max(dots, sp_cov((length(g - id - 0.3 - 0.4 * h.xy) - rr * 0.8) / gs, w));
    }
    col = mix(col, u_chartInk, 0.6 * dots);
    col = mix(col, mix(u_chartPaper, u_chartInk, 0.35), 0.28 * clamp(dn, 0.0, 1.0) * u_chartDust);
  }
  if (u_chartGrid > 0.0) {
    float s = 0.25, q = r / s, line = sp_line((abs(fract(q + 0.5) - 0.5)) * s, lw * 0.6, w) * step(0.4, q);
    // spokes: 12 near the pole, 24 further out
    float n = r < 0.5 ? 12.0 : 24.0, sa = (abs(fract(a / PG_TAU * n + 0.5) - 0.5)) / n * PG_TAU * r;
    line = max(line, 0.8 * sp_line(sa, lw * 0.6, w) * step(0.25, r));
    // a graduated ring with tick marks, and the tilted path of the sun
    float t1 = (abs(fract(a / PG_TAU * 180.0 + 0.5) - 0.5)) / 180.0 * PG_TAU * r;
    float t5 = (abs(fract(a / PG_TAU * 36.0 + 0.5) - 0.5)) / 36.0 * PG_TAU * r;
    float tick = max(sp_line(t1, lw * 0.5, w) * step(abs(r - 0.7625), 0.0125), sp_line(t5, lw * 0.7, w) * step(abs(r - 0.775), 0.025));
    line = max(line, max(tick, sp_line(r - 0.8, lw * 0.6, w)));
    vec2 ec = p - vec2(0.21, 0.12);
    float er = length(ec), ea = atan(ec.y, ec.x) / PG_TAU * 72.0;
    float dash = sp_line(er - 0.86, lw * 0.8, w) * smoothstep(0.0, 0.08, 0.3 - abs(fract(ea) - 0.5));
    col = mix(col, u_chartInk2, clamp(line * 0.75, 0.0, 1.0) * u_chartGrid);
    col = mix(col, u_chartInk, 0.8 * dash * u_chartGrid);
  }

  // constellations: stars on a jittered grid, joined to some of their neighbours
  float cs = u_chartSpread;
  vec2 g = p / cs, gi = floor(g);
  vec2 nd[9];
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) nd[j * 3 + i] = sp_chNode(gi + vec2(float(i) - 1.0, float(j) - 1.0));
  float ln = 0.0, star = 0.0, halo = 0.0;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 3; i++) {
    vec2 id = gi + vec2(float(i) - 1.0, float(j) - 1.0), A = nd[j * 3 + i];
    // patches of joined-up sky, with gaps between them
    float zone = sp_n(id * 0.31 + 50.0) * 0.45;
    vec3 h = pg_hash32(id + vec2(301.0, 7.0));
    float lim = u_chartStars * 0.72 + zone;
    for (int k = 0; k < 3; k++) {
      // only lines that can cross this cell: across (own row), up (own column), diagonal
      if (k == 0 && j != 1 || k == 1 && i != 1) continue;
      int bi = k == 0 ? i + 1 : k == 1 ? i : (h.x + h.y < 1.0 ? i + 1 : i - 1), bj = k == 0 ? j : j + 1;
      if (bi > 2 || bi < 0) continue;
      if ((k == 0 ? h.x : k == 1 ? h.y : h.z + 0.25) > lim) continue;
      vec2 B = nd[bj * 3 + bi], d = normalize(B - A);
      float tr = 0.028 / cs;                           // lines stop short of the stars
      if (length(B - A) < 3.0 * tr) continue;
      ln = max(ln, sp_line(pg_sdSegment(g, A + d * tr, B - d * tr) * cs, lw * 0.75, w));
    }
  }
  for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
    vec2 id = gi + vec2(float(i) - 1.0, float(j) - 1.0);
    vec3 h = pg_hash32(id + vec2(77.0, 401.0));
    float mg = h.x * h.x, R = 0.0065 + 0.0185 * mg;
    vec2 d = (g - nd[j * 3 + i]) * cs;
    star = max(star, sp_chStar(d, R, mg < 0.12 ? 0.0 : mg < 0.4 ? 4.0 : mg < 0.7 ? 5.0 : 8.0, h.y * 3.0, w));
    if (mg > 0.55) halo = max(halo, sp_line(length(d) - R * 1.35, lw * 0.5, w));
  }
  col = mix(col, u_chartInk, 0.75 * ln);
  // loose small stars
  vec2 s2 = p * 9.0 + 4.0, i2 = floor(s2);
  vec3 h2 = pg_hash32(i2 + 600.0);
  if (h2.z < 0.6) star = max(star, sp_chStar((s2 - i2 - 0.2 - 0.6 * h2.xy) / 9.0, 0.0022 + 0.004 * h2.z, h2.z > 0.45 ? 4.0 : 0.0, 0.0, w));
  col = mix(col, u_chartInk, max(star, 0.8 * halo));
  // the pole star
  col = mix(col, u_chartInk, sp_chStar(p, 0.05, 8.0, 0.0, w));
  return col;
}
`,
  });

  // ---------------------------------------------------------------------------------------------- Hyperspace
  const JUMP = ['#ffffff', '#a8d0ff', '#5a8cff', '#c8b4ff'];
  const SYNTH = ['#ff4fd8', '#5af0ff', '#ffe66a', '#9a6cff', '#ffffff'];
  const EMBERS = ['#fff2cc', '#ffb347', '#ff6a3a', '#ff3a5e'];
  M.push({
    key: 'hyper', label: 'Hyperspace', order: 10, uses: ['bg'],
    params: [
      { type: 'heading', label: 'Hyperspace' },
      { id: 'hyperCount', label: 'Streaks', min: 0.1, max: 1, default: 0.6, step: 0.01, random: [0.4, 0.9] },
      { id: 'hyperLength', label: 'Length', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.25, 0.9], help: '0 = points, 1 = full jump' },
      { id: 'hyperWidth', label: 'Thickness', min: 0.3, max: 4, default: 1, step: 0.01, scale: 'log', random: [0.7, 1.8] },
      { id: 'hyperTwist', label: 'Twist', min: -2, max: 2, default: 0, step: 0.01, random: [-0.6, 0.6], help: 'Curls the tunnel' },
      { id: 'hyperCore', label: 'Centre glow', min: 0, max: 1, default: 0.45, step: 0.01, random: [0.2, 0.8] },
      { id: 'hyperColors', label: 'Colors', type: 'palette', min: 1, max: 8, default: JUMP, random: [JUMP, SYNTH, EMBERS] },
    ],
    presets: [
      { name: 'Hyperspace', values: {} },
      { name: 'Neon Jump', values: { hyperColors: SYNTH, hyperLength: 0.8, hyperWidth: 1.7, hyperTwist: 0.45, hyperCore: 0.6, bg: '#0a0420' } },
    ],
    glsl: /* glsl */ `
vec3 sp_hyper(vec2 p) {
  float r = max(length(p), 1e-4), w = sp_px;
  float a = atan(p.y, p.x) / PG_TAU + u_hyperTwist * 0.12 * log(r + 0.05) + 0.002 * sp_t;
  vec3 col = vec3(0.0);
  float n = 26.0;
  for (int k = 0; k < 7; k++) {
    float sec = a * n, id = floor(sec), f = sec - id;
    id = mod(id, n);
    vec3 h = pg_hash32(vec2(id, 71.0 * float(k) + 3.0)), h2 = pg_hash32(vec2(id + 500.0, 37.0 * float(k)));
    // each streak flies from far (z = 1) to past the camera (z = 0); its distance from the middle is q / z
    float speed = 0.1 + 0.16 * h.y;
    float age = h.x + sp_t * speed, z = 1.0 - fract(age);
    float turn = floor(age);                          // a new streak every pass
    vec3 h3 = pg_hash32(vec2(id + 91.0 * turn, 19.0 * float(k) + 11.0));
    if (h3.x < u_hyperCount) {
      float q = 0.035 + 0.3 * h3.y * h3.y;
      float head = q / max(z, 0.02), tail = q / (z + 0.015 + 0.75 * u_hyperLength * u_hyperLength * (0.4 + 0.9 * h2.x));
      float lat = (f - 0.25 - 0.5 * h3.z) / n * PG_TAU * r;
      float hw = u_hyperWidth * (0.0009 + 0.0032 * r) * (0.35 + 0.9 * h2.y * h2.y);
      float hh = u_tf_aa > 0.5 ? max(hw, 0.6 * w) : hw;
      float x = clamp((r - tail) / max(head - tail, 1e-4), 0.0, 1.0);
      float along = smoothstep(0.0, 0.85, x) * smoothstep(head + 0.02 * r + w, head - 0.02 * r, r) * step(tail, r);
      float b = exp(-lat * lat / (hh * hh)) * hw / hh * along * smoothstep(1.0, 0.8, z);
      vec3 c = u_hyperColors[pg_wrapi(int(h2.z * 50.0), u_hyperColors_count)];
      col += (mix(c * c, vec3(1.0), 0.75 * pow(x, 6.0)) * b * 1.9 + c * 0.14 * exp(-abs(lat) / (hw * 5.0 + w)) * along) * (0.5 + 0.8 * h2.x);
    }
    n = floor(n * 1.42);
  }
  vec3 c0 = u_hyperColors[pg_wrapi(1, u_hyperColors_count)], c1 = u_hyperColors[pg_wrapi(2, u_hyperColors_count)];
  col += u_hyperCore * (1.1 * mix(c0, vec3(1.0), 0.5) * exp(-r * 13.0) + 0.6 * c0 * exp(-r * 4.5) + 0.22 * c1 * exp(-r * 1.6));
  return u_bg + sp_tone(1.3 * col) * (1.0 - u_bg);
}
`,
  });
})();
