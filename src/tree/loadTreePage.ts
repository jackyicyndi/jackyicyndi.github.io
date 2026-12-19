import { defaultMediaItems } from './media';

const IMAGE_TIMEOUT_MS = 12000;

function preloadImage(url: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => {
      if (typeof image.decode === 'function') {
        image.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    image.onerror = finish;
    image.src = url;
    window.setTimeout(finish, IMAGE_TIMEOUT_MS);
  });
}

let assetPromise: Promise<void> | null = null;

// 树页加载门禁：封面、磁带、内衬、托盘全部加载并解码完成后才算结束。
export function preloadTreeAlbumAssets(): Promise<void> {
  if (assetPromise) return assetPromise;

  const urls = ['/albums/tray.webp'];
  for (let i = 0; i < defaultMediaItems.length; i++) {
    const item = defaultMediaItems[i];
    if (item.kind === 'image') urls.push(item.url);
    const albumNumber = String(i + 1).padStart(2, '0');
    urls.push(`/albums/tape-${albumNumber}.webp`);
    urls.push(`/albums/lidback-${albumNumber}.webp`);
  }

  assetPromise = Promise.all(urls.map(preloadImage)).then(() => undefined);
  return assetPromise;
}

type TreeModule = typeof import('./WinterTree');
let treePagePromise: Promise<TreeModule> | null = null;

// React.lazy 用它：3D 代码和所有专辑贴图都准备好后才挂载圣诞树。
export function loadTreePage(): Promise<TreeModule> {
  if (!treePagePromise) {
    treePagePromise = Promise.all([
      import('./WinterTree'),
      preloadTreeAlbumAssets(),
    ]).then(([module]) => module);
  }
  return treePagePromise;
}
