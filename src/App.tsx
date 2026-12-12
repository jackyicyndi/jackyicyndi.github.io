import PhotoRing from './components/PhotoRing'
import { links, photos, site } from './content'

export default function App() {
  return (
    <main className="board">
      <header className="masthead">
        <h1>{site.name}</h1>
        <p>{site.role}</p>
      </header>

      <PhotoRing photos={photos} />

      <nav className="links" aria-label="站外链接">
        {links.map((link, i) => (
          <a
            key={link.label}
            className="link"
            href={link.href}
            target="_blank"
            rel="noreferrer"
          >
            <span className="idx">{String(i + 1).padStart(2, '0')}</span>
            <span className="label">{link.label}</span>
            <span className="note">{link.note}</span>
            <span className="arrow">↗</span>
          </a>
        ))}
      </nav>

      <footer className="foot">
        <span>© 2026 {site.name}</span>
        <span>拖动照片环可以手动旋转</span>
      </footer>
    </main>
  )
}
