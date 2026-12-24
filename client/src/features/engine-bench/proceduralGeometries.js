import * as THREE from 'three';

/**
 * Real extruded toothed timing sprocket / cam gear with radial lightening cutouts.
 */
export function createToothedGearGeometry(
  pitchRadius = 0.38,
  teeth = 32,
  depth = 0.08,
  boreRadius = 0.09,
  cutoutCount = 5
) {
  const shape = new THREE.Shape();
  const rootR = pitchRadius - 0.032;
  const tipR = pitchRadius + 0.026;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.72;

    const x0 = Math.cos(a0) * rootR;
    const y0 = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(x0, y0);
    else shape.lineTo(x0, y0);

    shape.lineTo(Math.cos(a1) * tipR, Math.sin(a1) * tipR);
    shape.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    shape.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
  }
  shape.closePath();

  // Center shaft bore hole
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
  shape.holes.push(boreHole);

  // Lightening holes on larger cam gears
  if (cutoutCount > 0 && pitchRadius > 0.3) {
    const holeDist = pitchRadius * 0.56;
    const holeR = pitchRadius * 0.16;
    for (let j = 0; j < cutoutCount; j += 1) {
      const ha = (j / cutoutCount) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(ha) * holeDist, Math.sin(ha) * holeDist, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Forged teardrop/crescent crankshaft counterweight (ExtrudeGeometry with chamfered bevels).
 */
export function createCounterweightGeometry(crankR) {
  const shape = new THREE.Shape();
  const outerR = crankR * 1.24;
  const webHalfW = crankR * 0.42;

  shape.moveTo(-webHalfW, crankR * 1.08);
  shape.lineTo(webHalfW, crankR * 1.08);
  shape.quadraticCurveTo(outerR * 0.96, 0, outerR * 0.9, -outerR * 0.72);
  shape.absarc(0, -outerR * 0.1, outerR * 1.02, -Math.PI * 0.26, -Math.PI * 0.74, true);
  shape.quadraticCurveTo(-outerR * 0.96, 0, -webHalfW, crankR * 1.08);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.088,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 20,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Egg-shaped DOHC cam lobe profile (ExtrudeGeometry).
 */
export function createCamLobeGeometry() {
  const shape = new THREE.Shape();
  const baseR = 0.098;
  const noseLift = 0.185;

  shape.absarc(0, 0, baseR, 0, Math.PI, false);
  shape.quadraticCurveTo(-baseR * 0.92, -noseLift * 0.68, 0, -noseLift);
  shape.quadraticCurveTo(baseR * 0.92, -noseLift * 0.68, baseR, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.115,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * 3D Helical coil valve spring (TubeGeometry along smooth helix).
 */
export function createHelicalSpringGeometry(radius = 0.058, height = 0.27, turns = 5.5, tubeRadius = 0.012) {
  const points = [];
  const samples = 68;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const angle = t * turns * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 68, tubeRadius, 6, false);
}

/**
 * Closed timing chain CatmullRomCurve3 wrapping the crank sprocket and both DOHC cam gears.
 * Used both for guide rail and animated instanced roller chain links.
 */
export function createTimingChainCurve(crankY, camY, camZOffset, bankAngleRad = 0) {
  const cosB = Math.cos(bankAngleRad);
  const sinB = Math.sin(bankAngleRad);
  const dy = camY - crankY;

  const toWorld = (localY, localZ) =>
    new THREE.Vector3(
      0,
      crankY + localY * cosB - localZ * sinB,
      localY * sinB + localZ * cosB
    );

  const pts = [
    toWorld(-0.27, 0),
    toWorld(0, 0.27),
    toWorld(dy + 0.08, camZOffset + 0.39),
    toWorld(dy + 0.39, camZOffset),
    toWorld(dy + 0.39, -camZOffset),
    toWorld(dy + 0.08, -(camZOffset + 0.39)),
    toWorld(0, -0.27),
  ];

  return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.22);
}

/**
 * Curved tubular manifold runner (intake or swept exhaust header).
 */
export function createRunnerGeometry(p0, p1, p2, radius = 0.09) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...p0),
    new THREE.Vector3(...p1),
    new THREE.Vector3(...p2)
  );
  return new THREE.TubeGeometry(curve, 18, radius, 12, false);
}
