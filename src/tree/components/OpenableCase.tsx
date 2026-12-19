import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { MathUtils } from 'three';
import { interactionState } from '../interactionState';

const TRAY_URL = '/albums/tray.webp';
const TAPE_ASPECT = 560 / 354;

interface OpenableCaseProps {
  open: boolean;
  width: number;
  height: number;
  frontTexture: THREE.Texture;
  albumIndex: number;
  onTapeDragMove?: (clientX: number, clientY: number) => void;
  onTapeRelease?: (clientX: number, clientY: number) => void;
  onReady?: () => void;
}

export function OpenableCase({
  open,
  width,
  height,
  frontTexture,
  albumIndex,
  onTapeDragMove,
  onTapeRelease,
  onReady,
}: OpenableCaseProps) {
  const albumNumber = String(albumIndex + 1).padStart(2, '0');
  const tapeUrl = `/albums/tape-${albumNumber}.webp`;
  const lidBackUrl = `/albums/lidback-${albumNumber}.webp`;
  const { camera, gl } = useThree();
  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const tapeRef = useRef<THREE.Mesh>(null);
  const openRef = useRef(0);
  const draggingRef = useRef(false);
  const unitPlane = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const raycaster = useMemo(() => new THREE.Raycaster(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);

  const [trayTex, setTrayTex] = useState<THREE.Texture | null>(null);
  const [tapeTex, setTapeTex] = useState<THREE.Texture | null>(null);
  const [lidBackTex, setLidBackTex] = useState<THREE.Texture | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  // 内部贴图随组件挂载就开始加载；父级会等所有专辑贴图就绪后才让它们出现在树上。
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    let settled = 0;
    const settle = () => {
      settled += 1;
      if (settled === 3 && alive) onReadyRef.current?.();
    };
    loader.load(
      TRAY_URL,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        if (alive) setTrayTex(t);
        settle();
      },
      undefined,
      settle
    );
    loader.load(
      tapeUrl,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        if (alive) setTapeTex(t);
        settle();
      },
      undefined,
      settle
    );
    loader.load(
      lidBackUrl,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        if (alive) setLidBackTex(t);
        settle();
      },
      undefined,
      settle
    );
    return () => {
      alive = false;
    };
  }, [albumNumber, tapeUrl, lidBackUrl]);

  useEffect(() => {
    if (!open && draggingRef.current) {
      draggingRef.current = false;
      interactionState.lockOrbit = false;
      document.body.style.cursor = 'auto';
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (draggingRef.current) {
        draggingRef.current = false;
        interactionState.lockOrbit = false;
      }
    };
  }, []);

  useFrame((_, delta) => {
    openRef.current = MathUtils.damp(openRef.current, open ? 1 : 0, 6.5, Math.min(delta, 0.05));
    if (lidRef.current) lidRef.current.rotation.y = openRef.current * 3.05;
    const tape = tapeRef.current;
    if (tape) {
      tape.visible = openRef.current > 0.12;
      if (!open && !draggingRef.current) {
        tape.position.x = MathUtils.damp(tape.position.x, 0, 8, Math.min(delta, 0.05));
        tape.position.y = MathUtils.damp(tape.position.y, 0, 8, Math.min(delta, 0.05));
      }
    }
  });

  const hingeX = width * 0.408;
  const tapeW = width * 0.72;
  const tapeH = tapeW / TAPE_ASPECT;

  const pickLocal = (clientX: number, clientY: number): THREE.Vector3 | null => {
    const root = rootRef.current;
    if (!root) return null;
    const rect = gl.domElement.getBoundingClientRect();
    ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(root.matrixWorld);
    const point = new THREE.Vector3().setFromMatrixPosition(root.matrixWorld);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, point);
    const hit = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(plane, hit)) return null;
    return root.worldToLocal(hit);
  };

  const handleTapeDown = (e: ThreeEvent<PointerEvent>) => {
    const tape = tapeRef.current;
    if (!open || openRef.current < 0.5 || !tape) return;
    e.stopPropagation();
    const local = pickLocal(e.clientX, e.clientY);
    if (!local) return;
    const grabX = tape.position.x - local.x;
    const grabY = tape.position.y - local.y;
    draggingRef.current = true;
    interactionState.lockOrbit = true;
    document.body.style.cursor = 'grabbing';

    const move = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      const p = pickLocal(ev.clientX, ev.clientY);
      if (!p) return;
      // 不限制范围：小磁带可以拖到屏幕任意位置
      tape.position.x = p.x + grabX;
      tape.position.y = p.y + grabY;
      onTapeDragMove?.(ev.clientX, ev.clientY);
    };
    const up = (ev: PointerEvent) => {
      draggingRef.current = false;
      interactionState.lockOrbit = false;
      document.body.style.cursor = 'auto';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (ev.type === 'pointerup') onTapeRelease?.(ev.clientX, ev.clientY);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  return (
    <group ref={rootRef}>
      {trayTex && (
        <mesh geometry={unitPlane} scale={[width, height, 1]}>
          <meshBasicMaterial map={trayTex} transparent alphaTest={0.2} toneMapped={false} />
        </mesh>
      )}

      {/* 盖子：绕右侧铰链翻开 */}
      <group ref={lidRef} position={[hingeX, 0, 0.02]}>
        <mesh geometry={unitPlane} position={[-hingeX, 0, 0]} scale={[width, height, 1]}>
          <meshBasicMaterial
            map={frontTexture}
            transparent
            alphaTest={0.25}
            toneMapped={false}
            side={THREE.FrontSide}
          />
        </mesh>
        <mesh
          geometry={unitPlane}
          position={[-hingeX, 0, -0.003]}
          rotation={[0, Math.PI, 0]}
          scale={[width, height, 1]}
        >
          {lidBackTex ? (
            <meshBasicMaterial
              map={lidBackTex}
              transparent
              alphaTest={0.2}
              toneMapped={false}
              side={THREE.FrontSide}
            />
          ) : (
            <meshBasicMaterial color="#1b2230" toneMapped={false} />
          )}
        </mesh>
      </group>

      {/* 小磁带 */}
      {tapeTex && (
        <mesh
          ref={tapeRef}
          geometry={unitPlane}
          position={[0, 0, 0.05]}
          scale={[tapeW, tapeH, 1]}
          visible={false}
          onPointerDown={handleTapeDown}
          onClick={(e) => {
            // 盒子没打开时，铜带是隐藏的；不要让它挡住盒子的点击
            if (!open) return;
            e.stopPropagation();
          }}
          onPointerOver={(e) => {
            if (!open) return;
            e.stopPropagation();
            document.body.style.cursor = 'grab';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <meshBasicMaterial map={tapeTex} transparent alphaTest={0.15} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

