import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import PhotoStream from './components/PhotoStream'
import Starfield from './components/Starfield'
import AuroraBackdrop from './components/AuroraBackdrop'
import TreeLoading from './components/TreeLoading'
import { MONSTER_WHALE_URL } from './components/monsterAssets'
import { links, photos, site } from './content'
import { useBackgroundMusic } from './lib/useBackgroundMusic'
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
  const { enabled: bgmEnabled, playerOpen: bgmPlayerOpen, toggle: toggleBgm } = useBackgroundMusic()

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

      {!bgmPlayerOpen && (
        <button
          type="button"
          className={`bgm-toggle${bgmEnabled ? '' : ' is-off'}`}
          onClick={toggleBgm}
          aria-label={bgmEnabled ? '背景音乐已开启，点击关闭' : '背景音乐已关闭，点击开启'}
        >
          {bgmEnabled ? '关闭 BGM' : '开启 BGM'}
        </button>
      )}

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
