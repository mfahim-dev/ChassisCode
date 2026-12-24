export const STROKES = [
  {
    id: 'intake',
    name: 'Intake',
    range: '0°–180°',
    summary: 'Intake valve opens as the piston descends from TDC to BDC, drawing air-fuel mixture into the cylinder.',
  },
  {
    id: 'compression',
    name: 'Compression',
    range: '180°–360°',
    summary: 'Both valves seal shut as the piston rises from BDC to TDC, compressing the trapped charge.',
  },
  {
    id: 'power',
    name: 'Power',
    range: '360°–540°',
    summary: 'Ignition near TDC drives rapid expansion, pushing the piston downward to turn the crankshaft.',
  },
  {
    id: 'exhaust',
    name: 'Exhaust',
    range: '540°–720°',
    summary: 'Exhaust valve opens as the piston rises from BDC to TDC, expelling spent combustion gases.',
  },
];

// Inline-4 default export preserved for backwards compatibility
export const INLINE4_CYLINDERS = [
  { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1, bank: 0, bankAngleDeg: 0, throwIndex: 0, crankPinDeg: 0 },
  { number: 2, phaseOffsetDeg: 180, firingOrderPosition: 4, bank: 0, bankAngleDeg: 0, throwIndex: 1, crankPinDeg: 180 },
  { number: 3, phaseOffsetDeg: 540, firingOrderPosition: 2, bank: 0, bankAngleDeg: 0, throwIndex: 2, crankPinDeg: 180 },
  { number: 4, phaseOffsetDeg: 360, firingOrderPosition: 3, bank: 0, bankAngleDeg: 0, throwIndex: 3, crankPinDeg: 0 },
];

/**
 * Mechanically accurate multi-cylinder engine configurations (1, 2, 3, 4, 6, 8).
 * - Inline engines have bankAngleDeg = 0 and 1 cylinder per crank throw.
 * - The 90° Cross-Plane V8 has two 4-cylinder banks at ±45° sharing 4 crank throws (0°, 90°, 270°, 180°).
 */
export const ENGINE_CONFIGS = {
  1: {
    count: 1,
    layout: 'inline',
    label: 'Single-Cylinder (I1)',
    firingOrder: '1',
    firingIntervalDeg: 720,
    crankThrowsDeg: [0],
    cylinders: [
      { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1, bank: 0, bankAngleDeg: 0, throwIndex: 0, crankPinDeg: 0 },
    ],
  },
  2: {
    count: 2,
    layout: 'inline',
    label: 'Parallel Twin (I2 · 180°)',
    firingOrder: '1–2',
    firingIntervalDeg: 180,
    crankThrowsDeg: [0, 180],
    cylinders: [
      { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1, bank: 0, bankAngleDeg: 0, throwIndex: 0, crankPinDeg: 0 },
      { number: 2, phaseOffsetDeg: 540, firingOrderPosition: 2, bank: 0, bankAngleDeg: 0, throwIndex: 1, crankPinDeg: 180 },
    ],
  },
  3: {
    count: 3,
    layout: 'inline',
    label: 'Inline-3 (I3 · 120°)',
    firingOrder: '1–2–3',
    firingIntervalDeg: 240,
    crankThrowsDeg: [0, 240, 120],
    cylinders: [
      { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1, bank: 0, bankAngleDeg: 0, throwIndex: 0, crankPinDeg: 0 },
      { number: 2, phaseOffsetDeg: 480, firingOrderPosition: 2, bank: 0, bankAngleDeg: 0, throwIndex: 1, crankPinDeg: 240 },
      { number: 3, phaseOffsetDeg: 240, firingOrderPosition: 3, bank: 0, bankAngleDeg: 0, throwIndex: 2, crankPinDeg: 120 },
    ],
  },
  4: {
    count: 4,
    layout: 'inline',
    label: 'Inline-4 (I4 · 180°)',
    firingOrder: '1–3–4–2',
    firingIntervalDeg: 180,
    crankThrowsDeg: [0, 180, 180, 0],
    cylinders: INLINE4_CYLINDERS,
  },
  6: {
    count: 6,
    layout: 'inline',
    label: 'Inline-6 (I6 · 120°)',
    firingOrder: '1–5–3–6–2–4',
    firingIntervalDeg: 120,
    crankThrowsDeg: [0, 240, 120, 120, 240, 0],
    cylinders: [
      { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1, bank: 0, bankAngleDeg: 0, throwIndex: 0, crankPinDeg: 0 },
      { number: 2, phaseOffsetDeg: 240, firingOrderPosition: 5, bank: 0, bankAngleDeg: 0, throwIndex: 1, crankPinDeg: 240 },
      { number: 3, phaseOffsetDeg: 480, firingOrderPosition: 3, bank: 0, bankAngleDeg: 0, throwIndex: 2, crankPinDeg: 120 },
      { number: 4, phaseOffsetDeg: 120, firingOrderPosition: 6, bank: 0, bankAngleDeg: 0, throwIndex: 3, crankPinDeg: 120 },
      { number: 5, phaseOffsetDeg: 600, firingOrderPosition: 2, bank: 0, bankAngleDeg: 0, throwIndex: 4, crankPinDeg: 240 },
      { number: 6, phaseOffsetDeg: 360, firingOrderPosition: 4, bank: 0, bankAngleDeg: 0, throwIndex: 5, crankPinDeg: 0 },
    ],
  },
  8: {
    count: 8,
    layout: 'v8',
    label: '90° Cross-Plane V8',
    firingOrder: '1–8–4–3–6–5–7–2',
    firingIntervalDeg: 90,
    crankThrowsDeg: [0, 90, 270, 180],
    cylinders: [
      // Left bank (-45°): odd cylinders 1, 3, 5, 7 (front to back)
      { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1, bank: -1, bankAngleDeg: -45, throwIndex: 0, crankPinDeg: 0 },
      { number: 3, phaseOffsetDeg: 450, firingOrderPosition: 4, bank: -1, bankAngleDeg: -45, throwIndex: 1, crankPinDeg: 90 },
      { number: 5, phaseOffsetDeg: 270, firingOrderPosition: 6, bank: -1, bankAngleDeg: -45, throwIndex: 2, crankPinDeg: 270 },
      { number: 7, phaseOffsetDeg: 180, firingOrderPosition: 7, bank: -1, bankAngleDeg: -45, throwIndex: 3, crankPinDeg: 180 },
      // Right bank (+45°): even cylinders 2, 4, 6, 8 (front to back)
      { number: 2, phaseOffsetDeg: 90, firingOrderPosition: 8, bank: 1, bankAngleDeg: 45, throwIndex: 0, crankPinDeg: 0 },
      { number: 4, phaseOffsetDeg: 540, firingOrderPosition: 3, bank: 1, bankAngleDeg: 45, throwIndex: 1, crankPinDeg: 90 },
      { number: 6, phaseOffsetDeg: 360, firingOrderPosition: 5, bank: 1, bankAngleDeg: 45, throwIndex: 2, crankPinDeg: 270 },
      { number: 8, phaseOffsetDeg: 630, firingOrderPosition: 2, bank: 1, bankAngleDeg: 45, throwIndex: 3, crankPinDeg: 180 },
    ],
  },
};

