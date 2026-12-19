import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import PhotoStream from './components/PhotoStream'
import Starfield from './components/Starfield'
import AuroraBackdrop from './components/AuroraBackdrop'
import { links, photos, site } from './content'
import { defaultMediaItems } from './tree/media'

const WinterTree = lazy(() => import('./tree/WinterTree'))

const topRow = links.slice(0, 4)
const bottomRow = links.slice(4)

function Chip({ link }: { link: (typeof links)[number] }) {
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

  // 首页空闲时提前取树页代码和 17 张专辑贴图，避免翻页后才开始下载。
  useEffect(() => {
    if (treeMounted) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (cancelled) return
      void import('./tree/WinterTree')
      for (const item of defaultMediaItems) {
        if (item.kind !== 'image') continue
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.decoding = 'async'
        img.src = item.url
      }
      const prefetchImage = (url: string) => {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.decoding = 'async'
        img.src = url
      }
      for (let i = 0; i < defaultMediaItems.length; i++) {
        const albumNumber = String(i + 1).padStart(2, '0')
        prefetchImage(`/albums/tape-${albumNumber}.webp`)
        prefetchImage(`/albums/lidback-${albumNumber}.webp`)
      }
      prefetchImage('/albums/tray.webp')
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
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </section>

        {/* 第二页：星河圣诞树（3D，整页搬运自参考仓库） */}
        <section className="page page-tree" ref={treePageRef}>
          {treeMounted ? (
            <Suspense fallback={<div className="tree-loading">星河正在生成…</div>}>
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
