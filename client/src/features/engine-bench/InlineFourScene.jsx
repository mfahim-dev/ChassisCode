import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import gsap from 'gsap';
import { getCylinderKinematics, getEngineConfig } from '../../utils/engineKinematics.js';
import {
  createCamLobeGeometry,
  createCounterweightGeometry,
  createHelicalSpringGeometry,
  createRunnerGeometry,
  createTimingChainGeometry,
} from './proceduralGeometries.js';

function CameraRig({ cameraPreset, controlsRef }) {
  const { camera } = useThree();

  useEffect(() => {
    if (!cameraPreset) return;
    const [px, py, pz] = cameraPreset.position;
    const [tx, ty, tz] = cameraPreset.target;

    gsap.to(camera.position, {
      x: px,
      y: py,
      z: pz,
      duration: 0.8,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: tx,
        y: ty,
        z: tz,
        duration: 0.8,
        ease: 'power2.out',
        overwrite: 'auto',
        onUpdate: () => controlsRef.current?.update(),
      });
    }
  }, [cameraPreset, camera, controlsRef]);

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
}) {
  const controlsRef = useRef(null);
  const explodeProgress = useRef({ value: 0 });
  const lastTelemetryTime = useRef(0);

  const config = useMemo(() => getEngineConfig(cylindersCount), [cylindersCount]);
  const isV8 = config.layout === 'v8';
  const throwCount = config.crankThrowsDeg.length;

  // Dynamic dimensions scaled to Bore & Stroke (1 unit ≈ 100 mm)
  const dims = useMemo(() => {
    const boreR = (boreMm / 100) * 0.44;
    const spacing = Math.max(1.06, boreR * 2.58);
    const strokeUnits = strokeMm / 100;
    const crankR = strokeUnits / 2;
    const rodLen = strokeUnits * 1.75;
    const crankCenterY = -1.05;
    const tdcLocalY = crankR + rodLen;
    const pistonCrownH = 0.22;
    const deckLocalY = tdcLocalY + pistonCrownH + 0.16;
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

  // Procedural CAD geometries (rebuilt cleanly when bore/stroke/count changes)
  const geos = useMemo(() => {
    const counterweight = createCounterweightGeometry(dims.crankR);
    const camLobe = createCamLobeGeometry();
    const valveSpring = createHelicalSpringGeometry(0.056, 0.28, 5.5, 0.011);
    const intakeRunner = createRunnerGeometry(
      [0, dims.deckLocalY + 0.18, dims.boreR * 0.65],
      [0, dims.deckLocalY + 0.28, dims.boreR + 0.34],
      [0, dims.deckLocalY + 0.22, dims.boreR + 0.62],
      0.095
    );
    const exhaustRunner = createRunnerGeometry(
      [0, dims.deckLocalY + 0.16, -(dims.boreR * 0.65)],
      [0, dims.deckLocalY + 0.08, -(dims.boreR + 0.42)],
      [0, dims.deckLocalY - 0.18, -(dims.boreR + 0.72)],
      0.088
    );

    const banks = isV8 ? [-Math.PI / 4, Math.PI / 4] : [0];
    const timingChains = banks.map((bankRad) =>
      createTimingChainGeometry(0, dims.camLocalY, 0.26, bankRad)
    );

    return { counterweight, camLobe, valveSpring, intakeRunner, exhaustRunner, timingChains };
  }, [dims.crankR, dims.deckLocalY, dims.boreR, dims.camLocalY, isV8]);

  useEffect(() => {
    return () => {
      geos.counterweight.dispose();
      geos.camLobe.dispose();
      geos.valveSpring.dispose();
      geos.intakeRunner.dispose();
      geos.exhaustRunner.dispose();
      geos.timingChains.forEach((g) => g.dispose());
    };
  }, [geos]);

  // PBR Metallic & Thermal Materials
  const materials = useMemo(() => {
    const hl = '#FFD23F';
    return {
      blockSolid: new THREE.MeshPhysicalMaterial({
        color: selectedPart === 'block' ? '#2B6299' : '#163D66',
        metalness: 0.45,
        roughness: 0.32,
        transmission: xrayBlock ? 0.45 : 0,
        transparent: true,
        opacity: xrayBlock ? 0.18 : 0.82,
        depthWrite: !xrayBlock,
      }),
      blockWire: new THREE.MeshBasicMaterial({
        color: selectedPart === 'block' ? hl : '#6395C9',
        wireframe: true,
        transparent: true,
        opacity: xrayBlock ? 0.26 : 0.08,
      }),
      liner: new THREE.MeshStandardMaterial({
        color: selectedPart === 'block' ? hl : '#9DC2E6',
        metalness: 0.85,
        roughness: 0.18,
        transparent: true,
        opacity: xrayBlock ? 0.22 : 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      piston: new THREE.MeshStandardMaterial({
        color: selectedPart === 'piston' ? hl : '#E4EDF7',
        metalness: 0.9,
        roughness: 0.18,
      }),
      ring: new THREE.MeshStandardMaterial({
        color: '#FFD23F',
        metalness: 0.92,
        roughness: 0.15,
      }),
      rod: new THREE.MeshStandardMaterial({
        color: selectedPart === 'rod' ? hl : '#B8C9DC',
        metalness: 0.88,
        roughness: 0.24,
      }),
      rodBolt: new THREE.MeshStandardMaterial({
        color: '#506780',
        metalness: 0.9,
        roughness: 0.28,
      }),
      crank: new THREE.MeshStandardMaterial({
        color: selectedPart === 'crankshaft' ? hl : '#7B93AD',
        metalness: 0.9,
        roughness: 0.22,
      }),
      journal: new THREE.MeshStandardMaterial({
        color: selectedPart === 'crankshaft' ? hl : '#DCE6F2',
        metalness: 0.95,
        roughness: 0.12,
      }),
      valvetrain: new THREE.MeshStandardMaterial({
        color: selectedPart === 'valvetrain' ? hl : '#D2E0EE',
        metalness: 0.92,
        roughness: 0.16,
      }),
      spring: new THREE.MeshStandardMaterial({
        color: selectedPart === 'valvetrain' ? hl : '#8EA9C4',
        metalness: 0.86,
        roughness: 0.25,
      }),
      ceramic: new THREE.MeshStandardMaterial({
        color: '#F4F8FC',
        metalness: 0.1,
        roughness: 0.3,
      }),
      timingChain: new THREE.MeshStandardMaterial({
        color: '#465D75',
        metalness: 0.88,
        roughness: 0.32,
      }),
      intakeManifold: new THREE.MeshStandardMaterial({
        color: selectedPart === 'manifolds' ? hl : '#3B78AD',
        metalness: 0.62,
        roughness: 0.34,
        transparent: true,
        opacity: 0.85,
      }),
      exhaustBase: new THREE.MeshStandardMaterial({
        color: selectedPart === 'manifolds' ? hl : '#8A6345',
        metalness: 0.78,
        roughness: 0.32,
      }),
    };
  }, [selectedPart, xrayBlock]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Refs for animated groups & per-cylinder meshes
  const crankGroupRef = useRef(null);
  const crankAssemblyRef = useRef(null);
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
  const flameOuterRefs = useRef([]);
  const flameCoreRefs = useRef([]);
  const sparkRefs = useRef([]);
  const exhaustPulseRefs = useRef([]);
  const intakePulseRefs = useRef([]);
  const exhaustRunnerMatRefs = useRef([]);

  // Smooth GSAP exploded-view animation
  useEffect(() => {
    gsap.to(explodeProgress.current, {
      value: exploded ? 1 : 0,
      duration: 0.75,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });
  }, [exploded]);

  const bankList = useMemo(
    () => (isV8 ? [{ id: 0, bank: -1, angleRad: -Math.PI / 4 }, { id: 1, bank: 1, angleRad: Math.PI / 4 }] : [{ id: 0, bank: 0, angleRad: 0 }]),
    [isV8]
  );

  // 60 FPS mechanically exact animation loop
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (running) {
      angleRef.current = (angleRef.current + rpmVis * 6 * dt) % 720;
    }

    const baseAngle = angleRef.current;
    const exp = explodeProgress.current.value;
    const crankRad = (baseAngle * Math.PI) / 180;

    // Rotate crankshaft
    if (crankGroupRef.current) {
      crankGroupRef.current.rotation.x = crankRad;
    }
    if (crankAssemblyRef.current) {
      crankAssemblyRef.current.position.y = dims.crankCenterY - exp * 0.72;
    }

    // Rotate DOHC cams & apply bank exploded offsets
    const camRad = crankRad * 0.5;
    bankList.forEach((b, bIdx) => {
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

    // Update every cylinder in its exact bank coordinate frame
    config.cylinders.forEach((cyl, idx) => {
      const kin = getCylinderKinematics(baseAngle + cyl.phaseOffsetDeg, strokeMm);
      const bankRad = (cyl.bankAngleDeg * Math.PI) / 180;

      // Exact crankpin angle relative to this cylinder's bank axis
      const pinTheta = (kin.cycleAngleDeg * Math.PI) / 180;
      const pinLocalZ = Math.sin(pinTheta) * dims.crankR;
      const pinLocalY = Math.cos(pinTheta) * dims.crankR;

      // Exact piston pin position along cylinder bore axis
      const pistonLocalY =
        pinLocalY + Math.sqrt(Math.max(0.001, dims.rodLen * dims.rodLen - pinLocalZ * pinLocalZ)) + exp * 0.2;

      const xOffset = isV8 ? cyl.bank * 0.085 : 0;
      const cylX = dims.throwX[cyl.throwIndex] + xOffset;

      const pistonObj = pistonRefs.current[idx];
      if (pistonObj) {
        pistonObj.position.y = pistonLocalY;
      }

      // Articulated connecting rod connecting crankpin (with crank explode offset) to piston pin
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

      // Poppet valve lift + real coil spring compression
      const maxLift = 0.16;
      const inLift = kin.intakeValveLift * maxLift;
      const exLift = kin.exhaustValveLift * maxLift;

      const inValve = intakeValveRefs.current[idx];
      if (inValve) inValve.position.y = dims.deckLocalY + 0.24 - inLift;
      const inSpring = intakeSpringRefs.current[idx];
      if (inSpring) inSpring.scale.y = 1 - kin.intakeValveLift * 0.36;

      const exValve = exhaustValveRefs.current[idx];
      if (exValve) exValve.position.y = dims.deckLocalY + 0.24 - exLift;
      const exSpring = exhaustSpringRefs.current[idx];
      if (exSpring) exSpring.scale.y = 1 - kin.exhaustValveLift * 0.36;

      // Ignition Spark Flash at TDC
      const spark = sparkRefs.current[idx];
      if (spark) {
        spark.visible = kin.sparkActive;
        if (kin.sparkActive) {
          const pulse = 0.85 + Math.sin(state.clock.elapsedTime * 75) * 0.25;
          spark.scale.setScalar(pulse);
        }
      }

      // Layered Volumetric Combustion Flame Front inside cylinder
      const chamberTop = dims.deckLocalY - 0.02;
      const chamberBottom = pistonLocalY + dims.pistonCrownH;
      const chamberH = Math.max(0.06, chamberTop - chamberBottom);
      const chamberMidY = chamberBottom + chamberH / 2;

      const flameOuter = flameOuterRefs.current[idx];
      const flameCore = flameCoreRefs.current[idx];
      if (flameOuter && flameCore) {
        if (kin.stroke.id === 'power' && kin.powerIntensity > 0.04) {
          flameOuter.visible = true;
          flameCore.visible = true;
          flameOuter.position.y = chamberMidY;
          flameOuter.scale.set(1, chamberH, 1);
          flameOuter.material.opacity = 0.72 * kin.powerIntensity;

          flameCore.position.y = chamberTop - Math.min(chamberH * 0.42, 0.26);
          flameCore.scale.set(0.74, Math.max(0.08, chamberH * 0.65), 0.74);
          flameCore.material.opacity = 0.88 * kin.powerIntensity;

          if (kin.powerIntensity > hottestIntensity) {
            hottestIntensity = kin.powerIntensity;
            const wy = dims.crankCenterY + chamberMidY * Math.cos(bankRad);
            const wz = chamberMidY * Math.sin(bankRad);
            hottestWorldPos = [cylX, wy, wz];
          }
        } else {
          flameOuter.visible = false;
          flameCore.visible = false;
        }
      }

      // Cool Intake Charge Flow streaming into cylinder (0°–180°)
      const inPulse = intakePulseRefs.current[idx];
      if (inPulse) {
        if (kin.stroke.id === 'intake' && kin.intakeValveLift > 0.08) {
          const prog = (kin.cycleAngleDeg % 180) / 180;
          inPulse.visible = true;
          inPulse.position.set(
            cylX,
            dims.deckLocalY + 0.22 - prog * 0.14,
            dims.boreR + 0.52 - prog * 0.52
          );
          inPulse.scale.setScalar(0.65 + kin.intakeValveLift * 0.55);
          inPulse.material.opacity = 0.55 * kin.intakeValveLift;
        } else {
          inPulse.visible = false;
        }
      }

      // Hot Exhaust Gas Flow & Header Thermal Glow (540°–720°)
      const exPulse = exhaustPulseRefs.current[idx];
      if (exPulse) {
        if (kin.stroke.id === 'exhaust' && kin.exhaustValveLift > 0.08) {
          const prog = ((kin.cycleAngleDeg - 540) % 180) / 180;
          exPulse.visible = true;
          exPulse.position.set(
            cylX,
            dims.deckLocalY + 0.14 - prog * 0.34,
            -(dims.boreR * 0.55 + prog * 0.85)
          );
          exPulse.scale.setScalar(0.75 + kin.exhaustValveLift * 0.65);
          exPulse.material.opacity = 0.78 * kin.exhaustValveLift;
        } else {
          exPulse.visible = false;
        }
      }

      // Subtle warm thermal glow on the exhaust header primary during exhaust pulse
      const exRunnerMat = exhaustRunnerMatRefs.current[idx];
      if (exRunnerMat) {
        const heat = kin.stroke.id === 'exhaust' ? kin.exhaustValveLift * 0.95 : kin.powerIntensity * 0.28;
        exRunnerMat.emissiveIntensity = heat;
      }
    });

    // Dynamic combustion point light illuminating pistons & bore walls
    if (combustionLightRef.current) {
      if (hottestWorldPos && hottestIntensity > 0.05) {
        combustionLightRef.current.position.set(...hottestWorldPos);
        combustionLightRef.current.intensity = 3.2 * hottestIntensity;
      } else {
        combustionLightRef.current.intensity = 0;
      }
    }

    // Throttled telemetry update (~15 Hz)
    const now = state.clock.elapsedTime;
    if (now - lastTelemetryTime.current > 0.065) {
      lastTelemetryTime.current = now;
      onTelemetryTick(baseAngle);
    }
  });

  function handlePartClick(partId) {
    return (e) => {
      e.stopPropagation();
      onSelectPart(partId);
    };
  }

  const blockHeight = dims.deckLocalY - 0.34;
  const blockMidY = 0.34 + blockHeight / 2;
  const frontX = -(dims.blockLen / 2) - 0.12;

  return (
    <>
      <color attach="background" args={['#061B33']} />
      <fog attach="fog" args={['#061B33', 13, 28]} />

      {/* Procedural Studio Reflections (turns metallic PBR materials into real machined steel/aluminum) */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.6} color="#E6F2FF" position={[0, 7, 3]} rotation={[Math.PI / 2.4, 0, 0]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#9CC5EB" position={[-8, 3, -4]} rotation={[0, Math.PI / 2, 0]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#FFE5A3" position={[8, 2, 4]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 4, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#7EE2B8" position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={10} />
      </Environment>

      {/* Key + Rim Workshop Lighting */}
      <ambientLight intensity={0.35} color="#CBE0F5" />
      <directionalLight position={[6, 9, 7]} intensity={1.5} color="#FFFFFF" />
      <directionalLight position={[-7, 4, -6]} intensity={0.75} color="#8CC2F0" />

      {/* Dynamic Combustion Thermal Light */}
      <pointLight ref={combustionLightRef} color="#FF7A14" intensity={0} distance={4.5} decay={2} />

      <CameraRig cameraPreset={cameraPreset} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.6}
        maxDistance={16}
        target={[0, 0.35, 0]}
      />

      <gridHelper args={[18, 36, '#3D6A99', '#10355E']} position={[0, -2.15, 0]} />
      <ContactShadows position={[0, -2.14, 0]} opacity={0.45} scale={14} blur={2.2} far={6} color="#020E1C" />

      {/* 05: Counterweighted Crankshaft, Journals, Timing Sprocket & Toothed Flywheel */}
      {visibility.crankshaft && (
        <group ref={crankAssemblyRef} position={[0, dims.crankCenterY, 0]} onClick={handlePartClick('crankshaft')}>
          <group ref={crankGroupRef}>
            {/* Main journal centerline shaft */}
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.journal}>
              <cylinderGeometry args={[0.125, 0.125, dims.blockLen + 0.72, 24]} />
            </mesh>

            {/* Front harmonic damper / timing sprocket */}
            <mesh position={[frontX, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
              <cylinderGeometry args={[0.28, 0.28, 0.14, 24]} />
            </mesh>
            <mesh position={[frontX - 0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.crank}>
              <cylinderGeometry args={[0.36, 0.36, 0.08, 28]} />
            </mesh>

            {/* Rear Flywheel & Ring Gear */}
            <mesh position={[dims.blockLen / 2 + 0.28, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.crank}>
              <cylinderGeometry args={[0.74, 0.74, 0.14, 36]} />
            </mesh>
            <mesh position={[dims.blockLen / 2 + 0.28, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.ring}>
              <torusGeometry args={[0.74, 0.03, 10, 36]} />
            </mesh>

            {/* Forged Crank Throws & Teardrop Counterweights */}
            {config.crankThrowsDeg.map((throwDeg, tIdx) => {
              const xPos = dims.throwX[tIdx];
              const throwRad = (throwDeg * Math.PI) / 180;
              return (
                <group key={`throw-${tIdx}`} position={[xPos, 0, 0]} rotation={[throwRad, 0, 0]}>
                  {/* Machined crankpin journal */}
                  <mesh position={[0, dims.crankR, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.journal}>
                    <cylinderGeometry args={[0.105, 0.105, isV8 ? 0.42 : 0.28, 20]} />
                  </mesh>
                  {/* Paired forged teardrop counterweights */}
                  {[-0.24, 0.24].map((dx) => (
                    <mesh
                      key={dx}
                      position={[dx, 0, 0]}
                      geometry={geos.counterweight}
                      material={materials.crank}
                    />
                  ))}
                </group>
              );
            })}
          </group>
        </group>
      )}

      {/* Front Timing Chain Loops (2:1 Crank-to-Cam Link) */}
      {visibility.valvetrain &&
        geos.timingChains.map((chainGeo, idx) => (
          <mesh
            key={`chain-${idx}`}
            position={[frontX, dims.crankCenterY, 0]}
            geometry={chainGeo}
            material={materials.timingChain}
            onClick={handlePartClick('valvetrain')}
          />
        ))}

      {/* Bank Assemblies (1 vertical bank for I1–I6, 2 banks at ±45° for 90° V8) */}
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
            {/* 02: X-Ray Cylinder Block & Honed Sleeves */}
            {visibility.block && (
              <group onClick={handlePartClick('block')}>
                <mesh position={[0, blockMidY, 0]} material={materials.blockSolid}>
                  <boxGeometry args={[dims.blockLen, blockHeight, dims.boreR * 2.65]} />
                </mesh>
                <mesh position={[0, blockMidY, 0]} material={materials.blockWire}>
                  <boxGeometry args={[dims.blockLen + 0.01, blockHeight + 0.01, dims.boreR * 2.67]} />
                </mesh>

                {bankCylinders.map((cyl) => {
                  const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                  return (
                    <mesh key={`liner-${cyl.number}`} position={[cylX, blockMidY, 0]} material={materials.liner}>
                      <cylinderGeometry args={[dims.boreR + 0.015, dims.boreR + 0.015, blockHeight, 28, 1, true]} />
                    </mesh>
                  );
                })}
              </group>
            )}

            {/* 03 & 04: Machined Pistons, Rings, Wrist Pins, Articulated Forged Rods & Combustion Flame */}
            {bankCylinders.map((cyl) => {
              const idx = cyl.globalIdx;
              const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);

              return (
                <group key={`cyl-asm-${cyl.number}`}>
                  {/* Volumetric Combustion Flame Front (Outer Plasma + White-Hot Core) */}
                  <mesh
                    ref={(el) => {
                      flameOuterRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY - 0.15, 0]}
                    visible={false}
                  >
                    <cylinderGeometry args={[dims.boreR * 0.93, dims.boreR * 0.93, 1, 22]} />
                    <meshBasicMaterial
                      color="#FF5500"
                      transparent
                      opacity={0.65}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  <mesh
                    ref={(el) => {
                      flameCoreRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY - 0.12, 0]}
                    visible={false}
                  >
                    <cylinderGeometry args={[dims.boreR * 0.65, dims.boreR * 0.85, 1, 18]} />
                    <meshBasicMaterial
                      color="#FFF3B0"
                      transparent
                      opacity={0.85}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  {/* TDC Ignition Spark Flash */}
                  <mesh
                    ref={(el) => {
                      sparkRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY - 0.04, 0]}
                    visible={false}
                  >
                    <octahedronGeometry args={[0.13, 0]} />
                    <meshBasicMaterial
                      color="#E6FAFF"
                      transparent
                      opacity={0.95}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  {/* Intake Charge & Exhaust Gas Flow Pulses */}
                  <mesh
                    ref={(el) => {
                      intakePulseRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY + 0.2, dims.boreR + 0.4]}
                    visible={false}
                  >
                    <sphereGeometry args={[0.1, 14, 14]} />
                    <meshBasicMaterial
                      color="#7EE2B8"
                      transparent
                      opacity={0.5}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  <mesh
                    ref={(el) => {
                      exhaustPulseRefs.current[idx] = el;
                    }}
                    position={[cylX, dims.deckLocalY + 0.1, -(dims.boreR + 0.4)]}
                    visible={false}
                  >
                    <sphereGeometry args={[0.115, 14, 14]} />
                    <meshBasicMaterial
                      color="#FF7A14"
                      transparent
                      opacity={0.75}
                      blending={THREE.AdditiveBlending}
                      depthWrite={false}
                    />
                  </mesh>

                  {/* 03: Machined Piston */}
                  {visibility.pistons && (
                    <group
                      ref={(el) => {
                        pistonRefs.current[idx] = el;
                      }}
                      position={[cylX, dims.tdcLocalY, 0]}
                      onClick={handlePartClick('piston')}
                    >
                      {/* Piston crown */}
                      <mesh position={[0, 0.11, 0]} material={materials.piston}>
                        <cylinderGeometry args={[dims.boreR * 0.96, dims.boreR * 0.96, 0.22, 28]} />
                      </mesh>
                      {/* Piston skirt */}
                      <mesh position={[0, -0.07, 0]} material={materials.piston}>
                        <cylinderGeometry args={[dims.boreR * 0.92, dims.boreR * 0.92, 0.18, 24]} />
                      </mesh>
                      {/* Dual Compression Rings + Oil Control Ring */}
                      {[0.17, 0.125, 0.08].map((ry, rIdx) => (
                        <mesh key={ry} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]} material={rIdx < 2 ? materials.ring : materials.crank}>
                          <torusGeometry args={[dims.boreR * 0.97, 0.013, 8, 28]} />
                        </mesh>
                      ))}
                      {/* Floating Wrist Pin */}
                      <mesh rotation={[0, 0, Math.PI / 2]} material={materials.journal}>
                        <cylinderGeometry args={[0.068, 0.068, dims.boreR * 1.72, 16]} />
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
                      onClick={handlePartClick('rod')}
                    >
                      {/* Center H-beam spine */}
                      <mesh material={materials.rod}>
                        <boxGeometry args={[0.09, dims.rodLen * 0.88, 0.13]} />
                      </mesh>
                      {/* Flanged edges */}
                      <mesh position={[0, 0, 0.055]} material={materials.rod}>
                        <boxGeometry args={[0.12, dims.rodLen * 0.84, 0.025]} />
                      </mesh>
                      <mesh position={[0, 0, -0.055]} material={materials.rod}>
                        <boxGeometry args={[0.12, dims.rodLen * 0.84, 0.025]} />
                      </mesh>
                      {/* Big-end bearing housing & cap bolts */}
                      <mesh position={[0, -dims.rodLen / 2, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.journal}>
                        <cylinderGeometry args={[0.155, 0.155, 0.16, 20]} />
                      </mesh>
                      {[-0.14, 0.14].map((dz) => (
                        <mesh key={dz} position={[0, -dims.rodLen / 2 + 0.08, dz]} material={materials.rodBolt}>
                          <cylinderGeometry args={[0.024, 0.024, 0.24, 8]} />
                        </mesh>
                      ))}
                    </group>
                  )}
                </group>
              );
            })}

            {/* 01: DOHC Head, Egg Cam Lobes, Helical Valve Springs, 4 Valves/Cyl & Spark Plugs */}
            {visibility.valvetrain && (
              <group
                ref={(el) => {
                  bankHeadRefs.current[bIdx] = el;
                }}
                onClick={handlePartClick('valvetrain')}
              >
                {/* Head Deck Casting */}
                <mesh position={[0, dims.deckLocalY + 0.18, 0]} material={materials.blockSolid}>
                  <boxGeometry args={[dims.blockLen + 0.08, 0.34, dims.boreR * 2.7]} />
                </mesh>

                {/* Intake Camshaft (+Z) */}
                <group
                  ref={(el) => {
                    bankIntakeCamRefs.current[bIdx] = el;
                  }}
                  position={[0, dims.camLocalY, 0.26]}
                >
                  <mesh rotation={[0, 0, Math.PI / 2]} material={materials.journal}>
                    <cylinderGeometry args={[0.075, 0.075, dims.blockLen + 0.35, 20]} />
                  </mesh>
                  <mesh position={[frontX, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
                    <cylinderGeometry args={[0.38, 0.38, 0.09, 28]} />
                  </mesh>
                  {bankCylinders.map((cyl) => {
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <mesh
                        key={`in-lobe-${cyl.number}`}
                        position={[cylX, 0, 0]}
                        rotation={[(cyl.phaseOffsetDeg * Math.PI) / 360, 0, 0]}
                        geometry={geos.camLobe}
                        material={materials.ring}
                      />
                    );
                  })}
                </group>

                {/* Exhaust Camshaft (-Z) */}
                <group
                  ref={(el) => {
                    bankExhaustCamRefs.current[bIdx] = el;
                  }}
                  position={[0, dims.camLocalY, -0.26]}
                >
                  <mesh rotation={[0, 0, Math.PI / 2]} material={materials.journal}>
                    <cylinderGeometry args={[0.075, 0.075, dims.blockLen + 0.35, 20]} />
                  </mesh>
                  <mesh position={[frontX, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
                    <cylinderGeometry args={[0.38, 0.38, 0.09, 28]} />
                  </mesh>
                  {bankCylinders.map((cyl) => {
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <mesh
                        key={`ex-lobe-${cyl.number}`}
                        position={[cylX, 0, 0]}
                        rotation={[(cyl.phaseOffsetDeg * Math.PI) / 360 + Math.PI * 0.75, 0, 0]}
                        geometry={geos.camLobe}
                        material={materials.ring}
                      />
                    );
                  })}
                </group>

                {/* Valves, Helical Springs & Central Spark Plugs */}
                {bankCylinders.map((cyl) => {
                  const idx = cyl.globalIdx;
                  const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                  return (
                    <group key={`head-cyl-${cyl.number}`}>
                      {/* Central Spark Plug */}
                      <group position={[cylX, dims.deckLocalY + 0.26, 0]}>
                        <mesh position={[0, 0.22, 0]} material={materials.ceramic}>
                          <cylinderGeometry args={[0.042, 0.048, 0.36, 12]} />
                        </mesh>
                        <mesh position={[0, 0.04, 0]} material={materials.crank}>
                          <cylinderGeometry args={[0.068, 0.068, 0.1, 6]} />
                        </mesh>
                        <mesh position={[0, -0.22, 0]} material={materials.journal}>
                          <cylinderGeometry args={[0.025, 0.025, 0.16, 10]} />
                        </mesh>
                      </group>

                      {/* Intake Valve Pair + Helical Springs */}
                      <group
                        ref={(el) => {
                          intakeValveRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.24, 0.22]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <group key={dx} position={[dx, 0, 0]}>
                            <mesh position={[0, 0.14, 0]} material={materials.valvetrain}>
                              <cylinderGeometry args={[0.022, 0.022, 0.42, 12]} />
                            </mesh>
                            <mesh position={[0, -0.06, 0]} material={materials.valvetrain}>
                              <cylinderGeometry args={[0.035, 0.105, 0.045, 16]} />
                            </mesh>
                          </group>
                        ))}
                      </group>
                      <group
                        ref={(el) => {
                          intakeSpringRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.26, 0.22]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <mesh key={dx} position={[dx, 0, 0]} geometry={geos.valveSpring} material={materials.spring} />
                        ))}
                      </group>

                      {/* Exhaust Valve Pair + Helical Springs */}
                      <group
                        ref={(el) => {
                          exhaustValveRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.24, -0.22]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <group key={dx} position={[dx, 0, 0]}>
                            <mesh position={[0, 0.14, 0]} material={materials.valvetrain}>
                              <cylinderGeometry args={[0.022, 0.022, 0.42, 12]} />
                            </mesh>
                            <mesh position={[0, -0.06, 0]} material={materials.valvetrain}>
                              <cylinderGeometry args={[0.035, 0.105, 0.045, 16]} />
                            </mesh>
                          </group>
                        ))}
                      </group>
                      <group
                        ref={(el) => {
                          exhaustSpringRefs.current[idx] = el;
                        }}
                        position={[cylX, dims.deckLocalY + 0.26, -0.22]}
                      >
                        {[-0.13, 0.13].map((dx) => (
                          <mesh key={dx} position={[dx, 0, 0]} geometry={geos.valveSpring} material={materials.spring} />
                        ))}
                      </group>
                    </group>
                  );
                })}
              </group>
            )}

            {/* 06: Curved Tubular Intake Plenum & Heat-Glowing Swept Exhaust Headers */}
            {visibility.manifolds && (
              <>
                <group
                  ref={(el) => {
                    bankIntakeManifoldRefs.current[bIdx] = el;
                  }}
                  onClick={handlePartClick('manifolds')}
                >
                  <mesh
                    position={[0, dims.deckLocalY + 0.22, dims.boreR + 0.64]}
                    rotation={[0, 0, Math.PI / 2]}
                    material={materials.intakeManifold}
                  >
                    <cylinderGeometry args={[0.17, 0.17, dims.blockLen - 0.35, 20]} />
                  </mesh>
                  {bankCylinders.map((cyl) => {
                    const cylX = dims.throwX[cyl.throwIndex] + (isV8 ? cyl.bank * 0.085 : 0);
                    return (
                      <mesh
                        key={`in-tube-${cyl.number}`}
                        position={[cylX, 0, 0]}
                        geometry={geos.intakeRunner}
                        material={materials.intakeManifold}
                      />
                    );
                  })}
                </group>

                <group
                  ref={(el) => {
                    bankExhaustManifoldRefs.current[bIdx] = el;
                  }}
                  onClick={handlePartClick('manifolds')}
                >
                  <mesh
                    position={[0, dims.deckLocalY - 0.2, -(dims.boreR + 0.74)]}
                    rotation={[0, 0, Math.PI / 2]}
                    material={materials.exhaustBase}
                  >
                    <cylinderGeometry args={[0.15, 0.15, dims.blockLen - 0.25, 20]} />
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
                          color={selectedPart === 'manifolds' ? '#FFD23F' : '#8A6345'}
                          emissive="#FF5500"
                          emissiveIntensity={0}
                          metalness={0.78}
                          roughness={0.32}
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
