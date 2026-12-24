import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import gsap from 'gsap';
import { INLINE4_CYLINDERS, getCylinderKinematics } from '../../utils/engineKinematics.js';

const CYLINDER_SPACING = 1.12;
const CYL_X_POSITIONS = [-1.5, -0.5, 0.5, 1.5].map((i) => i * CYLINDER_SPACING);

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
      duration: 0.85,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    if (controlsRef.current) {
      gsap.to(controlsRef.current.target, {
        x: tx,
        y: ty,
        z: tz,
        duration: 0.85,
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

  // Refs for animated sub-assemblies
  const crankGroupRef = useRef(null);
  const intakeCamRef = useRef(null);
  const exhaustCamRef = useRef(null);
  const headGroupRef = useRef(null);
  const blockGroupRef = useRef(null);
  const intakeManifoldRef = useRef(null);
  const exhaustManifoldRef = useRef(null);
  const crankAssemblyRef = useRef(null);

  // Per-cylinder dynamic refs
  const pistonRefs = useRef([]);
  const rodRefs = useRef([]);
  const intakeValveRefs = useRef([]);
  const exhaustValveRefs = useRef([]);
  const combustionRefs = useRef([]);

  // Smooth GSAP tween for exploded view separation
  useEffect(() => {
    gsap.to(explodeProgress.current, {
      value: exploded ? 1 : 0,
      duration: 0.75,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });
  }, [exploded]);

  // Scaled geometry constants (1 unit ≈ 100 mm)
  const dims = useMemo(() => {
    const boreR = (boreMm / 100) * 0.44;
    const strokeUnits = strokeMm / 100;
    const crankR = strokeUnits / 2;
    const rodLen = strokeUnits * 1.75;
    const crankCenterY = -1.15;
    const tdcPinY = crankCenterY + crankR + rodLen;
    const pistonCrownH = 0.22;
    const deckY = tdcPinY + pistonCrownH + 0.14;
    const camY = deckY + 0.72;
    return { boreR, strokeUnits, crankR, rodLen, crankCenterY, tdcPinY, pistonCrownH, deckY, camY };
  }, [boreMm, strokeMm]);

  // Materials (Blueprint Workshop metallic + accent highlights)
  const materials = useMemo(() => {
    const highlightColor = '#FFD23F';
    const steelColor = '#C9D9EB';
    const darkSteelColor = '#6B89AA';
    const alloyColor = '#9EB7D4';

    return {
      blockSolid: new THREE.MeshStandardMaterial({
        color: selectedPart === 'block' ? '#2A5B8C' : '#133C68',
        metalness: 0.55,
        roughness: 0.42,
        transparent: true,
        opacity: xrayBlock ? 0.16 : 0.78,
        depthWrite: !xrayBlock,
      }),
      blockWire: new THREE.MeshBasicMaterial({
        color: selectedPart === 'block' ? highlightColor : '#5D8EC0',
        wireframe: true,
        transparent: true,
        opacity: xrayBlock ? 0.34 : 0.12,
      }),
      piston: new THREE.MeshStandardMaterial({
        color: selectedPart === 'piston' ? highlightColor : '#DCE8F5',
        metalness: 0.82,
        roughness: 0.24,
      }),
      ring: new THREE.MeshStandardMaterial({
        color: '#FFD23F',
        metalness: 0.85,
        roughness: 0.2,
      }),
      rod: new THREE.MeshStandardMaterial({
        color: selectedPart === 'rod' ? highlightColor : alloyColor,
        metalness: 0.78,
        roughness: 0.3,
      }),
      crank: new THREE.MeshStandardMaterial({
        color: selectedPart === 'crankshaft' ? highlightColor : darkSteelColor,
        metalness: 0.85,
        roughness: 0.26,
      }),
      valvetrain: new THREE.MeshStandardMaterial({
        color: selectedPart === 'valvetrain' ? highlightColor : steelColor,
        metalness: 0.84,
        roughness: 0.22,
      }),
      intakeManifold: new THREE.MeshStandardMaterial({
        color: selectedPart === 'manifolds' ? highlightColor : '#4F89B8',
        metalness: 0.5,
        roughness: 0.38,
        transparent: true,
        opacity: 0.82,
      }),
      exhaustManifold: new THREE.MeshStandardMaterial({
        color: selectedPart === 'manifolds' ? highlightColor : '#A67C52',
        metalness: 0.68,
        roughness: 0.36,
        transparent: true,
        opacity: 0.86,
      }),
    };
  }, [selectedPart, xrayBlock]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // 60 FPS kinematic animation loop
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (running) {
      angleRef.current = (angleRef.current + rpmVis * 6 * dt) % 720;
    }

    const baseAngle = angleRef.current;
    const exp = explodeProgress.current.value;

    // Exploded view offsets
    if (headGroupRef.current) {
      headGroupRef.current.position.y = exp * 0.95;
    }
    if (crankAssemblyRef.current) {
      crankAssemblyRef.current.position.y = -exp * 0.75;
    }
    if (intakeManifoldRef.current) {
      intakeManifoldRef.current.position.z = exp * 0.85;
    }
    if (exhaustManifoldRef.current) {
      exhaustManifoldRef.current.position.z = -exp * 0.85;
    }

    // Rotate crankshaft (around X axis)
    const crankRad = (baseAngle * Math.PI) / 180;
    if (crankGroupRef.current) {
      crankGroupRef.current.rotation.x = crankRad;
    }

    // Rotate DOHC camshafts at 0.5x crankshaft speed
    const camRad = crankRad * 0.5;
    if (intakeCamRef.current) intakeCamRef.current.rotation.x = camRad;
    if (exhaustCamRef.current) exhaustCamRef.current.rotation.x = camRad + Math.PI * 0.5;

    // Update each of the 4 cylinders with exact crank-slider kinematics
    INLINE4_CYLINDERS.forEach((cyl, idx) => {
      const kin = getCylinderKinematics(baseAngle + cyl.phaseOffsetDeg, strokeMm);
      const cylCrankRad = (kin.cycleAngleDeg * Math.PI) / 180;

      // Crankpin coordinates in YZ plane relative to crankCenterY
      const pinZ = Math.sin(cylCrankRad) * dims.crankR;
      const pinY = dims.crankCenterY + Math.cos(cylCrankRad) * dims.crankR - exp * 0.75;

      // Exact piston wrist pin height from crank-slider equation
      const pistonPinY =
        dims.crankCenterY +
        dims.crankR * Math.cos(cylCrankRad) +
        Math.sqrt(Math.max(0.001, dims.rodLen * dims.rodLen - pinZ * pinZ)) +
        exp * 0.25;

      const pistonMesh = pistonRefs.current[idx];
      if (pistonMesh) {
        pistonMesh.position.y = pistonPinY;
      }

      // Articulated connecting rod between crankpin and wrist pin
      const rodMesh = rodRefs.current[idx];
      if (rodMesh) {
        const midY = (pinY + pistonPinY) / 2;
        const midZ = pinZ / 2;
        const dy = pistonPinY - pinY;
        const dz = -pinZ;
        const rodTilt = Math.atan2(dz, dy);
        rodMesh.position.set(CYL_X_POSITIONS[idx], midY, midZ);
        rodMesh.rotation.x = -rodTilt;
        const actualLen = Math.sqrt(dy * dy + dz * dz);
        rodMesh.scale.set(1, actualLen / dims.rodLen, 1);
      }

      // Poppet valve lift (depress downward into chamber)
      const maxLift = 0.16;
      const inValve = intakeValveRefs.current[idx];
      if (inValve) {
        inValve.position.y = dims.deckY + 0.24 - kin.intakeValveLift * maxLift;
      }
      const exValve = exhaustValveRefs.current[idx];
      if (exValve) {
        exValve.position.y = dims.deckY + 0.24 - kin.exhaustValveLift * maxLift;
      }

      // Combustion / intake / exhaust chamber glow
      const glow = combustionRefs.current[idx];
      if (glow) {
        const chamberTop = dims.deckY;
        const chamberBottom = pistonPinY + dims.pistonCrownH;
        const h = Math.max(0.05, chamberTop - chamberBottom);
        glow.position.y = chamberBottom + h / 2;
        glow.scale.set(1, h, 1);

        if (kin.stroke.id === 'power' && kin.powerIntensity > 0.05) {
          glow.visible = true;
          glow.material.color.set('#FF8C1A');
          glow.material.emissive.set('#FFD23F');
          glow.material.emissiveIntensity = 1.4 * kin.powerIntensity;
          glow.material.opacity = 0.55 * kin.powerIntensity;
        } else if (kin.stroke.id === 'intake' && kin.intakeValveLift > 0.05) {
          glow.visible = true;
          glow.material.color.set('#7EE2B8');
          glow.material.emissive.set('#7EE2B8');
          glow.material.emissiveIntensity = 0.5 * kin.intakeValveLift;
          glow.material.opacity = 0.24 * kin.intakeValveLift;
        } else if (kin.stroke.id === 'exhaust' && kin.exhaustValveLift > 0.05) {
          glow.visible = true;
          glow.material.color.set('#B7CCE3');
          glow.material.emissive.set('#6B89AA');
          glow.material.emissiveIntensity = 0.35 * kin.exhaustValveLift;
          glow.material.opacity = 0.22 * kin.exhaustValveLift;
        } else {
          glow.visible = false;
        }
      }
    });

    // Throttled UI telemetry sync (~15 Hz) so React doesn't re-render at 60 FPS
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

  const blockHeight = dims.deckY - (dims.crankCenterY + 0.32);
  const blockCenterY = dims.crankCenterY + 0.32 + blockHeight / 2;

  return (
    <>
      <color attach="background" args={['#082442']} />
      <fog attach="fog" args={['#082442', 11, 22]} />

      {/* Workshop studio lighting */}
      <ambientLight intensity={0.55} color="#D8E8F8" />
      <directionalLight position={[6, 8, 6]} intensity={1.35} color="#FFFFFF" />
      <directionalLight position={[-6, 3, -5]} intensity={0.7} color="#7EE2B8" />
      <pointLight position={[0, 3.5, 2]} intensity={0.65} color="#FFD23F" distance={10} />

      <CameraRig cameraPreset={cameraPreset} controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.8}
        maxDistance={12}
        target={[0, 0.35, 0]}
      />

      {/* Subtle drafting floor grid */}
      <gridHelper args={[14, 28, '#3D6A99', '#14477A']} position={[0, -2.15, 0]} />
      <ContactShadows position={[0, -2.14, 0]} opacity={0.35} scale={10} blur={2.4} far={5} color="#041529" />

      {/* 02: Cylinder Block & Translucent Liners */}
      {visibility.block && (
        <group ref={blockGroupRef} onClick={handlePartClick('block')}>
          <mesh position={[0, blockCenterY, 0]} material={materials.blockSolid}>
            <boxGeometry args={[4.85, blockHeight, dims.boreR * 2.7]} />
          </mesh>
          <mesh position={[0, blockCenterY, 0]} material={materials.blockWire}>
            <boxGeometry args={[4.86, blockHeight + 0.01, dims.boreR * 2.72]} />
          </mesh>

          {/* 4 Machined Cylinder Sleeves */}
          {CYL_X_POSITIONS.map((xPos, idx) => (
            <mesh key={`liner-${idx}`} position={[xPos, blockCenterY, 0]}>
              <cylinderGeometry args={[dims.boreR + 0.015, dims.boreR + 0.015, blockHeight, 28, 1, true]} />
              <meshStandardMaterial
                color={selectedPart === 'block' ? '#FFD23F' : '#7AA8D6'}
                metalness={0.7}
                roughness={0.25}
                transparent
                opacity={xrayBlock ? 0.24 : 0.45}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Chamber gas / combustion pulse cylinders */}
      {CYL_X_POSITIONS.map((xPos, idx) => (
        <mesh
          key={`glow-${idx}`}
          ref={(el) => {
            combustionRefs.current[idx] = el;
          }}
          position={[xPos, dims.deckY - 0.2, 0]}
          visible={false}
        >
          <cylinderGeometry args={[dims.boreR * 0.92, dims.boreR * 0.92, 1, 20]} />
          <meshStandardMaterial
            color="#FF8C1A"
            emissive="#FFD23F"
            emissiveIntensity={1}
            transparent
            opacity={0.4}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* 03: Four Pistons with Compression Rings & Wrist Pins */}
      {visibility.pistons &&
        CYL_X_POSITIONS.map((xPos, idx) => (
          <group
            key={`piston-${idx}`}
            ref={(el) => {
              pistonRefs.current[idx] = el;
            }}
            position={[xPos, dims.tdcPinY, 0]}
            onClick={handlePartClick('piston')}
          >
            {/* Piston body */}
            <mesh position={[0, 0.03, 0]} material={materials.piston}>
              <cylinderGeometry args={[dims.boreR * 0.96, dims.boreR * 0.96, 0.36, 28]} />
            </mesh>
            {/* Top compression rings */}
            <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.ring}>
              <torusGeometry args={[dims.boreR * 0.97, 0.014, 8, 28]} />
            </mesh>
            <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.ring}>
              <torusGeometry args={[dims.boreR * 0.97, 0.012, 8, 28]} />
            </mesh>
            {/* Wrist pin */}
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.crank}>
              <cylinderGeometry args={[0.065, 0.065, dims.boreR * 1.75, 16]} />
            </mesh>
          </group>
        ))}

      {/* 04: Four Articulated H-Beam Connecting Rods */}
      {visibility.pistons &&
        CYL_X_POSITIONS.map((xPos, idx) => (
          <group
            key={`rod-${idx}`}
            ref={(el) => {
              rodRefs.current[idx] = el;
            }}
            position={[xPos, dims.crankCenterY + dims.rodLen / 2, 0]}
            onClick={handlePartClick('rod')}
          >
            <mesh material={materials.rod}>
              <boxGeometry args={[0.11, dims.rodLen, 0.13]} />
            </mesh>
            {/* Big-end bearing journal ring */}
            <mesh position={[0, -dims.rodLen / 2, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.ring}>
              <cylinderGeometry args={[0.14, 0.14, 0.16, 18]} />
            </mesh>
          </group>
        ))}

      {/* 05: 180° Inline-4 Crankshaft Assembly */}
      {visibility.crankshaft && (
        <group ref={crankAssemblyRef} onClick={handlePartClick('crankshaft')}>
          <group ref={crankGroupRef} position={[0, dims.crankCenterY, 0]}>
            {/* Main shaft centerline */}
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.crank}>
              <cylinderGeometry args={[0.13, 0.13, 5.2, 24]} />
            </mesh>

            {/* Front crank timing sprocket */}
            <mesh position={[-2.55, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
              <cylinderGeometry args={[0.3, 0.3, 0.14, 24]} />
            </mesh>

            {/* Rear flywheel */}
            <mesh position={[2.6, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.crank}>
              <cylinderGeometry args={[0.72, 0.72, 0.14, 32]} />
            </mesh>

            {/* 4 Crank Throws & Counterweights (0°, 180°, 180°, 0°) */}
            {INLINE4_CYLINDERS.map((cyl, idx) => {
              const throwSign = idx === 0 || idx === 3 ? 1 : -1;
              const xPos = CYL_X_POSITIONS[idx];
              return (
                <group key={`throw-${cyl.number}`} position={[xPos, 0, 0]}>
                  {/* Crankpin journal */}
                  <mesh position={[0, throwSign * dims.crankR, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
                    <cylinderGeometry args={[0.1, 0.1, 0.28, 18]} />
                  </mesh>
                  {/* Left & right crank webs + counterweights */}
                  {[-0.2, 0.2].map((dx) => (
                    <mesh key={dx} position={[dx, -throwSign * dims.crankR * 0.22, 0]} material={materials.crank}>
                      <boxGeometry args={[0.1, dims.crankR * 2.1, 0.38]} />
                    </mesh>
                  ))}
                </group>
              );
            })}
          </group>
        </group>
      )}

      {/* 01: DOHC Cylinder Head, Dual Camshafts, 16 Poppet Valves & Timing Sprockets */}
      {visibility.valvetrain && (
        <group ref={headGroupRef} onClick={handlePartClick('valvetrain')}>
          {/* Cylinder head deck plate */}
          <mesh position={[0, dims.deckY + 0.18, 0]} material={materials.blockSolid}>
            <boxGeometry args={[4.9, 0.36, dims.boreR * 2.75]} />
          </mesh>

          {/* Intake Camshaft (+Z) */}
          <group ref={intakeCamRef} position={[0, dims.camY, 0.28]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
              <cylinderGeometry args={[0.085, 0.085, 5.1, 20]} />
            </mesh>
            {/* Front intake cam gear (2x crank gear diameter) */}
            <mesh position={[-2.55, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
              <cylinderGeometry args={[0.42, 0.42, 0.1, 28]} />
            </mesh>
            {CYL_X_POSITIONS.map((xPos, idx) => (
              <mesh
                key={`in-lobe-${idx}`}
                position={[xPos, -0.09, 0]}
                rotation={[(INLINE4_CYLINDERS[idx].phaseOffsetDeg * Math.PI) / 360, 0, 0]}
                material={materials.ring}
              >
                <boxGeometry args={[0.24, 0.18, 0.15]} />
              </mesh>
            ))}
          </group>

          {/* Exhaust Camshaft (-Z) */}
          <group ref={exhaustCamRef} position={[0, dims.camY, -0.28]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
              <cylinderGeometry args={[0.085, 0.085, 5.1, 20]} />
            </mesh>
            {/* Front exhaust cam gear */}
            <mesh position={[-2.55, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.valvetrain}>
              <cylinderGeometry args={[0.42, 0.42, 0.1, 28]} />
            </mesh>
            {CYL_X_POSITIONS.map((xPos, idx) => (
              <mesh
                key={`ex-lobe-${idx}`}
                position={[xPos, -0.09, 0]}
                rotation={[(INLINE4_CYLINDERS[idx].phaseOffsetDeg * Math.PI) / 360 + Math.PI * 0.75, 0, 0]}
                material={materials.ring}
              >
                <boxGeometry args={[0.24, 0.18, 0.15]} />
              </mesh>
            ))}
          </group>

          {/* 16 Poppet Valves (2 Intake + 2 Exhaust per cylinder) */}
          {CYL_X_POSITIONS.map((xPos, idx) => (
            <group key={`valves-${idx}`}>
              {/* Intake pair */}
              <group
                ref={(el) => {
                  intakeValveRefs.current[idx] = el;
                }}
                position={[xPos, dims.deckY + 0.24, 0.24]}
              >
                {[-0.14, 0.14].map((dx) => (
                  <group key={dx} position={[dx, 0, 0]}>
                    <mesh position={[0, 0.16, 0]} material={materials.valvetrain}>
                      <cylinderGeometry args={[0.024, 0.024, 0.42, 12]} />
                    </mesh>
                    <mesh position={[0, -0.05, 0]} material={materials.valvetrain}>
                      <cylinderGeometry args={[0.04, 0.11, 0.05, 16]} />
                    </mesh>
                  </group>
                ))}
              </group>

              {/* Exhaust pair */}
              <group
                ref={(el) => {
                  exhaustValveRefs.current[idx] = el;
                }}
                position={[xPos, dims.deckY + 0.24, -0.24]}
              >
                {[-0.14, 0.14].map((dx) => (
                  <group key={dx} position={[dx, 0, 0]}>
                    <mesh position={[0, 0.16, 0]} material={materials.valvetrain}>
                      <cylinderGeometry args={[0.024, 0.024, 0.42, 12]} />
                    </mesh>
                    <mesh position={[0, -0.05, 0]} material={materials.valvetrain}>
                      <cylinderGeometry args={[0.04, 0.11, 0.05, 16]} />
                    </mesh>
                  </group>
                ))}
              </group>
            </group>
          ))}
        </group>
      )}

      {/* 06: Intake (+Z) & Exhaust (-Z) Manifolds */}
      {visibility.manifolds && (
        <>
          <group ref={intakeManifoldRef} onClick={handlePartClick('manifolds')}>
            <mesh position={[0, dims.deckY + 0.2, dims.boreR + 0.56]} rotation={[0, 0, Math.PI / 2]} material={materials.intakeManifold}>
              <cylinderGeometry args={[0.16, 0.16, 4.1, 18]} />
            </mesh>
            {CYL_X_POSITIONS.map((xPos, idx) => (
              <mesh
                key={`in-run-${idx}`}
                position={[xPos, dims.deckY + 0.2, dims.boreR + 0.26]}
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.intakeManifold}
              >
                <cylinderGeometry args={[0.11, 0.11, 0.56, 14]} />
              </mesh>
            ))}
          </group>

          <group ref={exhaustManifoldRef} onClick={handlePartClick('manifolds')}>
            <mesh position={[0, dims.deckY + 0.12, -(dims.boreR + 0.56)]} rotation={[0, 0, Math.PI / 2]} material={materials.exhaustManifold}>
              <cylinderGeometry args={[0.14, 0.14, 4.1, 18]} />
            </mesh>
            {CYL_X_POSITIONS.map((xPos, idx) => (
              <mesh
                key={`ex-run-${idx}`}
                position={[xPos, dims.deckY + 0.16, -(dims.boreR + 0.26)]}
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.exhaustManifold}
              >
                <cylinderGeometry args={[0.1, 0.1, 0.56, 14]} />
              </mesh>
            ))}
          </group>
        </>
      )}
    </>
  );
}
