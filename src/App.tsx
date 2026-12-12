import PhotoGlobe from './components/PhotoGlobe'
import Starfield from './components/Starfield'
import { links, photos, site } from './content'

const topRow = links.slice(0, 4)
const bottomRow = links.slice(4)

export default function App() {
  return (
    <>
      <Starfield />

      <div className="ring-scene" aria-hidden="true">
        <PhotoGlobe photos={photos} />
      </div>

      <div className="veil" aria-hidden="true" />

      <main className="stage">
        <p className="kicker">{site.kicker}</p>
        <h1 className="title">{site.title}</h1>
        <p className="subtitle">{site.subtitle}</p>

        <nav className="links" aria-label="相关链接">
          <div className="row">
            {topRow.map((link) => (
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
          </div>
          <div className="row">
            {bottomRow.map((link) => (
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
          </div>
        </nav>
      </main>
    </>
  )
}
