import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import PhotoStream from './components/PhotoStream'
import Starfield from './components/Starfield'
import AuroraBackdrop from './components/AuroraBackdrop'
import TreeLoading from './components/TreeLoading'
import { MONSTER_WHALE_URL } from './components/monsterAssets'
import { links, photos, site } from './content'
import { BGM_URL, BGM_VOLUME, PLAYER_OPEN_EVENT } from './lib/bgm'
import { loadTreePage } from './tree/loadTreePage'

const WinterTree = lazy(loadTreePage)

const topRow = links.slice(0, 4)
const bottomRow = links.slice(4)

function Chip({ link }: { link: (typeof links)[number] }) {
  const [flipped, setFlipped] = useState(false)

  if (link.flip) {
    const backLabel = link.backLabel ?? '维护中😎'
    return (
      <button
        type="button"
        className={`chip chip-flip${flipped ? ' is-flipped' : ''}`}
        onClick={() => setFlipped((value) => !value)}
        aria-pressed={flipped}
        aria-label={flipped ? backLabel : link.label}
      >
        <span className="chip-flip-inner" aria-hidden="true">
          <span className="chip-face chip-front">
            <img src={link.icon} alt="" width={15} height={15} loading="lazy" decoding="async" />
            <span>{link.label}</span>
          </span>
          <span className="chip-face chip-back">
            <span>{backLabel}</span>
          </span>
        </span>
      </button>
    )
  }

  return (
    <a className="chip" href={link.href} target="_blank" rel="noreferrer">
      <img src={link.icon} alt="" width={15} height={15} loading="lazy" decoding="async" />
      <span>{link.label}</span>
    </a>
  )
}

export default function App() {
  const pagesRef = useRef<HTMLDivElement>(null)
  const treePageRef = useRef<HTMLElement>(null)
  const [treeMounted, setTreeMounted] = useState(false)
  const [treeActive, setTreeActive] = useState(false)

  // 进入网站后循环播放入场 BGM；浏览器拦截自动播放时，首次交互后再开始。
  // 进入播放器页时由 PlayerOverlay 发出事件停止，之后不会自动恢复。
  useEffect(() => {
    const audio = new Audio(BGM_URL)
    audio.loop = true
    audio.preload = 'auto'
    audio.volume = BGM_VOLUME
    let stopped = false
    let starting = false

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', tryPlay)
      window.removeEventListener('touchstart', tryPlay)
      window.removeEventListener('touchend', tryPlay)
      window.removeEventListener('keydown', tryPlay)
      window.removeEventListener('wheel', tryPlay)
      window.removeEventListener('scroll', tryPlay, true)
    }

    const tryPlay = () => {
      if (stopped || starting || !audio.paused) return
      starting = true
      const playPromise = audio.play()
      playPromise.then(
        () => {
          starting = false
          removeUnlockListeners()
        },
        () => {
          starting = false
        },
      )
    }

    const onPlayerOpen = () => {
      stopped = true
      removeUnlockListeners()
      audio.pause()
    }

    window.addEventListener('pointerdown', tryPlay, { passive: true })
    window.addEventListener('touchstart', tryPlay, { passive: true })
    window.addEventListener('touchend', tryPlay, { passive: true })
    window.addEventListener('keydown', tryPlay)
    window.addEventListener('wheel', tryPlay, { passive: true })
    window.addEventListener('scroll', tryPlay, true)
    window.addEventListener(PLAYER_OPEN_EVENT, onPlayerOpen)

    tryPlay()

    return () => {
      stopped = true
      removeUnlockListeners()
      window.removeEventListener(PLAYER_OPEN_EVENT, onPlayerOpen)
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
    }
  }, [])

  const goToPage = (index: number) => {
    const el = pagesRef.current
    if (!el) return
    el.scrollTo({ top: el.clientHeight * index, behavior: 'smooth' })
  }

  // 只有翻到圣诞树这一页，才加载并渲染 3D 场景
  useEffect(() => {
    const el = treePageRef.current
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries[0].isIntersecting
        setTreeActive(visible)
        if (visible) setTreeMounted(true)
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // 首页空闲时提前取树页代码和全部专辑贴图，避免翻页后才开始下载。
  useEffect(() => {
    if (treeMounted) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (!cancelled) void loadTreePage()
    }, 2000)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [treeMounted])

  return (
    <>
      <AuroraBackdrop />
      <Starfield paused={treeActive} hidden={treeActive} />

      <div className="pages" ref={pagesRef}>
        {/* 第一页：照片墙 */}
        <section className="page page-wall">
          <main className="stage">
            <header className="hero">
              <p className="kicker">{site.kicker}</p>
              <h1 className="title">{site.title}</h1>
              <p className="forever">FOREVER LOVE</p>
            </header>

            <section className="ring-slot" aria-label="照片星环">
              <PhotoStream photos={photos} />
            </section>

            <nav className="links" aria-label="相关链接">
              <div className="row">
                {topRow.map((link) => (
                  <Chip key={link.label} link={link} />
                ))}
              </div>
              <div className="row">
                {bottomRow.map((link) => (
                  <Chip key={link.label} link={link} />
                ))}
              </div>
            </nav>
          </main>

          <button className="page-nav down" onClick={() => goToPage(1)} aria-label="查看圣诞树">
            <img className="monster-image" src={MONSTER_WHALE_URL} alt="" />
          </button>
        </section>

        {/* 第二页：星河圣诞树（3D，整页搬运自参考仓库） */}
        <section className="page page-tree" ref={treePageRef}>
          {treeMounted ? (
            <Suspense fallback={<TreeLoading />}>
              <WinterTree active={treeActive} />
            </Suspense>
          ) : null}
          <button className="page-nav up" onClick={() => goToPage(0)} aria-label="返回照片墙">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </section>
      </div>
    </>
  )
}
