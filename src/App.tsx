import { site } from './content'

// 页面结构：导航 + 首屏 + 关于 + 作品 + 联系 + 页脚。
// 所有文字都来自 src/content.ts，这里只负责排版。
export default function App() {
  return (
    <>
      <header className="nav">
        <a className="brand" href="#top">
          {site.name}
        </a>
        <nav className="nav-links">
          <a href="#about">关于</a>
          <a href="#projects">作品</a>
          <a href="#contact">联系</a>
        </nav>
      </header>

      <main className="wrap">
        <section id="top" className="hero">
          <p className="eyebrow">{site.eyebrow}</p>
          <h1>
            你好，我是<span className="grad">{site.name}</span>
          </h1>
          <p className="lede">{site.tagline}</p>
          <div className="cta">
            <a className="btn primary" href="#projects">
              看看作品
            </a>
            <a className="btn" href="#contact">
              联系我
            </a>
          </div>
          <ul className="chips">
            {site.links.map((link) => (
              <li key={link.label}>
                <a href={link.href} target="_blank" rel="noreferrer">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="about" className="section">
          <h2>关于我</h2>
          <p className="intro-text">{site.intro}</p>
          {site.about.map((paragraph) => (
            <p key={paragraph} className="body-text">
              {paragraph}
            </p>
          ))}
        </section>

        <section id="projects" className="section">
          <h2>作品</h2>
          <div className="grid">
            {site.projects.map((project) => (
              <a
                key={project.title}
                className="card"
                href={project.href}
                target="_blank"
                rel="noreferrer"
              >
                <h3>{project.title}</h3>
                <p>{project.desc}</p>
                <ul className="tags">
                  {project.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </a>
            ))}
          </div>
        </section>

        <section id="contact" className="section contact">
          <h2>找到我</h2>
          <p className="body-text">想聊点什么，欢迎从下面任意一个入口找我。</p>
          <div className="links">
            {site.links.map((link) => (
              <a key={link.label} className="link-row" href={link.href} target="_blank" rel="noreferrer">
                <span>{link.label}</span>
                <span className="arrow">↗</span>
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer className="footer">
        © 2026 {site.name} · 用 React + Vite 搭建
      </footer>
    </>
  )
}
