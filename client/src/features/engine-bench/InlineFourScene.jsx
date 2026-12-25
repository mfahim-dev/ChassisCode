import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import { getCylinderKinematics, getEngineConfig } from '../../utils/engineKinematics.js';
import { createCombustionMaterial } from './combustionShader.js';
import {
  createCamLobeGeometry,
  createCounterweightGeometry,
  createHelicalSpringGeometry,
  createRunnerGeometry,
  createTimingChainCurve,
  createToothedGearGeometry,
} from './proceduralGeometries.js';

const CHAIN_LINKS_PER_BANK = 56;
const _chainPos = new THREE.Vector3();
const _chainTan = new THREE.Vector3();
const _chainUp = new THREE.Vector3(1, 0, 0);
const _chainMat = new THREE.Matrix4();
const _chainQuat = new THREE.Quaternion();
const _chainScale = new THREE.Vector3(1, 1, 1);

const SCENE_BG_HEX = '#08090C';
const SELECT_GLOW_COLOR = new THREE.Color('#FF3B30');
const HOVER_GLOW_COLOR = new THREE.Color('#22D3EE');
const ZERO_GLOW_COLOR = new THREE.Color('#000000');
const EXHAUST_HEAT_COLOR = new THREE.Color('#FF5200');

function CameraRig({ cameraPreset, controlsRef, prefersReducedMotion }) {
  const { camera } = useThree();

  useEffect(() => {
    if (!cameraPreset) return;
    const [px, py, pz] = cameraPreset.position;
    const [tx, ty, tz] = cameraPreset.target;

    gsap.killTweensOf(camera.position);
    if (controlsRef.current) {
      gsap.killTweensOf(controlsRef.current.target);
    }

    if (prefersReducedMotion) {
      camera.position.set(px, py, pz);
      if (controlsRef.current) {
        controlsRef.current.target.set(tx, ty, tz);
        controlsRef.current.update();
      }
      return;
    }

    gsap.to(camera.position, {
      x: px,
      y: py,
      z: pz,
      duration: 0.75,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: tx,
        y: ty,
        z: tz,
        duration: 0.75,
        ease: 'power2.out',
        overwrite: 'auto',
        onUpdate: () => controlsRef.current?.update(),
      });
    }
  }, [cameraPreset, camera, controlsRef, prefersReducedMotion]);

  return null;
}

