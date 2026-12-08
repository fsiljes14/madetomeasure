/* Measurements — the body inputs required by the FreeSewing "Bibi" block
 * (incl. those inherited from its Brian base), plus Bibi's optional ones.
 * Keys match FreeSewing names so the profile can be sent to their API as-is. */
const Measurements = (() => {
  const GROUPS = [
    { key: 'torso', label: 'Torso' },
    { key: 'arms', label: 'Shoulders & arms' },
    { key: 'lengths', label: 'Lengths' },
    { key: 'optional', label: 'Optional · refine the pattern' },
  ];

  // unit: 'cm' (default) or '°'. min/max = sanity range for validation.
  const FIELDS = [
    { key: 'chest', group: 'torso', label: 'Chest', min: 60, max: 170, help: 'Around the fullest part of the chest, just under the armpits, tape level.' },
    { key: 'waist', group: 'torso', label: 'Waist', min: 50, max: 170, help: 'At the narrowest part of the torso, usually just above the navel.' },
    { key: 'hips', group: 'torso', label: 'Hips', min: 60, max: 180, help: 'At the top of the hip bones, where mid-rise trousers sit.' },
    { key: 'seat', group: 'torso', label: 'Seat', min: 60, max: 180, help: 'Around the fullest part of the seat.' },
    { key: 'seatBack', group: 'torso', label: 'Seat (back)', min: 30, max: 100, help: 'Only the back half of the seat circumference, side seam to side seam.' },
    { key: 'neck', group: 'torso', label: 'Neck', min: 26, max: 56, help: 'Around the base of the neck, at Adam’s apple height.' },

    { key: 'shoulderToShoulder', group: 'arms', label: 'Shoulder to shoulder', min: 30, max: 65, help: 'Across the back, from the tip of one shoulder bone to the other.' },
    { key: 'shoulderSlope', group: 'arms', label: 'Shoulder slope', unit: '°', min: 5, max: 30, help: 'Angle from the base of the neck to the shoulder tip. 13° is typical.' },
    { key: 'biceps', group: 'arms', label: 'Biceps', min: 18, max: 60, help: 'Around the widest part of the upper arm, relaxed.' },
    { key: 'wrist', group: 'arms', label: 'Wrist', min: 12, max: 25, help: 'Around the wrist, over the bone.' },
    { key: 'shoulderToWrist', group: 'arms', label: 'Arm length', min: 40, max: 80, help: 'From the shoulder tip to the wrist bone, arm relaxed.' },

    { key: 'hpsToWaistBack', group: 'lengths', label: 'Back waist length', min: 30, max: 60, help: 'From the highest point of the shoulder, next to the neck, down the back to the waist.' },
    { key: 'hpsToWaistFront', group: 'lengths', label: 'Front waist length', min: 30, max: 65, help: 'From the same point by the neck, down the front over the chest, to the waist.' },
    { key: 'hpsToBust', group: 'lengths', label: 'Neck to chest', min: 15, max: 40, help: 'From the high shoulder point to the fullest point of the chest.' },
    { key: 'waistToArmpit', group: 'lengths', label: 'Waist to armpit', min: 12, max: 35, help: 'Along the side, from the waist up to the armpit.' },
    { key: 'waistToHips', group: 'lengths', label: 'Waist to hips', min: 4, max: 25, help: 'Along the side, from the waist down to the hip line.' },
    { key: 'waistToSeat', group: 'lengths', label: 'Waist to seat', min: 10, max: 35, help: 'Along the side, from the waist down to the seat line.' },

    { key: 'highBust', group: 'optional', optional: true, label: 'High chest', min: 60, max: 160, help: 'Above the chest, under the armpits and across the upper back.' },
    { key: 'bustSpan', group: 'optional', optional: true, label: 'Chest span', min: 10, max: 30, help: 'Horizontal distance between the two fullest points of the chest.' },
    { key: 'waistToUnderbust', group: 'optional', optional: true, label: 'Waist to underbust', min: 3, max: 20, help: 'At the front, from the waist up to the crease under the chest.' },
    { key: 'waistToKnee', group: 'optional', optional: true, label: 'Waist to knee', min: 40, max: 75, help: 'Along the side, from the waist down to the knee.' },
    { key: 'waistToFloor', group: 'optional', optional: true, label: 'Waist to floor', min: 80, max: 130, help: 'Along the side, from the waist to the floor, barefoot.' },
  ];

  // Reference bodies used to scale estimates. Lengths scale with height,
  // girths with sqrt(weight / height) (a common anthropometric approximation).
  const REF = {
    male: { h: 178, w: 75, m: { chest: 98, waist: 84, hips: 94, seat: 98, seatBack: 50, neck: 39, shoulderToShoulder: 46, shoulderSlope: 13, biceps: 31, wrist: 17, shoulderToWrist: 60, hpsToWaistBack: 46, hpsToWaistFront: 45, hpsToBust: 26, waistToArmpit: 22, waistToHips: 11, waistToSeat: 20, highBust: 96, bustSpan: 19, waistToUnderbust: 11, waistToKnee: 58, waistToFloor: 108 } },
    female: { h: 165, w: 60, m: { chest: 90, waist: 72, hips: 90, seat: 98, seatBack: 51, neck: 34, shoulderToShoulder: 40, shoulderSlope: 13, biceps: 27, wrist: 15, shoulderToWrist: 55, hpsToWaistBack: 41, hpsToWaistFront: 43, hpsToBust: 26, waistToArmpit: 20, waistToHips: 10, waistToSeat: 20, highBust: 85, bustSpan: 18, waistToUnderbust: 9, waistToKnee: 55, waistToFloor: 102 } },
  };
  const GIRTHS = new Set(['chest', 'waist', 'hips', 'seat', 'seatBack', 'neck', 'biceps', 'wrist', 'highBust']);

  function estimate(height, weight, build = 'male') {
    const ref = REF[build] || REF.male;
    const lengthK = height / ref.h;
    const girthK = Math.sqrt((weight / height) / (ref.w / ref.h));
    const m = {};
    for (const [key, v] of Object.entries(ref.m)) {
      if (key === 'shoulderSlope') m[key] = v;
      else if (key === 'shoulderToShoulder') m[key] = v * lengthK * (0.6 + 0.4 * girthK);
      else m[key] = v * (GIRTHS.has(key) ? girthK : lengthK);
      m[key] = Math.round(m[key] * 2) / 2; // 0.5 cm precision
    }
    return m;
  }

  const field = key => FIELDS.find(f => f.key === key);
  const isValid = (key, v) => { const f = field(key); return f && Number.isFinite(v) && v >= f.min && v <= f.max; };
  const required = () => FIELDS.filter(f => !f.optional);

  return { GROUPS, FIELDS, estimate, field, isValid, required };
})();
