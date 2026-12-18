import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  QUALITY_PROFILES,
  computeIntroMetrics,
  createSeededRandom,
  type ResolvedQuality,
} from '../config/treeConfig';

// 3D Falling Warm-Winter Snowflakes
const SNOW_VERTEX = /* glsl */ `
  attribute float aSpeed;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uReveal;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float spanY = 44.0;
    float y = mod(position.y - uTime * aSpeed + 22.0, spanY) - 22.0;
    float swayX = sin(uTime * 0.7 + aPhase * 6.2831) * 1.15;
    float swayZ = cos(uTime * 0.58 + aPhase * 5.1) * 0.95;
    vec3 pos = vec3(position.x + swayX, y, position.z + swayZ);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(3.5, -mvPos.z);
    gl_PointSize = clamp((aSize * 210.0) / dist, 1.8, 16.0);

    float edgeFade = smoothstep(22.0, 17.0, abs(y));
    vColor = aColor;
    vAlpha = uReveal * edgeFade * (0.48 + 0.36 * sin(uTime * 1.4 + aPhase * 6.2831));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SNOW_FRAGMENT = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.005) discard;
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    if (r > 0.5) discard;
    float soft = exp(-r * r * 9.0) * smoothstep(0.5, 0.18, r);
    gl_FragColor = vec4(clamp(vColor, 0.0, 1.15), clamp(soft * vAlpha * 0.80, 0.0, 0.78));
  }
`;

interface CosmicBackdropProps {
  introTimeRef: MutableRefObject<number>;
  quality?: ResolvedQuality;
}

// 圣诞树场景的满屏 3D 飘雪层（只保留雪，不再带回容易被看成斑点的星空）。
export function CosmicBackdrop({ introTimeRef, quality = 'high' }: CosmicBackdropProps) {
  const snowMatRef = useRef<THREE.ShaderMaterial>(null);
  const profile = QUALITY_PROFILES[quality];
  const snowCount = profile.snow;

  const snowData = useMemo(() => {
    const rand = createSeededRandom(12242026);
    const count = snowCount;
    const snowPos = new Float32Array(count * 3);
    const snowCols = new Float32Array(count * 3);
    const snowSpeeds = new Float32Array(count);
    const snowSizes = new Float32Array(count);
    const snowPhases = new Float32Array(count);

    const snowPalette = [
      new THREE.Color('#fffaf0'),
      new THREE.Color('#ffecc2'),
      new THREE.Color('#e8f3ff'),
    ];

    for (let i = 0; i < count; i++) {
      snowPos[i * 3] = (rand() - 0.5) * 76;
      snowPos[i * 3 + 1] = (rand() - 0.5) * 44;
      snowPos[i * 3 + 2] = -24 + rand() * 60;

      const c = snowPalette[Math.floor(rand() * snowPalette.length)];
      snowCols[i * 3] = c.r;
      snowCols[i * 3 + 1] = c.g;
      snowCols[i * 3 + 2] = c.b;

      snowSpeeds[i] = 1.1 + rand() * 1.5;
      snowSizes[i] = rand() < 0.18 ? 1.1 + rand() * 1.0 : 0.42 + rand() * 0.55;
      snowPhases[i] = rand();
    }
    return { snowPos, snowCols, snowSpeeds, snowSizes, snowPhases };
  }, [snowCount]);

  const snowUniforms = useMemo(() => ({ uTime: { value: 0 }, uReveal: { value: 0 } }), []);

  useFrame((state) => {
    const metrics = computeIntroMetrics(introTimeRef.current);
    const t = state.clock.elapsedTime;
    if (snowMatRef.current) {
      snowMatRef.current.uniforms.uTime.value = t;
      snowMatRef.current.uniforms.uReveal.value = metrics.skyReveal;
    }
  });

  return (
    <group>
      {/* Drifting 3D Warm-Winter Snowflakes */}
      <points key={snowCount} frustumCulled={false} renderOrder={-7}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[snowData.snowPos, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[snowData.snowCols, 3]} />
          <bufferAttribute attach="attributes-aSpeed" args={[snowData.snowSpeeds, 1]} />
          <bufferAttribute attach="attributes-aSize" args={[snowData.snowSizes, 1]} />
          <bufferAttribute attach="attributes-aPhase" args={[snowData.snowPhases, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={snowMatRef}
          vertexShader={SNOW_VERTEX}
          fragmentShader={SNOW_FRAGMENT}
          uniforms={snowUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
}
