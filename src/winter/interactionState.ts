import * as THREE from 'three';

export interface OrbitLike {
  enabled: boolean;
  minDistance: number;
  maxDistance: number;
  target: THREE.Vector3;
  object: THREE.Camera;
  update: () => void;
}

// 相机交互的共享状态（拖磁带时暂时锁住轨道旋转，+/− 按钮直接改相机距离）
export const interactionState = {
  lockOrbit: false,
  controls: null as OrbitLike | null,
};

export function zoomCamera(factor: number): void {
  const c = interactionState.controls;
  if (!c || !c.enabled) return;
  const offset = c.object.position.clone().sub(c.target);
  const dist = offset.length();
  const next = THREE.MathUtils.clamp(dist * factor, c.minDistance, c.maxDistance);
  if (!Number.isFinite(next) || next <= 0.001) return;
  offset.setLength(next);
  c.object.position.copy(c.target).add(offset);
  c.update();
}
