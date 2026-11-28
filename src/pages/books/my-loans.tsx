import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Layout from '../../components/layout';
import { getSupabase, type Loan, type Book } from '@/lib/supabase';
import { useUser } from '@/lib/useUser';

type LoanWithBook = Loan & { books: Pick<Book, 'title' | 'author'> | null };

const LOAN_STATUS_LABEL: Record<Loan['status'], string> = {
  requested: 'solicitado',
  approved: 'aprobado',
  declined: 'rechazado',
  returned: 'devuelto',
};

export default function MyLoans() {
  const { user, loading: authLoading } = useUser();
  const [loans, setLoans] = useState<LoanWithBook[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !user) return;
    getSupabase()
      .from('loans')
      .select('*, books(title, author)')
      .order('requested_at', { ascending: false })
      .then(({ data }) => {
        setLoans((data as LoanWithBook[]) ?? []);
        setLoading(false);
      });
  }, [user, authLoading]);

  if (authLoading) return <Layout><p className="msg">Cargando…</p></Layout>;
  if (!user) return (
    <Layout>
      <article className="auth-paper">
        <p>Para ver tus préstamos primero tenés que <Link href="/books/login">iniciar sesión</Link>.</p>
      </article>
      <style jsx>{`
        .auth-paper { background: var(--paper-1); padding: 1.5rem 2rem; box-shadow: var(--paper-shadow); transform: rotate(-0.3deg); max-width: 480px; margin: 1rem auto; font-family: var(--serif); }
        .auth-paper :global(a) { color: var(--accent); border-bottom: 1px solid var(--accent); }
      `}</style>
    </Layout>
  );

  return (
    <Layout>
      <Head>
        <title>Mis préstamos · Biblioteca</title>
        <meta name="robots" content="noindex" />
      </Head>

      <section className="intro">
        <div className="intro-paper">
          <span className="tag">§ Mis préstamos</span>
          <h1>Tu actividad en la biblioteca</h1>
          <p className="sub">Solicitudes y préstamos ordenados por fecha.</p>
        </div>
      </section>

      <p className="back-line">
        <Link href="/books/" className="back-link">← Volver a la biblioteca</Link>
      </p>

      {loading ? (
        <p className="msg">Cargando…</p>
      ) : loans.length === 0 ? (
        <article className="empty-paper">
          <p>Aún no tenés préstamos.</p>
          <Link href="/books/" className="action">Explorar libros disponibles →</Link>
        </article>
      ) : (
        <ul className="loans">
          {loans.map((l, i) => {
            const tone = ['paper1', 'peach', 'sand', 'sage'][i % 4];
            return (
              <li key={l.id} className={`loan-card loan-${tone}`}>
                <span className={`status status-${l.status}`}>
                  {LOAN_STATUS_LABEL[l.status]}
                </span>
                <h2 className="title">
                  {l.books?.title ?? `Libro #${l.book_id}`}
                </h2>
                {l.books?.author && <div className="author">por {l.books.author}</div>}
                <div className="meta">
                  Solicitado el {new Date(l.requested_at).toLocaleDateString('es-AR')}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <style jsx>{`
        .intro { margin-bottom: 1rem; }

        .intro-paper {
          background: var(--paper-2);
          padding: 1.8rem 2.2rem;
          box-shadow: var(--paper-shadow-lg);
          transform: rotate(-0.4deg);
        }

        .tag {
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--accent);
          font-weight: 700;
          display: block;
          margin-bottom: 0.3rem;
        }

        .intro-paper h1 {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 1.8rem;
          letter-spacing: -0.01em;
          margin: 0;
        }

        .sub {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
          margin: 0.3rem 0 0;
        }

        .back-line { margin: 1.5rem 0 1rem; }

        .back-line :global(a.back-link) {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 0.85rem;
          background: var(--paper-3);
          padding: 0.5rem 0.9rem;
          display: inline-block;
          transform: rotate(-1deg);
          box-shadow: 2px 3px 0 rgba(26, 22, 18, 0.15);
          border-bottom: none;
          color: var(--ink);
        }

        .back-line :global(a.back-link:hover) {
          color: var(--accent);
          transform: rotate(0deg) translateY(-2px);
        }

        .msg {
          font-family: var(--sans);
          color: var(--muted);
          padding: 1rem 0;
        }

        .empty-paper {
          background: var(--paper-1);
          padding: 2rem 2.2rem;
          box-shadow: var(--paper-shadow);
          transform: rotate(0.2deg);
          font-family: var(--serif);
          text-align: center;
        }

        .empty-paper p {
          margin-bottom: 1rem;
        }

        .empty-paper :global(a.action) {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 0.85rem;
          color: var(--accent);
          border-bottom: 1px solid var(--accent);
        }

        .loans {
          list-style: none;
          padding: 0;
          margin: 1rem 0 0;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .loan-card {
          padding: 1.3rem 1.7rem;
          box-shadow: var(--paper-shadow);
          position: relative;
        }

        .loan-paper1 { background: var(--paper-1); }
        .loan-peach { background: var(--paper-2); }
        .loan-sand { background: var(--paper-5); }
        .loan-sage { background: var(--paper-3); }

        .status {
          position: absolute;
          top: 0.9rem;
          right: 1.3rem;
          font-family: var(--sans);
          font-size: 0.66rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          font-weight: 700;
          padding: 0.3rem 0.7rem;
          transform: rotate(2deg);
        }

        .status-requested {
          background: var(--paper-4);
          color: var(--paper-1);
        }

        .status-approved {
          background: var(--accent);
          color: var(--paper-1);
        }

        .status-declined {
          background: transparent;
          color: var(--muted);
          border: 1px solid var(--muted);
        }

        .status-returned {
          background: var(--ink);
          color: var(--paper-1);
          opacity: 0.65;
        }

        .title {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 1.3rem;
          letter-spacing: -0.005em;
          margin-bottom: 0.2rem;
          padding-right: 7rem;
        }

        .author {
          font-family: var(--serif);
          font-style: italic;
          color: var(--ink-soft);
          font-size: 1rem;
          margin-bottom: 0.4rem;
        }

        .meta {
          font-family: var(--sans);
          font-size: 0.8rem;
          color: var(--muted);
          font-weight: 500;
        }

        @media (max-width: 600px) {
          .title { padding-right: 5rem; }
          .intro-paper, .empty-paper { padding: 1.4rem 1.6rem; }
        }
      `}</style>
    </Layout>
  );
}
