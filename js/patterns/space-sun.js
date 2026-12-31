/* Space style: Sunspots. See space.js for the framework. */
(function () {
  const M = (PG.spaceModes = PG.spaceModes || []);
  const g = (stops) => ({ stops, mode: 'smooth' });

  // ---------------------------------------------------------------------------------------------- Sunspots
  const SOLAR = g([[0, '#080101'], [0.07, '#300602'], [0.16, '#701102'], [0.28, '#9b2c04'], [0.44, '#c5570a'], [0.6, '#e2831b'], [0.73, '#f5a82f'], [0.82, '#fabf57'], [0.92, '#fbdb9c'], [1, '#fff6d8']]);
  const FLARE = g([[0, '#080001'], [0.08, '#340302'], [0.18, '#7c0c02'], [0.32, '#bc2a02'], [0.48, '#ee5c04'], [0.62, '#ff8e12'], [0.76, '#ffbe34'], [0.89, '#ffe58a'], [1, '#fffbe6']]);
  const HALPHA = g([[0, '#050002'], [0.08, '#280207'], [0.19, '#64060d'], [0.33, '#a81210'], [0.5, '#d63414'], [0.66, '#f0602a'], [0.8, '#fd9a58'], [0.91, '#ffd0a0'], [1, '#fff2de']]);
  const ULTRA = g([[0, '#010509'], [0.08, '#031a28'], [0.18, '#063a50'], [0.32, '#0b6478'], [0.48, '#1c9498'], [0.64, '#4cc0b2'], [0.78, '#92e0c8'], [0.9, '#cdf5e0'], [1, '#f6fff8']]);
  const VIOLET = g([[0, '#04010a'], [0.08, '#19052e'], [0.18, '#3e0c6c'], [0.32, '#6e1ea6'], [0.48, '#a63ed4'], [0.64, '#d46ee6'], [0.78, '#f0a2ee'], [0.9, '#ffd4f2'], [1, '#fff6ff']]);
  M.push({
    key: 'sun', label: 'Sunspots', order: 1, uses: [],
    params: [
      { type: 'heading', label: 'Sun' },
      { id: 'sunBurst', label: 'Eruptions', min: 0, max: 2, default: 1.4, step: 0.01, random: [0.8, 1.8], help: 'How hard plasma blows out of the spot now and then' },
      { id: 'sunFlow', label: 'Flow speed', min: 0, max: 3, default: 1, step: 0.01, random: [0.6, 1.6], help: 'How fast the flames stream outwards' },
      { id: 'sunReach', label: 'Flame reach', min: 0, max: 2, default: 1, step: 0.01, random: [0.6, 1.5], help: 'How far the flames stretch before they break up into cells' },
      { id: 'sunWidth', label: 'Flame width', min: 0.6, max: 2.5, default: 1, step: 0.01, scale: 'log', random: [0.8, 1.5] },
      { id: 'sunTurb', label: 'Turbulence', min: 0, max: 2, default: 0.8, step: 0.01, random: [0.4, 1.4], help: 'How much the flames bend and tangle' },
      { id: 'sunDrops', label: 'Bright drops', min: 0, max: 1, default: 0.6, step: 0.01, random: [0.3, 1], help: 'Glowing drops in the dark core and in the eruptions' },
      { id: 'sunSize', label: 'Spot size', min: 0, max: 2, default: 1, step: 0.01, random: [0.7, 1.3], help: '0 = no spots at all' },
      { id: 'sunSpots', label: 'Smaller spots', min: 0, max: 1, default: 0, step: 0.01, random: [0, 0.8], help: 'How many smaller spots lie around the main one' },
      { id: 'sunCells', label: 'Cell size', min: 0.3, max: 3, default: 1, step: 0.01, scale: 'log', random: [0.7, 1.5], help: 'Size of the boiling cells away from the spot' },
      { id: 'sunHeat', label: 'Heat', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.35, 0.65] },
      { id: 'sunGradient', label: 'Colors', type: 'gradient', default: SOLAR, random: [SOLAR, SOLAR, FLARE, HALPHA, ULTRA, VIOLET], help: 'Coolest (spot centre) → hottest' },
    ],
    presets: [
      { name: 'Sunspots', values: {} },
      { name: 'Plasma Burst', values: { sunBurst: 2, sunFlow: 1.7, sunReach: 1.5, sunWidth: 1.2, sunDrops: 1, sunSpots: 0, sunHeat: 0.52, sunGradient: FLARE } },
      { name: 'Solar Storm', values: { size: 0.5, sunBurst: 1.6, sunSpots: 0.85, sunSize: 1.35, sunReach: 1.05, sunHeat: 0.47, sunCells: 1.35, sunGradient: HALPHA } },
      { name: 'Ultraviolet Sun', values: { sunBurst: 1.2, sunReach: 1.25, sunWidth: 1.15, sunSpots: 0.4, sunHeat: 0.47, sunGradient: ULTRA } },
    ],
    glsl: /* glsl */ `
// Gradient noise that repeats every "per" units along x, so it closes round a spot.
vec2 sp_sunG(vec2 i, float per) { i.x -= per * floor((i.x + 0.5) / per); return pg_hash22(i) * 2.0 - 1.0; }
float sp_sunN(vec2 p, float per) {
  vec2 i = floor(p), f = p - i, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 1.7 * mix(mix(dot(sp_sunG(i, per), f), dot(sp_sunG(i + vec2(1.0, 0.0), per), f - vec2(1.0, 0.0)), u.x),
                   mix(dot(sp_sunG(i + vec2(0.0, 1.0), per), f - vec2(0.0, 1.0)), dot(sp_sunG(i + 1.0, per), f - 1.0), u.x), u.y);
}
// Two channels of noise for the price of one, used to bend everything else.
vec2 sp_sunW(vec2 p, float per) {
  vec2 i = floor(p), f = p - i, g = f - 1.0, u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float x0 = i.x - per * floor((i.x + 0.5) / per), x1 = i.x + 1.0 - per * floor((i.x + 1.5) / per);
  vec3 a = pg_hash32(vec2(x0, i.y)) * 2.0 - 1.0, b = pg_hash32(vec2(x1, i.y)) * 2.0 - 1.0;
  vec3 c = pg_hash32(vec2(x0, i.y + 1.0)) * 2.0 - 1.0, d = pg_hash32(vec2(x1, i.y + 1.0)) * 2.0 - 1.0;
  return 1.7 * mix(mix(a.xy * f.x + a.yz * f.y, b.xy * g.x + b.yz * f.y, u.x), mix(c.xy * f.x + c.yz * g.y, d.xy * g.x + d.yz * g.y, u.x), u.y);
}
// Irregular cells round slowly wandering centres, closing after "per" along x. Stretched along the flow they are flames, at rest
// they are the boiling surface. x = depth inside the cell (0 on its border), y = place along y (negative towards the spot),
// z = random per cell, w = distance to its centre.
vec4 sp_sunCell(vec2 p, float per) {
  vec2 i = floor(p), f = p - i;
  vec3 s = vec3(8.0, 0.0, 0.0);
  float b = 8.0;
  for (int y = -1; y <= 1; y++)
  for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y)), id = i + o;
    id.x -= per * floor((id.x + 0.5) / per);
    vec3 h = pg_hash32(id);
    vec2 c = o + 0.5 + 0.4 * sin(PG_TAU * h.xy + sp_t * (0.25 + 0.35 * h.z)) - f;
    float d = dot(c, c);
    if (d < s.x) { b = s.x; s = vec3(d, -c.y, h.z); } else if (d < b) b = d;
  }
  return vec4(sqrt(b) - sqrt(s.x), s.yz, sqrt(s.x));
}
// Drops of plasma: teardrops in columns round the spot, each column streaming outwards at its own speed. A drop is small inside
// the core (p.y < edge) and grows into a tongue once it is out.
float sp_sunDrop(vec2 p, float per, float t, float edge) {
  float j0 = floor(p.x), r = 0.0;
  for (int x = -1; x <= 1; x++) {
    float j = j0 + float(x), jm = j - per * floor((j + 0.5) / per);
    vec3 h = pg_hash32(vec2(jm, 2.0));
    float v = p.y - 9.0 * h.x - t * (0.7 + 0.6 * h.y), i0 = floor(v);
    for (int y = -1; y <= 0; y++) {
      float i = i0 + float(y);
      vec3 k = pg_hash32(vec2(jm + 262.0, i)), k2 = pg_hash32(vec2(jm + 262.0, i + 0.5));
      float s = v - i - 0.35 * k.y, out0 = smoothstep(-0.7, 0.9, p.y - s - edge);
      s /= (0.6 + 1.0 * k.x * k.x) * (0.6 + 0.4 * out0);                 // 0 = head, 1 = end of the tail
      if (s <= 0.0 || s >= 1.0) continue;
      float hw = (0.8 + 0.9 * k.z * k.z) * (0.75 + 0.25 * out0) * 0.4 * sqrt(min(3.0 * s, 1.0)) * pow(1.0 - s, 0.9);
      float d = (p.x - j - 0.25 - 0.5 * k2.x - 0.35 * (k2.y - 0.5) * sin(s * 4.0 + 6.0 * k2.z)) / max(hw, 1e-3);
      r = max(r, 1.9 * exp(-2.2 * d * d) * smoothstep(0.0, 0.3, s) * (1.0 - s) * (0.35 + 0.65 * k2.z));
    }
  }
  return r;
}
float sp_sunArg(vec2 a, vec2 b) { return atan(a.x * b.y - a.y * b.x, dot(a, b) + 1e-9); }

vec3 sp_sun(vec2 q) {
  float w = sp_px, heat = 0.7 * (u_sunHeat - 0.5);
  // slow bends of the whole surface
  vec2 m = sp_t * vec2(0.011, -0.008);
  vec2 wob = sp_sunW(q * 1.7 + 3.1 + m, 4096.0), wob2 = sp_sunW(q * 5.1 + 13.1 - m, 4096.0), rag = sp_sunW(q * 15.0 + 0.5 * wob2, 4096.0);

  // ---- nearest spot, measured in its own radii. The main one is always tested, the small ones only near by
  const float G = 1.6;
  float best = 1e3, next = 1e3, R = 1.0, Rn = 1.0, H = 0.0;
  vec2 D = vec2(1.0, 0.0), gi = floor(q / G + 0.5);
  bool hero = true;
  for (int k = 0; k < 10; k++) {
    vec2 id = k == 9 ? vec2(0.0) : gi + vec2(float(k % 3), float(k / 3)) - 1.0;
    bool mid0 = dot(id, id) < 0.5;
    if (mid0 && k < 9) continue;
    vec3 h = pg_hash32(id + vec2(5.0, mid0 ? 41.0 : 1934.0));                       // salts picked for a good default seed
    if (!mid0 && h.z > u_sunSpots) continue;
    float r = max(u_sunSize, 1e-3) * (mid0 ? 0.6 : 0.03 + 0.27 * (1.0 - h.z / max(u_sunSpots, 1e-3)));
    vec2 c = mid0 ? vec2(0.0, -0.05) : (id + 0.6 * (h.xy - 0.5)) * G;
    if (!mid0) {
      // no small spots under the flames of the main one: they move out of the way, or are left out when that is too far
      float out0 = u_sunSize * (0.9 + 0.55 * u_sunReach) / length(c);
      if (out0 > 1.45) continue;
      c *= max(1.0, out0);
    }
    float l = length(q - c) / r * (mid0 ? 1.0 : 1.0 + 0.4 * wob2.x);
    if (l < best) { next = best; Rn = R; best = l; R = r; H = h.x; D = q - c; hero = mid0; } else if (l < next) { next = l; Rn = r; }
  }
  float gap = (next - best) * Rn / (R + Rn);      // room left before the next spot

  // ---- flow lines: the field of four poles hidden in the core, different for every spot. psi runs round the spot, rho outwards (1 = edge of the core)
  float hs = floor(H * 733.0);
  vec3 h1 = pg_hash32(vec2(hs, 79.0)), h2 = pg_hash32(vec2(hs, 23.0)), h3 = pg_hash32(vec2(hs, 13.0));
  vec2 z = pg_rot(PG_TAU * h1.z) * (D / R + min(1.0, 0.63 / R) * u_sunTurb / (1.0 + 0.6 * u_sunTurb) * (0.3 * wob + 0.045 * wob2));
  vec2 p0 = vec2(0.0, -0.12), p1 = vec2(-0.35 - 0.2 * h1.x, 0.35 * h1.y), p2 = vec2(0.35 + 0.2 * h2.x, 0.35 * h2.y), p3 = vec2(0.7 * h2.z - 0.35, -0.3 - 0.2 * h3.x);
  vec4 wt = vec4(0.35, 0.6 + 0.8 * h3.y, 0.6 + 0.8 * h3.z, 0.7);
  wt /= dot(wt, vec4(1.0));
  vec2 a0 = z - p0, a1 = z - p1, a2 = z - p2, a3 = z - p3;
  float psi = atan(a0.y, a0.x) + dot(vec3(sp_sunArg(a0, a1), sp_sunArg(a0, a2), sp_sunArg(a0, a3)), wt.yzw);
  float rho = exp(0.5 * dot(log(vec4(dot(a0, a0), dot(a1, a1), dot(a2, a2), dot(a3, a3)) + 1e-9), wt));
  // the angle jumps along the lines that join the poles and curls round them: nothing that follows the flow may show there
  float cut = smoothstep(0.1, 0.4, min(pg_sdSegment(z, p0, p1), min(pg_sdSegment(z, p0, p2), pg_sdSegment(z, p0, p3))));

  // ---- eruptions: three at a time, each in its own sector. A bright front races off, slows down and fades
  vec3 ph = sp_t / 5.0 + vec3(0.32, 0.65, 0.98) + 5.0 * H, ep = floor(ph), f = ph - ep;
  vec3 e1 = pg_hash32(vec2(ep.x, hs + 11.0)), e2 = pg_hash32(vec2(ep.y, hs + 12.0)), e3 = pg_hash32(vec2(ep.z, hs + 13.0));
  vec3 ez = vec3(e1.z, e2.z, e3.z);
  vec3 sect = exp((cos(psi - PG_TAU * vec3(e1.x, e2.x, e3.x)) - 1.0) / mix(vec3(0.06), vec3(0.3), vec3(e1.y, e2.y, e3.y)));
  vec3 env = 1.7 * u_sunBurst * sect * smoothstep(0.0, 0.1, f) * pow(1.0 - f, vec3(1.3)) * (0.6 + 0.4 * ez);
  vec3 front = 0.7 + (1.5 + 1.3 * ez) * (1.0 - exp(-3.2 * f)) * (0.6 + 0.4 * sect);

  // ---- flames in columns round the spot, drawn out along the flow and streaming outwards; an eruption shoves them on
  float per = 8.0 * max(floor(11.0 * pow(R / 0.6, 0.65) / u_sunWidth + 0.5), 2.0), sc = per / 88.0;
  float u = psi / PG_TAU * per, uw = w * per / (PG_TAU * R * max(rho, 0.2));
  float v = sc * (0.8 * log(rho + 0.05) + 1.1 * rho), ve = 1.14 * sc;
  // (the shove dies away slower than the flow runs, so that the flames do not slide back)
  float rate = 0.36 * u_sunFlow / u_sunWidth, t = sp_t * rate + min(0.55, 1.5 * rate / max(u_sunBurst, 1e-3)) * max(env.x, max(env.y, env.z));
  // sheaves: groups of columns bunch up and lean to one side; some of them are dark all the way out
  vec2 b = sp_sunW(vec2(u * 0.125, v * 0.16 - 0.045 * t), per * 0.125);
  float ua = u + u_sunTurb * (1.2 * b.x + 0.9 * b.y * (v - ve)), ub = u + u_sunTurb * (1.2 * b.x - 0.7 * b.y * (v - ve));
  float big = sp_sunN(vec2(ua * 0.25, v * 0.4 - 0.13 * t + 5.0), per * 0.25);
  float dark = smoothstep(0.0, 0.6, big);
  float n2 = sp_sunN(vec2(ub * 1.5, v * 0.9 - 0.75 * t + 20.0), per * 1.5);
  float n3 = sp_sunN(vec2(ub * 2.5 + 0.2 * n2, v * 1.7 - 1.3 * t + 0.4 * n2), per * 2.5) * clamp(1.5 - 5.0 * uw, 0.0, 1.0);
  // behind the ragged front: E = the whole fan of an eruption, shell = its bright leading edge, thrown = the room for sparks ahead of it
  vec3 x = rho - front - 0.35 * n2 - 0.25 * n3 - 0.12 * sin(23.0 * psi + 5.0 * wob2.y);
  float E = dot(env, smoothstep(0.1, -0.12, x) * exp(0.8 * min(x, 0.0))), shell = dot(env, smoothstep(0.08, -0.06, x) * exp(4.5 * min(x, 0.0)));
  float thrown = dot(env, smoothstep(-0.3, 0.05, x) * exp(-1.5 * max(x, 0.0)));
  E /= 1.0 + 0.45 * E; shell /= 1.0 + 0.4 * shell;

  // flames give way to cells at an uneven distance, and always do half way to the next spot. Spots of a few pixels fade away
  float on = smoothstep(0.0, 0.05, u_sunSize) * smoothstep(1.5, 5.0, R / w) * smoothstep(0.0, 0.25, gap);
  float B = on * smoothstep(0.0, 0.3, gap * max(0.9 + 1.5 * n2 + 0.8 * n3, 0.2));
  vec4 lf = sp_sunCell(vec2(ua + 0.3 * n2 + 0.1 * n3, v * 0.9 - 0.7 * t), per);
  B = max(1.0 - B, smoothstep(1.2, 3.1, rho / (0.4 + 0.6 * u_sunReach) + 0.7 * (hero ? wob.x : wob2.x) + 0.6 * n2 + 0.35 * n3 + 1.1 * (lf.z - 0.5) * smoothstep(0.0, 0.5, lf.x) - 1.3 * E));
  float Tf = 0.5, Tc = 0.5, dr = 0.0, far = smoothstep(1.1, 2.6, rho) * (1.0 - min(E, 1.0));
  if (B < 1.0) {
    float n4 = sp_sunN(vec2(ua * 5.0 + 0.6 * n3, v * 2.8 - 1.9 * t + 0.5 * n3), per * 5.0) * clamp(1.5 - 10.0 * uw, 0.0, 1.0);
    float n5 = sp_sunN(vec2(ub * 9.0 + 1.2 * n4, v * 4.6 - 2.5 * t + 0.7 * n4 + 31.0), per * 9.0) * clamp(1.5 - 18.0 * uw, 0.0, 1.0);
    float kn = sp_sunN(vec2(ub + 0.2 * n3 + 7.0, v * 2.4 - 1.8 * t), per);
    float hot = exp(-1.8 * max(rho - 1.0, 0.0));
    float body = smoothstep(0.0, 0.6, lf.x + 0.14 * n3 + 0.08 * n4), hd = clamp(0.5 - lf.y, 0.0, 1.0);
    if (hot > 0.05 || E > 0.1) dr = sp_sunDrop(vec2(ua * 0.75 + 0.14 * n3 + 0.12 * n4, v * 2.8 + 0.12 * n3), per * 0.75, 3.3 * t, 2.8 * ve) * (1.1 + 0.6 * n4 + 0.4 * n5) * smoothstep(0.0, 0.3, R);
    // thin dark creases where a noise crosses zero, broken up by another one
    float s2 = (1.0 - smoothstep(0.02, 0.2, abs(n2 + 0.15 * n4))) * smoothstep(-0.25, 0.4, n3 - 0.3 * big);
    float s3 = (1.0 - smoothstep(0.0, 0.13 + 3.0 * uw, abs(n3 + 0.2 * n4 + 0.1 * n5))) * smoothstep(-0.2, 0.3, n2) * clamp(1.5 - 5.0 * uw, 0.0, 1.0);
    Tf = 0.08 + 0.14 * far + body * (0.44 + 0.4 * lf.z) * (0.72 + (0.5 - 0.25 * far) * hd) + 0.22 * n2 + 0.18 * n3 + 0.3 * kn + 0.2 * n4 + 0.13 * n5
       - (0.45 - 0.3 * far) * dark - (0.28 - 0.1 * far) * s2 - 0.24 * s3 + 0.05 * hot + 0.7 * u_sunDrops * hot * dr;
    Tf += E * (0.3 + 1.1 * max(Tf - 0.3, -0.3)) + shell * (0.5 + 0.7 * n3);                // an eruption brightens the flames and deepens the gaps
    float cr = min(E, 1.0) * (0.2 * s3 + 0.12 * s2 - 0.1 * n4 - 0.08 * n5);
    Tf = 0.11 - cr + (0.8 + 0.1 * min(E + shell, 1.0)) / (1.0 + exp(-5.2 * (Tf + heat - 0.42)));
  }

  // ---- cells: pale and lumpy, with ragged lanes that come and go and bright knots in some of them
  if (B > 0.0) {
    float cs = 0.24 * u_sunCells;
    float pull = hero ? 0.4 * R * smoothstep(0.0, 1.2, next - best) * (1.0 - smoothstep(0.6, 2.8, rho)) : 0.0;
    vec2 cq = (q + pull * D / max(length(D), 1e-4)) / cs;
    vec4 c = sp_sunCell(cq + 0.45 * wob + 0.16 * wob2 + 0.06 * rag, 4096.0);
    float n = sp_fbm(cq * 1.9 + 0.5 * wob2 + 7.0, 4, w * 1.9 / cs), nn = sp_n(cq * 1.1 + 0.3 * wob2 + 31.0);
    float d = c.x + 0.1 * n, lane = smoothstep(-0.5, 0.4, nn);
    Tc = 0.58 + 0.34 * smoothstep(0.0, 0.6, d) + 0.75 * n + 0.14 * (c.z - 0.5) - 0.16 * c.w * c.w
       - 0.16 * lane * (1.0 - smoothstep(0.0, 0.25, d)) - (0.08 + 0.2 * lane) * (1.0 - smoothstep(0.01, 0.05 + 0.07 * lane, d + 0.06 * rag.y))
       + 0.4 * smoothstep(0.4, 0.8, rag.x) * (1.0 - smoothstep(0.05, 0.2, c.x));
    Tc = Tc > 0.8 ? 0.8 + 0.14 * (1.0 - exp((0.8 - Tc) / 0.14)) : max(Tc, 0.17 + 0.3 * Tc);
    Tc = mix(0.72, Tc, clamp(1.5 - 2.2 * w / cs, 0.0, 1.0));
  }
  Tf = mix(Tf, 0.32 + 0.62 * Tf, smoothstep(0.0, 0.7, B) * (1.0 - min(E, 1.0)));
  float T = mix(Tf, Tc, smoothstep(-0.3, 0.3, 1.6 * B - 0.8 + 0.6 * (Tc - Tf) * (1.0 - abs(2.0 * B - 1.0))));

  T += on * shell * (0.25 - 0.1 * T) * B;
  if (thrown > 0.02) {
    // sparks: a bright head flying outwards, a tail behind it and a dark rim, one per cell of a coarse grid
    float K = per * 0.5;
    vec2 k = vec2(ua * 0.5, v * 2.0 - 1.4 * sp_t), ki = floor(k);
    vec3 h = pg_hash32(vec2(ki.x - K * floor((ki.x + 0.5) / K) + 900.0, ki.y));
    vec2 rim = smoothstep(vec2(0.0), vec2(0.18, 0.1), 0.5 - abs(k - ki - 0.5));           // 0 on the border of the grid cell
    k -= ki + vec2(0.25 + 0.5 * h.x, 0.6 + 0.3 * h.y);
    float r = 0.08 + 0.08 * h.z * h.z, l = max(-k.y, 0.0) / (0.12 + 0.3 * h.z);
    float d = length(vec2(k.x * (1.0 + l), max(k.y, 0.0))) / r;
    float a = rim.x * rim.y * on * min(thrown, 1.0) * u_sunDrops * smoothstep(1.0, 0.4, l) * clamp(1.5 - 6.0 * uw, 0.0, 1.0);
    T = mix(T * (1.0 - 0.45 * min(1.5 * a, 1.0) * exp(-0.35 * d * d)), 1.0, min(2.0 * a, 1.0) * exp(-1.6 * d * d));
  }

  // ---- the dark core: near-black pools, dim red mottling, and a broken bright bridge that pushes in from one side
  float zw = w / R, by = z.y + 0.12 * wob2.y, bx = z.x - 0.04 + 0.1 * wob2.x, bw = 0.09 + 0.28 * smoothstep(0.0, 1.0, by);
  float br = exp(-bx * bx / (bw * bw));
  float er = rho + 0.14 * wob2.x + 0.15 * wob.y + 0.05 * rag.x + 0.65 * br * smoothstep(0.1, 0.7, by) - 0.25 * dark + 0.35 * br * (wob2.x + 0.6 * rag.y);
  float core = on * (1.0 - smoothstep(0.66, 1.42, er));
  if (core > 0.0) {
    // the mottling fans out from the root of the bridge
    vec2 fz = z - vec2(0.0, 1.5), fm = vec2(atan(fz.x, -fz.y) * 22.0, length(fz) * 9.0) + 0.12 * rag;
    float in0 = smoothstep(0.1, 0.65, core);       // it would run across the flames in the dark gaps of the rim
    float m1 = in0 * sp_n(fm * 0.85 + 3.0) * clamp(1.5 - 30.0 * zw, 0.0, 1.0), m2 = in0 * sp_n(fm * 1.9 - 5.0) * clamp(1.5 - 72.0 * zw, 0.0, 1.0);
    float pool = smoothstep(-0.3, 0.4, wob2.y + 0.4 * m1 - 0.5 * exp(-9.0 * bx * bx));
    float Tu = 0.035 + 0.06 * br + 0.16 * smoothstep(-0.4, 1.0, 0.6 * m1 + m2 + 0.5 * wob2.x) * (1.0 - 0.8 * pool) + 0.08 * smoothstep(0.45, 1.05, er) + 0.12 * heat;
    Tu += 0.8 * u_sunDrops * smoothstep(0.65, 1.2, m2 + 0.6 * m1 - 0.4 * pool + 0.2 * exp(-14.0 * bx * bx) + 0.5 * wob2.x);
    if (abs(bx) < 2.2 * bw && by > -0.6) {
      float dens = br * smoothstep(-0.6, 0.25, by) * clamp(1.5 - 60.0 * zw, 0.0, 1.0);      // too few pixels for beads on tiny spots
      float bd = sp_sunDrop(vec2(bx * 9.5 / (0.5 + 0.5 * abs(by)) + 0.1 * m1 + 40.0, by * 5.5), 4096.0, 0.8 * t, 1.0);
      Tu = max(Tu, min(1.7 * dens, 1.0) * 0.98 * (1.0 - exp(-2.2 * bd * max(1.0 + 0.9 * m2, 0.0))));
    }
    float drops = cut * dr * sqrt(1.6 * u_sunDrops) * smoothstep(0.55, 0.95, er);
    T = mix(Tu, T, smoothstep(1.3 * core - 0.35, 1.3 * core, T) * (1.0 - smoothstep(0.0, 0.35, core) * (1.0 - cut)));
    T = max(T, 0.96 * (1.0 - exp(-1.5 * max(drops, 0.0))) * smoothstep(0.0, 0.3, core));
  }
  return pg_grad(u_sunGradient, T) + 0.1 * on * (0.5 * E + shell) * pg_grad(u_sunGradient, 0.6);
}
`,
  });
})();
