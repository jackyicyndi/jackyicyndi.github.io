import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';
import { MathUtils } from 'three';
import {
  TREE_CONFIG,
  computeIntroMetrics,
  createSeededRandom,
  smoothstep,
  type TreeMode,
} from '../config/treeConfig';

// --- 1. 暖金色星芒光晕（替换掉原本的星球） ---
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
    float outsideOrb = smoothstep(0.14, 0.24, r);
    float rimHalo = exp(-pow((r - 0.19) * 26.0, 2.0)) * 0.48;

    float horizStreak = exp(-abs(p.y) * 44.0) * exp(-abs(p.x) * 2.1) * outsideOrb;
    float vertStreak = exp(-abs(p.x) * 50.0) * exp(-abs(p.y) * 3.4) * outsideOrb;

    vec2 d = vec2(p.x + p.y, p.x - p.y) * 0.7071;
    float diag1 = exp(-abs(d.y) * 58.0) * exp(-abs(d.x) * 4.2) * outsideOrb;
    float diag2 = exp(-abs(d.x) * 58.0) * exp(-abs(d.y) * 4.2) * outsideOrb;

    vec2 kissP = p - vec2(0.0, -0.17);
    float kissR = length(kissP);
    float kissGlow = exp(-kissR * kissR * 82.0) + exp(-kissR * kissR * 24.0) * 0.16;

    float rayStrength = uSteady * 0.58 + uSurge * 0.44;
    vec3 whiteHot = vec3(1.42, 1.24, 0.86);
    vec3 champagneWhite = vec3(1.42, 1.12, 0.62);
    vec3 amber = vec3(1.34, 0.82, 0.34);

    vec3 col = whiteHot * (horizStreak * 1.0 + vertStreak * 0.72 + (diag1 + diag2) * 0.50) * rayStrength;
    col += amber * rimHalo * (0.50 + 0.28 * uSurge);
    col += champagneWhite * kissGlow * (uSurge * 0.34 + uSteady * 0.16);

    col = clamp(col, 0.0, 1.55);
    float alpha = clamp(
      (rimHalo * 0.44 + kissGlow * (uSurge * 0.28 + uSteady * 0.14) +
        (horizStreak * 0.80 + vertStreak * 0.54 + (diag1 + diag2) * 0.40) * rayStrength) * edgeFade,
      0.0,
      0.76
    );
    gl_FragColor = vec4(col, alpha);
  }
`;

// --- 2. 星周围的暖色光尘 ---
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
    gl_PointSize = clamp((aSize * uScale * 128.0) / max(1.5, -mvPos.z), 1.2, 11.0);
    vColor = aColor * (0.95 + 0.65 * twinkle);
    vAlpha = twinkle * 0.86;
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
    gl_FragColor = vec4(clamp(vColor * v, 0.0, 1.6), clamp(v * vAlpha * 0.82, 0.0, 0.78));
  }
`;

// 五角星的轮廓点（用于生成星形几何与 LED 灯点）
function buildStarPoints(outer: number, inner: number): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  return pts;
}

interface TopStarProps {
  mode: TreeMode;
  introTimeRef: MutableRefObject<number>;
}

