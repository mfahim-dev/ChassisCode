import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Cpu,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  StepForward,
} from 'lucide-react';
import {
  STROKES,
  computeDisplacement,
  getInline4State,
} from '../utils/engineKinematics.js';

const EngineBench3D = lazy(() => import('../features/engine-bench/EngineBench3D.jsx'));

const COMPONENTS = [
  {
    id: 'valvetrain',
    callout: '01',
    name: 'DOHC Camshafts & Valves',
    role: 'Gas Exchange Timing',
    detail:
      'Dual overhead camshafts rotate at exactly half crankshaft speed (1 revolution per 720° cycle). Lobes depress spring-loaded intake and exhaust poppet valves in sync with piston travel.',
  },
  {
    id: 'block',
    callout: '02',
    name: 'Cylinder Block & Liner',
    role: 'Combustion Chamber & Cooling',
    detail:
      'Precision-honed cylinder bore guides the piston while water jackets dissipate combustion heat. Bore diameter directly scales swept volume by B².',
  },
  {
    id: 'piston',
    callout: '03',
    name: 'Piston & Compression Rings',
    role: 'Pressure Sealing',
    detail:
      'Reciprocates between Top Dead Center (TDC) and Bottom Dead Center (BDC). Two compression rings seal combustion pressure; the lower oil-control ring meters cylinder wall lubrication.',
  },
  {
    id: 'rod',
    callout: '04',
    name: 'Connecting Rod (H-Beam)',
    role: 'Reciprocating-to-Rotary Link',
    detail:
      'Links the piston wrist pin to the orbiting crankpin. Its rod-to-stroke ratio governs side thrust on the cylinder wall and instantaneous piston acceleration near TDC.',
  },
  {
    id: 'crankshaft',
    callout: '05',
    name: 'Crankshaft & Counterweights',
    role: 'Torque Output',
    detail:
      'Converts downward combustion force into rotational torque. In a flat-plane inline-4, throws 1 & 4 sit 180° opposite throws 2 & 3, enabling a smooth 1–3–4–2 firing sequence.',
  },
];

const GEOMETRY_PRESETS = [
  { label: 'Square 86 × 86 mm', bore: 86, stroke: 86 },
  { label: 'Oversquare 87 × 75 mm', bore: 87, stroke: 75 },
  { label: 'Long-Stroke 80.5 × 97.6 mm', bore: 80.5, stroke: 97.6 },
];

function buildCoilSpringPath(cx, topY, bottomY, width = 10, coils = 5) {
  const height = Math.max(8, bottomY - topY);
  const step = height / coils;
  let d = `M ${cx} ${topY}`;
  for (let i = 0; i < coils; i += 1) {
    const y1 = topY + step * (i + 0.25);
    const y2 = topY + step * (i + 0.75);
    const y3 = topY + step * (i + 1);
    d += ` L ${cx - width / 2} ${y1.toFixed(1)} L ${cx + width / 2} ${y2.toFixed(1)} L ${cx} ${y3.toFixed(1)}`;
  }
  return d;
}

