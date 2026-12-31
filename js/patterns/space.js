/* Space — sunspots, nebulae, galaxies, black holes, planets and star charts.
 * One pattern card whose styles are registered by js/patterns/space-*.js (loaded before this file):
 *
 *   PG.spaceModes.push({
 *     key: 'nebula', label: 'Nebula', order: 2,
 *     glsl: `vec3 sp_nebula(vec2 p) { ... }`,   // p = pattern units (shorter side of the window = -1..1), Scale applied
 *     params: [ ... ],                          // extra params, ids prefixed with the key; shown only for this style
 *     uses: ['stars', 'bg'],                    // which shared params the style reads (the others are hidden)
 *     presets: [{ name, values: { ... } }],     // mode is filled in automatically
 *   });
 *
 * Every style has its own colours, so switching Style never shows one style in another one's palette.
 * Shared GLSL for styles: sp_px (size of one sample in p units), sp_t (animated time × Motion), sp_n (noise ≈ [-1, 1]),
 * sp_fbm(p, octaves, w) (fractal noise; w = sample size in p's units, octaves finer than that fade out),
 * sp_stars(p, w, amount) (star field, black where empty), sp_cov(d, w) (AA coverage of a signed distance),
 * sp_line(d, half, w) (thin line that fades instead of thickening below one sample), sp_tone(c) (soft highlight roll-off).
 * Name private helpers with a per-style prefix: all styles are compiled into one shader. */
