import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import {
  QUALITY_PROFILES,
  TREE_CONFIG,
  detectIsMobileDevice,
  smootherstep,
  type ResolvedQuality,
  type TreeMode,
} from './config/treeConfig'
import { CosmicGenesisFX } from './components/CosmicGenesisFX'
import { CosmicBackdrop } from './components/CosmicBackdrop'
import { TreeFoliage } from './components/TreeFoliage'
import { OpticalFlares } from './components/OpticalFlares'
import { TopStar } from './components/TopStar'
import { FairyLights, ChristmasElements, TreeBaseGifts } from './components/TreeDecorations'
import { PhotoOrnaments } from './components/PhotoOrnaments'
import { CameraDirector } from './components/CameraDirector'
import { defaultMediaItems } from './media'
import TreePlayerField from './boombox/TreePlayerField'
import PlayerOverlay from './PlayerOverlay'
import TransitionParticles, { type StageRect } from './TransitionParticles'
import { warmPlaybackAudio } from './audioWarmup'
import { getAlbumCover, getAlbumTape, getAlbumTitle, getAlbumTracks, getPlayableAlbumIndices } from './tracks'

type Props = {
  active: boolean
}

interface SceneProps {
  active: boolean
  mode: TreeMode
  quality: ResolvedQuality
  introTimeRef: React.MutableRefObject<number>
  selectedCardIndex: number | null
  onIntroComplete: () => void
  onSelectCard: (idx: number | null) => void
  onTapeDragMove?: (clientX: number, clientY: number, albumIndex: number) => void
  onTapeRelease?: (clientX: number, clientY: number, albumIndex: number) => void
  hideSelected?: boolean
}

// 场景完全按参考仓库 Warm Winter Christmas Tree 的 App 场景搭建：
// 只有 3D 树本身（去掉手势识别、背景视频、上传面板和其它附加功能）
function ChristmasExperience({
  active,
  mode,
  quality,
  introTimeRef,
  selectedCardIndex,
  onIntroComplete,
  onSelectCard,
  onTapeDragMove,
  onTapeRelease,
  hideSelected,
}: SceneProps) {
  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[
          TREE_CONFIG.camera.heroPos.x,
          TREE_CONFIG.camera.heroPos.y,
          TREE_CONFIG.camera.heroPos.z,
        ]}
        fov={TREE_CONFIG.camera.fov}
        near={0.2}
        far={420}
      />

      <CameraDirector
        mode={mode}
        introTimeRef={introTimeRef}
        freezeIntro={false}
        pauseAutoRotate={false}
        rotationSpeed={0}
        pitchSpeed={0}
        onIntroComplete={onIntroComplete}
      />

      <CosmicBackdrop introTimeRef={introTimeRef} quality={quality} />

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
          active={active}
          introTimeRef={introTimeRef}
          mediaItems={defaultMediaItems}
          lazyVideos={quality === 'smooth'}
          selectedCardIndex={selectedCardIndex}
          onSelectCard={onSelectCard}
          onTapeDragMove={onTapeDragMove}
          onTapeRelease={onTapeRelease}
          hideSelected={hideSelected}
        />
        <TopStar mode={mode} introTimeRef={introTimeRef} />
      </group>

      <EffectComposer
        key={quality}
        frameBufferType={quality === 'smooth' ? THREE.HalfFloatType : THREE.FloatType}
        multisampling={0}
      >
        <Bloom
          luminanceThreshold={quality === 'smooth' ? 0.82 : 0.79}
          luminanceSmoothing={0.38}
          intensity={quality === 'smooth' ? 0.5 : 0.66}
          radius={quality === 'smooth' ? 0.45 : 0.52}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.22} darkness={0.76} />
      </EffectComposer>
    </>
  )
}

