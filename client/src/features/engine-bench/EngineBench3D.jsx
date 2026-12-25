import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AlertTriangle,
  Box,
  Camera,
  Eye,
  EyeOff,
  Flame,
  Info,
  Layers,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sliders,
  StepForward,
  Wrench,
} from 'lucide-react';
import {
  computeDisplacement,
  getEngineState,
} from '../../utils/engineKinematics.js';
import InlineFourScene from './InlineFourScene.jsx';
import {
  CYLINDER_COUNT_OPTIONS,
  ENGINE_COMPONENTS,
  GEOMETRY_PRESETS,
  getCameraPresets,
} from './enginePartsData.js';

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bp-gold focus-visible:ring-offset-2 focus-visible:ring-offset-bp-ground';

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
        <div className="h-[430px] sm:h-[500px] flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#08090C] text-bp-muted">
          <p className="text-sm font-mono-telemetry text-bp-gold">
            3D WebGL context unavailable on this device
          </p>
          <p className="text-xs max-w-md">
            Switch to the precision 2D CAD Cutaway mode to inspect the same crank-slider kinematics without WebGL.
          </p>
          {this.props.onFallback && (
            <button
              type="button"
              onClick={this.props.onFallback}
              className={`min-h-[44px] px-4 rounded-sm bg-bp-panel border border-bp-gold text-xs font-mono-telemetry text-bp-ink cursor-pointer ${FOCUS_RING}`}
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
  intake: 'text-bp-mint border-bp-mint/50 bg-bp-mint/10',
  compression: 'text-bp-muted border-bp-line-control bg-bp-ground',
  power: 'text-bp-gold border-bp-gold/70 bg-[#FF6B00]/25',
  exhaust: 'text-[#FFB37A] border-[#FF7A14]/50 bg-[#FF7A14]/15',
};

const SIDEBAR_TABS = [
  { id: 'inspector', label: 'Inspector', icon: Wrench },
  { id: 'geometry', label: 'Geometry', icon: Sliders },
  { id: 'layers', label: 'Layers', icon: Layers },
];

const ASSEMBLY_LAYERS = [
  { key: 'block', label: 'Block & Honed Liners' },
  { key: 'valvetrain', label: 'DOHC, Springs & Timing' },
  { key: 'pistons', label: 'Pistons & Forged Rods' },
  { key: 'crankshaft', label: 'Crankshaft & Flywheel' },
  { key: 'manifolds', label: 'Intake & Exhaust Headers' },
];

export default function EngineBench3D({
  onSwitchTo2D,
  prefersReducedMotion = false,
  boreMm: controlledBoreMm,
  setBoreMm: setControlledBoreMm,
  strokeMm: controlledStrokeMm,
  setStrokeMm: setControlledStrokeMm,
  rpmVis: controlledRpmVis,
  setRpmVis: setControlledRpmVis,
  exploded: controlledExploded,
  setExploded: setControlledExploded,
  selectedPart: controlledSelectedPart,
  setSelectedPart: setControlledSelectedPart,
  cylindersCount: controlledCylindersCount,
  setCylindersCount: setControlledCylindersCount,
}) {
  // Local fallbacks if component is ever rendered standalone without lifted props
  const [localBoreMm, setLocalBoreMm] = useState(86);
  const [localStrokeMm, setLocalStrokeMm] = useState(86);
  const [localRpmVis, setLocalRpmVis] = useState(45);
  const [localExploded, setLocalExploded] = useState(false);
  const [localSelectedPart, setLocalSelectedPart] = useState('piston');
  const [localCylindersCount, setLocalCylindersCount] = useState(4);

  const boreMm = controlledBoreMm ?? localBoreMm;
  const setBoreMm = setControlledBoreMm ?? setLocalBoreMm;
  const strokeMm = controlledStrokeMm ?? localStrokeMm;
  const setStrokeMm = setControlledStrokeMm ?? setLocalStrokeMm;
  const rpmVis = controlledRpmVis ?? localRpmVis;
  const setRpmVis = setControlledRpmVis ?? setLocalRpmVis;
  const exploded = controlledExploded ?? localExploded;
  const setExploded = setControlledExploded ?? setLocalExploded;
  const selectedPart = controlledSelectedPart ?? localSelectedPart;
  const setSelectedPart = setControlledSelectedPart ?? setLocalSelectedPart;
  const cylindersCount = controlledCylindersCount ?? localCylindersCount;
  const setCylindersCount = setControlledCylindersCount ?? setLocalCylindersCount;

  const angleRef = useRef(405);
  const [telemetryAngle, setTelemetryAngle] = useState(405);
  const [running, setRunning] = useState(!prefersReducedMotion);
  const [xrayBlock, setXrayBlock] = useState(true);
  const [activeTab, setActiveTab] = useState('inspector');
  const [cameraPresetId, setCameraPresetId] = useState('hero');
  const [customCameraTarget, setCustomCameraTarget] = useState(null);
  const [focusedCylinder, setFocusedCylinder] = useState(null);
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [showOrbitHint, setShowOrbitHint] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const canvasDomRef = useRef(null);
  const contextHandlersRef = useRef(null);

  const [visibility, setVisibility] = useState({
    block: false,
    valvetrain: true,
    pistons: true,
    crankshaft: true,
    manifolds: false,
  });

  // Clean up WebGL context listeners on unmount
  useEffect(() => {
    return () => {
      const dom = canvasDomRef.current;
      const handlers = contextHandlersRef.current;
      if (dom && handlers) {
        dom.removeEventListener('webglcontextlost', handlers.onLost);
        dom.removeEventListener('webglcontextrestored', handlers.onRestored);
      }
    };
  }, []);

  const handleCanvasCreated = useCallback(({ gl }) => {
    const dom = gl.domElement;
    if (canvasDomRef.current && contextHandlersRef.current) {
      canvasDomRef.current.removeEventListener('webglcontextlost', contextHandlersRef.current.onLost);
      canvasDomRef.current.removeEventListener('webglcontextrestored', contextHandlersRef.current.onRestored);
    }
    const onLost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    dom.addEventListener('webglcontextlost', onLost, false);
    dom.addEventListener('webglcontextrestored', onRestored, false);
    canvasDomRef.current = dom;
    contextHandlersRef.current = { onLost, onRestored };
  }, []);

  const handleTelemetryTick = useCallback((ang) => {
    setTelemetryAngle(ang);
  }, []);

  const cameraPresets = useMemo(() => getCameraPresets(cylindersCount), [cylindersCount]);
  const activeCameraPreset = useMemo(() => {
    if (customCameraTarget) {
      return { ...customCameraTarget, _trigger: cameraTrigger };
    }
    const found = cameraPresets.find((p) => p.id === cameraPresetId) || cameraPresets[0];
    return { ...found, _trigger: cameraTrigger };
  }, [cameraPresets, cameraPresetId, customCameraTarget, cameraTrigger]);

  const displacement = useMemo(
    () => computeDisplacement(boreMm, strokeMm, cylindersCount),
    [boreMm, strokeMm, cylindersCount]
  );

  const engineState = useMemo(
    () => getEngineState(telemetryAngle, strokeMm, cylindersCount),
    [telemetryAngle, strokeMm, cylindersCount]
  );

  const selectedMeta =
    ENGINE_COMPONENTS.find((p) => p.id === selectedPart) || ENGINE_COMPONENTS[2];
  const isSelectedLayerHidden =
    selectedMeta?.layerKey && !visibility[selectedMeta.layerKey];

  const handleResetView = useCallback(() => {
    setCustomCameraTarget(null);
    setFocusedCylinder(null);
    setCameraPresetId('hero');
    setCameraTrigger((t) => t + 1);
  }, []);

  const handleSelectCameraPreset = useCallback((presetId) => {
    setCustomCameraTarget(null);
    setFocusedCylinder(null);
    setCameraPresetId(presetId);
    setCameraTrigger((t) => t + 1);
  }, []);

  const handleToggleXray = useCallback(() => {
    setXrayBlock((prev) => {
      const next = !prev;
      if (next) {
        setVisibility((vis) => (vis.block ? vis : { ...vis, block: true }));
      }
      return next;
    });
  }, []);

  const handleSelectPartFromInspector = useCallback((partId) => {
    setSelectedPart(partId);
    const meta = ENGINE_COMPONENTS.find((p) => p.id === partId);
    if (meta?.layerKey) {
      setVisibility((prev) => (prev[meta.layerKey] ? prev : { ...prev, [meta.layerKey]: true }));
    }
  }, [setSelectedPart]);

  const handleSelectPartFromScene = useCallback((partId) => {
    setSelectedPart(partId);
    setActiveTab('inspector');
  }, [setSelectedPart]);

  const stepAngle = useCallback((deltaDeg) => {
    setRunning(false);
    const next = (((angleRef.current + deltaDeg) % 720) + 720) % 720;
    angleRef.current = next;
    setTelemetryAngle(next);
  }, []);

  const handleNextStroke = useCallback(() => {
    setRunning(false);
    const next = (Math.floor(angleRef.current / 180) * 180 + 225) % 720;
    angleRef.current = next;
    setTelemetryAngle(next);
  }, []);

  function handleSelectCylinders(count) {
    setCylindersCount(count);
    setCustomCameraTarget(null);
    setFocusedCylinder(null);
    setCameraPresetId('hero');
    setCameraTrigger((t) => t + 1);
  }

  function handleApplyPreset(preset) {
    setBoreMm(preset.bore);
    setStrokeMm(preset.stroke);
    if (preset.cylinders) {
      setCylindersCount(preset.cylinders);
      setCustomCameraTarget(null);
      setFocusedCylinder(null);
      setCameraPresetId('hero');
      setCameraTrigger((t) => t + 1);
    }
  }

  function handleFocusCylinder(cyl) {
    const boreR = (boreMm / 100) * 0.44;
    const spacing = Math.max(1.06, boreR * 2.52);
    const throwCount = engineState.config.crankThrowsDeg.length;
    const isV8 = engineState.config.layout === 'v8';
    const xPos =
      (cyl.throwIndex - (throwCount - 1) / 2) * spacing + (isV8 ? cyl.bank * 0.085 : 0);
    const zSign = isV8 ? (cyl.bank < 0 ? -1 : 1) : 1;

    setFocusedCylinder(cyl.number);
    setSelectedPart('piston');
    setVisibility((prev) => (prev.pistons ? prev : { ...prev, pistons: true }));
    setCustomCameraTarget({
      id: `cyl-${cyl.number}`,
      position: [xPos - 1.5, 1.15, 2.85 * zSign],
      target: [xPos, 0.45, 0],
    });
    setCameraTrigger((t) => t + 1);
  }

  function handleResetAll() {
    setRunning(!prefersReducedMotion);
    angleRef.current = 405;
    setTelemetryAngle(405);
    setBoreMm(86);
    setStrokeMm(86);
    setCylindersCount(4);
    setRpmVis(45);
    setExploded(false);
    setXrayBlock(true);
    setSelectedPart('piston');
    setCustomCameraTarget(null);
    setFocusedCylinder(null);
    setCameraPresetId('hero');
    setCameraTrigger((t) => t + 1);
    setVisibility({
      block: false,
      valvetrain: true,
      pistons: true,
      crankshaft: true,
      manifolds: false,
    });
  }

  function toggleLayer(key) {
    setVisibility((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Keyboard shortcuts (Space, ArrowLeft/ArrowRight, 1-5, E, X, R)
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setRunning((r) => !r);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepAngle(-15);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepAngle(15);
      } else if (e.key === 'e' || e.key === 'E') {
        setExploded((ex) => !ex);
      } else if (e.key === 'x' || e.key === 'X') {
        handleToggleXray();
      } else if (e.key === 'r' || e.key === 'R') {
        handleResetView();
      } else if (e.key >= '1' && e.key <= '5') {
        const preset = cameraPresets[Number(e.key) - 1];
        if (preset) {
          handleSelectCameraPreset(preset.id);
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cameraPresets, handleResetView, handleSelectCameraPreset, handleToggleXray, setExploded, stepAngle]);

  const dismissOrbitHint = useCallback(() => {
    setShowOrbitHint(false);
  }, []);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Primary: Wide 3D Viewport + Live Multi-Cylinder Phasing (First on mobile/tablet) */}
        <section className="xl:col-span-8 order-first xl:order-none space-y-4">
          <div className="bg-bp-panel border border-bp-line rounded-sm p-3.5 space-y-3">
            {/* Viewport Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry border-b border-bp-line pb-2.5">
              <span className="text-bp-ink uppercase">
                {engineState.config.label} · FIRING {engineState.config.firingOrder}
              </span>
              <span className="text-bp-gold tabular-nums">
                CRANK {String(Math.round(telemetryAngle)).padStart(3, '0')}° · CAM{' '}
                {String(Math.round((telemetryAngle / 2) % 360)).padStart(3, '0')}°
              </span>
            </div>

            {/* 3D WebGL Canvas */}
            <div
              className="relative h-[430px] sm:h-[500px] w-full rounded-sm overflow-hidden border border-bp-line bg-[#08090C]"
              onPointerDown={dismissOrbitHint}
              onWheel={dismissOrbitHint}
            >
              {contextLost ? (
                <div
                  role="alert"
                  className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#08090C] text-bp-muted"
                >
                  <AlertTriangle className="w-7 h-7 text-bp-gold" aria-hidden="true" />
                  <p className="text-sm font-mono-telemetry text-bp-gold">
                    3D WebGL context was lost
                  </p>
                  <p className="text-xs max-w-md">
                    Your browser or GPU temporarily reclaimed the WebGL context. Reload the 3D viewport or switch to 2D CAD Cutaway.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setContextLost(false);
                        setCanvasKey((k) => k + 1);
                      }}
                      className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-panel border border-bp-gold text-xs font-mono-telemetry text-bp-ink hover:bg-bp-panel-elevated cursor-pointer ${FOCUS_RING}`}
                    >
                      <RefreshCw className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                      <span>Reload 3D Viewport</span>
                    </button>
                    {onSwitchTo2D && (
                      <button
                        type="button"
                        onClick={onSwitchTo2D}
                        className={`inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sm bg-bp-ground border border-bp-line-control text-xs font-mono-telemetry text-bp-ink hover:border-bp-gold cursor-pointer ${FOCUS_RING}`}
                      >
                        <span>Switch to 2D Cutaway</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <WebGLErrorBoundary onFallback={onSwitchTo2D}>
                  <Canvas
                    key={canvasKey}
                    camera={{ position: activeCameraPreset.position, fov: 40, near: 0.1, far: 80 }}
                    dpr={[1, 2]}
                    onCreated={handleCanvasCreated}
                  >
                    <InlineFourScene
                      angleRef={angleRef}
                      running={running}
                      rpmVis={rpmVis}
                      boreMm={boreMm}
                      strokeMm={strokeMm}
                      cylindersCount={cylindersCount}
                      exploded={exploded}
                      xrayBlock={xrayBlock}
                      selectedPart={selectedPart}
                      onSelectPart={handleSelectPartFromScene}
                      visibility={visibility}
                      cameraPreset={activeCameraPreset}
                      onTelemetryTick={handleTelemetryTick}
                      prefersReducedMotion={prefersReducedMotion}
                    />
                  </Canvas>
                </WebGLErrorBoundary>
              )}

              {showOrbitHint && !contextLost && (
                <p className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-sm bg-bp-ground/90 border border-bp-line text-[11px] font-mono-telemetry text-bp-muted">
                  Drag to orbit · Scroll to zoom · Click any assembly to inspect
                </p>
              )}

              {/* Stroke Legend matching 2D mode */}
              <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex flex-wrap items-center gap-2 text-[10px] font-mono-telemetry">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#08090C]/90 border border-bp-mint/50 text-bp-mint">
                  Intake Charge
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#08090C]/90 border border-bp-line-control text-bp-muted">
                  Compression
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-[#08090C]/90 border border-[#FF7A14]/60 text-bp-gold">
                  <Flame className="w-3 h-3 text-[#FF7A14]" aria-hidden="true" />
                  Combustion &amp; Exhaust Heat
                </span>
              </div>
            </div>

            {/* Camera Presets + Reset View */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Camera presets">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono-telemetry text-bp-muted">
                  <Camera className="w-3.5 h-3.5 text-bp-gold" aria-hidden="true" />
                  VIEW:
                </span>
                {cameraPresets.map((preset) => {
                  const active = !customCameraTarget && cameraPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectCameraPreset(preset.id)}
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                        active
                          ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                          : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                      }`}
                    >
                      <span>{preset.label}</span>
                      <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                        {preset.shortcut}
                      </kbd>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleResetView}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-xs font-mono-telemetry text-bp-muted hover:text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset View</span>
                <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                  R
                </kbd>
              </button>
            </div>
          </div>

          {/* Synchronized Multi-Cylinder Firing-Order Strip (Clickable to focus cylinder) */}
          <div className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-telemetry">
              <span className="text-bp-gold uppercase tracking-wider">
                Live 4-Stroke Phasing ({engineState.config.firingIntervalDeg}° Firing Interval)
              </span>
              <span className="text-bp-muted">
                ORDER: {engineState.config.firingOrder} · Click a cylinder to focus
              </span>
            </div>
            <div
              className={`grid gap-2 ${
                cylindersCount <= 2
                  ? 'grid-cols-2'
                  : cylindersCount === 3
                    ? 'grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {engineState.cylinders.map((cyl) => {
                const isFocused = focusedCylinder === cyl.number;
                return (
                  <button
                    key={cyl.number}
                    type="button"
                    onClick={() => handleFocusCylinder(cyl)}
                    aria-pressed={isFocused}
                    className={`min-h-[44px] p-2.5 rounded-sm border text-left space-y-1.5 cursor-pointer transition-colors ${FOCUS_RING} ${
                      isFocused
                        ? 'bg-bp-panel-elevated border-bp-gold'
                        : 'bg-bp-ground border-bp-line-control hover:border-bp-gold'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono-telemetry">
                      <span className="text-bp-ink font-semibold">
                        CYL {cyl.number}
                        {cyl.bank !== 0 ? (cyl.bank < 0 ? ' L' : ' R') : ''}
                      </span>
                      <span className="text-bp-muted tabular-nums">
                        {String(Math.round(cyl.kinematics.cycleAngleDeg)).padStart(3, '0')}°
                      </span>
                    </div>
                    <span
                      className={`inline-block w-full text-center px-2 py-0.5 rounded-sm border text-[10px] font-mono-telemetry uppercase ${
                        STROKE_BADGE_COLORS[cyl.kinematics.stroke.id]
                      }`}
                    >
                      {cyl.kinematics.stroke.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Secondary: Compact Cycle Controls + Tabbed Inspector / Geometry / Layers */}
        <aside className="xl:col-span-4 space-y-4">
          {/* Always-Accessible Playback & Viewport Modes */}
          <section className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-gold">
                Cycle Controls
              </h2>
              <button
                type="button"
                onClick={handleResetAll}
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-ink text-xs font-mono-telemetry text-bp-muted hover:text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset All</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                aria-pressed={running}
                className={`col-span-2 inline-flex items-center justify-center gap-2 min-h-[44px] px-3 rounded-sm bg-bp-ground border border-bp-gold hover:bg-bp-panel-elevated text-xs font-mono-telemetry text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                    <span>Pause Simulation</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 text-bp-gold" aria-hidden="true" />
                    <span>Run Simulation</span>
                  </>
                )}
                <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                  Space
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => stepAngle(-15)}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-ink text-xs font-mono-telemetry text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                <SkipBack className="w-3.5 h-3.5 text-bp-muted" aria-hidden="true" />
                <span>-15°</span>
                <kbd className="hidden sm:inline-flex items-center justify-center px-1 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                  ←
                </kbd>
              </button>

              <button
                type="button"
                onClick={() => stepAngle(15)}
                className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-ink text-xs font-mono-telemetry text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                <StepForward className="w-3.5 h-3.5 text-bp-muted" aria-hidden="true" />
                <span>+15°</span>
                <kbd className="hidden sm:inline-flex items-center justify-center px-1 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                  →
                </kbd>
              </button>

              <button
                type="button"
                onClick={handleNextStroke}
                className={`col-span-2 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-ink text-xs font-mono-telemetry text-bp-ink cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                <SkipForward className="w-3.5 h-3.5 text-bp-muted" aria-hidden="true" />
                <span>Next Stroke (+180°)</span>
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs font-mono-telemetry mb-1">
                <label htmlFor="eb3d-rpm" className="text-bp-muted">
                  SPEED (SLOW-MO)
                </label>
                <span className="text-bp-ink tabular-nums">{rpmVis} RPM</span>
              </div>
              <input
                id="eb3d-rpm"
                type="range"
                min="10"
                max="140"
                step="5"
                value={rpmVis}
                onChange={(e) => setRpmVis(Number(e.target.value))}
                className="w-full accent-[#FF3B30] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2 pt-2 border-t border-bp-line">
              <button
                type="button"
                onClick={handleToggleXray}
                aria-pressed={xrayBlock && visibility.block}
                className={`w-full inline-flex items-center justify-between min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                  xrayBlock && visibility.block
                    ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                    : 'bg-bp-ground border-bp-line-control text-bp-ink hover:border-bp-gold'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Box className="w-4 h-4" aria-hidden="true" />
                  <span>X-Ray Cylinder Block</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span>{xrayBlock && visibility.block ? 'ON' : 'OFF'}</span>
                  <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                    X
                  </kbd>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setExploded((e) => !e)}
                aria-pressed={exploded}
                className={`w-full inline-flex items-center justify-between min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                  exploded
                    ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                    : 'bg-bp-ground border-bp-line-control text-bp-ink hover:border-bp-gold'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Layers className="w-4 h-4" aria-hidden="true" />
                  <span>Exploded View</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span>{exploded ? 'OPEN' : 'ASSEMBLED'}</span>
                  <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] rounded-xs bg-bp-panel border border-bp-line text-bp-muted">
                    E
                  </kbd>
                </span>
              </button>
            </div>
          </section>

          {/* Tabbed Inspector / Geometry / Layers Panel */}
          <section className="bg-bp-panel border border-bp-line rounded-sm p-4 space-y-4">
            <div
              className="grid grid-cols-3 gap-2"
              role="tablist"
              aria-label="Engine bench control panels"
            >
              {SIDEBAR_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`eb3d-tab-${tab.id}`}
                    aria-selected={active}
                    aria-controls={`eb3d-panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                      active
                        ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                        : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Component Inspector */}
            {activeTab === 'inspector' && (
              <div
                id="eb3d-panel-inspector"
                role="tabpanel"
                aria-labelledby="eb3d-tab-inspector"
                className="space-y-3"
              >
                <div className="flex flex-wrap gap-2" role="group" aria-label="Engine assemblies">
                  {ENGINE_COMPONENTS.map((part) => {
                    const active = selectedPart === part.id;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => handleSelectPartFromInspector(part.id)}
                        aria-pressed={active}
                        className={`min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                          active
                            ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                            : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                        }`}
                      >
                        {part.code} · {part.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>

                <div className="p-3.5 rounded-sm bg-bp-ground border border-bp-line border-l-2 border-l-bp-gold space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-mono-telemetry text-bp-gold">
                      ASSEMBLY {selectedMeta.code}
                    </p>
                    {isSelectedLayerHidden && (
                      <button
                        type="button"
                        onClick={() => toggleLayer(selectedMeta.layerKey)}
                        className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-sm bg-bp-panel border border-bp-gold text-[11px] font-mono-telemetry text-bp-gold hover:bg-bp-panel-elevated cursor-pointer ${FOCUS_RING}`}
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Layer hidden — Show</span>
                      </button>
                    )}
                  </div>
                  <h3 className="text-base font-bold uppercase text-bp-ink">{selectedMeta.name}</h3>
                  <p className="text-xs text-bp-ink leading-relaxed">{selectedMeta.role}</p>
                  <p className="text-[11px] text-bp-muted pt-1.5 border-t border-bp-line/60">
                    {selectedMeta.specNote}
                  </p>
                </div>
              </div>
            )}

            {/* Tab 2: Live Displacement & Geometry */}
            {activeTab === 'geometry' && (
              <div
                id="eb3d-panel-geometry"
                role="tabpanel"
                aria-labelledby="eb3d-tab-geometry"
                className="space-y-4"
              >
                <div>
                  <p className="text-xs font-mono-telemetry uppercase tracking-wider text-bp-gold">
                    Live Geometry Calculation
                  </p>
                  <p className="text-3xl font-bold font-mono-telemetry text-bp-ink mt-1 tabular-nums">
                    {displacement.totalCc.toLocaleString()} cc{' '}
                    <span className="text-base font-normal text-bp-muted">
                      ({displacement.totalLiters.toFixed(2)} L)
                    </span>
                  </p>
                  <p className="text-[11px] font-mono-telemetry text-bp-muted mt-1 tabular-nums">
                    {displacement.perCylinderCc} cc/cyl × {cylindersCount} · {displacement.architecture}
                  </p>
                </div>

                <div className="space-y-3 pt-1">
                  <div>
                    <div className="flex justify-between text-xs font-mono-telemetry mb-1">
                      <label htmlFor="eb3d-bore" className="text-bp-muted">
                        BORE (B) · 60–115 mm
                      </label>
                      <span className="text-bp-ink tabular-nums">{boreMm.toFixed(1)} mm</span>
                    </div>
                    <input
                      id="eb3d-bore"
                      type="range"
                      min="60"
                      max="115"
                      step="0.5"
                      value={boreMm}
                      onChange={(e) => setBoreMm(Number(e.target.value))}
                      className="w-full accent-[#FF3B30] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono-telemetry mb-1">
                      <label htmlFor="eb3d-stroke" className="text-bp-muted">
                        STROKE (S) · 55–115 mm
                      </label>
                      <span className="text-bp-ink tabular-nums">{strokeMm.toFixed(1)} mm</span>
                    </div>
                    <input
                      id="eb3d-stroke"
                      type="range"
                      min="55"
                      max="115"
                      step="0.5"
                      value={strokeMm}
                      onChange={(e) => setStrokeMm(Number(e.target.value))}
                      className="w-full accent-[#FF3B30] cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono-telemetry mb-1.5">
                      <span className="text-bp-muted">CYLINDERS (N)</span>
                      <span className="text-bp-gold">
                        {engineState.config.layout === 'v8' ? '90° V8' : `Inline-${cylindersCount}`}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-2" role="group" aria-label="Cylinder count">
                      {CYLINDER_COUNT_OPTIONS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => handleSelectCylinders(n)}
                          aria-pressed={cylindersCount === n}
                          className={`min-h-[44px] rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                            cylindersCount === n
                              ? 'bg-bp-panel-elevated border-bp-gold text-bp-gold'
                              : 'bg-bp-ground border-bp-line-control text-bp-muted hover:text-bp-ink hover:border-bp-ink'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-bp-line">
                  <p className="text-[11px] font-mono-telemetry text-bp-muted uppercase">
                    Real-World Engine Presets
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {GEOMETRY_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={`min-h-[44px] px-2.5 py-1.5 rounded-sm bg-bp-ground border border-bp-line-control hover:border-bp-gold text-[11px] font-mono-telemetry text-bp-muted hover:text-bp-ink cursor-pointer text-left truncate transition-colors ${FOCUS_RING}`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Assembly Visibility Layers */}
            {activeTab === 'layers' && (
              <div
                id="eb3d-panel-layers"
                role="tabpanel"
                aria-labelledby="eb3d-tab-layers"
                className="space-y-2"
              >
                <p className="text-xs text-bp-muted">
                  Toggle individual mechanical assemblies to isolate internal timing and combustion pathways.
                </p>
                <div className="space-y-2 pt-1">
                  {ASSEMBLY_LAYERS.map((item) => {
                    const visible = visibility[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleLayer(item.key)}
                        aria-pressed={visible}
                        className={`w-full flex items-center justify-between min-h-[44px] px-3 rounded-sm border text-xs font-mono-telemetry cursor-pointer transition-colors ${FOCUS_RING} ${
                          visible
                            ? 'bg-bp-ground border-bp-line-control text-bp-ink hover:border-bp-gold'
                            : 'bg-bp-ground/50 border-bp-line/50 text-bp-muted/70 hover:text-bp-ink'
                        }`}
                      >
                        <span>{item.label}</span>
                        {visible ? (
                          <Eye className="w-4 h-4 text-bp-mint" aria-hidden="true" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-bp-muted/60" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </aside>
      </div>

      <p className="flex items-start gap-2 text-xs text-bp-muted bg-bp-panel border border-bp-line rounded-sm p-3.5">
        <Info className="w-4 h-4 text-bp-gold shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong>Educational engineering visualization:</strong> Procedural 3D multi-cylinder geometry (I1 through 90°
          Cross-Plane V8, 155 cc to 9.56 L) driven by exact crank-slider kinematics and swept-volume math. Thermal glow
          illustrates firing-order timing rather than a CFD combustion simulation.
        </span>
      </p>
    </div>
  );
}
