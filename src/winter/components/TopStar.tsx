import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { MathUtils } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  TREE_CONFIG,
  computeIntroMetrics,
  createSeededRandom,
  smoothstep,
  type TreeMode,
} from '../config/treeConfig';

// --- 1. 暖金色星芒光晕 ---
const ORB_FLARE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ORB_FLARE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSurge;
  uniform float uSteady;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0 || (uSurge + uSteady) <= 0.002) discard;

    float edgeFade = smoothstep(0.98, 0.22, r);
    float outsideOrb = smoothstep(0.08, 0.16, r);
    float rimHalo = exp(-pow((r - 0.12) * 30.0, 2.0)) * 0.5;

    float horizStreak = exp(-abs(p.y) * 46.0) * exp(-abs(p.x) * 2.1) * outsideOrb;
    float vertStreak = exp(-abs(p.x) * 52.0) * exp(-abs(p.y) * 3.2) * outsideOrb;

    vec2 d = vec2(p.x + p.y, p.x - p.y) * 0.7071;
    float diag1 = exp(-abs(d.y) * 60.0) * exp(-abs(d.x) * 4.2) * outsideOrb;
    float diag2 = exp(-abs(d.x) * 60.0) * exp(-abs(d.y) * 4.2) * outsideOrb;

    vec2 kissP = p - vec2(0.0, -0.17);
    float kissR = length(kissP);
    float kissGlow = exp(-kissR * kissR * 82.0) + exp(-kissR * kissR * 24.0) * 0.16;

    float rayStrength = uSteady * 0.58 + uSurge * 0.22;
    vec3 whiteHot = vec3(1.42, 1.26, 0.92);
    vec3 champagneWhite = vec3(1.42, 1.12, 0.62);
    vec3 amber = vec3(1.34, 0.82, 0.34);

    vec3 col = whiteHot * (horizStreak * 1.0 + vertStreak * 0.72 + (diag1 + diag2) * 0.50) * rayStrength;
    col += amber * rimHalo * (0.50 + 0.12 * uSurge);
    col += champagneWhite * kissGlow * (uSurge * 0.16 + uSteady * 0.14);
    float softGlow = exp(-r * r * 3.2) * 0.6 + exp(-r * r * 1.2) * 0.26;
    col += champagneWhite * softGlow * (uSteady * 0.95 + uSurge * 0.22);

    col = clamp(col, 0.0, 1.55);
    float alpha = clamp(
      (rimHalo * 0.44 + kissGlow * (uSurge * 0.14 + uSteady * 0.14) +
        softGlow * (uSteady * 0.3 + uSurge * 0.08) +
        (horizStreak * 0.80 + vertStreak * 0.54 + (diag1 + diag2) * 0.40) * rayStrength) * edgeFade,
      0.0,
      0.76
    );
    gl_FragColor = vec4(col, alpha);
  }
`;

// --- 2. 灯珠 / 光尘 ---
const CORONA_VERTEX = /* glsl */ `
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uScale;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float twinkle = 0.40 + 0.60 * sin(uTime * 3.2 + aPhase * 6.2831);
    vec3 pos = position * (1.0 + 0.03 * sin(uTime * 1.7 + aPhase * 6.2831));
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = clamp((aSize * uScale * 128.0) / max(1.5, -mvPos.z), 1.2, 14.0);
    vColor = aColor * (0.95 + 0.65 * twinkle);
    vAlpha = twinkle * 0.9;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const CORONA_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    if (r > 0.5) discard;
    float core = exp(-r * r * 24.0);
    float crossSpark = (exp(-abs(p.y) * 32.0) * exp(-abs(p.x) * 6.5) + exp(-abs(p.x) * 32.0) * exp(-abs(p.y) * 6.5)) * 0.42;
    float v = clamp(core + crossSpark, 0.0, 1.0);
    gl_FragColor = vec4(clamp(vColor * v, 0.0, 1.6), clamp(v * vAlpha * 0.86, 0.0, 0.84));
  }