export function getEngineConfig(cylindersCount = 4) {
  return ENGINE_CONFIGS[cylindersCount] || ENGINE_CONFIGS[4];
}

export function normalizeCycleAngle(angleDeg) {
  const mod = angleDeg % 720;
  return mod < 0 ? mod + 720 : mod;
}

export function getStrokeIndex(cycleAngleDeg) {
  const normalized = normalizeCycleAngle(cycleAngleDeg);
  return Math.floor(normalized / 180) % 4;
}

export function getCylinderKinematics(cycleAngleDeg, strokeMm) {
  const angle = normalizeCycleAngle(cycleAngleDeg);
  const rad = (angle * Math.PI) / 180;
  const crankRadius = strokeMm / 2;
  const rodLength = strokeMm * 1.75;

  // Exact crank-slider piston pin height from crank center (TDC = crankRadius + rodLength)
  const sinTheta = Math.sin(rad);
  const cosTheta = Math.cos(rad);
  const crankPinX = crankRadius * sinTheta;
  const crankPinY = crankRadius * cosTheta;
  const pistonPinY = crankPinY + Math.sqrt(Math.max(0, rodLength * rodLength - crankPinX * crankPinX));

  const tdcY = crankRadius + rodLength;
  const bdcY = rodLength - crankRadius;
  // Normalized 0 = TDC (top), 1 = BDC (bottom)
  const travelFraction = strokeMm > 0 ? (tdcY - pistonPinY) / strokeMm : 0;

  // Smooth raised-cosine valve lift profiles (0..1)
  const intakeValveLift = angle > 0 && angle < 180 ? Math.sin((angle / 180) * Math.PI) ** 2 : 0;
  const exhaustValveLift = angle > 540 && angle < 720 ? Math.sin(((angle - 540) / 180) * Math.PI) ** 2 : 0;

  // Ignition spark window near TDC between Compression and Power
  const sparkActive = angle >= 352 && angle <= 378;
  // Combustion intensity peaks sharply right after ignition and expands down the stroke
  const powerIntensity =
    angle >= 360 && angle < 540
      ? Math.pow(Math.sin(((angle - 360) / 180) * Math.PI), 0.72)
      : 0;

  const strokeIndex = getStrokeIndex(angle);

  return {
    cycleAngleDeg: angle,
    crankAngleDeg: angle % 360,
    camAngleDeg: angle / 2,
    strokeIndex,
    stroke: STROKES[strokeIndex],
    crankRadius,
    rodLength,
    crankPinX,
    crankPinY,
    pistonPinY,
    tdcY,
    bdcY,
    travelFraction,
    intakeValveLift,
    exhaustValveLift,
    sparkActive,
    powerIntensity,
  };
}

export function computeDisplacement(boreMm, strokeMm, cylinders = 4) {
  const perCylinderCc = ((Math.PI / 4) * boreMm * boreMm * strokeMm) / 1000;
  const totalCc = perCylinderCc * cylinders;
  const boreStrokeRatio = boreMm / strokeMm;

  let architecture = 'Square';
  if (boreStrokeRatio > 1.03) architecture = 'Oversquare (Short-Stroke)';
  else if (boreStrokeRatio < 0.97) architecture = 'Undersquare (Long-Stroke)';

  return {
    perCylinderCc: Number(perCylinderCc.toFixed(1)),
    totalCc: Math.round(totalCc),
    totalLiters: Number((totalCc / 1000).toFixed(2)),
    boreStrokeRatio: Number(boreStrokeRatio.toFixed(2)),
    architecture,
  };
}

export function getInline4State(masterAngleDeg, strokeMm) {
  return INLINE4_CYLINDERS.map((cyl) => ({
    ...cyl,
    kinematics: getCylinderKinematics(masterAngleDeg + cyl.phaseOffsetDeg, strokeMm),
  }));
}

export function getEngineState(masterAngleDeg, strokeMm, cylindersCount = 4) {
  const config = getEngineConfig(cylindersCount);
  return {
    config,
    cylinders: config.cylinders.map((cyl) => ({
      ...cyl,
      kinematics: getCylinderKinematics(masterAngleDeg + cyl.phaseOffsetDeg, strokeMm),
    })),
  };
}
