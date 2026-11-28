// components/layout.js
import Link from 'next/link';

export default function Layout({ children, home = false }) {
  const wordmark = (
    <>Contra<span className="flipped" aria-hidden="true">s</span><span className="sr-only">s</span>entido</>
  );

  // Only the home page uses the site name as its <h1>; other pages have
  // their own heading (e.g. the post title), so a page never has two.
  const brand = home ? (
    <h1 className="brand-name">{wordmark}</h1>
  ) : (
    <p className="brand-name">
      <Link href="/">{wordmark}</Link>
    </p>
  );

  return (
    <div className="page">
      <a href="#contenido" className="skip-link">Saltar al contenido</a>

      <header className="site-header">
        <div className="header-paper">
          <div className="brand">
            {brand}
            <span className="brand-sub">ensayos, lecturas y notas</span>
          </div>
          <nav className="site-nav" aria-label="Principal">
            <Link href="/" className={home ? 'on' : ''} aria-current={home ? 'page' : undefined}>Inicio</Link>
            <Link href="/books/">Biblioteca</Link>
          </nav>
        </div>
      </header>

      <main id="contenido" className="site-main" tabIndex={-1}>{children}</main>

      <footer className="site-footer">
        <span>© {new Date().getFullYear()} Contrasentido</span>
        <span>Buenos Aires</span>
      </footer>

      <style jsx>{`
        .page {
          max-width: var(--container-width);
          margin: 0 auto;
          padding: 2rem 1.5rem 5rem;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .site-header {
          margin-bottom: 2.5rem;
        }

        .header-paper {
          background: var(--paper-1);
          padding: 1.5rem 2rem;
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 1.5rem;
          align-items: center;
          box-shadow: var(--paper-shadow);
          transform: rotate(-0.4deg);
        }

        .brand {
          display: flex;
          align-items: baseline;
          gap: 0.7rem;
          flex-wrap: wrap;
        }

        .brand :global(.brand-name) {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 1.8rem;
          letter-spacing: -0.015em;
          line-height: 1.15;
          margin: 0;
        }

        .brand :global(.brand-name a) {
          color: inherit;
          border-bottom: none;
        }

        .brand :global(.brand-name a:hover) {
          color: var(--accent);
        }

        .brand :global(.brand-name .flipped) {
          display: inline-block;
          transform: scaleX(-1);
          color: var(--accent);
        }

        .brand :global(.sr-only) {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }

        .brand-sub {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
          font-size: 0.95rem;
        }

        .site-nav {
          display: flex;
          gap: 1.3rem;
          font-family: var(--sans);
          font-size: 0.9rem;
          font-weight: 500;
        }

        .site-nav :global(a) {
          color: var(--ink);
          padding-bottom: 1px;
          border-bottom: 1px solid transparent;
        }

        .site-nav :global(a.on) {
          border-bottom-color: var(--accent);
          color: var(--accent);
        }

        .site-nav :global(a:hover) {
          border-bottom-color: var(--ink);
          color: var(--ink);
        }

        .site-main {
          flex: 1;
          width: 100%;
        }

        .site-footer {
          margin-top: 4rem;
          padding-top: 1.2rem;
          border-top: 1px dashed var(--ink);
          opacity: 0.6;
          display: flex;
          justify-content: space-between;
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.05em;
          color: var(--muted);
        }

        @media (max-width: 640px) {
          .page {
            padding: 1.25rem 1rem 3rem;
          }

          .header-paper {
            grid-template-columns: 1fr;
            padding: 1.2rem 1.4rem;
          }

          .site-nav {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </div>
  );
}