`;

// 六角雪花星：六条主臂 + 每臂三层分枝 + 尖端小叉 + 内六边形
function buildSnowflakeSegments(R: number): [THREE.Vector3, THREE.Vector3][] {
  const segs: [THREE.Vector3, THREE.Vector3][] = [];
  const arms = 6;
  const branchAt = [0.44, 0.7, 0.9];
  const branchLen = [0.66, 0.48, 0.3];

  for (let k = 0; k < arms; k++) {
    const a = (k * Math.PI) / 3 - Math.PI / 2;
    const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
    segs.push([dir.clone().multiplyScalar(0.14), dir.clone().multiplyScalar(R)]);

    for (let b = 0; b < branchAt.length; b++) {
      const base = dir.clone().multiplyScalar(R * branchAt[b]);
      for (const s of [-1, 1]) {
        const ang = a + (s * Math.PI) / 4;
        const end = base
          .clone()
          .add(new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0).multiplyScalar(branchLen[b] * (R / 2.35)));
        segs.push([base, end]);
      }
    }

    // 尖端小叉
    const tip = dir.clone().multiplyScalar(R);
    for (const s of [-1, 1]) {
      const ang = a + (s * Math.PI) / 5;
      const end = tip
        .clone()
        .add(new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0).multiplyScalar(0.24 * (R / 2.35)));
      segs.push([tip, end]);
    }

    // 内六边形
    const a2 = a + Math.PI / 3;
    segs.push([
      dir.clone().multiplyScalar(0.52),
      new THREE.Vector3(Math.cos(a2), Math.sin(a2), 0).multiplyScalar(0.52),
    ]);
  }
  return segs;
}


interface TopStarProps {
  mode: TreeMode;
  introTimeRef: MutableRefObject<number>;
}

export function TopStar({ mode, introTimeRef }: TopStarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Group>(null);
  const coronaRef = useRef<THREE.Points>(null);
  const coronaMatRef = useRef<THREE.ShaderMaterial>(null);
  const flareRef = useRef<THREE.Mesh>(null);
  const flareMatRef = useRef<THREE.ShaderMaterial>(null);
  const chaosRef = useRef(0);

  const flareUniforms = useMemo(() => ({ uTime: { value: 0 }, uSurge: { value: 0 }, uSteady: { value: 0 } }), []);
  const coronaUniforms = useMemo(() => ({ uTime: { value: 0 }, uScale: { value: 1 } }), []);

  // 花星金线 + 灯珠
  const { wireGeo, bulbPositions, bulbColors, bulbSizes, bulbPhases } = useMemo(() => {
    const segs = buildSnowflakeSegments(2.35);
    const geos = segs.map(([a, b]) => new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.062, 6, false));
    const merged = mergeGeometries(geos, false) as THREE.BufferGeometry;
    geos.forEach((g) => g.dispose());

    const pos: number[] = [];
    const col: number[] = [];
    const size: number[] = [];
    const phase: number[] = [];
    const rand = createSeededRandom(20261225);

    const pushBulb = (x: number, y: number, z: number, s: number) => {
      pos.push(x, y, z);
      const roll = rand();
      if (roll < 0.62) {
        col.push(1.0, 0.92, 0.68); // 暖金
      } else if (roll < 0.86) {
        col.push(1.0, 0.98, 0.92); // 白炽
      } else {
        col.push(0.64, 0.84, 1.0); // 一点冰蓝，呼应雪
      }
      size.push(s);
      phase.push(rand());
    };

    for (const [a, b] of segs) {
      const len = a.distanceTo(b);
      const n = Math.max(1, Math.round(len / 0.26));
      for (let i = 0; i <= n; i++) {
        const p = a.clone().lerp(b, i / n);
        pushBulb(p.x, p.y, p.z, 2.4 + rand() * 1.6);
      }
    }
    // 中心亮核
    pushBulb(0, 0, 0, 5.6);
    pushBulb(0.05, 0.05, 0.05, 3.6);

    return {
      wireGeo: merged,
      bulbPositions: new Float32Array(pos),
      bulbColors: new Float32Array(col),
      bulbSizes: new Float32Array(size),
      bulbPhases: new Float32Array(phase),
    };
  }, []);

  // 星周围一圈光尘
  const { coronaPos, coronaColors, coronaSizes, coronaPhases } = useMemo(() => {
    const rand = createSeededRandom(10102026);
    const count = 650;
    const coronaPos = new Float32Array(count * 3);
    const coronaColors = new Float32Array(count * 3);
    const coronaSizes = new Float32Array(count);
    const coronaPhases = new Float32Array(count);

    const palette = [
      new THREE.Color('#ffffff'),
      new THREE.Color('#fff3d1'),
      new THREE.Color('#ffe0a3'),
      new THREE.Color('#ffc46b'),
      new THREE.Color('#cfe4ff'),
    ];

    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const horiz = Math.sqrt(Math.max(0, 1 - u * u));
      const r = 2.0 + Math.pow(rand(), 1.65) * 1.2;
      coronaPos[i * 3] = r * horiz * Math.cos(phi);
      coronaPos[i * 3 + 1] = r * u;
      coronaPos[i * 3 + 2] = r * horiz * Math.sin(phi);

      const c = palette[Math.floor(rand() * palette.length)];
      coronaColors[i * 3] = c.r;
      coronaColors[i * 3 + 1] = c.g;
      coronaColors[i * 3 + 2] = c.b;
      coronaSizes[i] = 0.38 + Math.pow(rand(), 1.85) * 0.88;
      coronaPhases[i] = rand();
    }
    return { coronaPos, coronaColors, coronaSizes, coronaPhases };
  }, []);

  useFrame((state, delta) => {
    const metrics = computeIntroMetrics(introTimeRef.current);
    const t = metrics.t;
    const elapsed = state.clock.elapsedTime;
    const { upwardGrowEnd, orbBloomEnd, totalDuration } = TREE_CONFIG.intro;

    const targetChaos = mode === 'CHAOS' ? 1 : 0;
    chaosRef.current = MathUtils.damp(chaosRef.current, targetChaos, 3.0, delta);
    const scale = metrics.orbIgnite * (1 - chaosRef.current);

    if (groupRef.current) {
      groupRef.current.scale.setScalar(Math.max(0.0001, scale));
      groupRef.current.visible = scale > 0.005;
    }
    if (starRef.current) starRef.current.rotation.z = elapsed * 0.16;
    if (innerRef.current) innerRef.current.rotation.z = -elapsed * 0.3;

    const ignitionPeak =
      smoothstep(upwardGrowEnd - 0.15, upwardGrowEnd + 0.65, t) *
      (1 - smoothstep(orbBloomEnd - 0.1, totalDuration - 0.5, t));
    const steadyGlow = smoothstep(upwardGrowEnd - 0.35, upwardGrowEnd + 0.6, t) * (1 - chaosRef.current);

    if (coronaRef.current && coronaMatRef.current) {
      coronaRef.current.rotation.y += delta * 0.20;
      coronaRef.current.rotation.z += delta * 0.07;
      coronaMatRef.current.uniforms.uTime.value = elapsed;
      coronaMatRef.current.uniforms.uScale.value = scale;
    }

    if (flareRef.current && flareMatRef.current) {
      flareRef.current.quaternion.copy(state.camera.quaternion);
      const flareScale = 18.0 + ignitionPeak * 1.5;
      flareRef.current.scale.setScalar(flareScale);
      flareMatRef.current.uniforms.uTime.value = elapsed;
      flareMatRef.current.uniforms.uSurge.value = ignitionPeak * 0.35 * (1 - chaosRef.current);
      flareMatRef.current.uniforms.uSteady.value = steadyGlow;
    }
  });

  return (
    <group ref={groupRef} position={[0, TREE_CONFIG.tree.height / 2 + 2.55, 0]}>
      <mesh ref={flareRef} renderOrder={1}>
        <planeGeometry args={[1, 1]} />
        <shaderMaterial
          ref={flareMatRef}
          vertexShader={ORB_FLARE_VERTEX}
          fragmentShader={ORB_FLARE_FRAGMENT}
          uniforms={flareUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <Float speed={1.5} rotationIntensity={0.04} floatIntensity={0.11}>

        {/* 外层花星 */}
        <group ref={starRef} scale={1.28}>
          <mesh geometry={wireGeo} renderOrder={2}>
            <meshBasicMaterial color="#ffd78c" toneMapped={false} />
          </mesh>
          <points renderOrder={3}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[bulbPositions, 3]} />
              <bufferAttribute attach="attributes-aColor" args={[bulbColors, 3]} />
              <bufferAttribute attach="attributes-aSize" args={[bulbSizes, 1]} />
              <bufferAttribute attach="attributes-aPhase" args={[bulbPhases, 1]} />
            </bufferGeometry>
            <shaderMaterial
              vertexShader={CORONA_VERTEX}
              fragmentShader={CORONA_FRAGMENT}
              uniforms={coronaUniforms}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </points>
        </group>

        {/* 内层小花星，反向慢转 */}
        <group ref={innerRef}>
          <group scale={0.72}>
            <mesh geometry={wireGeo} renderOrder={2}>
              <meshBasicMaterial color="#ffe6b4" toneMapped={false} />
            </mesh>
            <points renderOrder={3}>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[bulbPositions, 3]} />
                <bufferAttribute attach="attributes-aColor" args={[bulbColors, 3]} />
                <bufferAttribute attach="attributes-aSize" args={[bulbSizes, 1]} />
                <bufferAttribute attach="attributes-aPhase" args={[bulbPhases, 1]} />
              </bufferGeometry>
              <shaderMaterial
                vertexShader={CORONA_VERTEX}
                fragmentShader={CORONA_FRAGMENT}
                uniforms={coronaUniforms}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </points>
          </group>
        </group>

        <points ref={coronaRef} renderOrder={3}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[coronaPos, 3]} />
            <bufferAttribute attach="attributes-aColor" args={[coronaColors, 3]} />
            <bufferAttribute attach="attributes-aSize" args={[coronaSizes, 1]} />
            <bufferAttribute attach="attributes-aPhase" args={[coronaPhases, 1]} />
          </bufferGeometry>
          <shaderMaterial
            ref={coronaMatRef}
            vertexShader={CORONA_VERTEX}
            fragmentShader={CORONA_FRAGMENT}
            uniforms={coronaUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </Float>
    </group>
  );
}
