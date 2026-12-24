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

// Inline-4 firing order 1-3-4-2:
// Cyl 1 & 4 share crank throws (0° / 360° apart in 720° cycle).
// Cyl 2 & 3 share crank throws 180° opposite (540° / 180° offsets).
export const INLINE4_CYLINDERS = [
  { number: 1, phaseOffsetDeg: 0, firingOrderPosition: 1 },
  { number: 2, phaseOffsetDeg: 180, firingOrderPosition: 4 },
  { number: 3, phaseOffsetDeg: 540, firingOrderPosition: 2 },
  { number: 4, phaseOffsetDeg: 360, firingOrderPosition: 3 },
];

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
  const powerIntensity = angle >= 360 && angle < 540 ? Math.sin(((angle - 360) / 180) * Math.PI) : 0;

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
  const perCylinderCc = (Math.PI / 4) * boreMm * boreMm * strokeMm / 1000;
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