(function () {
  'use strict';
  const modes = (PG.spaceModes || []).filter((m) => m && m.key && typeof m.glsl === 'string').sort((a, b) => (a.order || 99) - (b.order || 99));
  if (!modes.length) return;
  const uses = (what) => {
    const keys = modes.filter((m) => (m.uses || []).includes(what)).map((m) => m.key);
    return (v) => keys.includes(v.mode);
  };

  const extra = [];
  for (const m of modes) {
    for (const p of m.params || []) {
      const own = p.showIf;
      extra.push(Object.assign({}, p, { showIf: own ? (v) => v.mode === m.key && own(v) : (v) => v.mode === m.key }));
    }
  }
  const presets = [];
  for (const m of modes) for (const pr of m.presets || []) presets.push(Object.assign({ play: true }, pr, { values: Object.assign({ mode: m.key }, pr.values || {}) }));

  PG.registerPattern({
    id: 'space',
    name: 'Space',
    category: 'Space',
    description: 'Sunspots, nebulae, spiral galaxies, a light-bending black hole, planets, craters, star charts and more. Animates.',
    autoplay: true,
    params: [
      { id: 'mode', label: 'Style', type: 'select', options: modes.map((m) => [m.key, m.label]), default: modes[0].key },
      { id: 'size', label: 'Scale', min: 0.2, max: 4, default: 1, step: 0.01, scale: 'log', random: [0.75, 1.4] },
      ...extra,
      { type: 'heading', label: 'Sky' },
      { id: 'bg', label: 'Sky color', type: 'color', default: '#04050d', random: false, showIf: uses('bg') },
      { id: 'stars', label: 'Stars', min: 0, max: 1, default: 0.55, step: 0.01, random: [0.3, 0.8], showIf: uses('stars') },
      { id: 'twinkle', label: 'Twinkle', min: 0, max: 1, default: 0.5, step: 0.01, random: [0.2, 0.8], showIf: uses('stars'), help: 'Used when Animate is on' },
      { type: 'heading', label: 'Finish' },
      { id: 'motion', label: 'Motion', min: 0, max: 3, default: 1, step: 0.01, random: [0.6, 1.4], help: 'Speed of the style’s own movement. Used when Animate is on' },
      { id: 'grain', label: 'Film grain', min: 0, max: 1, default: 0.15, step: 0.01, random: [0, 0.3] },
    ],
    presets,
    glsl:
      /* glsl */ `
float sp_px = 0.001;
float sp_t = 0.0;

float sp_cov(float d, float w) { return u_tf_aa > 0.5 ? clamp(0.5 - d / max(w, 1e-7), 0.0, 1.0) : step(d, 0.0); }
float sp_line(float d, float hw, float w) {
  float ww = u_tf_aa > 0.5 ? max(hw, 0.5 * w) : hw;
  return sp_cov(abs(d) - ww, w) * hw / ww;
}
vec3 sp_tone(vec3 c) { return 1.0 - exp(-max(c, 0.0)); }

// Gradient noise without trigonometry (these styles need many octaves), roughly [-1, 1].
float sp_n(vec2 p) {
  vec2 i = floor(p), f = p - i;
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(pg_hash22(i) * 2.0 - 1.0, f);
  float b = dot(pg_hash22(i + vec2(1.0, 0.0)) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  float c = dot(pg_hash22(i + vec2(0.0, 1.0)) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  float d = dot(pg_hash22(i + vec2(1.0, 1.0)) * 2.0 - 1.0, f - vec2(1.0, 1.0));
  return 1.7 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float sp_fbm(vec2 p, int octaves, float w) {
  float s = 0.0, a = 0.5, n = 0.0;
  const mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 8; i++) {
    if (i >= octaves) break;
    float k = clamp(1.5 - 2.0 * w, 0.0, 1.0);         // finer than a sample: fade out instead of aliasing
    if (k > 0.0) s += a * k * sp_n(p);
    n += a;
    p = m * p + 17.13; a *= 0.5; w *= 2.0;
  }
  return s / n;
}

// Star colour from a 0..1 "temperature": orange → white → blue.
vec3 sp_starCol(float h) { return h < 0.5 ? mix(vec3(1.0, 0.72, 0.48), vec3(1.0, 0.97, 0.92), h * 2.0) : mix(vec3(1.0, 0.97, 0.92), vec3(0.66, 0.8, 1.0), h * 2.0 - 1.0); }

// Four layers of stars, one per grid cell: many faint ones, a few bright ones with a halo and a small cross flare.
vec3 sp_stars(vec2 p, float w, float amount) {
  vec3 s = vec3(0.0);
  float n = 5.0;
  for (int k = 0; k < 4; k++) {
    vec2 g = p * n + 13.7 * float(k);
    vec2 id = floor(g);
    vec3 h = pg_hash32(id + vec2(float(k) * 57.0, 211.0));
    if (h.z < amount) {
      vec3 h2 = pg_hash32(id + vec2(float(k) * 91.0, 503.0));
      vec2 f = g - id;
      vec2 d = (f - 0.2 - 0.6 * h.xy) / n;
      float mag = pow(h2.x, 5.0) * (k == 0 ? 1.0 : 0.55);
      float r = 0.0014 + 0.0036 * mag;
      float rr = u_tf_aa > 0.5 ? max(r, 0.75 * w) : r;
      float l = length(d);
      float b = (0.12 + 0.95 * h2.x * h2.x * h2.x) * exp(-l * l / (rr * rr)) * (r * r) / (rr * rr) * 1.6;
      b += mag * (0.45 * exp(-l / (r * 3.5)) + 0.7 * exp(-abs(d.x * d.y) / (r * r * 0.35)) * exp(-l / (r * 5.0)));
      b *= smoothstep(0.0, 0.18, min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y)));
      b *= 1.0 - 0.75 * u_twinkle * (0.5 + 0.5 * sin(u_time * (1.5 + 3.5 * h2.z) + h2.y * PG_TAU)) * step(1e-4, u_time);
      s += b * sp_starCol(h2.y);
    }
    n *= 1.85;
  }
  return s;
}
` +
      modes.map((m) => m.glsl).join('\n') +
      /* glsl */ `
vec4 pattern(vec2 p) {
  // the shorter side of the window is always -1..1, so discs and galaxies stay whole in narrow windows
  float fit = max(1.0, u_res.y / u_res.x) / u_size;
  p *= fit;
  sp_px = pg_px * fit;
  sp_t = u_time * u_motion;
  vec3 col = vec3(0.0);
${modes.map((m) => `  if (u_mode == MODE_${m.key.toUpperCase()}) col = sp_${m.key}(p);`).join('\n')}
  if (u_grain > 0.0) {
    vec2 gi = floor(pg_screen * u_res / max(u_pxScale, 1.0));
    float g = pg_hash12(gi + mod(floor(u_time * 24.0), 64.0) * vec2(389.0, 211.0)) - 0.5;
    col += g * u_grain * 0.2 * clamp(u_pxScale, 0.4, 1.0);
  }
  return vec4(clamp(col, 0.0, 1.0), 1.0);
}
`,
  });
})();
