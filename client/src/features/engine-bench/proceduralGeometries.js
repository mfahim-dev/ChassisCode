import * as THREE from 'three';

/**
 * Forged teardrop/crescent crankshaft counterweight (ExtrudeGeometry with chamfered bevels).
 */
export function createCounterweightGeometry(crankR) {
  const shape = new THREE.Shape();
  const outerR = crankR * 1.18;
  const webHalfW = crankR * 0.42;

  shape.moveTo(-webHalfW, crankR * 1.05);
  shape.lineTo(webHalfW, crankR * 1.05);
  shape.quadraticCurveTo(outerR * 0.95, 0, outerR * 0.86, -outerR * 0.72);
  shape.absarc(0, -outerR * 0.12, outerR * 0.98, -Math.PI * 0.28, -Math.PI * 0.72, true);
  shape.quadraticCurveTo(-outerR * 0.95, 0, -webHalfW, crankR * 1.05);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.center();
  // Rotate so extrusion depth aligns along the X crankshaft axis
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * Egg-shaped DOHC cam lobe profile (ExtrudeGeometry).
 */
export function createCamLobeGeometry() {
  const shape = new THREE.Shape();
  const baseR = 0.095;
  const noseLift = 0.175;

  shape.absarc(0, 0, baseR, 0, Math.PI, false);
  shape.quadraticCurveTo(-baseR * 0.92, -noseLift * 0.7, 0, -noseLift);
  shape.quadraticCurveTo(baseR * 0.92, -noseLift * 0.7, baseR, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 16,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

/**
 * 3D Helical coil valve spring (TubeGeometry along helix curve).
 */
export function createHelicalSpringGeometry(radius = 0.062, height = 0.28, turns = 5.5, tubeRadius = 0.011) {
  const points = [];
  const samples = 64;
  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples;
    const angle = t * turns * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, 64, tubeRadius, 6, false);
}

/**
 * Closed front timing chain loop wrapping crank sprocket and DOHC cam sprockets.
 */
export function createTimingChainGeometry(crankY, camY, camZOffset, bankAngleRad = 0) {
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
    toWorld(-0.28, 0),
    toWorld(0, 0.28),
    toWorld(dy + 0.1, camZOffset + 0.34),
    toWorld(dy + 0.36, camZOffset),
    toWorld(dy + 0.36, -camZOffset),
    toWorld(dy + 0.1, -(camZOffset + 0.34)),
    toWorld(0, -0.28),
  ];

  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.25);
  return new THREE.TubeGeometry(curve, 64, 0.028, 8, true);
}

/**
 * Curved tubular manifold runner (intake or swept exhaust header).
 */
export function createRunnerGeometry(p0, p1, p2, radius = 0.095) {
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...p0),
    new THREE.Vector3(...p1),
    new THREE.Vector3(...p2)
  );
  return new THREE.TubeGeometry(curve, 18, radius, 12, false);
}