export default function LabPage() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [viewMode, setViewMode] = useState(prefersReducedMotion ? '2d' : '3d');
  const [angleDeg, setAngleDeg] = useState(405); // Mid-power stroke on Cyl 1 by default
  const [running, setRunning] = useState(!prefersReducedMotion);
  const [rpmVis, setRpmVis] = useState(45); // Slow-motion educational crankshaft RPM
  const [boreMm, setBoreMm] = useState(86);
  const [strokeMm, setStrokeMm] = useState(86);
  const [exploded, setExploded] = useState(false);
  const [activeCylinder, setActiveCylinder] = useState(1);
  const [selectedPart, setSelectedPart] = useState('piston');

  const rafRef = useRef(null);
  const lastTsRef = useRef(null);

  useEffect(() => {
    if (viewMode !== '2d' || !running) {
      lastTsRef.current = null;
      return undefined;
    }

    function tick(ts) {
      if (lastTsRef.current !== null) {
        const dtSec = Math.min(0.05, (ts - lastTsRef.current) / 1000);
        // degrees per second = RPM * 6
        const deltaDeg = rpmVis * 6 * dtSec;
        setAngleDeg((prev) => (prev + deltaDeg) % 720);
      }
      lastTsRef.current = ts;
      rafRef.current = window.requestAnimationFrame(tick);
    }

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [running, rpmVis, viewMode]);

  const inline4 = useMemo(() => getInline4State(angleDeg, strokeMm), [angleDeg, strokeMm]);
  const focused = inline4[activeCylinder - 1];
  const kin = focused.kinematics;
  const displacement = useMemo(() => computeDisplacement(boreMm, strokeMm, 4), [boreMm, strokeMm]);
  const selectedComponent = COMPONENTS.find((c) => c.id === selectedPart) || COMPONENTS[0];

  // Precision CAD viewport geometry (scaled proportionally to real Bore & Stroke mm)
  const pxPerMm = 1.28;
  const cx = 230;
  const headShift = exploded ? -34 : 0;
  const blockShift = exploded ? -10 : 0;
  const pistonShift = exploded ? 12 : 0;
  const crankShift = exploded ? 38 : 0;

  const crankCenterY = 398 + crankShift;
  const borePx = boreMm * pxPerMm;
  const halfBore = borePx / 2;
  const crankRadiusPx = kin.crankRadius * pxPerMm;
  const crankPinX = cx + kin.crankPinX * pxPerMm;
  const crankPinY = crankCenterY - kin.crankPinY * pxPerMm;

  const basePistonPinY = 398 - kin.pistonPinY * pxPerMm + pistonShift;
  const pistonCrownHeight = 22;
  const pistonSkirtHeight = 26;
  const pistonTopY = basePistonPinY - pistonCrownHeight;

  const tdcPinY = 398 - kin.tdcY * pxPerMm + blockShift;
  const bdcPinY = 398 - kin.bdcY * pxPerMm + blockShift;
  const deckY = tdcPinY - pistonCrownHeight - 16;
  const linerBottomY = bdcPinY + pistonSkirtHeight + 14;

  // Valve & DOHC cam geometry
  const intakeValveX = cx - halfBore * 0.44;
  const exhaustValveX = cx + halfBore * 0.44;
  const valveMaxLiftPx = 15;
  const intakeLiftPx = kin.intakeValveLift * valveMaxLiftPx;
  const exhaustLiftPx = kin.exhaustValveLift * valveMaxLiftPx;
  const valveSeatY = deckY - 2 + headShift;
  const camY = deckY - 62 + headShift;

  // Cam lobe rotation (rotates at 0.5x crank speed, aligned so lobe peak points down at mid-stroke)
  const intakeCamDeg = kin.camAngleDeg - 45;
  const exhaustCamDeg = kin.camAngleDeg - 315;

  function handleReset() {
    setRunning(false);
    setAngleDeg(405);
    setBoreMm(86);
    setStrokeMm(86);
    setRpmVis(45);
    setExploded(false);
    setActiveCylinder(1);
    setSelectedPart('piston');
  }

  function partStroke(partId, defaultColor = '#F4F8FC') {
    return selectedPart === partId ? '#FFD23F' : defaultColor;
  }

  return (
    <div className="space-y-8">
      <section className="border-b border-[#3D6A99] pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono-telemetry uppercase tracking-widest text-[#FFD23F]">
            Interactive Engineering Laboratory · I1–I6 &amp; 90° V8
          </p>
          <h1 className="text-4xl sm:text-5xl font-bold uppercase text-[#F4F8FC] mt-1">
            Engine Bench
          </h1>
          <p className="mt-2 text-sm text-[#B7CCE3] max-w-2xl">
            Explore real crank-slider geometry, synchronized DOHC cam-lobe valvetrain actuation, and live displacement
            math. Select any component in the blueprint cutaway to inspect its role.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-sm border border-[#3D6A99] bg-[#0B2F55] p-0.5"
            role="group"
            aria-label="Engine Bench display mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              aria-pressed={viewMode === '3d'}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-sm text-xs font-mono-telemetry cursor-pointer transition-colors ${
                viewMode === '3d'
                  ? 'bg-[#14477A] text-[#FFD23F]'
                  : 'text-[#B7CCE3] hover:text-[#F4F8FC]'
              }`}
            >
              <Box className="w-4 h-4" aria-hidden="true" />
              <span>3D Interactive</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              aria-pressed={viewMode === '2d'}
              className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-sm text-xs font-mono-telemetry cursor-pointer transition-colors ${
                viewMode === '2d'
                  ? 'bg-[#14477A] text-[#FFD23F]'
                  : 'text-[#B7CCE3] hover:text-[#F4F8FC]'
              }`}
            >
              <Cpu className="w-4 h-4" aria-hidden="true" />
              <span>2D CAD Cutaway</span>
            </button>
          </div>

          {viewMode === '2d' && (
            <>
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-[#0F3A66] border border-[#FFD23F] hover:bg-[#14477A] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                    <span>Run</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setAngleDeg((a) => (a + 30) % 720);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                <StepForward className="w-4 h-4 text-[#B7CCE3]" aria-hidden="true" />
                <span>+30°</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setAngleDeg((a) => (Math.floor(a / 180) * 180 + 225) % 720);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                <SkipForward className="w-4 h-4 text-[#B7CCE3]" aria-hidden="true" />
                <span>Next stroke</span>
              </button>

              <button
                type="button"
                onClick={() => setExploded((e) => !e)}
                aria-pressed={exploded}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer ${
                  exploded
                    ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                    : 'bg-[#0F3A66] border-[#3D6A99] text-[#F4F8FC] hover:border-[#FFD23F]'
                }`}
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>{exploded ? 'Assembled view' : 'Exploded view'}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-[#0F3A66] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#B7CCE3] hover:text-[#F4F8FC] cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </>
          )}
        </div>
      </section>

      {viewMode === '3d' ? (
        <Suspense
          fallback={
            <div className="h-[460px] rounded-sm bg-[#0F3A66] border border-[#3D6A99] flex items-center justify-center text-sm font-mono-telemetry text-[#B7CCE3]">
              Initializing 3D Inline-4 Engine Bench...
            </div>
          }
        >
          <EngineBench3D onSwitchTo2D={() => setViewMode('2d')} />
        </Suspense>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Precision CAD Cutaway Viewport */}
        <div className="lg:col-span-7 space-y-4">
          <section
            aria-label="Precision cylinder cutaway diagram"
            className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry border-b border-[#3D6A99] pb-2.5">
              <span className="text-[#F4F8FC]">
                SECTION A–A · CYLINDER {activeCylinder} ({kin.stroke.name.toUpperCase()})
              </span>
              <span className="text-[#B7CCE3]">
                CRANK {Math.round(kin.cycleAngleDeg)}° · CAM {Math.round(kin.camAngleDeg)}°
              </span>
            </div>

            <div className="bg-[#0B2F55] border border-[#3D6A99] rounded-sm overflow-hidden">
              <svg
                viewBox="0 -12 460 522"
                className="w-full h-auto block"
                role="img"
                aria-label={`Inline-4 cylinder ${activeCylinder} cutaway in ${kin.stroke.name} stroke at ${Math.round(kin.cycleAngleDeg)} degrees`}
              >
                <defs>
                  {/* Technical viewport drafting grid (contained inside blueprint viewport only) */}
                  <pattern id="bp-cad-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#3D6A99" strokeOpacity="0.22" strokeWidth="0.7" />
                  </pattern>
                  {/* Cast metal section hatching */}
                  <pattern id="bp-hatch" width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
                    <line x1="0" y1="0" x2="0" y2="8" stroke="#3D6A99" strokeOpacity="0.55" strokeWidth="1.2" />
                  </pattern>
                  {/* Combustion expansion radial gradient */}
                  <radialGradient id="bp-combustion" cx="50%" cy="20%" r="75%">
                    <stop offset="0%" stopColor="#FFD23F" stopOpacity={0.9 * kin.powerIntensity} />
                    <stop offset="60%" stopColor="#F59E0B" stopOpacity={0.45 * kin.powerIntensity} />
                    <stop offset="100%" stopColor="#0B2F55" stopOpacity="0" />
                  </radialGradient>
                </defs>

                <rect x="0" y="-12" width="460" height="522" fill="url(#bp-cad-grid)" />

                {/* Corner registration ticks */}
                <path d="M12 12 V0 H24 M448 12 V0 H436 M12 486 V498 H24 M448 486 V498 H436" fill="none" stroke="#3D6A99" strokeWidth="1.2" />

                {/* Centerline datum */}
                <line x1={cx} y1="24" x2={cx} y2="486" stroke="#3D6A99" strokeWidth="1" strokeDasharray="6 4" strokeOpacity="0.65" />

                {/* 02: Cylinder Block & Coolant Jackets */}
                <g
                  onClick={() => setSelectedPart('block')}
                  className="cursor-pointer"
                >
                  {/* Left & Right cast block walls with hatching */}
                  <rect
                    x={cx - halfBore - 38}
                    y={deckY + blockShift}
                    width="38"
                    height={linerBottomY - (deckY + blockShift)}
                    fill="url(#bp-hatch)"
                    stroke={partStroke('block', '#3D6A99')}
                    strokeWidth={selectedPart === 'block' ? 2.2 : 1.4}
                  />
                  <rect
                    x={cx + halfBore}
                    y={deckY + blockShift}
                    width="38"
                    height={linerBottomY - (deckY + blockShift)}
                    fill="url(#bp-hatch)"
                    stroke={partStroke('block', '#3D6A99')}
                    strokeWidth={selectedPart === 'block' ? 2.2 : 1.4}
                  />
                  {/* Coolant jacket cavities */}
                  <rect
                    x={cx - halfBore - 27}
                    y={deckY + blockShift + 16}
                    width="14"
                    height={Math.max(24, linerBottomY - (deckY + blockShift) - 36)}
                    rx="2"
                    fill="#0B2F55"
                    stroke="#3D6A99"
                    strokeWidth="1"
                  />
                  <rect
                    x={cx + halfBore + 13}
                    y={deckY + blockShift + 16}
                    width="14"
                    height={Math.max(24, linerBottomY - (deckY + blockShift) - 36)}
                    rx="2"
                    fill="#0B2F55"
                    stroke="#3D6A99"
                    strokeWidth="1"
                  />
                  {/* Cylinder bore liner walls */}
                  <line x1={cx - halfBore} y1={deckY + blockShift} x2={cx - halfBore} y2={linerBottomY} stroke={partStroke('block', '#F4F8FC')} strokeWidth="2.4" />
                  <line x1={cx + halfBore} y1={deckY + blockShift} x2={cx + halfBore} y2={linerBottomY} stroke={partStroke('block', '#F4F8FC')} strokeWidth="2.4" />
                </g>

                {/* Combustion / Intake / Exhaust chamber gas visual */}
                {!exploded && pistonTopY > deckY + 2 && (
                  <g>
                    {kin.stroke.id === 'intake' && (
                      <rect
                        x={cx - halfBore + 1.5}
                        y={deckY + 1}
                        width={borePx - 3}
                        height={Math.max(0, pistonTopY - deckY - 1)}
                        fill="#7EE2B8"
                        fillOpacity={0.14 + 0.16 * kin.intakeValveLift}
                      />
                    )}
                    {kin.stroke.id === 'compression' && (
                      <rect
                        x={cx - halfBore + 1.5}
                        y={deckY + 1}
                        width={borePx - 3}
                        height={Math.max(0, pistonTopY - deckY - 1)}
                        fill="#7EE2B8"
                        fillOpacity={0.14 + 0.24 * (1 - kin.travelFraction)}
                      />
                    )}
                    {kin.stroke.id === 'power' && (
                      <rect
                        x={cx - halfBore + 1.5}
                        y={deckY + 1}
                        width={borePx - 3}
                        height={Math.max(0, pistonTopY - deckY - 1)}
                        fill="url(#bp-combustion)"
                      />
                    )}
                    {kin.stroke.id === 'exhaust' && (
                      <rect
                        x={cx - halfBore + 1.5}
                        y={deckY + 1}
                        width={borePx - 3}
                        height={Math.max(0, pistonTopY - deckY - 1)}
                        fill="#B7CCE3"
                        fillOpacity={0.12 + 0.14 * kin.exhaustValveLift}
                      />
                    )}
                  </g>
                )}

                {/* 01: Cylinder Head, Intake/Exhaust Ports, DOHC Cams, Springs, Valves & Spark Plug */}
                <g
                  onClick={() => setSelectedPart('valvetrain')}
                  className="cursor-pointer"
                >
                  {/* Cylinder head casting */}
                  <rect
                    x={cx - halfBore - 46}
                    y={camY - 30}
                    width={borePx + 92}
                    height={valveSeatY - (camY - 30)}
                    fill="#0F3A66"
                    fillOpacity="0.88"
                    stroke={partStroke('valvetrain', '#3D6A99')}
                    strokeWidth={selectedPart === 'valvetrain' ? 2.2 : 1.4}
                  />

                  {/* Intake port channel (left) */}
                  <path
                    d={`M ${cx - halfBore - 46} ${valveSeatY - 30} H ${intakeValveX - 8} Q ${intakeValveX} ${valveSeatY - 30} ${intakeValveX} ${valveSeatY}`}
                    fill="none"
                    stroke={kin.intakeValveLift > 0.05 ? '#7EE2B8' : '#3D6A99'}
                    strokeWidth="12"
                    strokeOpacity="0.45"
                  />
                  {/* Exhaust port channel (right) */}
                  <path
                    d={`M ${cx + halfBore + 46} ${valveSeatY - 30} H ${exhaustValveX + 8} Q ${exhaustValveX} ${valveSeatY - 30} ${exhaustValveX} ${valveSeatY}`}
                    fill="none"
                    stroke={kin.exhaustValveLift > 0.05 ? '#FFD23F' : '#3D6A99'}
                    strokeWidth="12"
                    strokeOpacity="0.45"
                  />

                  {/* Valve springs (compressing with lift) */}
                  <path
                    d={buildCoilSpringPath(intakeValveX, camY + 14 + intakeLiftPx, valveSeatY - 12, 11, 5)}
                    fill="none"
                    stroke={partStroke('valvetrain', '#B7CCE3')}
                    strokeWidth="1.5"
                  />
                  <path
                    d={buildCoilSpringPath(exhaustValveX, camY + 14 + exhaustLiftPx, valveSeatY - 12, 11, 5)}
                    fill="none"
                    stroke={partStroke('valvetrain', '#B7CCE3')}
                    strokeWidth="1.5"
                  />

                  {/* Intake poppet valve */}
                  <line
                    x1={intakeValveX}
                    y1={camY + 14 + intakeLiftPx}
                    x2={intakeValveX}
                    y2={valveSeatY + intakeLiftPx}
                    stroke={partStroke('valvetrain', '#F4F8FC')}
                    strokeWidth="3"
                  />
                  <path
                    d={`M ${intakeValveX - 13} ${valveSeatY + 2 + intakeLiftPx} L ${intakeValveX + 13} ${valveSeatY + 2 + intakeLiftPx} L ${intakeValveX + 4} ${valveSeatY - 3 + intakeLiftPx} L ${intakeValveX - 4} ${valveSeatY - 3 + intakeLiftPx} Z`}
                    fill={kin.intakeValveLift > 0.05 ? '#7EE2B8' : '#F4F8FC'}
                    stroke="#0B2F55"
                    strokeWidth="0.8"
                  />

                  {/* Exhaust poppet valve */}
                  <line
                    x1={exhaustValveX}
                    y1={camY + 14 + exhaustLiftPx}
                    x2={exhaustValveX}
                    y2={valveSeatY + exhaustLiftPx}
                    stroke={partStroke('valvetrain', '#F4F8FC')}
                    strokeWidth="3"
                  />
                  <path
                    d={`M ${exhaustValveX - 13} ${valveSeatY + 2 + exhaustLiftPx} L ${exhaustValveX + 13} ${valveSeatY + 2 + exhaustLiftPx} L ${exhaustValveX + 4} ${valveSeatY - 3 + exhaustLiftPx} L ${exhaustValveX - 4} ${valveSeatY - 3 + exhaustLiftPx} Z`}
                    fill={kin.exhaustValveLift > 0.05 ? '#FFD23F' : '#F4F8FC'}
                    stroke="#0B2F55"
                    strokeWidth="0.8"
                  />

                  {/* Intake camshaft + rotating cam lobe */}
                  <g transform={`translate(${intakeValveX}, ${camY}) rotate(${intakeCamDeg})`}>
                    <path
                      d="M -11 0 A 11 11 0 1 1 11 0 L 5 18 A 5 5 0 0 1 -5 18 Z"
                      fill="#14477A"
                      stroke={partStroke('valvetrain', '#F4F8FC')}
                      strokeWidth="1.6"
                    />
                    <circle cx="0" cy="0" r="4" fill="#FFD23F" />
                  </g>

                  {/* Exhaust camshaft + rotating cam lobe */}
                  <g transform={`translate(${exhaustValveX}, ${camY}) rotate(${exhaustCamDeg})`}>
                    <path
                      d="M -11 0 A 11 11 0 1 1 11 0 L 5 18 A 5 5 0 0 1 -5 18 Z"
                      fill="#14477A"
                      stroke={partStroke('valvetrain', '#F4F8FC')}
                      strokeWidth="1.6"
                    />
                    <circle cx="0" cy="0" r="4" fill="#FFD23F" />
                  </g>

                  {/* Central Spark Plug */}
                  <rect x={cx - 5} y={camY - 22} width="10" height={valveSeatY - (camY - 22) - 4} fill="#F4F8FC" stroke="#0B2F55" strokeWidth="1" />
                  <rect x={cx - 7} y={camY - 8} width="14" height="6" fill="#3D6A99" />
                  <line x1={cx} y1={valveSeatY - 4} x2={cx} y2={valveSeatY + 4} stroke="#FFD23F" strokeWidth="2" />
                  {kin.sparkActive && !exploded && (
                    <g>
                      <circle cx={cx} cy={valveSeatY + 7} r="9" fill="#FFD23F" fillOpacity="0.45" />
                      <path
                        d={`M ${cx - 6} ${valveSeatY + 5} L ${cx} ${valveSeatY + 12} L ${cx + 6} ${valveSeatY + 5} M ${cx - 4} ${valveSeatY + 11} L ${cx + 5} ${valveSeatY + 8}`}
                        stroke="#FFD23F"
                        strokeWidth="1.8"
                        fill="none"
                      />
                    </g>
                  )}

                  {/* Port labels */}
                  <text x={cx - halfBore - 42} y={valveSeatY - 40} fill="#7EE2B8" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    IN
                  </text>
                  <text x={cx + halfBore + 26} y={valveSeatY - 40} fill="#FFD23F" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    EX
                  </text>
                </g>

                {/* 05: Crankshaft & Counterweighted Web */}
                <g
                  onClick={() => setSelectedPart('crankshaft')}
                  className="cursor-pointer"
                >
                  {/* Crankcase orbit path */}
                  <circle
                    cx={cx}
                    cy={crankCenterY}
                    r={crankRadiusPx}
                    fill="none"
                    stroke="#3D6A99"
                    strokeWidth="1.1"
                    strokeDasharray="4 4"
                  />
                  {/* Counterweight web (opposite crankpin) */}
                  <g transform={`translate(${cx}, ${crankCenterY}) rotate(${kin.crankAngleDeg})`}>
                    <path
                      d={`M -18 0 A 18 18 0 0 1 18 0 L 28 ${Math.min(48, crankRadiusPx + 10)} A 34 34 0 0 1 -28 ${Math.min(48, crankRadiusPx + 10)} Z`}
                      fill="#14477A"
                      stroke={partStroke('crankshaft', '#3D6A99')}
                      strokeWidth={selectedPart === 'crankshaft' ? 2.2 : 1.5}
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="0"
                      y2={-crankRadiusPx}
                      stroke={partStroke('crankshaft', '#F4F8FC')}
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                  </g>
                  {/* Main journal center */}
                  <circle
                    cx={cx}
                    cy={crankCenterY}
                    r="11"
                    fill="#0B2F55"
                    stroke={partStroke('crankshaft', '#F4F8FC')}
                    strokeWidth="2.2"
                  />
                  <circle cx={cx} cy={crankCenterY} r="3" fill="#FFD23F" />
                </g>

                {/* 04: Connecting Rod (H-Beam) */}
                <g
                  onClick={() => setSelectedPart('rod')}
                  className="cursor-pointer"
                >
                  <line
                    x1={cx}
                    y1={basePistonPinY}
                    x2={crankPinX}
                    y2={crankPinY}
                    stroke={partStroke('rod', '#F4F8FC')}
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <line
                    x1={cx}
                    y1={basePistonPinY}
                    x2={crankPinX}
                    y2={crankPinY}
                    stroke="#0F3A66"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  {/* Big-end bearing cap */}
                  <circle
                    cx={crankPinX}
                    cy={crankPinY}
                    r="9.5"
                    fill="#0F3A66"
                    stroke={partStroke('rod', '#FFD23F')}
                    strokeWidth="2"
                  />
                  <circle cx={crankPinX} cy={crankPinY} r="3.5" fill="#F4F8FC" />
                </g>

                {/* 03: Piston, Compression Rings & Wrist Pin */}
                <g
                  onClick={() => setSelectedPart('piston')}
                  className="cursor-pointer"
                >
                  <rect
                    x={cx - halfBore + 3}
                    y={pistonTopY}
                    width={borePx - 6}
                    height={pistonCrownHeight + pistonSkirtHeight}
                    rx="2"
                    fill="#14477A"
                    stroke={partStroke('piston', '#F4F8FC')}
                    strokeWidth={selectedPart === 'piston' ? 2.4 : 1.8}
                  />
                  {/* 3 Piston Ring Grooves */}
                  <line x1={cx - halfBore + 3} y1={pistonTopY + 6} x2={cx + halfBore - 3} y2={pistonTopY + 6} stroke="#FFD23F" strokeWidth="1.8" />
                  <line x1={cx - halfBore + 3} y1={pistonTopY + 11} x2={cx + halfBore - 3} y2={pistonTopY + 11} stroke="#FFD23F" strokeWidth="1.5" />
                  <line x1={cx - halfBore + 3} y1={pistonTopY + 16} x2={cx + halfBore - 3} y2={pistonTopY + 16} stroke="#B7CCE3" strokeWidth="1.4" />
                  {/* Wrist pin (gudgeon pin) */}
                  <circle
                    cx={cx}
                    cy={basePistonPinY}
                    r="8"
                    fill="#0B2F55"
                    stroke={partStroke('piston', '#FFD23F')}
                    strokeWidth="2"
                  />
                </g>

                {/* Precision CAD Dimension Callouts: Bore (B) & Stroke (S) */}
                <g fontFamily="IBM Plex Mono, monospace" fontSize="10" fill="#FFD23F">
                  {/* Bore dimension bar across top */}
                  <line x1={cx - halfBore} y1="10" x2={cx + halfBore} y2="10" stroke="#FFD23F" strokeWidth="1.1" />
                  <line x1={cx - halfBore} y1="5" x2={cx - halfBore} y2="15" stroke="#FFD23F" strokeWidth="1.1" />
                  <line x1={cx + halfBore} y1="5" x2={cx + halfBore} y2="15" stroke="#FFD23F" strokeWidth="1.1" />
                  <text x={cx} y="2" textAnchor="middle">
                    BORE {boreMm.toFixed(1)} mm
                  </text>

                  {/* Stroke TDC -> BDC datum bar on right */}
                  <line x1="382" y1={tdcPinY} x2="382" y2={bdcPinY} stroke="#7EE2B8" strokeWidth="1.2" />
                  <line x1="376" y1={tdcPinY} x2="388" y2={tdcPinY} stroke="#7EE2B8" strokeWidth="1.2" />
                  <line x1="376" y1={bdcPinY} x2="388" y2={bdcPinY} stroke="#7EE2B8" strokeWidth="1.2" />
                  <text x="392" y={tdcPinY + 3} fill="#7EE2B8" fontSize="9">TDC</text>
                  <text x="392" y={bdcPinY + 3} fill="#7EE2B8" fontSize="9">BDC</text>
                  <text
                    x="390"
                    y={(tdcPinY + bdcPinY) / 2 + 3}
                    fill="#F4F8FC"
                    fontSize="9"
                  >
                    S={strokeMm.toFixed(1)}mm
                  </text>
                </g>

                {/* CAD Callout Markers (01–05) on left margin */}
                <g fontFamily="IBM Plex Mono, monospace" fontSize="9.5">
                  {[
                    { id: 'valvetrain', code: '01', y: camY },
                    { id: 'block', code: '02', y: deckY + blockShift + 26 },
                    { id: 'piston', code: '03', y: pistonTopY + 12 },
                    { id: 'rod', code: '04', y: (basePistonPinY + crankPinY) / 2 },
                    { id: 'crankshaft', code: '05', y: crankCenterY },
                  ].map((m) => {
                    const active = selectedPart === m.id;
                    return (
                      <g key={m.id} onClick={() => setSelectedPart(m.id)} className="cursor-pointer">
                        <line
                          x1="44"
                          y1={m.y}
                          x2={cx - halfBore - 48}
                          y2={m.y}
                          stroke={active ? '#FFD23F' : '#3D6A99'}
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <rect
                          x="16"
                          y={m.y - 10}
                          width="26"
                          height="20"
                          rx="2"
                          fill={active ? '#FFD23F' : '#0F3A66'}
                          stroke={active ? '#FFD23F' : '#3D6A99'}
                        />
                        <text
                          x="29"
                          y={m.y + 3.5}
                          textAnchor="middle"
                          fill={active ? '#0B2F55' : '#F4F8FC'}
                          fontWeight="600"
                        >
                          {m.code}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>
            </div>

            {/* Active Stroke Description Bar */}
            <div className="p-3.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
                  Active Stroke · {kin.stroke.name} ({kin.stroke.range})
                </p>
                <p className="text-sm text-[#F4F8FC] mt-0.5">{kin.stroke.summary}</p>
              </div>
            </div>
          </section>

          {/* Synchronized Inline-4 (1-3-4-2) Phase Strip */}
          <section
            aria-label="Inline-4 firing order synchronization"
            className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold uppercase text-[#F4F8FC]">
                Inline-4 Phasing · Firing Order 1–3–4–2
              </h2>
              <span className="text-xs font-mono-telemetry text-[#B7CCE3]">
                Select any cylinder to inspect
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {inline4.map((cyl) => {
                const isSelected = cyl.number === activeCylinder;
                const ck = cyl.kinematics;
                const pistonBarTop = 8 + ck.travelFraction * 40;
                return (
                  <button
                    key={cyl.number}
                    type="button"
                    onClick={() => setActiveCylinder(cyl.number)}
                    aria-pressed={isSelected}
                    className={`p-3 rounded-sm border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#14477A] border-[#FFD23F]'
                        : 'bg-[#0B2F55] border-[#3D6A99] hover:border-[#F4F8FC]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-telemetry">
                      <span className="text-[#F4F8FC] font-semibold">CYL {cyl.number}</span>
                      <span className="text-[#B7CCE3]">#{cyl.firingOrderPosition}</span>
                    </div>

                    <svg viewBox="0 0 80 76" className="w-full h-16 my-1.5" aria-hidden="true">
                      <rect x="22" y="6" width="36" height="62" fill="#0B2F55" stroke="#3D6A99" strokeWidth="1.2" />
                      {ck.stroke.id === 'power' && (
                        <rect
                          x="23"
                          y="7"
                          width="34"
                          height={Math.max(2, pistonBarTop - 7)}
                          fill="#FFD23F"
                          fillOpacity={0.25 + 0.55 * ck.powerIntensity}
                        />
                      )}
                      {ck.stroke.id === 'intake' && (
                        <rect
                          x="23"
                          y="7"
                          width="34"
                          height={Math.max(2, pistonBarTop - 7)}
                          fill="#7EE2B8"
                          fillOpacity="0.25"
                        />
                      )}
                      <rect
                        x="24"
                        y={pistonBarTop}
                        width="32"
                        height="16"
                        fill="#14477A"
                        stroke={isSelected ? '#FFD23F' : '#F4F8FC'}
                        strokeWidth="1.5"
                      />
                    </svg>

                    <p
                      className={`text-xs font-mono-telemetry uppercase ${
                        ck.stroke.id === 'power'
                          ? 'text-[#FFD23F] font-semibold'
                          : ck.stroke.id === 'intake'
                            ? 'text-[#7EE2B8]'
                            : 'text-[#B7CCE3]'
                      }`}
                    >
                      {ck.stroke.name}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Live Displacement, Geometry Sliders & Component Inspector */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Displacement Readout */}
          <section
            aria-label="Live displacement calculation"
            className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4"
          >
            <div className="border-b border-[#3D6A99] pb-3">
              <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
                Live Geometry Calculation (N = 4)
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="text-4xl font-bold font-mono-telemetry text-[#F4F8FC]">
                  {displacement.totalCc.toLocaleString('en-US')} cc
                </span>
                <span className="text-lg font-mono-telemetry text-[#B7CCE3]">
                  ({displacement.totalLiters.toFixed(2)} L)
                </span>
              </div>
              <p className="text-xs font-mono-telemetry text-[#B7CCE3] mt-1">
                V = (π / 4) × B² × S × 4 ÷ 1000 · {displacement.perCylinderCc} cc/cyl · {displacement.architecture}
              </p>
            </div>

            {/* Bore Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-telemetry">
                <label htmlFor="slider-bore" className="text-[#B7CCE3] uppercase">
                  Bore (B)
                </label>
                <span className="text-[#F4F8FC] font-semibold">{boreMm.toFixed(1)} mm</span>
              </div>
              <input
                id="slider-bore"
                type="range"
                min="65"
                max="100"
                step="0.5"
                value={boreMm}
                onChange={(e) => setBoreMm(Number(e.target.value))}
                className="w-full accent-[#FFD23F] cursor-pointer"
              />
            </div>

            {/* Stroke Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-telemetry">
                <label htmlFor="slider-stroke" className="text-[#B7CCE3] uppercase">
                  Stroke (S)
                </label>
                <span className="text-[#F4F8FC] font-semibold">{strokeMm.toFixed(1)} mm</span>
              </div>
              <input
                id="slider-stroke"
                type="range"
                min="65"
                max="105"
                step="0.5"
                value={strokeMm}
                onChange={(e) => setStrokeMm(Number(e.target.value))}
                className="w-full accent-[#FFD23F] cursor-pointer"
              />
            </div>

            {/* Slow-Motion Speed Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono-telemetry">
                <label htmlFor="slider-speed" className="text-[#B7CCE3] uppercase">
                  Playback Speed (Slow-Motion)
                </label>
                <span className="text-[#F4F8FC] font-semibold">{rpmVis} RPM</span>
              </div>
              <input
                id="slider-speed"
                type="range"
                min="10"
                max="120"
                step="5"
                value={rpmVis}
                onChange={(e) => setRpmVis(Number(e.target.value))}
                className="w-full accent-[#FFD23F] cursor-pointer"
              />
            </div>

            {/* Geometry Presets */}
            <div className="pt-2 border-t border-[#3D6A99] flex flex-wrap gap-2">
              {GEOMETRY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setBoreMm(preset.bore);
                    setStrokeMm(preset.stroke);
                  }}
                  className="min-h-[36px] px-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] text-[11px] font-mono-telemetry text-[#F4F8FC] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          {/* Component Inspector */}
          <section
            aria-label="Component inspector"
            className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-5 space-y-4"
          >
            <h2 className="text-xl font-bold uppercase text-[#F4F8FC]">Component Inspector</h2>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Engine components">
              {COMPONENTS.map((comp) => {
                const active = comp.id === selectedPart;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedPart(comp.id)}
                    className={`min-h-[40px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                        : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
                    }`}
                  >
                    {comp.callout} · {comp.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-sm bg-[#0B2F55] border border-[#3D6A99] border-l-4 border-l-[#FFD23F] space-y-1.5">
              <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
                Callout {selectedComponent.callout} · {selectedComponent.role}
              </p>
              <h3 className="text-xl font-bold uppercase text-[#F4F8FC]">{selectedComponent.name}</h3>
              <p className="text-sm text-[#B7CCE3] leading-relaxed">{selectedComponent.detail}</p>
            </div>

            {/* 4-Stroke Legend */}
            <div className="pt-2 border-t border-[#3D6A99] grid grid-cols-2 gap-2 text-xs font-mono-telemetry">
              {STROKES.map((s) => (
                <div
                  key={s.id}
                  className={`px-2.5 py-1.5 rounded-sm border ${
                    kin.stroke.id === s.id
                      ? 'border-[#FFD23F] bg-[#14477A] text-[#F4F8FC]'
                      : 'border-[#3D6A99] bg-[#0B2F55] text-[#B7CCE3]'
                  }`}
                >
                  {s.name} · {s.range}
                </div>
              ))}
            </div>
          </section>

          {/* Educational Scope Note */}
          <div className="p-4 rounded-sm bg-[#0F3A66] border border-[#3D6A99] flex items-start gap-3 text-xs text-[#B7CCE3]">
            <Info className="w-4 h-4 text-[#FFD23F] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              Generic educational inline-4 kinematic model. Illustrates geometric four-stroke timing and swept
              displacement only—not a combustion, airflow, power, or reliability simulation.
            </p>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
