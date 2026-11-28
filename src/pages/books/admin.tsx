import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Layout from '../../components/layout';
import { getSupabase, type Loan, type Book } from '@/lib/supabase';
import { useUser, useIsAdmin } from '@/lib/useUser';

type LoanWithBook = Loan & { books: Pick<Book, 'title' | 'author'> | null };

export default function Admin() {
  const { user, loading: authLoading } = useUser();
  const isAdmin = useIsAdmin(user?.id);
  const [loans, setLoans] = useState<LoanWithBook[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) return;
    refresh();
  }, [isAdmin]);

  async function refresh() {
    const supabase = getSupabase();
    const [l, b] = await Promise.all([
      supabase.from('loans').select('*, books(title, author)').order('requested_at', { ascending: false }),
      supabase.from('books').select('*').order('title'),
    ]);
    setLoans((l.data as LoanWithBook[]) ?? []);
    setBooks((b.data as Book[]) ?? []);
  }

  async function addBook(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    const { error } = await getSupabase().from('books').insert({ title, author: author || null });
    if (error) { setError(`No se pudo agregar el libro: ${error.message}`); return; }
    setTitle(''); setAuthor('');
    refresh();
  }

  async function decideLoan(id: number, status: 'approved' | 'declined' | 'returned') {
    const patch: Record<string, unknown> = { status, decided_at: new Date().toISOString() };
    if (status === 'returned') patch.returned_at = new Date().toISOString();
    setError(null);
    const { error } = await getSupabase().from('loans').update(patch).eq('id', id);
    if (error) { setError(`No se pudo actualizar el préstamo: ${error.message}`); return; }
    refresh();
  }

  const wrapMsg = (msg: React.ReactNode) => (
    <Layout>
      <article className="auth-paper">{msg}</article>
      <style jsx>{`
        .auth-paper { background: var(--paper-1); padding: 1.5rem 2rem; box-shadow: var(--paper-shadow); transform: rotate(-0.3deg); max-width: 480px; margin: 1rem auto; font-family: var(--serif); }
        .auth-paper :global(a) { color: var(--accent); border-bottom: 1px solid var(--accent); }
      `}</style>
    </Layout>
  );

  if (authLoading) return wrapMsg(<p>Cargando…</p>);
  if (!user) return wrapMsg(<p>Para acceder al admin primero tenés que <Link href="/books/login">iniciar sesión</Link>.</p>);
  if (!isAdmin) return wrapMsg(<p>No autorizado.</p>);

  const BOOK_STATUS_LABEL: Record<Book['status'], string> = {
    available: 'disponible',
    loaned: 'prestado',
    unavailable: 'no disponible',
  };

  const pendingLoans = loans.filter((l) => l.status === 'requested');
  const activeLoans = loans.filter((l) => l.status === 'approved');

  return (
    <Layout>
      <Head>
        <title>Admin · Biblioteca</title>
        <meta name="robots" content="noindex" />
      </Head>

      <section className="intro">
        <div className="intro-paper">
          <span className="tag">§ Admin</span>
          <h1>Panel de biblioteca</h1>
          <p className="sub">Gestionar libros, solicitudes y préstamos activos.</p>
        </div>
      </section>

      <p className="back-line">
        <Link href="/books/" className="back-link">← Volver a la biblioteca</Link>
      </p>

      {/* Always rendered so screen readers announce errors when they appear. Sticky so
          it stays visible when the failing action was further down the page. */}
      <div role="alert" className={error ? 'error-banner' : undefined}>{error}</div>

      {/* Add book */}
      <section className="block block-add">
        <h2 className="block-title">Agregar un libro</h2>
        <form onSubmit={addBook} className="add-form">
          <label htmlFor="new-book-title" className="visually-hidden">Título</label>
          <input id="new-book-title" placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <label htmlFor="new-book-author" className="visually-hidden">Autor</label>
          <input id="new-book-author" placeholder="Autor" value={author} onChange={(e) => setAuthor(e.target.value)} />
          <button type="submit">Agregar</button>
        </form>
      </section>

      {/* Pending */}
      <section className="block">
        <h2 className="block-title">
          Solicitudes pendientes
          <span className="badge">{pendingLoans.length}</span>
        </h2>
        {pendingLoans.length === 0 ? (
          <p className="empty">No hay solicitudes pendientes.</p>
        ) : (
          <ul className="list">
            {pendingLoans.map((l) => (
              <li key={l.id} className="row">
                <div className="row-info">
                  <strong>{l.books?.title}</strong>
                  {l.books?.author && <span className="row-meta"> — {l.books.author}</span>}
                </div>
                <div className="row-actions">
                  <button className="btn btn-approve" onClick={() => decideLoan(l.id, 'approved')}>Aprobar</button>
                  <button className="btn btn-decline" onClick={() => decideLoan(l.id, 'declined')}>Rechazar</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Active */}
      <section className="block">
        <h2 className="block-title">
          Préstamos activos
          <span className="badge">{activeLoans.length}</span>
        </h2>
        {activeLoans.length === 0 ? (
          <p className="empty">No hay préstamos activos.</p>
        ) : (
          <ul className="list">
            {activeLoans.map((l) => (
              <li key={l.id} className="row">
                <div className="row-info">
                  <strong>{l.books?.title}</strong>
                  {l.books?.author && <span className="row-meta"> — {l.books.author}</span>}
                </div>
                <div className="row-actions">
                  <button className="btn" onClick={() => decideLoan(l.id, 'returned')}>Marcar como devuelto</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* All books */}
      <section className="block">
        <h2 className="block-title">
          Todos los libros
          <span className="badge">{books.length}</span>
        </h2>
        <ul className="list compact">
          {books.map((b) => (
            <li key={b.id} className="row">
              <div className="row-info">
                <strong>{b.title}</strong>
                {b.author && <span className="row-meta"> — {b.author}</span>}
              </div>
              <span className={`status-pill status-${b.status}`}>{BOOK_STATUS_LABEL[b.status]}</span>
            </li>
          ))}
        </ul>
      </section>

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

        .error-banner {
          position: sticky;
          top: 0.5rem;
          z-index: 5;
          font-family: var(--sans);
          font-weight: 600;
          color: var(--accent);
          background: var(--paper-1);
          border-left: 3px solid var(--accent);
          box-shadow: var(--paper-shadow);
          padding: 0.6rem 1rem;
          margin-bottom: 1rem;
        }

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

        /* Blocks */
        .block {
          background: var(--paper-1);
          padding: 1.5rem 1.8rem;
          box-shadow: var(--paper-shadow);
          margin-bottom: 1.5rem;
        }

        .block:nth-of-type(even) { background: var(--paper-5); }

        .block-title {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 1.15rem;
          letter-spacing: -0.005em;
          margin-bottom: 1rem;
          display: flex;
          align-items: center;
          gap: 0.7rem;
        }

        .badge {
          font-family: var(--sans);
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          background: var(--accent);
          color: var(--paper-1);
          padding: 0.15rem 0.55rem;
          border-radius: 99px;
        }

        .empty {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
          font-size: 0.95rem;
          margin: 0;
        }

        /* Add form */
        .add-form {
          display: flex;
          gap: 0.6rem;
          flex-wrap: wrap;
        }

        .add-form input {
          padding: 0.55rem 0.8rem;
          font-family: var(--serif);
          font-size: 0.95rem;
          border: 1px dashed rgba(26, 22, 18, 0.35);
          background: transparent;
          color: var(--ink);
          outline: none;
          flex: 1;
          min-width: 150px;
        }

        .add-form input::placeholder { color: var(--muted); font-style: italic; }
        .add-form input:focus { border-color: var(--accent); border-style: solid; }

        .add-form button {
          padding: 0.55rem 1.1rem;
          font-family: var(--sans);
          font-weight: 700;
          font-size: 0.82rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          background: var(--ink);
          color: var(--paper-1);
          border: none;
          cursor: pointer;
        }

        .add-form button:hover { background: var(--accent); }

        /* List rows */
        .list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
          padding: 0.7rem 0;
          border-bottom: 1px dashed rgba(26, 22, 18, 0.15);
        }

        .row:last-child { border-bottom: 0; }

        .list.compact .row { padding: 0.5rem 0; }

        .row-info {
          font-family: var(--serif);
          font-size: 1rem;
          flex: 1;
        }

        .row-info strong {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 1.02rem;
        }

        .row-meta {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
        }

        .row-actions {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .btn {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 0.78rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 0.5rem 0.85rem;
          background: var(--ink);
          color: var(--paper-1);
          border: none;
          cursor: pointer;
        }

        .btn:hover { background: var(--accent); }

        .btn-approve { background: var(--accent); }
        .btn-approve:hover { background: var(--ink); }

        .btn-decline {
          background: transparent;
          color: var(--ink);
          border: 1px solid var(--ink);
        }

        .btn-decline:hover {
          background: var(--ink);
          color: var(--paper-1);
        }

        .status-pill {
          font-family: var(--sans);
          font-size: 0.7rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          font-weight: 700;
          padding: 0.25rem 0.7rem;
        }

        .status-available { background: var(--accent); color: var(--paper-1); }
        .status-loaned { background: var(--ink); color: var(--paper-1); opacity: 0.65; }
        .status-unavailable { background: transparent; color: var(--muted); border: 1px solid var(--muted); }

        @media (max-width: 600px) {
          .row { flex-direction: column; align-items: flex-start; }
          .row-actions { width: 100%; }
        }
      `}</style>
    </Layout>
  );
}
