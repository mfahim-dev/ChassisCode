export const ENGINE_COMPONENTS = [
  {
    id: 'valvetrain',
    code: '01',
    name: 'DOHC Camshafts, Springs & Valves',
    role: 'Dual overhead cams rotate at 0.5× crankshaft speed, depressing helical-spring poppet valves in sync with each cylinder phase.',
    specNote: 'Front timing chain maintains a rigid 2:1 crank-to-cam ratio. Central spark plugs fire at 352°–378° right at TDC.',
  },
  {
    id: 'block',
    code: '02',
    name: 'Cylinder Block & Honed Liners',
    role: 'Rigid cast structure housing honed cylinder sleeves, deck sealing surface, and crankcase webbing.',
    specNote: 'Bore diameter (B) squares in V = (π/4) × B² × S × N ÷ 1000, scaling both displacement and liner radius live.',
  },
  {
    id: 'piston',
    code: '03',
    name: 'Machined Pistons & Rings',
    role: 'Forged aluminum pistons reciprocate between TDC and BDC, sealing combustion heat with dual compression rings and an oil ring.',
    specNote: 'Piston crown receives peak thermal pressure right after TDC ignition, transmitting force through the floating wrist pin.',
  },
  {
    id: 'rod',
    code: '04',
    name: 'Forged H-Beam Connecting Rods',
    role: 'Articulated forged steel rods link each wrist pin to its crankpin journal with bolted big-end bearing caps.',
    specNote: 'Follows exact crank-slider kinematics: y = r·cos(θ) + √(L² − (r·sin(θ))²). On the 90° V8, paired rods share each crankpin.',
  },
  {
    id: 'crankshaft',
    code: '05',
    name: 'Counterweighted Crankshaft & Flywheel',
    role: 'Converts reciprocating piston thrust into continuous rotational torque with teardrop counterweights balancing inertia.',
    specNote: 'Crank throw radius equals Stroke / 2. Automatically adapts throw angles for I1, I2, I3 (120°), I4 (180°), I6 (120°), and 90° Cross-Plane V8.',
  },
  {
    id: 'manifolds',
    code: '06',
    name: 'Intake Plenum & Swept Exhaust Headers',
    role: 'Curved intake runners feed cool air-fuel charge during 0°–180°; swept exhaust primaries vent hot combustion gases during 540°–720°.',
    specNote: 'Exhaust headers glow warm near each cylinder port as hot exhaust pulses exit in firing-order sequence.',
  },
];

export function getCameraPresets(cylindersCount = 4) {
  const spanScale = cylindersCount === 6 ? 1.32 : cylindersCount === 8 ? 1.18 : cylindersCount <= 2 ? 0.78 : 1;
  return [
    { id: 'hero', label: '1 · Hero', position: [4.8 * spanScale, 2.7 * spanScale, 5.5 * spanScale], target: [0, 0.35, 0] },
    { id: 'cranktrain', label: '2 · Cranktrain', position: [3.8 * spanScale, -0.65, 4.3 * spanScale], target: [0, -0.85, 0] },
    { id: 'cyl1', label: '3 · Combustion', position: [-2.8 * spanScale, 1.15, 2.9], target: [-0.9 * spanScale, 0.55, 0] },
    { id: 'valvetrain', label: '4 · Valvetrain', position: [3.4 * spanScale, 3.2, 3.5 * spanScale], target: [0, 1.85, 0] },
    { id: 'exhaust', label: '5 · Exhaust', position: [-4.4 * spanScale, 1.8, -4.8 * spanScale], target: [0, 0.45, 0] },
  ];
}

export const GEOMETRY_PRESETS = [
  { label: 'Kei 660cc I3', bore: 64, stroke: 68.2, cylinders: 3 },
  { label: '2.0L Square I4', bore: 86, stroke: 86, cylinders: 4 },
  { label: '3.0L Inline-6', bore: 84, stroke: 89.6, cylinders: 6 },
  { label: '5.0L V8', bore: 92.2, stroke: 92.7, cylinders: 8 },
  { label: '6.2L V8', bore: 103.5, stroke: 92, cylinders: 8 },
  { label: '7.0L Big-Block V8', bore: 105, stroke: 101.5, cylinders: 8 },
];

export const CYLINDER_COUNT_OPTIONS = [1, 2, 3, 4, 6, 8];