export default function WinterTree({ active }: Props) {
  const params = useRef(new URLSearchParams(window.location.search)).current
  const skipIntro = params.get('skipIntro') === '1'
  const [isMobile] = useState(() => detectIsMobileDevice())
  const [quality] = useState<ResolvedQuality>(() => (isMobile ? 'smooth' : 'high'))
  const [mode, setMode] = useState<TreeMode>(() => (skipIntro ? 'FORMED' : 'INTRO'))
  const introTimeRef = useRef(skipIntro ? TREE_CONFIG.intro.totalDuration + 3 : 0)
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null)
  const [playerAlbum, setPlayerAlbum] = useState<number | null>(() =>
    new URLSearchParams(window.location.search).get('player') === '1'
      ? (getPlayableAlbumIndices()[0] ?? null)
      : null
  )
  const [boomboxHover, setBoomboxHover] = useState(false)
  const boomboxRef = useRef<HTMLDivElement>(null)
  const [transitionPhase, setTransitionPhase] = useState<'idle' | 'scatter' | 'gather'>('idle')
  const [transitionAlbum, setTransitionAlbum] = useState<number | null>(null)
  const [transitionSource, setTransitionSource] = useState<StageRect | null>(null)
  const [hideSelected, setHideSelected] = useState(false)

  // 选中专辑（开盒）或带着调试参数进入时，提前预热音频上下文和第一首歌。
  useEffect(() => {
    const albumIndex = selectedCardIndex ?? playerAlbum
    if (albumIndex !== null) warmPlaybackAudio(albumIndex)
  }, [selectedCardIndex, playerAlbum])

  // 粒子收录机和树共用开场的进度（和树一起从光粒子里成形）
  const getBoomboxProgress = useCallback(
    () => smootherstep(4.4, 10.6, introTimeRef.current),
    []
  )

  const inBoomboxZone = useCallback((clientX: number, clientY: number) => {
    const el = boomboxRef.current
    if (!el) return false
    const r = el.getBoundingClientRect()
    const pad = Math.max(18, r.height * 0.14)
    return (
      clientX >= r.left - pad &&
      clientX <= r.right + pad &&
      clientY >= r.top - pad &&
      clientY <= r.bottom + pad
    )
  }, [])

  const handleTapeDragMove = useCallback(
    (clientX: number, clientY: number, albumIndex: number) => {
      // 只有已经接入音频的专辑，磁带才能放进播放器；其余专辑只支持开盒和拖动
      if (!getAlbumTracks(albumIndex)) {
        setBoomboxHover(false)
        return
      }
      if (playerAlbum !== null || transitionPhase !== 'idle') return
      warmPlaybackAudio(albumIndex)
      setBoomboxHover(inBoomboxZone(clientX, clientY))
    },
    [playerAlbum, transitionPhase, inBoomboxZone]
  )

  const handleTapeRelease = useCallback(
    (clientX: number, clientY: number, albumIndex: number) => {
      setBoomboxHover(false)
      if (!getAlbumTracks(albumIndex)) return
      if (playerAlbum !== null || transitionPhase !== 'idle' || mode === 'INTRO') return
      if (!inBoomboxZone(clientX, clientY)) return
      const el = boomboxRef.current
      if (!el) return
      const r = el.getBoundingClientRect()
      // 松手在收录机上：进入全屏散开 → 播放器界面满屏聚拢的转场
      setTransitionSource({ x: r.x, y: r.y, width: r.width, height: r.height })
      setTransitionAlbum(albumIndex)
      setHideSelected(true)
      setTransitionPhase('scatter')
    },
    [playerAlbum, transitionPhase, mode, inBoomboxZone]
  )

  const handleTransitionPhaseDone = useCallback((phase: 'scatter' | 'gather') => {
    if (phase === 'scatter') {
      setPlayerAlbum(transitionAlbum)
      setSelectedCardIndex(null)
      setHideSelected(false)
      setTransitionPhase('gather')
    } else {
      setTransitionPhase('idle')
      setTransitionAlbum(null)
      setTransitionSource(null)
    }
  }, [transitionAlbum])

  const handlePlayerBack = useCallback(() => {
    setPlayerAlbum(null)
    setSelectedCardIndex(null)
    setBoomboxHover(false)
    setTransitionPhase('idle')
    setTransitionAlbum(null)
    setTransitionSource(null)
    setHideSelected(false)
  }, [])

  const handleSelectCard = useCallback((idx: number | null) => {
    setSelectedCardIndex((prev) => (idx === null || prev === idx ? null : idx))
  }, [])

  const handleIntroComplete = useCallback(() => setMode('FORMED'), [])

  const handleReplayIntro = useCallback(() => {
    setSelectedCardIndex(null)
    introTimeRef.current = 0
    setMode('INTRO')
  }, [])

  const handleToggleDisperse = useCallback(() => {
    setSelectedCardIndex(null)
    if (mode === 'INTRO') {
      introTimeRef.current = TREE_CONFIG.intro.totalDuration + 2.0
      setMode('FORMED')
      return
    }
    setMode((prev) => (prev === 'CHAOS' ? 'FORMED' : 'CHAOS'))
  }, [mode])

  // 调试用：?openCard=1 直接打开 02 号（爱你）盒子
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get('openCard')
    if (p === null) return
    const idx = Number(p)
    const timer = window.setTimeout(() => {
      setSelectedCardIndex(Number.isFinite(idx) ? idx : null)
    }, 400)
    return () => window.clearTimeout(timer)
  }, [])

  // 参考仓库的快捷键：R 重播、Space 散开/聚合、Esc 缩回照片
  useEffect(() => {
    if (!active || playerAlbum !== null || transitionPhase !== 'idle') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedCardIndex(null)
      } else if (e.key === 'r' || e.key === 'R') {
        handleReplayIntro()
      } else if (e.code === 'Space') {
        e.preventDefault()
        handleToggleDisperse()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, playerAlbum, transitionPhase, handleReplayIntro, handleToggleDisperse])

  const playerTracks = playerAlbum !== null ? getAlbumTracks(playerAlbum) : undefined
  const playerTitle = playerAlbum !== null ? getAlbumTitle(playerAlbum) : undefined
  const playerCover = playerAlbum !== null ? getAlbumCover(playerAlbum) : null
  const playerTape = playerAlbum !== null ? getAlbumTape(playerAlbum) : null
  const transitionTape = transitionAlbum !== null ? getAlbumTape(transitionAlbum) : null

  return (
    <div className="tree-root">
      <div className={`tree-canvas-wrap${playerAlbum !== null ? ' is-hidden' : ''}`}>
        <Canvas
          onPointerMissed={() => setSelectedCardIndex(null)}
          frameloop={active && playerAlbum === null ? 'always' : 'never'}
          dpr={QUALITY_PROFILES[quality].dpr}
          gl={{
            antialias: quality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: quality === 'smooth' ? 0.92 : 0.96,
          }}
        >
          <ChristmasExperience
            active={active}
            mode={mode}
            quality={quality}
            introTimeRef={introTimeRef}
            selectedCardIndex={selectedCardIndex}
            onIntroComplete={handleIntroComplete}
            onSelectCard={handleSelectCard}
            onTapeDragMove={handleTapeDragMove}
            onTapeRelease={handleTapeRelease}
            hideSelected={hideSelected}
          />
        </Canvas>
      </div>

      {playerAlbum === null && transitionPhase === 'idle' && (
        <div ref={boomboxRef} className={`tree-boombox${boomboxHover ? ' is-hover' : ''}`} />
      )}

      {active && playerAlbum === null && (
        <TreePlayerField
          anchorRef={boomboxRef}
          getProgress={getBoomboxProgress}
          highlight={boomboxHover}
          paused={!active}
          intensity={1.45}
          ambientOnly={transitionPhase !== 'idle'}
        />
      )}

      {playerAlbum === null && transitionPhase === 'idle' && (
        <div className="tree-controls">
          <button type="button" className="tree-btn" onClick={handleReplayIntro}>
            重播星河
          </button>
          <button type="button" className="tree-btn" onClick={handleToggleDisperse}>
            {mode === 'CHAOS' ? '聚合' : '消散'}
          </button>
        </div>
      )}

      {playerAlbum !== null && playerTracks && playerTitle && playerCover && playerTape && (
        <PlayerOverlay
          albumTitle={playerTitle}
          albumCover={playerCover}
          albumTape={playerTape}
          tracks={playerTracks}
          ready={transitionPhase === 'idle'}
          onBack={handlePlayerBack}
        />
      )}

      {transitionPhase !== 'idle' && transitionTape !== null && transitionSource && (
        <TransitionParticles
          phase={transitionPhase}
          sourceRect={transitionSource}
          albumTape={transitionTape}
          onPhaseDone={handleTransitionPhaseDone}
        />
      )}
    </div>
  )
}
