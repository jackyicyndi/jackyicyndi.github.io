import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import PhotoStream from './components/PhotoStream'
import Starfield from './components/Starfield'
import { links, photos, site } from './content'

const WinterTree = lazy(() => import('./winter/WinterTree'))

const topRow = links.slice(0, 4)
const bottomRow = links.slice(4)

function Chip({ link }: { link: (typeof links)[number] }) {
  return (
    <a className="chip" href={link.href} target="_blank" rel="noreferrer">
      <img src={link.icon} alt="" width={15} height={15} />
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

  return (
    <>
      <Starfield paused={treeActive} />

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
            <Suspense fallback={<div className="winter-loading">星河正在生成…</div>}>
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
