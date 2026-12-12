import PhotoStream from './components/PhotoStream'
import Starfield from './components/Starfield'
import { links, photos, site } from './content'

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
  return (
    <>
      <Starfield />

      <main className="stage">
        <header className="hero">
          <p className="kicker">{site.kicker}</p>
          <h1 className="title">{site.title}</h1>
          <p className="subtitle">{site.subtitle}</p>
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
    </>
  )
}
