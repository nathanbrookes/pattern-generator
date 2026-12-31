/* Space styles (a): Nebula, Spiral Galaxy, Black Hole. See space.js for the framework. */
(function () {
  const M = (PG.spaceModes = PG.spaceModes || []);
  const g = (stops) => ({ stops, mode: 'smooth' });

  // ---------------------------------------------------------------------------------------------- Nebula
  const CARINA = g([[0, '#0c1238'], [0.18, '#24407e'], [0.36, '#2f8fa8'], [0.52, '#c0607e'], [0.68, '#f0784a'], [0.84, '#ffc06a'], [1, '#fff2cc']]);
  const ORION = g([[0, '#180a30'], [0.2, '#5a1c6a'], [0.42, '#c02c6a'], [0.6, '#f25c7a'], [0.78, '#ffa8a0'], [1, '#ffeae0']]);
  const VEIL = g([[0, '#04142a'], [0.2, '#0a4660'], [0.42, '#12a0a0'], [0.6, '#74e4c8'], [0.76, '#f07a9a'], [1, '#ffe6ea']]);
  const PILLARS = g([[0, '#0a1a1c'], [0.2, '#1c4a44'], [0.42, '#5a8a5a'], [0.62, '#c8a24a'], [0.8, '#f0d08a'], [1, '#fff6da']]);
  const ULTRAV = g([[0, '#0a0630'], [0.25, '#3420a0'], [0.5, '#7a4af0'], [0.72, '#d07af8'], [1, '#ffe4ff']]);
  M.push({
    key: 'nebula', label: 'Nebula', order: 2, uses: ['stars', 'bg'],
    params: [
      { type: 'heading', label: 'Nebula' },
      { id: 'nebGas', label: 'Gas', min: 0, max: 1, default: 0.55, step: 0.01, random: [0.4, 0.75], help: 'How much of the sky the gas fills' },
      { id: 'nebTurb', label: 'Turbulence', min: 0, max: 2, default: 1, step: 0.01, random: [0.6, 1.4] },
      { id: 'nebWisps', label: 'Wisps', min: 0, max: 1, default: 0.6, step: 0.01, random: [0.3, 0.9], help: 'Bright threads along the folds of the gas' },
      { id: 'nebDust', label: 'Dark dust', min: 0, max: 1, default: 0.55, step: 0.01, random: [0.3, 0.8] },
      { id: 'nebGlow', label: 'Brightness', min: 0.2, max: 2, default: 1, step: 0.01, random: [0.8, 1.3] },
      { id: 'nebGradient', label: 'Colors', type: 'gradient', default: CARINA, random: [CARINA, ORION, VEIL, PILLARS, ULTRAV] },
    ],
    presets: [
      { name: 'Nebula', thumb: true, values: {} },
      { name: 'Rose Nebula', values: { nebGradient: ORION, nebGas: 0.62, nebTurb: 0.8, nebDust: 0.7, bg: '#07030f' } },
      { name: 'Veil Nebula', values: { nebGradient: VEIL, nebGas: 0.36, nebTurb: 1.35, nebWisps: 1, nebDust: 0.35, nebGlow: 1.25 } },
      { name: 'Dust Pillars', values: { nebGradient: PILLARS, nebGas: 0.7, nebTurb: 0.7, nebDust: 1, nebWisps: 0.4 } },
    ],
    glsl: /* glsl */ `
vec3 sp_nebula(vec2 p) {
  vec2 q = p * 1.15 + sp_t * vec2(0.006, 0.003);
  float w = sp_px * 1.15, k = u_nebTurb;
  vec2 a = vec2(sp_fbm(q * 0.8 + vec2(1.7, 9.2), 3, w), sp_fbm(q * 0.8 + vec2(8.3, 2.8), 3, w));
  vec2 m = sp_t * vec2(0.014, -0.01);
  vec2 b = vec2(sp_fbm(q * 1.1 + 0.8 * k * a + m, 5, w * 1.5), sp_fbm(q * 1.1 + 0.8 * k * a + vec2(5.2, 1.3) - m, 5, w * 1.5));
  float f = sp_fbm(q * 1.15 + 0.62 * k * b + vec2(3.3, 7.9), 8, w * 1.6);
  float dens = smoothstep(-0.42, 0.5, f + 0.55 * a.x + 1.3 * (u_nebGas - 0.55));
  // threads: thin bright creases where a second field crosses zero
  float r = sp_fbm(q * 1.5 + 0.75 * k * b.yx + vec2(12.1, 4.4), 7, w * 2.2);
  float thread = pow(clamp(1.0 - 2.4 * abs(r), 0.0, 1.0), 5.0);
  float dust = smoothstep(0.02, 0.42, b.y - 0.35 * f + 0.25 * r) * u_nebDust;
  float ct = clamp(0.46 + 1.15 * b.x + 0.45 * f, 0.0, 1.0);
  float lit = dens * (0.2 + 0.72 * dens * dens) * (0.72 + 0.9 * f + 0.5 * a.y) + 0.85 * thread * dens * u_nebWisps + 0.3 * pow(dens, 6.0);
  lit = max(lit, 0.0);
  lit *= 1.0 - 0.92 * dust * (1.0 - 0.4 * thread);
  // brightness rolls off, colour does not: hot gas moves up the gradient instead of bleaching
  float e = 1.0 - exp(-1.3 * u_nebGlow * lit);
  vec3 em = pg_grad(u_nebGradient, clamp(ct + 0.22 * (e - 0.5), 0.0, 1.0));
  em = max(mix(vec3(pg_luma(em)), em, 1.25), 0.0) * e * 1.2 + vec3(1.0, 0.96, 0.9) * pow(e, 7.0) * 0.45;
  vec3 st = sp_stars(p, sp_px, u_stars) * (1.0 - 0.7 * dust) * (1.0 - 0.35 * dens);
  return u_bg + em * (1.0 - u_bg) + st;
}
`,
  });

  // ---------------------------------------------------------------------------------------------- Galaxy
  const WHIRL = g([[0, '#fff0cc'], [0.14, '#ffd08a'], [0.3, '#d89a8a'], [0.5, '#8a8ce0'], [0.75, '#5a8cf4'], [1, '#3a5ad0']]);
  const EMBER = g([[0, '#fffbe6'], [0.18, '#ffd27a'], [0.4, '#ff8a4a'], [0.65, '#d63a5a'], [1, '#5a1a7a']]);
  const MINT = g([[0, '#fffde8'], [0.2, '#d8f4c0'], [0.45, '#5ad8b8'], [0.72, '#2a8ad0'], [1, '#3a3ab0']]);
  M.push({
    key: 'galaxy', label: 'Spiral Galaxy', order: 3, uses: ['stars', 'bg'],
    params: [
      { type: 'heading', label: 'Galaxy' },
      { id: 'galaxyField', label: 'Layout', type: 'select', options: [['one', 'One galaxy'], ['many', 'Deep field']], default: 'one', random: ['one', 'one', 'many'] },
      { id: 'galaxyArms', label: 'Arms', type: 'int', min: 1, max: 7, default: 2, random: [2, 5] },
      { id: 'galaxyWind', label: 'Winding', min: 0.5, max: 6, default: 2.7, step: 0.01, random: [1.8, 4], help: 'How tightly the arms curl' },
      { id: 'galaxyTilt', label: 'Lean', min: 0, max: 82, default: 42, step: 1, unit: '°', random: [0, 65], help: '0 = seen from above' },
      { id: 'galaxyAngle', label: 'Direction', min: -180, max: 180, default: 24, step: 1, unit: '°', random: [-90, 90] },
      { id: 'galaxyCore', label: 'Core', min: 0, max: 2, default: 1, step: 0.01, random: [0.6, 1.4] },
      { id: 'galaxyDust', label: 'Dust lanes', min: 0, max: 1, default: 0.7, step: 0.01, random: [0.4, 1] },
      { id: 'galaxyGlow', label: 'Brightness', min: 0.2, max: 2, default: 1, step: 0.01, random: [0.8, 1.3] },
      { id: 'galaxyGradient', label: 'Colors', type: 'gradient', default: WHIRL, random: [WHIRL, WHIRL, EMBER, MINT], help: 'Core → rim' },
    ],
    presets: [
      { name: 'Spiral Galaxy', values: {} },
      { name: 'Pinwheel', values: { galaxyArms: 5, galaxyWind: 2, galaxyTilt: 8, galaxyDust: 0.5, galaxyGradient: MINT } },
      { name: 'Deep Field', values: { galaxyField: 'many', galaxyTilt: 60, stars: 0.35, twinkle: 0.2 } },
    ],
    glsl: /* glsl */ `
// Light of one galaxy (radius ≈ 1) at d. inc = lean, spin = turn in its own plane, sd = noise offset.
vec3 sp_gal(vec2 d, float w, float inc, float arms, float wind, float spin, float sd, float hue) {
  float ci = cos(inc);
  vec2 u = vec2(d.x, d.y / max(ci, 0.12));
  float r = length(u);
  if (r > 1.6) return vec3(0.0);
  u = pg_rot(-spin) * u;
  float th = atan(u.y, u.x), lr = log(r + 0.03);
  float n1 = sp_fbm(u * 3.2 + sd, 4, w * 3.2), n2 = sp_fbm(u * 9.0 + sd + 5.0, 4, w * 9.0);
  float ph = arms * (th + wind * lr) + 1.5 * n1;
  float arm = pow(0.5 + 0.5 * cos(ph), 2.0);
  float disk = exp(-r * 3.1) * (1.0 - smoothstep(0.75, 1.5, r));
  float fade = smoothstep(0.05, 0.28, r);
  // dust hugs the inner side of each arm
  float lane = pow(0.5 + 0.5 * cos(ph + 1.15 + 0.7 * n2), 5.0) * fade * (1.0 - smoothstep(0.55, 1.1, r));
  float light = disk * (0.4 + fade * (3.1 * arm * (0.75 + 0.95 * n2) - 0.1) + 0.5 * (1.0 - fade));
  vec3 col = pg_grad(u_galaxyGradient, clamp(r * 1.05 + 0.1 * n1 + hue, 0.0, 1.0)) * max(light, 0.0) * 2.1;
  // star-forming knots along the arms
  float knot = pow(clamp(sp_n(u * 24.0 + 0.5 * n2 + sd) * 1.25, 0.0, 1.0), 3.0) * arm * fade * clamp(1.6 - 48.0 * w, 0.0, 1.0);
  col += mix(vec3(1.0, 0.42, 0.58), vec3(0.6, 0.82, 1.0), step(0.0, sp_n(u * 4.0 + sd + 40.0))) * knot * disk * 5.0;
  col *= 1.0 - 0.82 * u_galaxyDust * lane * (0.7 + 0.5 * n2);
  // the bulge is a ball, so it flattens less than the disc
  vec2 c = vec2(d.x, d.y / mix(1.0, max(ci, 0.12), 0.55));
  float cr = length(c);
  col += pg_grad(u_galaxyGradient, 0.06) * u_galaxyCore * (1.7 * exp(-cr * cr * 90.0) + 0.85 * exp(-cr * 8.5));
  return col;
}
vec3 sp_galaxy(vec2 p) {
  float inc = radians(u_galaxyTilt), rot = radians(u_galaxyAngle);
  vec3 st = sp_stars(p, sp_px, u_stars), col = vec3(0.0);
  if (u_galaxyField == GALAXYFIELD_ONE) {
    vec2 d = pg_rot(-rot) * p / 1.05;
    col = sp_gal(d, sp_px / 1.05, inc, floor(u_galaxyArms + 0.5), u_galaxyWind, sp_t * 0.06, 0.0, 0.0);
    // unresolved stars: fine sparkle in the disc
    vec2 u = pg_rot(-sp_t * 0.06) * vec2(d.x, d.y / max(cos(inc), 0.12));
    col += sp_stars(u * 2.6 + 40.0, sp_px * 2.6, 0.9) * exp(-length(u) * 2.4) * 0.8;
    st *= 1.0 - clamp(pg_luma(col), 0.0, 0.8);
  } else {
    // deep field: three layers of galaxies, one per cell, each with its own lean, arms and colour
    float n = 1.05;
    for (int k = 0; k < 3; k++) {
      vec2 gq = p * n + vec2(0.5, 0.35) + 7.3 * float(k) + sp_t * 0.004 * float(k + 1) * vec2(1.0, 0.3);
      vec2 id = floor(gq);
      vec3 h = pg_hash32(id + vec2(31.0 * float(k), 7.0)), h2 = pg_hash32(id + vec2(17.0, 71.0 * float(k)));
      if (h.z < 0.86) {
        float s = (0.13 + 0.17 * h2.x * h2.x);
        vec2 d = pg_rot(-h2.y * PG_TAU) * (gq - id - 0.5 - (h.xy - 0.5) * (0.9 - 2.6 * s)) / s;
        float li = u_galaxyTilt / 60.0 * h2.z * 1.35;
        col += sp_gal(d, sp_px * n / s, min(li, 1.42), floor(2.0 + 2.5 * h.x), u_galaxyWind * (0.7 + 0.6 * h.y), sp_t * 0.08 * (h.y < 0.5 ? 1.0 : -1.0) + h.z * 9.0, h.x * 60.0, 0.5 * (h2.x - 0.35))
             * (0.55 + 0.45 * h2.x) * smoothstep(0.0, 0.06, min(min(gq.x - id.x, gq.y - id.y), min(1.0 - gq.x + id.x, 1.0 - gq.y + id.y)));
      }
      n *= 1.9;
    }
  }
  return u_bg + sp_tone(1.25 * u_galaxyGlow * col) * (1.0 - u_bg) + st;
}
`,
  });

  // ---------------------------------------------------------------------------------------------- Black hole
  const ACCRETION = g([[0, '#2a0802'], [0.2, '#8a2a06'], [0.42, '#e8741a'], [0.62, '#ffb84e'], [0.82, '#ffe6b0'], [1, '#ffffff']]);
  const COLDFIRE = g([[0, '#04082a'], [0.2, '#10308a'], [0.45, '#2a8af0'], [0.65, '#7ad4ff'], [0.85, '#dcf6ff'], [1, '#ffffff']]);
  const MAGENTA = g([[0, '#1a0222'], [0.22, '#6a0a6a'], [0.45, '#e02a8a'], [0.65, '#ff7a7a'], [0.85, '#ffd8b8'], [1, '#ffffff']]);
  M.push({
    key: 'hole', label: 'Black Hole', order: 4, uses: ['stars', 'bg'],
    params: [
      { type: 'heading', label: 'Black hole' },
      { id: 'holeView', label: 'View height', min: 0, max: 90, default: 9, step: 0.5, unit: '°', random: [4, 40], help: '0 = level with the disc, 90 = from above' },
      { id: 'holeRoll', label: 'Roll', min: -90, max: 90, default: -14, step: 1, unit: '°', random: [-30, 30] },
      { id: 'holeDisk', label: 'Disc width', min: 0.2, max: 2, default: 1, step: 0.01, random: [0.7, 1.4] },
      { id: 'holeStreaks', label: 'Streaks', min: 0, max: 1, default: 0.65, step: 0.01, random: [0.4, 1] },
      { id: 'holeBeam', label: 'One-sided glow', min: 0, max: 1, default: 0.55, step: 0.01, random: [0.3, 0.8], help: 'The side turning towards you is brighter' },
      { id: 'holeGlow', label: 'Brightness', min: 0.2, max: 2, default: 1, step: 0.01, random: [0.8, 1.2] },
      { id: 'holeGradient', label: 'Disc colors', type: 'gradient', default: ACCRETION, random: [ACCRETION, ACCRETION, COLDFIRE, MAGENTA], help: 'Coolest (outside) → hottest (inside)' },
    ],
    presets: [
      { name: 'Black Hole', values: {} },
      { name: 'Quasar Blue', values: { holeView: 24, holeRoll: 20, holeDisk: 1.3, holeStreaks: 0.9, holeGradient: COLDFIRE } },
    ],
    glsl: /* glsl */ `
// Light of the disc at radius r, azimuth angle a (radii in units of the hole's radius).
vec2 sp_holeDisk(float r, float a, float rin, float rout) {
  // the inside turns faster than the outside: two copies of the streaks wind up and cross-fade, so they never knot
  float om = 2.2 * pow(rin / r, 1.5), T = 9.0, n = 0.0;
  for (int k = 0; k < 2; k++) {
    float f = fract(sp_t / T + 0.5 * float(k)), wt = 1.0 - abs(2.0 * f - 1.0);
    float b = a - om * (f - 0.5) * T * 0.55 + 1.3 * log(r) + 2.1 * float(k);
    vec2 d = vec2(cos(b), sin(b));
    n += wt * (0.6 * sp_n(vec2(r * 2.6, 3.0 * float(k)) + 1.5 * d) + 0.45 * sp_n(vec2(r * 7.0, 9.0) + 2.6 * d) + 0.25 * sp_n(vec2(r * 16.0, 4.0) + 5.0 * d));
  }
  float x = (r - rin) / (rout - rin);
  float body = smoothstep(0.0, 0.05, x) * pow(clamp(1.0 - x, 0.0, 1.0), 1.4);
  return vec2(body * max(0.75 + 1.5 * u_holeStreaks * n, 0.04), 1.0 - x);
}
vec3 sp_hole(vec2 p) {
  p = pg_rot(-radians(u_holeRoll)) * p;
  float e = radians(max(u_holeView, 0.4)), se = sin(e), ce = cos(e);
  vec3 x = 17.0 * vec3(0.0, se, -ce);
  vec3 v = normalize(vec3(p.x * 0.5, 0.0, 0.0) + p.y * 0.5 * vec3(0.0, ce, se) + vec3(0.0, -se, ce));
  vec3 h = cross(x, v);
  float h2 = dot(h, h), rin = 2.6, rout = rin + 6.6 * u_holeDisk, al = 0.0;
  vec3 col = vec3(0.0);
  float r = length(x), haze = 0.0;
  bool fell = false;
  // follow the light backwards; the pull bends it (exact light paths round a non-spinning hole)
  for (int i = 0; i < 130; i++) {
    float dt = 0.075 * r;
    vec3 x0 = x;
    v += -1.5 * h2 * x / (r * r * r * r * r) * dt;
    x += v * dt;
    r = length(x);
    if (r < 1.0) { fell = true; break; }
    if (x0.y * x.y < 0.0) {
      vec3 c = mix(x0, x, x0.y / (x0.y - x.y));
      float cr = length(c.xz);
      if (cr > rin && cr < rout) {
        vec2 dl = sp_holeDisk(cr, atan(c.z, c.x), rin, rout);
        float beta = 0.62 * u_holeBeam * sqrt(rin / cr);
        float dop = sqrt(1.0 - beta * beta) / (1.0 - beta * dot(vec3(-c.z, 0.0, c.x) / cr, -normalize(v)));
        vec3 em = pg_grad(u_holeGradient, clamp((0.12 + 0.75 * dl.y * dl.y + 0.18 * dl.x) * mix(1.0, dop, 0.7), 0.0, 1.0));
        col += (1.0 - al) * em * dl.x * dop * dop * dop * 2.1;
        al += (1.0 - al) * clamp(dl.x * 1.5, 0.0, 0.92);
      }
    }
    haze += dt * exp(-3.2 * abs(x.y)) * exp(-0.55 * max(r - rin, 0.0)) * (1.0 - al);
    if (r > 18.0 && dot(x, v) > 0.0) break;
  }
  col += pg_grad(u_holeGradient, 0.45) * haze * 0.05;
  vec3 sky = vec3(0.0);
  if (!fell) {
    v = normalize(v);
    sky = u_bg + sp_stars(vec2(atan(v.x, v.z), asin(clamp(v.y, -1.0, 1.0))) * 2.4, sp_px * 1.2, u_stars);
  }
  return sky * (1.0 - al) + sp_tone(1.15 * u_holeGlow * col);
}
`,
  });
})();