export default function InlineFourScene({
  angleRef,
  running,
  rpmVis,
  boreMm,
  strokeMm,
  cylindersCount = 4,
  exploded,
  xrayBlock,
  selectedPart,
  onSelectPart,
  visibility,
  cameraPreset,
  onTelemetryTick,
  prefersReducedMotion = false,
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef(null);
  const explodeProgress = useRef({ value: exploded ? 1 : 0 });
  const lastTelemetryTime = useRef(0);
  const [hoveredPart, setHoveredPart] = useState(null);

  // Refs synced for 60fps useFrame access without triggering material recreation
  const selectedPartRef = useRef(selectedPart);
  const hoveredPartRef = useRef(hoveredPart);
  selectedPartRef.current = selectedPart;
  hoveredPartRef.current = hoveredPart;

  // Reset cursor cleanly on unmount
  useEffect(() => {
    const dom = gl.domElement;
    dom.style.cursor = 'grab';
    return () => {
      dom.style.cursor = 'auto';
    };
  }, [gl]);

  const handleOrbitStart = useCallback(() => {
    gsap.killTweensOf(camera.position);
    if (controlsRef.current) {
      gsap.killTweensOf(controlsRef.current.target);
    }
  }, [camera]);

  const config = useMemo(() => getEngineConfig(cylindersCount), [cylindersCount]);
  const isV8 = config.layout === 'v8';
  const throwCount = config.crankThrowsDeg.length;

  // Dynamic dimensions scaled to Bore & Stroke (1 unit ≈ 100 mm)
  const dims = useMemo(() => {
    const boreR = (boreMm / 100) * 0.44;
    const spacing = Math.max(1.06, boreR * 2.52);
    const strokeUnits = strokeMm / 100;
    const crankR = strokeUnits / 2;
    const rodLen = strokeUnits * 1.75;
    const crankCenterY = -1.08;
    const tdcLocalY = crankR + rodLen;
    const pistonCrownH = 0.22;
    const deckLocalY = tdcLocalY + pistonCrownH + 0.14;
    const camLocalY = deckLocalY + 0.72;
    const blockLen = throwCount * spacing + 0.55;
    const throwX = Array.from(
      { length: throwCount },
      (_, i) => (i - (throwCount - 1) / 2) * spacing
    );
    return {
      boreR,
      spacing,
      strokeUnits,
      crankR,
      rodLen,
      crankCenterY,
      tdcLocalY,
      pistonCrownH,
      deckLocalY,
      camLocalY,
      blockLen,
      throwX,
    };
  }, [boreMm, strokeMm, throwCount]);

  // Precision machined procedural geometries
  const geos = useMemo(() => {
    const counterweight = createCounterweightGeometry(dims.crankR);
    const camLobe = createCamLobeGeometry();
    const camGear = createToothedGearGeometry(0.39, 32, 0.085, 0.09, 5);
    const crankGear = createToothedGearGeometry(0.24, 16, 0.11, 0.1, 0);
    const valveSpring = createHelicalSpringGeometry(0.056, 0.27, 5.5, 0.012);
    const intakeRunner = createRunnerGeometry(
      [0, dims.deckLocalY + 0.18, dims.boreR * 0.65],
      [0, dims.deckLocalY + 0.28, dims.boreR + 0.34],
      [0, dims.deckLocalY + 0.22, dims.boreR + 0.62],
      0.09
    );
    const exhaustRunner = createRunnerGeometry(
      [0, dims.deckLocalY + 0.16, -(dims.boreR * 0.65)],
      [0, dims.deckLocalY + 0.08, -(dims.boreR + 0.42)],
      [0, dims.deckLocalY - 0.18, -(dims.boreR + 0.72)],
      0.084
    );

    const banks = isV8 ? [-Math.PI / 4, Math.PI / 4] : [0];
    const timingCurves = banks.map((bankRad) =>
      createTimingChainCurve(0, dims.camLocalY, 0.28, bankRad)
    );

    return {
      counterweight,
      camLobe,
      camGear,
      crankGear,
      valveSpring,
      intakeRunner,
      exhaustRunner,
      timingCurves,
    };
  }, [dims.crankR, dims.deckLocalY, dims.boreR, dims.camLocalY, isV8]);

  useEffect(() => {
    return () => {
      geos.counterweight.dispose();
      geos.camLobe.dispose();
      geos.camGear.dispose();
      geos.crankGear.dispose();
      geos.valveSpring.dispose();
      geos.intakeRunner.dispose();
      geos.exhaustRunner.dispose();
    };
  }, [geos]);

  // Per-cylinder GPU GLSL turbulent fire shaders
  const fireMaterials = useMemo(
    () => config.cylinders.map((c, i) => createCombustionMaterial(i * 0.37 + 0.11)),
    [config.cylinders]
  );

  useEffect(() => {
    return () => {
      fireMaterials.forEach((m) => m.dispose());
    };
  }, [fireMaterials]);

  // Subtle blueprint CAD datum floor grid
  const datumGrid = useMemo(() => {
    const grid = new THREE.GridHelper(18, 36, '#2E3444', '#1E222D');
    const mats = Array.isArray(grid.material) ? grid.material : [grid.material];
    mats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.26;
      m.depthWrite = false;
    });
    return grid;
  }, []);

  useEffect(() => {
    return () => {
      datumGrid.geometry.dispose();
      if (Array.isArray(datumGrid.material)) {
        datumGrid.material.forEach((m) => m.dispose());
      } else {
        datumGrid.material.dispose();
      }
    };
  }, [datumGrid]);

  // Sleek Dark-Chrome / Billet-Steel PBR Materials — allocated ONCE and mutated in place
  const materials = useMemo(
    () => ({
      blockGlass: new THREE.MeshPhysicalMaterial({
        color: '#0D2138',
        metalness: 0.2,
        roughness: 0.15,
        transmission: 0.62,
        transparent: true,
        opacity: 0.14,
        emissive: '#000000',
        emissiveIntensity: 0,
        depthWrite: false,
      }),
      linerGlass: new THREE.MeshPhysicalMaterial({
        color: '#9CB8D4',
        metalness: 0.15,
        roughness: 0.08,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      linerRim: new THREE.MeshStandardMaterial({
        color: '#6C7A89',
        metalness: 0.94,
        roughness: 0.16,
      }),
      piston: new THREE.MeshStandardMaterial({
        color: '#A9B4C0',
        metalness: 0.94,
        roughness: 0.18,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      pistonGroove: new THREE.MeshStandardMaterial({
        color: '#252C34',
        metalness: 0.9,
        roughness: 0.32,
      }),
      rod: new THREE.MeshStandardMaterial({
        color: '#7B8794',
        metalness: 0.95,
        roughness: 0.2,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      darkSteel: new THREE.MeshStandardMaterial({
        color: '#3A434E',
        metalness: 0.94,
        roughness: 0.24,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      chromeJournal: new THREE.MeshStandardMaterial({
        color: '#D8E0E8',
        metalness: 0.98,
        roughness: 0.1,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      billetCam: new THREE.MeshStandardMaterial({
        color: '#B6C1CC',
        metalness: 0.96,
        roughness: 0.13,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      camCap: new THREE.MeshStandardMaterial({
        color: '#47525E',
        metalness: 0.92,
        roughness: 0.24,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      springSteel: new THREE.MeshStandardMaterial({
        color: '#C8D2DC',
        metalness: 0.95,
        roughness: 0.16,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      chainSteel: new THREE.MeshStandardMaterial({
        color: '#5B6673',
        metalness: 0.94,
        roughness: 0.22,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      ceramic: new THREE.MeshStandardMaterial({
        color: '#E8EEF5',
        metalness: 0.12,
        roughness: 0.26,
      }),
      intakeAlloy: new THREE.MeshStandardMaterial({
        color: '#465669',
        metalness: 0.86,
        roughness: 0.26,
        transparent: true,
        opacity: 0.88,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
      exhaustAlloy: new THREE.MeshStandardMaterial({
        color: '#5A4A3F',
        metalness: 0.88,
        roughness: 0.28,
        emissive: '#000000',
        emissiveIntensity: 0,
      }),
    }),
    []
  );

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Update material highlights & X-Ray properties in place (zero shader recompilation / stutter)
  useEffect(() => {
    const applyHighlight = (mat, partId) => {
      if (selectedPart === partId) {
        mat.emissive.copy(SELECT_GLOW_COLOR);
        mat.emissiveIntensity = 0.24;
      } else if (hoveredPart === partId) {
        mat.emissive.copy(HOVER_GLOW_COLOR);
        mat.emissiveIntensity = 0.1;
      } else {
        mat.emissive.copy(ZERO_GLOW_COLOR);
        mat.emissiveIntensity = 0;
      }
    };

    materials.blockGlass.transmission = xrayBlock ? 0.62 : 0.1;
    materials.blockGlass.opacity = xrayBlock ? 0.14 : 0.68;
    materials.blockGlass.depthWrite = !xrayBlock;
    applyHighlight(materials.blockGlass, 'block');
    materials.blockGlass.needsUpdate = true;

    applyHighlight(materials.piston, 'piston');
    applyHighlight(materials.rod, 'rod');
    applyHighlight(materials.darkSteel, 'crankshaft');
    applyHighlight(materials.chromeJournal, 'crankshaft');
    applyHighlight(materials.billetCam, 'valvetrain');
    applyHighlight(materials.camCap, 'valvetrain');
    applyHighlight(materials.springSteel, 'valvetrain');
    applyHighlight(materials.chainSteel, 'valvetrain');
    applyHighlight(materials.intakeAlloy, 'manifolds');
    applyHighlight(materials.exhaustAlloy, 'manifolds');
  }, [materials, selectedPart, hoveredPart, xrayBlock]);

  // Refs for animated sub-assemblies
  const crankGroupRef = useRef(null);
  const crankAssemblyRef = useRef(null);
  const chainInstancedRefs = useRef([]);
  const bankHeadRefs = useRef([]);
  const bankIntakeCamRefs = useRef([]);
  const bankExhaustCamRefs = useRef([]);
  const bankIntakeManifoldRefs = useRef([]);
  const bankExhaustManifoldRefs = useRef([]);
  const combustionLightRef = useRef(null);

  const pistonRefs = useRef([]);
  const rodRefs = useRef([]);
  const intakeValveRefs = useRef([]);
  const exhaustValveRefs = useRef([]);
  const intakeSpringRefs = useRef([]);
  const exhaustSpringRefs = useRef([]);
  const flameMeshRefs = useRef([]);
  const sparkRefs = useRef([]);
  const exhaustPulseRefs = useRef([]);
  const intakePulseRefs = useRef([]);
  const exhaustRunnerMatRefs = useRef([]);

  // Smooth GSAP exploded-view animation (snaps immediately when prefersReducedMotion is on)
  useEffect(() => {
    gsap.killTweensOf(explodeProgress.current);
    const target = exploded ? 1 : 0;
    if (prefersReducedMotion) {
      explodeProgress.current.value = target;
      return;
    }
    gsap.to(explodeProgress.current, {
      value: target,
      duration: 0.75,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });
  }, [exploded, prefersReducedMotion]);

  const bankList = useMemo(
    () =>
      isV8
        ? [
            { id: 0, bank: -1, angleRad: -Math.PI / 4 },
            { id: 1, bank: 1, angleRad: Math.PI / 4 },
          ]
        : [{ id: 0, bank: 0, angleRad: 0 }],
    [isV8]
  );

  // 60 FPS mechanically exact kinematics + GLSL fire + moving roller timing chain
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (running) {
      angleRef.current = (angleRef.current + rpmVis * 6 * dt) % 720;
    }

    const baseAngle = angleRef.current;
    const elapsed = state.clock.elapsedTime;
    const exp = explodeProgress.current.value;
    const crankRad = (baseAngle * Math.PI) / 180;

    // Rotate crankshaft
    if (crankGroupRef.current) {
      crankGroupRef.current.rotation.x = crankRad;
    }
    if (crankAssemblyRef.current) {
      crankAssemblyRef.current.position.y = dims.crankCenterY - exp * 0.72;
    }

    // Animate individual roller timing chain links continuously around each bank's spline
    const chainOffset = ((baseAngle / 360) * 0.22) % 1;
    geos.timingCurves.forEach((curve, bIdx) => {
      const inst = chainInstancedRefs.current[bIdx];
      if (!inst) return;
      for (let i = 0; i < CHAIN_LINKS_PER_BANK; i += 1) {
        const u = (i / CHAIN_LINKS_PER_BANK + chainOffset) % 1;
        curve.getPointAt(u, _chainPos);
        curve.getTangentAt(u, _chainTan);
        _chainQuat.setFromUnitVectors(_chainUp, _chainTan);
        _chainMat.compose(_chainPos, _chainQuat, _chainScale);
        inst.setMatrixAt(i, _chainMat);
      }
      inst.instanceMatrix.needsUpdate = true;
    });

    // Rotate DOHC camshafts at 0.5x crank speed & apply bank exploded offsets
    const camRad = crankRad * 0.5;
    bankList.forEach((_, bIdx) => {
      if (bankHeadRefs.current[bIdx]) {
        bankHeadRefs.current[bIdx].position.y = exp * 0.9;
      }
      if (bankIntakeCamRefs.current[bIdx]) {
        bankIntakeCamRefs.current[bIdx].rotation.x = camRad;
      }
      if (bankExhaustCamRefs.current[bIdx]) {
        bankExhaustCamRefs.current[bIdx].rotation.x = camRad + Math.PI * 0.5;
      }
      if (bankIntakeManifoldRefs.current[bIdx]) {
        bankIntakeManifoldRefs.current[bIdx].position.z = exp * 0.75;
      }
      if (bankExhaustManifoldRefs.current[bIdx]) {
        bankExhaustManifoldRefs.current[bIdx].position.z = -exp * 0.85;
      }
    });

    let hottestIntensity = 0;
    let hottestWorldPos = null;
    const valveAngleRad = (18 * Math.PI) / 180;
    const isManifoldsSelected = selectedPartRef.current === 'manifolds';
    const isManifoldsHovered = hoveredPartRef.current === 'manifolds';

    // Per-cylinder kinematics, canted valve actuation, GLSL turbulent fire & exhaust flow
    config.cylinders.forEach((cyl, idx) => {
      const kin = getCylinderKinematics(baseAngle + cyl.phaseOffsetDeg, strokeMm);
      const bankRad = (cyl.bankAngleDeg * Math.PI) / 180;

      const pinTheta = (kin.cycleAngleDeg * Math.PI) / 180;
      const pinLocalZ = Math.sin(pinTheta) * dims.crankR;
      const pinLocalY = Math.cos(pinTheta) * dims.crankR;

      const pistonLocalY =
        pinLocalY + Math.sqrt(Math.max(0.001, dims.rodLen * dims.rodLen - pinLocalZ * pinLocalZ)) + exp * 0.2;

      const xOffset = isV8 ? cyl.bank * 0.085 : 0;
      const cylX = dims.throwX[cyl.throwIndex] + xOffset;

      const pistonObj = pistonRefs.current[idx];
      if (pistonObj) {
        pistonObj.position.y = pistonLocalY;
      }

      // Articulated H-beam connecting rod
      const rodObj = rodRefs.current[idx];
      if (rodObj) {
        const effPinY = pinLocalY - exp * 0.72 * Math.cos(bankRad);
        const effPinZ = pinLocalZ + exp * 0.72 * Math.sin(bankRad);
        const dy = pistonLocalY - effPinY;
        const dz = -effPinZ;
        const rodTilt = Math.atan2(dz, dy);
        const actualLen = Math.sqrt(dy * dy + dz * dz);
        rodObj.position.set(cylX, (effPinY + pistonLocalY) / 2, effPinZ / 2);
        rodObj.rotation.x = -rodTilt;
        rodObj.scale.set(1, actualLen / dims.rodLen, 1);
      }

      // Canted ±18° pent-roof valve travel + helical spring compression
      const maxLift = 0.165;
      const inLift = kin.intakeValveLift * maxLift;
      const exLift = kin.exhaustValveLift * maxLift;

      const inValve = intakeValveRefs.current[idx];
      if (inValve) {
        inValve.position.y = dims.deckLocalY + 0.22 - Math.cos(valveAngleRad) * inLift;
        inValve.position.z = 0.21 - Math.sin(valveAngleRad) * inLift;
      }
      const inSpring = intakeSpringRefs.current[idx];
      if (inSpring) inSpring.scale.y = 1 - kin.intakeValveLift * 0.38;

      const exValve = exhaustValveRefs.current[idx];
      if (exValve) {
        exValve.position.y = dims.deckLocalY + 0.22 - Math.cos(valveAngleRad) * exLift;
        exValve.position.z = -0.21 + Math.sin(valveAngleRad) * exLift;
      }
      const exSpring = exhaustSpringRefs.current[idx];
      if (exSpring) exSpring.scale.y = 1 - kin.exhaustValveLift * 0.38;

      // TDC Ignition Spark Arc
      const spark = sparkRefs.current[idx];
      if (spark) {
        spark.visible = kin.sparkActive;
        if (kin.sparkActive) {
          spark.scale.setScalar(0.85 + Math.sin(elapsed * 85) * 0.25);
        }
      }

      // Custom GLSL Turbulent Fire inside cylinder (peaks on Power, residual ember glow on Exhaust)
      const chamberTop = dims.deckLocalY - 0.01;
      const chamberBottom = pistonLocalY + dims.pistonCrownH;
      const chamberH = Math.max(0.08, chamberTop - chamberBottom);
      const chamberMidY = chamberBottom + chamberH / 2;

      const fireMat = fireMaterials[idx];
      const flameMesh = flameMeshRefs.current[idx];
      if (fireMat && flameMesh) {
        const fireStrength =
          kin.stroke.id === 'power'
            ? Math.min(1, kin.powerIntensity * 1.15 + 0.12)
            : kin.stroke.id === 'exhaust'
              ? 0.28 * (1 - ((kin.cycleAngleDeg - 540) / 180))
              : kin.sparkActive
                ? 0.65
                : 0;

        fireMat.uniforms.uTime.value = elapsed;
        fireMat.uniforms.uIntensity.value = fireStrength;

        if (fireStrength > 0.02) {
          flameMesh.visible = true;
          flameMesh.position.y = chamberMidY;
          flameMesh.scale.set(1, chamberH, 1);

          if (fireStrength > hottestIntensity) {
            hottestIntensity = fireStrength;
            const wy = dims.crankCenterY + chamberMidY * Math.cos(bankRad);
            const wz = chamberMidY * Math.sin(bankRad);
            hottestWorldPos = [cylX, wy, wz];
          }
        } else {
          flameMesh.visible = false;
        }
      }

      // Cool Intake Charge Mist (0°–180°)
      const inPulse = intakePulseRefs.current[idx];
      if (inPulse) {
        if (kin.stroke.id === 'intake' && kin.intakeValveLift > 0.08) {
          const prog = (kin.cycleAngleDeg % 180) / 180;
          inPulse.visible = true;
          inPulse.position.set(
            cylX,
            dims.deckLocalY + 0.16 - prog * 0.18,
            dims.boreR + 0.42 - prog * 0.46
          );
          inPulse.scale.setScalar(0.55 + kin.intakeValveLift * 0.5);
          inPulse.material.opacity = 0.36 * kin.intakeValveLift;
        } else {
          inPulse.visible = false;
        }
      }

      // Hot Exhaust Gas Plume exiting exhaust port (540°–720°)
      const exPulse = exhaustPulseRefs.current[idx];
      if (exPulse) {
        if (kin.stroke.id === 'exhaust' && kin.exhaustValveLift > 0.08) {
          const prog = ((kin.cycleAngleDeg - 540) % 180) / 180;
          exPulse.visible = true;
          exPulse.position.set(
            cylX,
            dims.deckLocalY + 0.12 - prog * 0.3,
            -(dims.boreR * 0.5 + prog * 0.85)
          );
          exPulse.scale.setScalar(0.75 + kin.exhaustValveLift * 0.7);
          exPulse.material.opacity = 0.72 * kin.exhaustValveLift;
        } else {
          exPulse.visible = false;
        }
      }

      // Warm thermal glow + selection/hover highlight on exhaust header primaries
      const exRunnerMat = exhaustRunnerMatRefs.current[idx];
      if (exRunnerMat) {
        const heatIntensity =
          kin.stroke.id === 'exhaust' ? kin.exhaustValveLift * 1.15 : kin.powerIntensity * 0.35;
        if (isManifoldsSelected && heatIntensity < 0.24) {
          exRunnerMat.emissive.copy(SELECT_GLOW_COLOR);
          exRunnerMat.emissiveIntensity = 0.26;
        } else if (isManifoldsHovered && heatIntensity < 0.12) {
          exRunnerMat.emissive.copy(HOVER_GLOW_COLOR);
          exRunnerMat.emissiveIntensity = 0.12;
        } else {
          exRunnerMat.emissive.copy(EXHAUST_HEAT_COLOR);
          exRunnerMat.emissiveIntensity = isManifoldsSelected
            ? Math.max(heatIntensity, 0.28)
            : heatIntensity;
        }
      }
    });

    // Dynamic firelight reflecting real orange flame onto steel valves & camshafts above
    if (combustionLightRef.current) {
      if (hottestWorldPos && hottestIntensity > 0.05) {
        combustionLightRef.current.position.set(
          hottestWorldPos[0],
          hottestWorldPos[1] + 0.15,
          hottestWorldPos[2] + 0.2
        );
        combustionLightRef.current.intensity = 5.5 * hottestIntensity;
      } else {
        combustionLightRef.current.intensity = 0;
      }
    }

    // Throttled telemetry update (~15 Hz)
    if (elapsed - lastTelemetryTime.current > 0.065) {
      lastTelemetryTime.current = elapsed;
      onTelemetryTick(baseAngle);
    }
  });

  function partPointerProps(partId) {
    return {
      onClick: (e) => {
        e.stopPropagation();
        onSelectPart(partId);
      },
      onPointerOver: (e) => {
        e.stopPropagation();
        setHoveredPart(partId);
        gl.domElement.style.cursor = 'pointer';
      },
      onPointerOut: (e) => {
        e.stopPropagation();
        setHoveredPart((prev) => (prev === partId ? null : prev));
        gl.domElement.style.cursor = 'grab';
      },
    };
  }

  const blockHeight = dims.deckLocalY - 0.34;
  const blockMidY = 0.34 + blockHeight / 2;
  const frontX = -(dims.blockLen / 2) - 0.14;
  const valveTilt = (18 * Math.PI) / 180;

  return (
    <>
      <color attach="background" args={[SCENE_BG_HEX]} />
      <fog attach="fog" args={[SCENE_BG_HEX, 15, 32]} />

      {/* High-Contrast Dark-Chrome Studio Softbox Reflections */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={4.2} color="#F5FAFF" position={[0, 8, 2.5]} rotation={[Math.PI / 2.2, 0, 0]} scale={[14, 2.2, 1]} />
        <Lightformer form="rect" intensity={2.4} color="#DCEBFF" position={[0, 5, 7]} rotation={[Math.PI / 6, 0, 0]} scale={[12, 1.4, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#8CB8E8" position={[-9, 2, -4]} rotation={[0, Math.PI / 2, 0]} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#FFE2B8" position={[9, 1, 3]} rotation={[0, -Math.PI / 2, 0]} scale={[9, 3, 1]} />
        <Lightformer form="ring" intensity={0.9} color="#FF7A14" position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={8} />
      </Environment>

      {/* Sculpted Studio Key + Rim Lighting */}
      <ambientLight intensity={0.25} color="#B8D0EB" />
      <directionalLight position={[5, 9, 6]} intensity={1.8} color="#FFFFFF" />
      <directionalLight position={[-6, 3, -5]} intensity={0.85} color="#7DA8D8" />

      {/* Dynamic Fire Reflection Point Light */}
      <pointLight ref={combustionLightRef} color="#FF6A00" intensity={0} distance={5.2} decay={1.8} />

      <CameraRig
        cameraPreset={cameraPreset}
        controlsRef={controlsRef}
        prefersReducedMotion={prefersReducedMotion}
      />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.5}
        maxDistance={16}
        maxPolarAngle={Math.PI * 0.5}
        target={[0, 0.3, 0]}
        onStart={handleOrbitStart}
      />

      {/* Subtle Blueprint CAD Datum Grid + Contact Shadow Plane */}
      <primitive object={datumGrid} position={[0, -2.13, 0]} />
      <ContactShadows position={[0, -2.14, 0]} opacity={0.55} scale={14} blur={2.0} far={6} color="#020B18" />

      {/* 05: Billet Counterweighted Crankshaft, Toothed Crank Sprocket & Flywheel */}
      {visibility.crankshaft && (
        <group
          ref={crankAssemblyRef}
          position={[0, dims.crankCenterY, 0]}
          {...partPointerProps('crankshaft')}
        >
          <group ref={crankGroupRef}>
            {/* Polished Main Shaft */}
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.chromeJournal}>
              <cylinderGeometry args={[0.125, 0.125, dims.blockLen + 0.78, 28]} />
            </mesh>

            {/* Front Toothed Crank Timing Sprocket */}
            <mesh position={[frontX, 0, 0]} geometry={geos.crankGear} material={materials.billetCam} />
            <mesh position={[frontX - 0.16, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.darkSteel}>
              <cylinderGeometry args={[0.16, 0.16, 0.24, 24]} />
            </mesh>

            {/* Rear Machined Flywheel */}
            <mesh position={[dims.blockLen / 2 + 0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.darkSteel}>
              <cylinderGeometry args={[0.72, 0.72, 0.13, 36]} />
            </mesh>
            <mesh position={[dims.blockLen / 2 + 0.3, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.chromeJournal}>
              <torusGeometry args={[0.72, 0.025, 10, 36]} />
            </mesh>

            {/* Forged Crank Throws & Sculpted Counterweights */}
            {config.crankThrowsDeg.map((throwDeg, tIdx) => {
              const xPos = dims.throwX[tIdx];
              const throwRad = (throwDeg * Math.PI) / 180;
              return (
                <group key={`throw-${tIdx}`} position={[xPos, 0, 0]} rotation={[throwRad, 0, 0]}>
                  <mesh position={[0, dims.crankR, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.chromeJournal}>
                    <cylinderGeometry args={[0.105, 0.105, isV8 ? 0.42 : 0.28, 22]} />
                  </mesh>
                  {[-0.24, 0.24].map((dx) => (
                    <mesh
                      key={dx}
                      position={[dx, 0, 0]}
                      geometry={geos.counterweight}
                      material={materials.darkSteel}
                    />
                  ))}
                </group>
              );
            })}
          </group>
        </group>
      )}

      {/* Animated Instanced Roller Timing Chains (Individual Moving Links) */}
      {visibility.valvetrain &&
        geos.timingCurves.map((_, bIdx) => (
          <instancedMesh
            key={`chain-links-${bIdx}`}
            ref={(el) => {
              chainInstancedRefs.current[bIdx] = el;
            }}
            args={[undefined, undefined, CHAIN_LINKS_PER_BANK]}
            position={[frontX, dims.crankCenterY, 0]}
            material={materials.chainSteel}
            {...partPointerProps('valvetrain')}
          >
            <boxGeometry args={[0.075, 0.055, 0.06]} />
          </instancedMesh>
        ))}

      {/* Engine Bank Assemblies (1 vertical bank for I1–I6, 2 banks at ±45° for 90° V8) */}
      {bankList.map((bankInfo, bIdx) => {
        const bankCylinders = config.cylinders
          .map((c, globalIdx) => ({ ...c, globalIdx }))
          .filter((c) => c.bank === bankInfo.bank);

        return (
          <group
            key={`bank-${bankInfo.id}`}
            position={[0, dims.crankCenterY, 0]}
            rotation={[bankInfo.angleRad, 0, 0]}
          >
            {/* Optional X-Ray Block Housing (Off by default for pure open-heart mechanical showcase) */}
            {visibility.block && (
              <mesh
                position={[0, blockMidY, 0]}
                material={materials.blockGlass}
                {...partPointerProps('block')}
              >
                <boxGeometry args={[dims.blockLen, blockHeight, dims.boreR * 2.62]} />
              </mesh>
            )}

            {/* Ultra-Clean Honed Glass Cylinder Sleeves (Always visible around fire & pistons) */}
            {bankCylinders.map((cyl) => {
              const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
              return (
                <group
                  key={`sleeve-${cyl.number}`}
                  position={[cylX, blockMidY, 0]}
                  {...partPointerProps('block')}
                >
                  <mesh material={materials.linerGlass}>
                    <cylinderGeometry args={[dims.boreR + 0.014, dims.boreR + 0.014, blockHeight, 32, 1, true]} />
                  </mesh>
                  {/* Machined upper combustion ring lip */}
                  <mesh position={[0, blockHeight / 2, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.linerRim}>
                    <torusGeometry args={[dims.boreR + 0.016, 0.012, 8, 32]} />
                  </mesh>
                </group>
              );
            })}

            {/* Per-Cylinder Pistons, Rods, GLSL Turbulent Fire & Gas Pulses */}
            {bankCylinders.map((cyl) => {
              const idx = cyl.globalIdx;
              const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);

              return (
                <group key={`cyl-asm-${cyl.number}`}>
                  {/* GPU GLSL Swirling Turbulent Combustion Fire */}
                  <mesh
                    ref={(el) => {
                      flameMeshRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY - 0.15, 0]}
                    material={fireMaterials[idx]}
                    visible={false}
                  >
                    <cylinderGeometry args={[dims.boreR * 0.96, dims.boreR * 0.96, 1, 28, 8, false]} />
                  </mesh>

                  {/* Crisp TDC Ignition Spark Arc */}
                  <mesh
                    ref={(el) => {
                      sparkRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY - 0.04, 0]}
                    visible={false}
                  >
                    <octahedronGeometry args={[0.11, 0]} />
                    <meshBasicMaterial
                      color="#EBF9FF"
                      transparent
                      opacity={0.95}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  {/* Subtle Intake Mist & Hot Exhaust Plume */}
                  <mesh
                    ref={(el) => {
                      intakePulseRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY + 0.16, dims.boreR + 0.35]}
                    visible={false}
                  >
                    <sphereGeometry args={[0.09, 14, 14]} />
                    <meshBasicMaterial
                      color="#22D3EE"
                      transparent
                      opacity={0.35}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  <mesh
                    ref={(el) => {
                      exhaustPulseRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY + 0.1, -(dims.boreR + 0.35)]}
                    visible={false}
                  >
                    <sphereGeometry args={[0.115, 14, 14]} />
                    <meshBasicMaterial
                      color="#FF6A00"
                      transparent
                      opacity={0.72}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  {/* 03: Billet Machined Piston with Dark Ring Lands */}
                  {visibility.pistons && (
                    <group
                      ref={(el) => {
                        pistonRefs.current[idx] = el;
                      }}
                      position={[cylX, dims.tdcLocalY, 0]}
                      {...partPointerProps('piston')}
                    >
                      <mesh position={[0, 0.11, 0]} material={materials.piston}>
                        <cylinderGeometry args={[dims.boreR * 0.955, dims.boreR * 0.955, 0.22, 32]} />
                      </mesh>
                      <mesh position={[0, -0.075, 0]} material={materials.piston}>
                        <cylinderGeometry args={[dims.boreR * 0.91, dims.boreR * 0.91, 0.17, 28]} />
                      </mesh>
                      {/* Recessed dark piston ring grooves */}
                      {[0.175, 0.13, 0.085].map((ry) => (
                        <mesh key={ry} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.pistonGroove}>
                          <torusGeometry args={[dims.boreR * 0.958, 0.011, 8, 32]} />
                        </mesh>
                      ))}
                      {/* Chrome Wrist Pin */}
                      <mesh rotation={[0, 0, Math.PI / 2]} material={materials.chromeJournal}>
                        <cylinderGeometry args={[0.066, 0.066, dims.boreR * 1.7, 18]} />
                      </mesh>
                    </group>
                  )}

                  {/* 04: Forged H-Beam Connecting Rod with Bolted Big-End Cap */}
                  {visibility.pistons && (
                    <group
                      ref={(el) => {
                        rodRefs.current[idx] = el;
                      }}
                      position={[cylX, dims.rodLen / 2, 0]}
                      {...partPointerProps('rod')}
                    >
                      <mesh material={materials.rod}>
                        <boxGeometry args={[0.085, dims.rodLen * 0.88, 0.125]} />
                      </mesh>
                      <mesh position={[0, 0, 0.055]} material={materials.rod}>
                        <boxGeometry args={[0.115, dims.rodLen * 0.84, 0.025]} />
                      </mesh>
                      <mesh position={[0, 0, -0.055]} material={materials.rod}>
                        <boxGeometry args={[0.115, dims.rodLen * 0.84, 0.025]} />
                      </mesh>
                      <mesh position={[0, -dims.rodLen / 2, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.darkSteel}>
                        <cylinderGeometry args={[0.155, 0.155, 0.16, 22]} />
                      </mesh>
                      {[-0.14, 0.14].map((dz) => (
                        <mesh key={dz} position={[0, -dims.rodLen / 2 + 0.08, dz]} material={materials.chromeJournal}>
                          <cylinderGeometry args={[0.022, 0.022, 0.23, 8]} />
                        </mesh>
                      ))}
                    </group>
                  )}
                </group>
              );
            })}

            {/* 01: Billet DOHC Camshafts, Toothed Cam Gears, Bearing Caps & Canted ±18° Pent-Roof Valves */}
            {visibility.valvetrain && (
              <group
                ref={(el) => {
                  bankHeadRefs.current[bIdx] = el;
                }}
                {...partPointerProps('valvetrain')}
              >
                {/* Intake Camshaft (+Z) with Toothed Cam Gear & Egg Lobes */}
                <group
                  ref={(el) => {
                    bankIntakeCamRefs.current[bIdx] = el;
                  }}
                  position={[0, dims.camLocalY, 0.28]}
                >
                  <mesh rotation={[0, 0, Math.PI / 2]} material={materials.chromeJournal}>
                    <cylinderGeometry args={[0.072, 0.072, dims.blockLen + 0.4, 24]} />
                  </mesh>
                  <mesh position={[frontX, 0, 0]} geometry={geos.camGear} material={materials.billetCam} />
                  {bankCylinders.map((cyl) => {
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <group key={`in-lobes-${cyl.number}`} position={[cylX, 0, 0]}>
                        {[-0.13, 0.13].map((dx) => (
                          <mesh
                            key={dx}
                            position={[dx, 0, 0]}
                            rotation={[(cyl.phaseOffsetDeg * Math.PI) / 360, 0, 0]}
                            geometry={geos.camLobe}
                            material={materials.billetCam}
                          />
                        ))}
                      </group>
                    );
                  })}
                </group>

                {/* Exhaust Camshaft (-Z) with Toothed Cam Gear & Egg Lobes */}
                <group
                  ref={(el) => {
                    bankExhaustCamRefs.current[bIdx] = el;
                  }}
                  position={[0, dims.camLocalY, -0.28]}
                >
                  <mesh rotation={[0, 0, Math.PI / 2]} material={materials.chromeJournal}>
                    <cylinderGeometry args={[0.072, 0.072, dims.blockLen + 0.4, 24]} />
                  </mesh>
                  <mesh position={[frontX, 0, 0]} geometry={geos.camGear} material={materials.billetCam} />
                  {bankCylinders.map((cyl) => {
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <group key={`ex-lobes-${cyl.number}`} position={[cylX, 0, 0]}>
                        {[-0.13, 0.13].map((dx) => (
                          <mesh
                            key={dx}
                            position={[dx, 0, 0]}
                            rotation={[(cyl.phaseOffsetDeg * Math.PI) / 360 + Math.PI * 0.75, 0, 0]}
                            geometry={geos.camLobe}
                            material={materials.billetCam}
                          />
                        ))}
                      </group>
                    );
                  })}
                </group>

                {/* Machined Camshaft Bearing Caps between cylinders */}
                {Array.from({ length: throwCount + 1 }, (_, cIdx) => {
                  const capX = (cIdx - throwCount / 2) * dims.spacing;
                  return (
                    <group key={`cap-${cIdx}`} position={[capX, dims.camLocalY, 0]}>
                      <mesh position={[0, 0, 0.28]} material={materials.camCap}>
                        <boxGeometry args={[0.12, 0.21, 0.22]} />
                      </mesh>
                      <mesh position={[0, 0, -0.28]} material={materials.camCap}>
                        <boxGeometry args={[0.12, 0.21, 0.22]} />
                      </mesh>
                    </group>
                  );
                })}

                {/* Canted ±18° Pent-Roof Valves, Compressing Helical Springs & Spark Plugs */}
                {bankCylinders.map((cyl) => {
                  const idx = cyl.globalIdx;
                  const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                  return (
                    <group key={`head-cyl-${cyl.number}`}>
                      {/* Central Spark Plug */}
                      <group position={[cylX, dims.deckLocalY + 0.24, 0]}>
                        <mesh position={[0, 0.2, 0]} material={materials.ceramic}>
                          <cylinderGeometry args={[0.036, 0.042, 0.34, 14]} />
                        </mesh>
                        <mesh position={[0, 0.04, 0]} material={materials.darkSteel}>
                          <cylinderGeometry args={[0.06, 0.06, 0.09, 6]} />
                        </mesh>
                        <mesh position={[0, -0.2, 0]} material={materials.chromeJournal}>
                          <cylinderGeometry args={[0.022, 0.022, 0.14, 10]} />
                        </mesh>
                      </group>

                      {/* Canted Intake Valve Pair (+18°) */}
                      <group
                        ref={(el) => {
                          intakeValveRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.22, 0.21]}
                        rotation={[valveTilt, 0, 0]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <group key={dx} position={[dx, 0, 0]}>
                            <mesh position={[0, 0.16, 0]} material={materials.billetCam}>
                              <cylinderGeometry args={[0.02, 0.02, 0.44, 12]} />
                            </mesh>
                            {/* Valve retainer bucket */}
                            <mesh position={[0, 0.36, 0]} material={materials.camCap}>
                              <cylinderGeometry args={[0.062, 0.062, 0.05, 16]} />
                            </mesh>
                            <mesh position={[0, -0.06, 0]} material={materials.billetCam}>
                              <cylinderGeometry args={[0.034, 0.105, 0.042, 18]} />
                            </mesh>
                          </group>
                        ))}
                      </group>
                      <group
                        ref={(el) => {
                          intakeSpringRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.24, 0.21]}
                        rotation={[valveTilt, 0, 0]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <mesh key={dx} position={[dx, 0, 0]} geometry={geos.valveSpring} material={materials.springSteel} />
                        ))}
                      </group>

                      {/* Canted Exhaust Valve Pair (-18°) */}
                      <group
                        ref={(el) => {
                          exhaustValveRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.22, -0.21]}
                        rotation={[-valveTilt, 0, 0]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <group key={dx} position={[dx, 0, 0]}>
                            <mesh position={[0, 0.16, 0]} material={materials.billetCam}>
                              <cylinderGeometry args={[0.02, 0.02, 0.44, 12]} />
                            </mesh>
                            <mesh position={[0, 0.36, 0]} material={materials.camCap}>
                              <cylinderGeometry args={[0.062, 0.062, 0.05, 16]} />
                            </mesh>
                            <mesh position={[0, -0.06, 0]} material={materials.billetCam}>
                              <cylinderGeometry args={[0.034, 0.105, 0.042, 18]} />
                            </mesh>
                          </group>
                        ))}
                      </group>
                      <group
                        ref={(el) => {
                          exhaustSpringRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.24, -0.21]}
                        rotation={[-valveTilt, 0, 0]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <mesh key={dx} position={[dx, 0, 0]} geometry={geos.valveSpring} material={materials.springSteel} />
                        ))}
                      </group>
                    </group>
                  );
                })}
              </group>
            )}

            {/* 06: Optional Brushed Alloy Intake Plenum & Heat-Glowing Swept Exhaust Headers */}
            {visibility.manifolds && (
              <>
                <group
                  ref={(el) => {
                    bankIntakeManifoldRefs.current[bIdx] = el;
                  }}
                  {...partPointerProps('manifolds')}
                >
                  <mesh
                    position={[0, dims.deckLocalY + 0.22, dims.boreR + 0.64]}
                    rotation={[0, 0, Math.PI / 2]}
                    material={materials.intakeAlloy}
                  >
                    <cylinderGeometry args={[0.16, 0.16, dims.blockLen - 0.35, 22]} />
                  </mesh>
                  {bankCylinders.map((cyl) => {
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <mesh
                        key={`in-tube-${cyl.number}`}
                        position={[cylX, 0, 0]}
                        geometry={geos.intakeRunner}
                        material={materials.intakeAlloy}
                      />
                    );
                  })}
                </group>

                <group
                  ref={(el) => {
                    bankExhaustManifoldRefs.current[bIdx] = el;
                  }}
                  {...partPointerProps('manifolds')}
                >
                  <mesh
                    position={[0, dims.deckLocalY - 0.2, -(dims.boreR + 0.74)]}
                    rotation={[0, 0, Math.PI / 2]}
                    material={materials.exhaustAlloy}
                  >
                    <cylinderGeometry args={[0.145, 0.145, dims.blockLen - 0.25, 22]} />
                  </mesh>
                  {bankCylinders.map((cyl) => {
                    const idx = cyl.globalIdx;
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <mesh
                        key={`ex-tube-${cyl.number}`}
                        position={[cylX, 0, 0]}
                        geometry={geos.exhaustRunner}
                      >
                        <meshStandardMaterial
                          ref={(mat) => {
                            exhaustRunnerMatRefs.current[idx] = mat;
                          }}
                          color="#5A4A3F"
                          emissive="#FF5200"
                          emissiveIntensity={0}
                          metalness={0.88}
                          roughness={0.28}
                        />
                      </mesh>
                    );
                  })}
                </group>
              </>
            )}
          </group>
        );
      })}
    </>
  );
}
