import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import {
  QUALITY_PROFILES,
  TREE_CONFIG,
  detectIsMobileDevice,
  type ResolvedQuality,
  type TreeMode,
} from './config/treeConfig'
import { CosmicBackdrop } from './components/CosmicBackdrop'
import { CosmicGenesisFX } from './components/CosmicGenesisFX'
import { TreeFoliage } from './components/TreeFoliage'
import { OpticalFlares } from './components/OpticalFlares'
import { TopStar } from './components/TopStar'
import { FairyLights, ChristmasElements, TreeBaseGifts } from './components/TreeDecorations'
import { PhotoOrnaments } from './components/PhotoOrnaments'
import { CameraDirector } from './components/CameraDirector'
import { defaultMediaItems } from './media'
import { zoomCamera } from './interactionState'

type Props = {
  active: boolean
}

type SceneProps = {
  mode: TreeMode
  quality: ResolvedQuality
  introTimeRef: React.MutableRefObject<number>
  selectedCardIndex: number | null
  onIntroComplete: () => void
  onSelectCard: (idx: number | null) => void
}

function ChristmasScene({
  mode,
  quality,
  introTimeRef,
  selectedCardIndex,
  onIntroComplete,
  onSelectCard,
}: SceneProps) {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[TREE_CONFIG.camera.heroPos.x, TREE_CONFIG.camera.heroPos.y, TREE_CONFIG.camera.heroPos.z]}
        fov={TREE_CONFIG.camera.fov}
        near={0.2}
        far={420}
      />

      <CameraDirector
        mode={mode}
        introTimeRef={introTimeRef}
        freezeIntro={false}
        pauseAutoRotate={selectedCardIndex !== null}
        rotationSpeed={0}
        pitchSpeed={0}
        onIntroComplete={onIntroComplete}
      />

      <CosmicBackdrop introTimeRef={introTimeRef} quality={quality} />

      {/* 程序化环境光：不依赖任何外部贴图 */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="ring" intensity={2.2} color="#fff2db" scale={18} position={[0, 14, 8]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={1.8} color="#a8c8ff" scale={12} position={[-18, 8, -10]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.7} color="#ffe6b5" scale={[24, 6, 1]} position={[14, -6, 16]} target={[0, 0, 0]} />
      </Environment>

      <ambientLight intensity={0.62} color="#454e72" />
      <pointLight position={[28, 26, 28]} intensity={95} color="#ffebd0" />
      <pointLight position={[-28, 14, -22]} intensity={58} color="#a8c8ff" />
      <pointLight position={[0, -14, 18]} intensity={48} color="#ffd59e" />

      <group position={[0, TREE_CONFIG.tree.yOffset, 0]}>
        <CosmicGenesisFX mode={mode} introTimeRef={introTimeRef} />
        <TreeFoliage mode={mode} introTimeRef={introTimeRef} quality={quality} />
        <OpticalFlares mode={mode} introTimeRef={introTimeRef} />
        <FairyLights mode={mode} introTimeRef={introTimeRef} />
        <ChristmasElements mode={mode} introTimeRef={introTimeRef} />
        <TreeBaseGifts mode={mode} introTimeRef={introTimeRef} />
        <PhotoOrnaments
          mode={mode}
          introTimeRef={introTimeRef}
          mediaItems={defaultMediaItems}
          lazyVideos={quality === 'smooth'}
          selectedCardIndex={selectedCardIndex}
          onSelectCard={onSelectCard}
        />
        <TopStar mode={mode} introTimeRef={introTimeRef} />
      </group>

      <EffectComposer
        key={quality}
        frameBufferType={quality === 'smooth' ? THREE.HalfFloatType : THREE.FloatType}
        multisampling={0}
      >
        <Bloom luminanceThreshold={0.76} luminanceSmoothing={0.38} intensity={0.82} radius={0.58} mipmapBlur />
        <Vignette eskil={false} offset={0.22} darkness={0.76} />
      </EffectComposer>
    </>
  )
}

export default function WinterTree({ active }: Props) {
  const skipIntro = new URLSearchParams(window.location.search).get('skipIntro') === '1'
  const [mode, setMode] = useState<TreeMode>(skipIntro ? 'FORMED' : 'INTRO')
  const introTimeRef = useRef(skipIntro ? TREE_CONFIG.intro.totalDuration + 3 : 0)
  const [quality] = useState<ResolvedQuality>(() => (detectIsMobileDevice() ? 'smooth' : 'high'))
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null)

  const handleIntroComplete = useCallback(() => setMode('FORMED'), [])
  const handleSelectCard = useCallback((idx: number | null) => {
    setSelectedCardIndex((prev) => (idx === null || prev === idx ? null : idx))
  }, [])

  const replayIntro = useCallback(() => {
    setSelectedCardIndex(null)
    introTimeRef.current = 0
    setMode('INTRO')
  }, [])

  const toggleChaos = useCallback(() => {
    setSelectedCardIndex(null)
    setMode((prev) => {
      if (prev === 'INTRO') {
        introTimeRef.current = TREE_CONFIG.intro.totalDuration + 2
        return 'FORMED'
      }
      return prev === 'CHAOS' ? 'FORMED' : 'CHAOS'
    })
  }, [])

  // 滚轮仍然翻页：把树页画布上的滚轮事件拦住，不让 OrbitControls 抢走（Ctrl+滚轮除外）
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return
      const t = e.target as Element | null
      if (t && typeof t.closest === 'function' && t.closest('.winter-root')) {
        e.stopPropagation()
      }
    }
    window.addEventListener('wheel', onWheel, { capture: true, passive: true })
    return () => window.removeEventListener('wheel', onWheel, { capture: true })
  }, [])

  // 调试用：?openCard=1 直接打开指定编号的盒子
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('openCard')
    if (p === null) return
    const idx = Number(p)
    const timer = window.setTimeout(() => setSelectedCardIndex(Number.isFinite(idx) ? idx : null), 400)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="winter-root">
      <Canvas
        onPointerMissed={() => setSelectedCardIndex(null)}
        frameloop={active ? 'always' : 'never'}
        dpr={QUALITY_PROFILES[quality].dpr}
        gl={{
          antialias: quality === 'high',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.02,
        }}
      >
        <ChristmasScene
          mode={mode}
          quality={quality}
          introTimeRef={introTimeRef}
          selectedCardIndex={selectedCardIndex}
          onIntroComplete={handleIntroComplete}
          onSelectCard={handleSelectCard}
        />
      </Canvas>

      <div className="winter-controls">
        <div className="winter-zoom">
          <button
            type="button"
            className="winter-btn winter-zoom-btn"
            onClick={() => zoomCamera(0.86)}
            aria-label="放大"
          >
            ＋
          </button>
          <button
            type="button"
            className="winter-btn winter-zoom-btn"
            onClick={() => zoomCamera(1 / 0.86)}
            aria-label="缩小"
          >
            －
          </button>
        </div>
        <button type="button" className="winter-btn" onClick={replayIntro}>
          重播星河
        </button>
        <button type="button" className="winter-btn" onClick={toggleChaos}>
          {mode === 'CHAOS' ? '聚合' : '消散'}
        </button>
      </div>
    </div>
  )
}
