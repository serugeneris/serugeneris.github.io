// pages/404.js — served by GitHub Pages for any path that doesn't exist.
import Link from 'next/link';
import Layout from '../components/layout';
import Seo from '../components/seo';

export default function NotFound() {
  return (
    <Layout>
      <Seo title="Página no encontrada" path="/404/" noindex />

      <article className="paper">
        <div className="code">404</div>
        <h1>Esta página no existe</h1>
        <p>
          Puede que el enlace esté roto o que la entrada se haya movido. Probá
          desde el inicio o buscá en el archivo.
        </p>
        <div className="actions">
          <Link href="/" className="btn">← Volver al inicio</Link>
          <Link href="/books/" className="btn-alt">Ir a la biblioteca</Link>
        </div>
      </article>

      <style jsx>{`
        .paper {
          background: var(--paper-1);
          box-shadow: var(--paper-shadow-lg);
          padding: 3rem 2.5rem;
          max-width: 640px;
          transform: rotate(-0.3deg);
        }

        .code {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 4rem;
          line-height: 1;
          color: var(--accent);
          margin-bottom: 0.8rem;
        }

        h1 {
          margin-bottom: 1rem;
        }

        p {
          color: var(--ink-soft);
          font-size: 1.1rem;
          margin-bottom: 1.8rem;
        }

        .actions {
          display: flex;
          gap: 1.2rem;
          flex-wrap: wrap;
          align-items: center;
          font-family: var(--sans);
          font-weight: 600;
        }

        .actions :global(a.btn) {
          background: var(--ink);
          color: var(--paper-1);
          padding: 0.6rem 1.1rem;
        }

        .actions :global(a.btn:hover) {
          background: var(--accent);
          color: var(--paper-1);
        }

        .actions :global(a.btn-alt) {
          border-bottom: 1px solid currentColor;
        }

        @media (max-width: 720px) {
          .paper {
            padding: 2rem 1.4rem;
          }
        }
      `}</style>
    </Layout>
  );
}