export function TopStar({ mode, introTimeRef }: TopStarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Group>(null);
  const coronaRef = useRef<THREE.Points>(null);
  const coronaMatRef = useRef<THREE.ShaderMaterial>(null);
  const flareRef = useRef<THREE.Mesh>(null);
  const flareMatRef = useRef<THREE.ShaderMaterial>(null);
  const chaosRef = useRef(0);

  const flareUniforms = useMemo(() => ({ uTime: { value: 0 }, uSurge: { value: 0 }, uSteady: { value: 0 } }), []);
  const coronaUniforms = useMemo(() => ({ uTime: { value: 0 }, uScale: { value: 1 } }), []);

  // 五角星实体 + 线框
  const { starGeo, edgeGeo, ledPositions, wirePositions } = useMemo(() => {
    const pts = buildStarPoints(2.15, 0.9);
    const shape = new THREE.Shape(pts);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.5,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.09,
      bevelSegments: 2,
      curveSegments: 1,
    });
    geo.center();
    geo.computeVertexNormals();
    const edges = new THREE.EdgesGeometry(geo, 25);

    // 灯串骨架：中心到各个角 + 内层小五角星
    const wire: number[] = [];
    const innerPts = pts.map((p) => p.clone().multiplyScalar(0.52));
    for (const p of pts) wire.push(0, 0, 0, p.x, p.y, 0);
    for (let i = 0; i < innerPts.length; i++) {
      const a = innerPts[i];
      const b = innerPts[(i + 1) % innerPts.length];
      wire.push(a.x, a.y, 0, b.x, b.y, 0);
    }
    const wirePositions = new Float32Array(wire);

    // 沿五角星轮廓取点 → LED 灯珠
    const led: number[] = [];
    const zs = [-0.44, 0.44];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const count = i % 2 === 0 ? 7 : 4;
      for (let k = 1; k < count; k++) {
        const t = k / count;
        for (const z of zs) {
          led.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, z);
        }
      }
    }
    return { starGeo: geo, edgeGeo: edges, ledPositions: new Float32Array(led), wirePositions };
  }, []);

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
      new THREE.Color('#ffb24f'),
    ];

    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1;
      const phi = rand() * Math.PI * 2;
      const horiz = Math.sqrt(Math.max(0, 1 - u * u));
      const r = 2.1 + Math.pow(rand(), 1.65) * 1.0;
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

  // LED 灯珠的闪烁参数
  const { ledSizes, ledPhases } = useMemo(() => {
    const n = ledPositions.length / 3;
    const sizes = new Float32Array(n);
    const phases = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      sizes[i] = 2.0 + Math.random() * 1.0;
      phases[i] = Math.random();
    }
    return { ledSizes: sizes, ledPhases: phases };
  }, [ledPositions]);

  const ledColors = useMemo(() => {
    const n = ledPositions.length / 3;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = 1.0;
      arr[i * 3 + 1] = 0.94 + Math.random() * 0.05;
      arr[i * 3 + 2] = 0.7 + Math.random() * 0.1;
    }
    return arr;
  }, [ledPositions]);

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
    if (starRef.current) {
      starRef.current.rotation.y = Math.sin(elapsed * 0.35) * 0.35;
    }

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
      const flareScale = 18.0 + ignitionPeak * 5.0;
      flareRef.current.scale.setScalar(flareScale);
      flareMatRef.current.uniforms.uTime.value = elapsed;
      flareMatRef.current.uniforms.uSurge.value = ignitionPeak * (1 - chaosRef.current);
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
        <group ref={starRef}>
          {/* 实心星体：暖金，自发光让 bloom 吃进去 */}
          <mesh geometry={starGeo} renderOrder={2}>
            <meshStandardMaterial
              color="#8a5a18"
              emissive="#ffc247"
              emissiveIntensity={1.35}
              roughness={0.36}
              metalness={0.45}
            />
          </mesh>
          {/* 线框，模拟 LED 灯串的金线 */}
          <lineSegments geometry={edgeGeo} renderOrder={3}>
            <lineBasicMaterial color="#ffc96b" transparent opacity={0.8} blending={THREE.AdditiveBlending} depthWrite={false} />
          </lineSegments>
          {/* 灯串骨架：辐条 + 内层星 */}
          <lineSegments renderOrder={3}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[wirePositions, 3]} />
            </bufferGeometry>
            <lineBasicMaterial color="#ffb14d" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
          </lineSegments>
          {/* 沿轮廓的 LED 灯珠 */}
          <points renderOrder={4}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[ledPositions, 3]} />
              <bufferAttribute attach="attributes-aColor" args={[ledColors, 3]} />
              <bufferAttribute attach="attributes-aSize" args={[ledSizes, 1]} />
              <bufferAttribute attach="attributes-aPhase" args={[ledPhases, 1]} />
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
