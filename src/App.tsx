import PhotoGlobe from './components/PhotoGlobe'
import Starfield from './components/Starfield'
import { links, photos, site } from './content'

export default function App() {
  return (
    <>
      <Starfield />

      <div className="globe-layer" aria-hidden="true">
        <PhotoGlobe photos={photos} count={110} />
      </div>

      <div className="veil" aria-hidden="true" />

      <main className="stage">
        <p className="kicker">{site.kicker}</p>
        <h1 className="title">{site.title}</h1>
        <p className="subtitle">{site.subtitle}</p>

        <nav className="links" aria-label="相关链接">
          {links.map((link) => (
            <a
              key={link.label}
              className="chip"
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              <img src={link.icon} alt="" width={15} height={15} />
              <span>{link.label}</span>
            </a>
          ))}
        </nav>
      </main>
    </>
  )
}
