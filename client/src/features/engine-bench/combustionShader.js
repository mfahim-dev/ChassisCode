import * as THREE from 'three';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalDir = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uSeed;

  varying vec2 vUv;
  varying vec3 vLocalPos;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  // Compact 3D hash & value noise for smooth GPU turbulent fire
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.08 + vec3(1.7, 3.1, 2.3);
      a *= 0.48;
    }
    return v;
  }

  void main() {
    if (uIntensity <= 0.01) discard;

    // Swirling radial & downward expansion coordinates inside the cylinder
    float swirl = uTime * 3.8 + uSeed * 6.2831;
    vec3 p = vec3(
      vLocalPos.x * 4.2 + sin(vLocalPos.y * 5.0 + swirl) * 0.55,
      vLocalPos.y * 3.6 - uTime * 4.5,
      vLocalPos.z * 4.2 + cos(vLocalPos.y * 5.0 + swirl) * 0.55
    );

    float n1 = fbm(p);
    float n2 = fbm(p * 1.9 + vec3(n1 * 2.4, -uTime * 3.2, n1 * 1.8));
    float turb = clamp(n1 * 0.55 + n2 * 0.65, 0.0, 1.0);

    // Hotter near top combustion roof & swirling down toward piston crown
    float verticalHeat = mix(0.72, 1.18, smoothstep(-0.5, 0.5, vLocalPos.y));
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 1.45);
    float heat = clamp((turb * verticalHeat + fresnel * 0.35) * uIntensity * 1.35, 0.0, 1.0);

    // Realistic blackbody combustion palette (deep crimson -> fiery orange -> gold -> white-hot)
    vec3 cSmoke = vec3(0.14, 0.015, 0.0);
    vec3 cRed   = vec3(0.85, 0.14, 0.01);
    vec3 cOrg   = vec3(1.0, 0.42, 0.02);
    vec3 cGold  = vec3(1.0, 0.78, 0.18);
    vec3 cCore  = vec3(1.0, 0.96, 0.82);

    vec3 col = mix(cSmoke, cRed, smoothstep(0.08, 0.32, heat));
    col = mix(col, cOrg, smoothstep(0.28, 0.58, heat));
    col = mix(col, cGold, smoothstep(0.55, 0.82, heat));
    col = mix(col, cCore, smoothstep(0.80, 0.98, heat));

    // Rim-lit volumetric transparency so piston crown & flame tongues remain crisp
    float alpha = clamp((smoothstep(0.12, 0.75, heat) * 0.86 + fresnel * 0.25) * uIntensity, 0.0, 0.94);
    gl_FragColor = vec4(col * (1.15 + heat * 0.7), alpha);
  }
`;

export function createCombustionMaterial(seed = 0) {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uSeed: { value: seed },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}
