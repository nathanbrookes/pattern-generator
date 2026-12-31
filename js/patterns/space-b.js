/* Space styles (b): Gas Giant, Eclipse. See space.js for the framework. */
(function () {
  const M = (PG.spaceModes = PG.spaceModes || []);
  const g = (stops) => ({ stops, mode: 'smooth' });

  // ---------------------------------------------------------------------------------------------- Gas giant
  const JUPITER = g([[0, '#5a2a18'], [0.16, '#8e4a2a'], [0.32, '#c0794a'], [0.46, '#e2b083'], [0.6, '#f2dcbc'], [0.72, '#d9b48e'], [0.86, '#f8ecd8'], [1, '#fffaf0']]);
  const NEPTUNE = g([[0, '#07164a'], [0.2, '#12389a'], [0.42, '#2a6fdc'], [0.62, '#5aa8f0'], [0.8, '#a8dcfa'], [1, '#f0fbff']]);
  const SATURN = g([[0, '#7a5a34'], [0.25, '#b0905a'], [0.5, '#dcc48e'], [0.7, '#f0e0b4'], [0.85, '#d2b684'], [1, '#fff6de']]);
  const CANDY = g([[0, '#3a0a4a'], [0.2, '#9a1a7a'], [0.4, '#f04a8a'], [0.58, '#ff9a7a'], [0.75, '#ffd8a0'], [0.9, '#7ae0d8'], [1, '#e8fff8']]);
  M.push({
    key: 'giant', label: 'Gas Giant', order: 5, uses: [],
    params: [
      { type: 'heading', label: 'Gas giant' },
      { id: 'giantBands', label: 'Cloud bands', min: 1, max: 16, default: 5, step: 0.1, random: [3, 9] },
      { id: 'giantTurb', label: 'Turbulence', min: 0, max: 2, default: 0.9, step: 0.01, random: [0.5, 1.4] },
      { id: 'giantStorms', label: 'Storms', min: 0, max: 1, default: 0.45, step: 0.01, random: [0.2, 0.8], help: 'How many oval storms' },
      { id: 'giantStormSize', label: 'Storm size', min: 0, max: 2, default: 1, step: 0.01, random: [0.6, 1.4] },
      { id: 'giantStreaks', label: 'Streaks', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.3, 0.8] },
      { id: 'giantSpot', label: 'Storm color', type: 'color', default: '#c4502e', random: 'mid' },
      { id: 'giantGradient', label: 'Colors', type: 'gradient', default: JUPITER, random: [JUPITER, NEPTUNE, SATURN, CANDY] },
    ],
    presets: [
      { name: 'Gas Giant', values: {} },
      { name: 'Ice Giant', values: { giantBands: 3.4, giantTurb: 0.6, giantStorms: 0.25, giantStreaks: 0.75, giantSpot: '#0c1f5e', giantGradient: NEPTUNE } },
      { name: 'Candy Planet', values: { giantBands: 6, giantTurb: 1.5, giantStorms: 0.7, giantSpot: '#5a1a8a', giantGradient: CANDY } },
    ],
    glsl: /* glsl */ `
vec3 sp_giant(vec2 q) {
  float w = sp_px;
  // storms wind the clouds round themselves; the middle cell always has the big one
  float eye = 0.0, ring = 0.0;
  vec2 cs = vec2(1.5, 0.8), v = q;
  if (u_giantStormSize > 0.0) {
    vec2 gi = floor(q / cs + 0.5);
    for (int y = -1; y <= 1; y++)
    for (int x = -1; x <= 1; x++) {
      vec2 id = gi + vec2(float(x), float(y));
      bool hero = dot(id, id) < 0.5;
      vec3 h = pg_hash32(id + vec2(3.0, 61.0));
      if (h.z > u_giantStorms && !(hero && u_giantStorms > 0.0)) continue;
      float s = pg_hash12(id + 19.0), r = u_giantStormSize * (hero ? 0.2 : 0.05 + 0.09 * s);
      vec2 c = (id + (hero ? vec2(0.24, -0.22) : (h.xy - 0.5) * 0.6)) * cs;
      vec2 d = (q - c) / vec2(1.75, 1.0) / r;
      float l2 = dot(d, d), e = exp(-l2 * 0.75);
      float a = (h.x < 0.5 ? 1.0 : -1.0) * (3.6 * e + 0.25 * e * sin(sp_t * 0.5 + 9.0 * s));
      v += (pg_rot(a) * d - d) * vec2(1.75, 1.0) * r * smoothstep(9.0, 2.0, l2);
      float k = hero ? 1.0 : 0.35 + 0.65 * s;
      eye = max(eye, k * smoothstep(1.05, 0.35, sqrt(l2) + 0.12 * sp_n(q * 9.0)));
      ring = max(ring, k * exp(-pow((sqrt(l2) - 1.12) * 4.5, 2.0)));
    }
  }
  // clouds: small eddies fold the band edges, stretched along the wind
  float amp = 0.075 * u_giantTurb, f = 2.2;
  vec2 u = v + vec2(sp_t * 0.018, 0.0);
  for (int i = 0; i < 4; i++) {
    vec2 s = u * vec2(0.62, 1.25) * f + float(i) * 7.7 + sp_t * 0.03 * float(i + 1);
    u += amp * vec2(1.7, 0.75) * vec2(sp_n(s), sp_n(s + 31.4));
    f *= 1.9; amp *= 0.6;
  }
  float y = u.y * u_giantBands;
  float band = 0.62 * sp_n(vec2(0.37, y * 0.85)) + 0.42 * sp_n(vec2(7.13, y * 2.1)) + 0.16 * sp_n(vec2(3.71, y * 5.3));
  float st = sp_fbm(vec2(u.x * 1.1 + sp_t * 0.02, u.y * u_giantBands * 4.2), 5, w * u_giantBands * 4.2);
  float T = 0.52 + 0.8 * band + 0.42 * u_giantStreaks * st + 0.12 * sp_n(u * 1.3 + 5.0);
  vec3 col = pg_grad(u_giantGradient, T);
  col = mix(col, u_giantSpot * (0.82 + 0.5 * st + 0.35 * (T - 0.5)), eye * 0.88);
  col = mix(col, pg_grad(u_giantGradient, 0.95), ring * 0.55);
  col *= 0.95 + 0.16 * sp_n(u * vec2(1.6, 7.0) + 40.0);          // depth between the cloud decks
  return col;
}
`,
  });

  // ---------------------------------------------------------------------------------------------- Eclipse
  const CORONA = g([[0, '#0a1230'], [0.25, '#2c4a86'], [0.5, '#8aa8d8'], [0.75, '#e6eefa'], [1, '#ffffff']]);
  const FIRE = g([[0, '#1a0402'], [0.25, '#7a1a06'], [0.5, '#f0641a'], [0.75, '#ffc45a'], [1, '#fff6dc']]);
  const NEON = g([[0, '#0a0428'], [0.25, '#4a12a0'], [0.5, '#e02ad0'], [0.75, '#ff8ad8'], [1, '#f0feff']]);
  M.push({
    key: 'eclipse', label: 'Eclipse', order: 7, uses: ['stars', 'bg'],
    params: [
      { type: 'heading', label: 'Eclipse' },
      { id: 'eclRadius', label: 'Moon size', min: 0.1, max: 0.9, default: 0.4, step: 0.01, random: [0.28, 0.5] },
      { id: 'eclCorona', label: 'Corona', min: 0, max: 2, default: 1, step: 0.01, random: [0.7, 1.4] },
      { id: 'eclRays', label: 'Streamers', min: 0, max: 1, default: 0.65, step: 0.01, random: [0.4, 1] },
      { id: 'eclFlares', label: 'Flares', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.2, 0.9], help: 'Pink loops of fire at the edge of the moon' },
      { id: 'eclDiamond', label: 'Diamond ring', min: 0, max: 1, default: 0.6, step: 0.01, random: [0, 1], help: 'The last bead of sunlight' },
      { id: 'eclAngle', label: 'Diamond position', min: -180, max: 180, default: 52, step: 1, unit: '°', random: [-180, 180] },
      { id: 'eclGradient', label: 'Corona colors', type: 'gradient', default: CORONA, random: [CORONA, CORONA, FIRE, NEON], help: 'Outer → inner' },
    ],
    presets: [
      { name: 'Eclipse', values: {} },
      { name: 'Ring of Fire', values: { eclGradient: FIRE, eclDiamond: 0, eclFlares: 1, eclRays: 0.85, eclCorona: 1.2, stars: 0.35 } },
    ],
    glsl: /* glsl */ `
vec3 sp_eclipse(vec2 p) {
  float R = u_eclRadius, r = length(p), x = r / R, w = sp_px;
  vec2 dir = p / max(r, 1e-4);
  float t = sp_t * 0.05;
  // streamers: noise on a circle that changes slowly outwards, a few broad fans plus fine plumes
  float fan = sp_n(dir * 1.7 + vec2(3.0 + t, 1.0 - 0.6 * t) + 0.1 * x);
  vec2 bend = pg_rot(0.12 * fan * (x - 1.0)) * dir;
  float fine = 0.55 * sp_n(bend * 13.0 + 0.55 * x - t * 2.0 + 20.0) + 0.45 * sp_n(bend * 29.0 + 0.9 * x + t + 60.0) * clamp(1.6 - 60.0 * w / max(r, 0.05), 0.0, 1.0);
  float reach = 1.0 + 0.75 * u_eclRays * fan;
  float y = max(x - 1.0, 0.0) / max(reach, 0.2);
  float c = 1.15 * exp(-y * 7.0) + 0.62 * exp(-y * 2.3) + 0.14 * exp(-y * 0.75);
  c *= 1.0 + u_eclRays * (0.95 * fine * smoothstep(0.0, 0.5, y) + 0.25 * fan);
  c = max(c, 0.0) * u_eclCorona;
  float e = 1.0 - exp(-1.5 * c);
  vec3 col = pg_grad(u_eclGradient, clamp(e * 1.08, 0.0, 1.0)) * e * 1.05;
  // flares: pink tongues hugging the edge
  if (u_eclFlares > 0.0) {
    float fl = sp_n(dir * 4.5 + vec2(9.0, 2.0) + t * 1.5), hgt = 0.02 + 0.1 * smoothstep(0.2, 0.9, fl);
    float tong = exp(-pow(max(x - 1.0, 0.0) / hgt, 2.0)) * smoothstep(0.05, 0.55, fl + 0.25 * sp_n(p / R * 16.0 + t * 6.0));
    col += vec3(1.0, 0.22, 0.4) * tong * 1.3 * u_eclFlares;
  }
  vec3 sky = u_bg + sp_stars(p, w, u_stars) * (1.0 - clamp(1.4 * e, 0.0, 1.0));
  col = sky * (1.0 - 0.6 * e) + col;
  // the moon: almost black, faintly lit by the earth
  float moon = sp_cov(r - R, w);
  float maria = sp_fbm(p / R * 1.9 + 4.0, 5, w / R * 1.9);
  col = mix(col, u_bg * 0.5 + pg_grad(u_eclGradient, 0.4) * (0.035 + 0.03 * maria) * (0.4 + 0.6 * x), moon);
  if (u_eclDiamond > 0.0) {
    float a = radians(u_eclAngle);
    vec2 d = p - R * vec2(cos(a), sin(a));
    float l = length(d) / R, s = u_eclDiamond * (1.0 + 0.08 * sin(sp_t * 2.3));
    float b = exp(-l * l * 160.0) * 2.2 + 0.5 * exp(-l * 7.5) + 0.12 * exp(-l * 2.2);
    vec2 q = pg_rot(-a) * d / R;
    b += 0.75 * exp(-abs(q.y) * 55.0) * exp(-abs(q.x) * 3.2) + 0.55 * exp(-abs(q.x) * 70.0) * exp(-abs(q.y) * 4.2);
    vec2 q2 = pg_rot(0.785) * q;
    b += 0.28 * (exp(-abs(q2.y) * 90.0) * exp(-abs(q2.x) * 6.0) + exp(-abs(q2.x) * 90.0) * exp(-abs(q2.y) * 6.0));
    col += mix(pg_grad(u_eclGradient, 0.9), vec3(1.0), 0.6) * b * s;
    // the thin bright rim either side of the bead
    col += vec3(1.0, 0.97, 0.92) * exp(-pow((x - 1.0) * 70.0, 2.0)) * pow(0.5 + 0.5 * dot(dir, vec2(cos(a), sin(a))), 5.0) * s;
  }
  return col;
}
`,
  });
})();
