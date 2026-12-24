export const ENGINE_COMPONENTS = [
  {
    id: 'valvetrain',
    code: '01',
    name: 'DOHC Camshafts & 16 Valves',
    role: 'Dual overhead cams rotate at exactly 0.5× crankshaft speed, actuating two intake and two exhaust poppet valves per cylinder.',
    specNote: 'One complete 4-stroke cycle takes 720° of crank rotation (360° of cam rotation). Front timing sprockets maintain a rigid 2:1 ratio.',
  },
  {
    id: 'block',
    code: '02',
    name: 'Cylinder Block & Head (X-Ray)',
    role: 'Rigid cast structure housing four inline cylinder bores, cooling jackets, and the combustion deck.',
    specNote: 'Bore diameter (B) squares in the swept-volume formula, making bore changes strongly impact total displacement.',
  },
  {
    id: 'piston',
    code: '03',
    name: 'Pistons & Compression Rings',
    role: 'Reciprocates between TDC and BDC inside each bore, sealing combustion pressure via three ring lands.',
    specNote: 'In a 1–3–4–2 inline-4, pistons 1 & 4 travel in phase while pistons 2 & 3 travel 180° opposite to balance primary inertia.',
  },
  {
    id: 'rod',
    code: '04',
    name: 'H-Beam Connecting Rods',
    role: 'Links each piston wrist pin to its crankpin journal, converting linear gas force into rotational torque.',
    specNote: 'Follows exact crank-slider kinematics: y = r·cos(θ) + √(L² − (r·sin(θ))²). Rod-to-stroke ratio governs side-wall thrust.',
  },
  {
    id: 'crankshaft',
    code: '05',
    name: '180° Inline-4 Crankshaft',
    role: 'Converts reciprocating piston work into continuous output rotation with counterweights opposing each crank throw.',
    specNote: 'Crank throw radius equals Stroke / 2. Throws 1–4 sit at 0° and throws 2–3 sit at 180° for even 180° firing intervals.',
  },
  {
    id: 'manifolds',
    code: '06',
    name: 'Intake & Exhaust Manifolds',
    role: 'Distributes fresh air-fuel charge into intake ports and channels spent exhaust pulses from each cylinder.',
    specNote: 'Timed with valve lift windows: intake runners pulse during 0–180° and exhaust primaries pulse during 540–720° per cylinder.',
  },
];

export const CAMERA_PRESETS = [
  { id: 'hero', label: '1 · Hero', position: [4.8, 2.7, 5.4], target: [0, 0.35, 0] },
  { id: 'cranktrain', label: '2 · Cranktrain', position: [3.8, -0.7, 4.2], target: [0, -0.85, 0] },
  { id: 'cyl1', label: '3 · Cylinder 1', position: [-3.4, 1.0, 2.8], target: [-1.65, 0.35, 0] },
  { id: 'valvetrain', label: '4 · Valvetrain', position: [3.2, 3.1, 3.3], target: [0, 1.95, 0] },
  { id: 'exhaust', label: '5 · Exhaust', position: [-4.4, 1.8, -4.6], target: [0, 0.45, 0] },
];

export const GEOMETRY_PRESETS = [
  { label: 'Square 86 × 86 mm', bore: 86, stroke: 86 },
  { label: 'Oversquare 87 × 75 mm', bore: 87, stroke: 75 },
  { label: 'Long-Stroke 80.5 × 97.6 mm', bore: 80.5, stroke: 97.6 },
];

export const CYLINDER_COUNT_OPTIONS = [1, 2, 3, 4, 6, 8];
