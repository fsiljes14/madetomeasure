/* Measurements — the three body measures the size engine uses (see sizing.js).
 * We only ask for what we cut from: back width, waist and biceps. Everything else
 * on the garment is derived from these three. Keys stay FreeSewing-compatible. */
const Measurements = (() => {
  const GROUPS = [{ key: 'engine', label: 'The three measures' }];

  // min/max = sanity range for validation (cm).
  const FIELDS = [
    { key: 'shoulderToShoulder', group: 'engine', label: 'Back width', min: 30, max: 65, help: 'Across the upper back, from the tip of one shoulder bone to the other. Arms relaxed.' },
    { key: 'waist', group: 'engine', label: 'Waist', min: 50, max: 170, help: 'Round the belly at its widest, tape level, breathing out normally.' },
    { key: 'biceps', group: 'engine', label: 'Biceps', min: 18, max: 60, help: 'Round the relaxed upper arm, at its widest.' },
  ];

  // Reference bodies used to pre-fill the three measures from height and weight.
  // Lengths scale with height, girths with sqrt(weight / height) (a common anthropometric approximation).
  const REF = {
    male: { h: 178, w: 75, m: { shoulderToShoulder: 46, waist: 84, biceps: 31 } },
    female: { h: 165, w: 60, m: { shoulderToShoulder: 40, waist: 72, biceps: 27 } },
  };

  function estimate(height, weight, build = 'male') {
    const ref = REF[build] || REF.male;
    const lengthK = height / ref.h;
    const girthK = Math.sqrt((weight / height) / (ref.w / ref.h));
    const r05 = v => Math.round(v * 2) / 2; // 0.5 cm precision
    return {
      // Back width is a breadth: it grows with height and, more weakly, with build.
      shoulderToShoulder: r05(ref.m.shoulderToShoulder * lengthK * (0.6 + 0.4 * girthK)),
      waist: r05(ref.m.waist * girthK),
      biceps: r05(ref.m.biceps * girthK),
    };
  }

  const field = key => FIELDS.find(f => f.key === key);
  const isValid = (key, v) => { const f = field(key); return f && Number.isFinite(v) && v >= f.min && v <= f.max; };
  const required = () => FIELDS;

  return { GROUPS, FIELDS, estimate, field, isValid, required };
})();
