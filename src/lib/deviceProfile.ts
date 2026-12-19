export function detectIsMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile|MicroMessenger/i.test(navigator.userAgent);
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  return uaMobile || (coarse && window.innerWidth <= 1024) || window.innerWidth <= 640;
}

// 2D 粒子画布的分辨率上限：桌面端略降，手机端再降一档。
export function getEffectDpr(desktopCap = 1.75, mobileCap = 1.3): number {
  if (typeof window === 'undefined') return 1;
  const deviceDpr = window.devicePixelRatio || 1;
  return Math.min(deviceDpr, detectIsMobileDevice() ? mobileCap : desktopCap);
}
