import { Component, useCallback, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  Box,
  Camera,
  Eye,
  EyeOff,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  StepForward,
} from 'lucide-react';
import {
  INLINE4_CYLINDERS,
  getCylinderKinematics,
  computeDisplacement,
} from '../../utils/engineKinematics.js';
import InlineFourScene from './InlineFourScene.jsx';
import {
  CAMERA_PRESETS,
  CYLINDER_COUNT_OPTIONS,
  ENGINE_COMPONENTS,
  GEOMETRY_PRESETS,
} from './enginePartsData.js';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-[460px] flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#082442] text-[#B7CCE3]">
          <p className="text-sm font-mono-telemetry text-[#FFD23F]">
            3D WebGL context unavailable on this device
          </p>
          <p className="text-xs max-w-md">
            Switch to the precision 2D CAD Cutaway mode to inspect the same crank-slider kinematics without WebGL.
          </p>
          {this.props.onFallback && (
            <button
              type="button"
              onClick={this.props.onFallback}
              className="min-h-[44px] px-4 rounded-sm bg-[#0F3A66] border border-[#FFD23F] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
            >
              Switch to 2D CAD Cutaway
            </button>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

const STROKE_BADGE_COLORS = {
  intake: 'text-[#7EE2B8] border-[#7EE2B8]/50 bg-[#7EE2B8]/10',
  compression: 'text-[#B7CCE3] border-[#3D6A99] bg-[#0B2F55]',
  power: 'text-[#FFD23F] border-[#FFD23F]/60 bg-[#FFD23F]/15',
  exhaust: 'text-[#F4F8FC] border-[#3D6A99] bg-[#14477A]',
};

export default function EngineBench3D({ onSwitchTo2D }) {
  const angleRef = useRef(405);
  const [telemetryAngle, setTelemetryAngle] = useState(405);
  const [running, setRunning] = useState(true);
  const [rpmVis, setRpmVis] = useState(45);
  const [boreMm, setBoreMm] = useState(86);
  const [strokeMm, setStrokeMm] = useState(86);
  const [cylindersCount, setCylindersCount] = useState(4);
  const [exploded, setExploded] = useState(false);
  const [xrayBlock, setXrayBlock] = useState(true);
  const [selectedPart, setSelectedPart] = useState('piston');
  const [cameraPreset, setCameraPreset] = useState(CAMERA_PRESETS[0]);
  const [visibility, setVisibility] = useState({
    block: true,
    valvetrain: true,
    pistons: true,
    crankshaft: true,
    manifolds: true,
  });

  const handleTelemetryTick = useCallback((ang) => {
    setTelemetryAngle(ang);
  }, []);

  const displacement = useMemo(
    () => computeDisplacement(boreMm, strokeMm, cylindersCount),
    [boreMm, strokeMm, cylindersCount]
  );

  const cylinderStates = useMemo(
    () =>
      INLINE4_CYLINDERS.map((c) => ({
        ...c,
        kin: getCylinderKinematics(telemetryAngle + c.phaseOffsetDeg, strokeMm),
      })),
    [telemetryAngle, strokeMm]
  );

  const selectedMeta =
    ENGINE_COMPONENTS.find((p) => p.id === selectedPart) || ENGINE_COMPONENTS[2];

  function stepAngle(deltaDeg) {
    setRunning(false);
    const next = (((angleRef.current + deltaDeg) % 720) + 720) % 720;
    angleRef.current = next;
    setTelemetryAngle(next);
  }

  function handleNextStroke() {
    setRunning(false);
    const next = (Math.floor(angleRef.current / 180) * 180 + 225) % 720;
    angleRef.current = next;
    setTelemetryAngle(next);
  }

  function handleReset() {
    setRunning(false);
    angleRef.current = 405;
    setTelemetryAngle(405);
    setBoreMm(86);
    setStrokeMm(86);
    setCylindersCount(4);
    setRpmVis(45);
    setExploded(false);
    setXrayBlock(true);
    setSelectedPart('piston');
    setCameraPreset({ ...CAMERA_PRESETS[0] });
    setVisibility({
      block: true,
      valvetrain: true,
      pistons: true,
      crankshaft: true,
      manifolds: true,
    });
  }

  function toggleLayer(key) {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Playback, Modes & Assembly Visibility */}
        <aside className="xl:col-span-3 bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-5">
          <div className="space-y-2.5">
            <h2 className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
              Cycle Controls
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="col-span-2 inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-sm bg-[#0B2F55] border border-[#FFD23F] hover:bg-[#14477A] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                    <span>Pause Simulation</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-[#FFD23F]" aria-hidden="true" />
                    <span>Run Simulation</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => stepAngle(-15)}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] px-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5 text-[#B7CCE3]" aria-hidden="true" />
                <span>-15°</span>
              </button>

              <button
                type="button"
                onClick={() => stepAngle(15)}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] px-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                <StepForward className="w-3.5 h-3.5 text-[#B7CCE3]" aria-hidden="true" />
                <span>+15°</span>
              </button>

              <button
                type="button"
                onClick={handleNextStroke}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] px-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#F4F8FC] cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5 text-[#B7CCE3]" aria-hidden="true" />
                <span>Next Stroke</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] px-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#F4F8FC] text-xs font-mono-telemetry text-[#B7CCE3] hover:text-[#F4F8FC] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            <div className="pt-1">
              <div className="flex justify-between text-xs font-mono-telemetry mb-1">
                <label htmlFor="eb3d-rpm" className="text-[#B7CCE3]">
                  SPEED (SLOW-MO)
                </label>
                <span className="text-[#F4F8FC]">{rpmVis} RPM</span>
              </div>
              <input
                id="eb3d-rpm"
                type="range"
                min="10"
                max="120"
                step="5"
                value={rpmVis}
                onChange={(e) => setRpmVis(Number(e.target.value))}
                className="w-full accent-[#FFD23F] cursor-pointer"
              />
            </div>
          </div>

          <div className="border-t border-[#3D6A99] pt-4 space-y-2">
            <h2 className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
              Viewport Mode
            </h2>
            <button
              type="button"
              onClick={() => setXrayBlock((x) => !x)}
              aria-pressed={xrayBlock}
              className={`w-full inline-flex items-center justify-between min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer ${
                xrayBlock
                  ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                  : 'bg-[#0B2F55] border-[#3D6A99] text-[#F4F8FC]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Box className="w-4 h-4" aria-hidden="true" />
                X-Ray Cylinder Block
              </span>
              <span>{xrayBlock ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setExploded((e) => !e)}
              aria-pressed={exploded}
              className={`w-full inline-flex items-center justify-between min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer ${
                exploded
                  ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                  : 'bg-[#0B2F55] border-[#3D6A99] text-[#F4F8FC]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="w-4 h-4" aria-hidden="true" />
                Exploded View (GSAP)
              </span>
              <span>{exploded ? 'OPEN' : 'ASSEMBLED'}</span>
            </button>
          </div>

          <div className="border-t border-[#3D6A99] pt-4 space-y-2">
            <h2 className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
              Assembly Layers
            </h2>
            <div className="space-y-1.5">
              {[
                { key: 'block', label: 'Block & Liners' },
                { key: 'valvetrain', label: 'DOHC & 16 Valves' },
                { key: 'pistons', label: 'Pistons & Rods' },
                { key: 'crankshaft', label: 'Crankshaft & Flywheel' },
                { key: 'manifolds', label: 'Intake & Exhaust' },
              ].map((item) => {
                const visible = visibility[item.key];
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => toggleLayer(item.key)}
                    aria-pressed={visible}
                    className={`w-full flex items-center justify-between min-h-[38px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${
                      visible
                        ? 'bg-[#0B2F55] border-[#3D6A99] text-[#F4F8FC] hover:border-[#FFD23F]'
                        : 'bg-[#0B2F55]/50 border-[#3D6A99]/50 text-[#B7CCE3]/60'
                    }`}
                  >
                    <span>{item.label}</span>
                    {visible ? (
                      <Eye className="w-3.5 h-3.5 text-[#7EE2B8]" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-[#B7CCE3]/60" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Center: Large 3D Interactive Engine Viewport */}
        <section className="xl:col-span-6 space-y-4">
          <div className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry border-b border-[#3D6A99] pb-2">
              <span className="text-[#F4F8FC]">
                3D INLINE-4 · FIRING ORDER 1–3–4–2
              </span>
              <span className="text-[#FFD23F]">
                CRANK {Math.round(telemetryAngle)}° · CAM {Math.round((telemetryAngle / 2) % 360)}°
              </span>
            </div>

            <div className="relative h-[420px] sm:h-[490px] w-full rounded-sm overflow-hidden border border-[#3D6A99] bg-[#082442]">
              <WebGLErrorBoundary onFallback={onSwitchTo2D}>
                <Canvas
                  camera={{ position: CAMERA_PRESETS[0].position, fov: 40, near: 0.1, far: 60 }}
                  dpr={[1, 2]}
                >
                  <InlineFourScene
                    angleRef={angleRef}
                    running={running}
                    rpmVis={rpmVis}
                    boreMm={boreMm}
                    strokeMm={strokeMm}
                    exploded={exploded}
                    xrayBlock={xrayBlock}
                    selectedPart={selectedPart}
                    onSelectPart={setSelectedPart}
                    visibility={visibility}
                    cameraPreset={cameraPreset}
                    onTelemetryTick={handleTelemetryTick}
                  />
                </Canvas>
              </WebGLErrorBoundary>

              <p className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-1 rounded-sm bg-[#0B2F55]/85 border border-[#3D6A99] text-[10px] font-mono-telemetry text-[#B7CCE3]">
                Drag to orbit · Scroll to zoom · Click any assembly to inspect
              </p>
            </div>

            {/* Camera Presets */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Camera presets">
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-telemetry text-[#B7CCE3] mr-1">
                <Camera className="w-3.5 h-3.5 text-[#FFD23F]" aria-hidden="true" />
                VIEW:
              </span>
              {CAMERA_PRESETS.map((preset) => {
                const active = cameraPreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setCameraPreset({ ...preset })}
                    className={`min-h-[36px] px-2.5 rounded-sm border text-[11px] font-mono-telemetry cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                        : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC] hover:border-[#F4F8FC]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Synchronized 4-Cylinder Firing-Order Strip */}
          <div className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono-telemetry">
              <span className="text-[#FFD23F] uppercase tracking-wider">
                Live 4-Stroke Phasing (180° Intervals)
              </span>
              <span className="text-[#B7CCE3]">1–3–4–2</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {cylinderStates.map((cyl) => (
                <div
                  key={cyl.number}
                  className="p-2.5 rounded-sm bg-[#0B2F55] border border-[#3D6A99] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-telemetry">
                    <span className="text-[#F4F8FC] font-semibold">CYL {cyl.number}</span>
                    <span className="text-[#B7CCE3]">{Math.round(cyl.kin.cycleAngleDeg)}°</span>
                  </div>
                  <span
                    className={`inline-block w-full text-center px-2 py-0.5 rounded-sm border text-[10px] font-mono-telemetry uppercase ${
                      STROKE_BADGE_COLORS[cyl.kin.stroke.id]
                    }`}
                  >
                    {cyl.kin.stroke.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Panel: Live Displacement Calculator & Component Inspector */}
        <aside className="xl:col-span-3 space-y-5">
          <section className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-4">
            <div>
              <p className="text-xs font-mono-telemetry uppercase tracking-wider text-[#FFD23F]">
                Live Geometry Calculation
              </p>
              <p className="text-3xl font-bold font-mono-telemetry text-[#F4F8FC] mt-1">
                {displacement.totalCc.toLocaleString()} cc{' '}
                <span className="text-base font-normal text-[#B7CCE3]">
                  ({displacement.totalLiters.toFixed(2)} L)
                </span>
              </p>
              <p className="text-[11px] font-mono-telemetry text-[#B7CCE3] mt-1">
                V = (π/4) × B² × S × {cylindersCount} ÷ 1000 · {displacement.architecture}
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <div className="flex justify-between text-xs font-mono-telemetry mb-1">
                  <label htmlFor="eb3d-bore" className="text-[#B7CCE3]">
                    BORE (B)
                  </label>
                  <span className="text-[#F4F8FC]">{boreMm.toFixed(1)} mm</span>
                </div>
                <input
                  id="eb3d-bore"
                  type="range"
                  min="70"
                  max="100"
                  step="0.5"
                  value={boreMm}
                  onChange={(e) => setBoreMm(Number(e.target.value))}
                  className="w-full accent-[#FFD23F] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono-telemetry mb-1">
                  <label htmlFor="eb3d-stroke" className="text-[#B7CCE3]">
                    STROKE (S)
                  </label>
                  <span className="text-[#F4F8FC]">{strokeMm.toFixed(1)} mm</span>
                </div>
                <input
                  id="eb3d-stroke"
                  type="range"
                  min="65"
                  max="105"
                  step="0.5"
                  value={strokeMm}
                  onChange={(e) => setStrokeMm(Number(e.target.value))}
                  className="w-full accent-[#FFD23F] cursor-pointer"
                />
              </div>

              <div>
                <span className="block text-xs font-mono-telemetry text-[#B7CCE3] mb-1.5">
                  CYLINDERS (N)
                </span>
                <div className="grid grid-cols-6 gap-1">
                  {CYLINDER_COUNT_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCylindersCount(n)}
                      aria-pressed={cylindersCount === n}
                      className={`min-h-[36px] rounded-sm border text-xs font-mono-telemetry cursor-pointer ${
                        cylindersCount === n
                          ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                          : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                {cylindersCount !== 4 && (
                  <p className="text-[11px] text-[#B7CCE3] mt-1">
                    Formula uses N={cylindersCount}; 3D bench displays the Inline-4 phasing assembly.
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#3D6A99]">
              {GEOMETRY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setBoreMm(preset.bore);
                    setStrokeMm(preset.stroke);
                  }}
                  className="min-h-[34px] px-2 py-1 rounded-sm bg-[#0B2F55] border border-[#3D6A99] hover:border-[#FFD23F] text-[11px] font-mono-telemetry text-[#B7CCE3] hover:text-[#F4F8FC] cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </section>

          <section className="bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-4 space-y-3">
            <h2 className="text-sm font-bold uppercase text-[#F4F8FC]">Component Inspector</h2>
            <div className="flex flex-wrap gap-1.5">
              {ENGINE_COMPONENTS.map((part) => {
                const active = selectedPart === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => setSelectedPart(part.id)}
                    className={`min-h-[36px] px-2.5 rounded-sm border text-[11px] font-mono-telemetry cursor-pointer ${
                      active
                        ? 'bg-[#14477A] border-[#FFD23F] text-[#FFD23F]'
                        : 'bg-[#0B2F55] border-[#3D6A99] text-[#B7CCE3] hover:text-[#F4F8FC]'
                    }`}
                  >
                    {part.code} · {part.name.split(' ')[0]}
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-sm bg-[#0B2F55] border border-[#3D6A99] border-l-2 border-l-[#FFD23F] space-y-1.5">
              <p className="text-[11px] font-mono-telemetry text-[#FFD23F]">
                ASSEMBLY {selectedMeta.code}
              </p>
              <h3 className="text-base font-bold uppercase text-[#F4F8FC]">{selectedMeta.name}</h3>
              <p className="text-xs text-[#F4F8FC] leading-relaxed">{selectedMeta.role}</p>
              <p className="text-[11px] text-[#B7CCE3] pt-1 border-t border-[#3D6A99]/60">
                {selectedMeta.specNote}
              </p>
            </div>
          </section>
        </aside>
      </div>

      <p className="flex items-start gap-2 text-xs text-[#B7CCE3] bg-[#0F3A66] border border-[#3D6A99] rounded-sm p-3.5">
        <Info className="w-4 h-4 text-[#FFD23F] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Educational engineering visualization:</strong> Procedural 3D inline-4 geometry driven by exact
          crank-slider kinematics and swept-volume math. Actual production engines vary by compression ratio, valve
          timing, and block architecture.
        </span>
      </p>
    </div>
  );
}
