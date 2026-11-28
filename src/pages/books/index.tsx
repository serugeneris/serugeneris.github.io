import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import Layout from '../../components/layout';
import { getSupabase, type Book, type BookComment } from '@/lib/supabase';
import { useUser, useIsAdmin } from '@/lib/useUser';

type StatusFilter = 'all' | 'available' | 'loaned' | 'unavailable';
type BookWithComments = Book & { book_comments: BookComment[] };
// Result of the last action on a book, shown inside that book's card.
type Notice = { bookId: number; kind: 'ok' | 'error'; text: string };

const BOOK_STATUS_LABEL: Record<Book['status'], string> = {
  available: 'disponible',
  loaned: 'prestado',
  unavailable: 'no disponible',
};

function normalize(s: string | null | undefined) {
  return (s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export default function BooksIndex() {
  const { user, loading: authLoading } = useUser();
  const isAdmin = useIsAdmin(user?.id);
  const [books, setBooks] = useState<BookWithComments[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestingId, setRequestingId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  // Covers that failed to load fall back to the placeholder instead of a broken image.
  const [brokenCovers, setBrokenCovers] = useState<ReadonlySet<number>>(new Set());

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  useEffect(() => {
    if (authLoading) return;
    getSupabase()
      .from('books')
      .select('*, book_comments(id, book_id, author_id, body, created_at, profiles(full_name))')
      .order('title', { ascending: true })
      .order('created_at', { foreignTable: 'book_comments', ascending: true })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setBooks(((data as unknown) as BookWithComments[]) ?? []);
        setLoading(false);
      });
  }, [user, authLoading]);

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return books.filter((b) => {
      if (status !== 'all' && b.status !== status) return false;
      if (!q) return true;
      return (
        normalize(b.title).includes(q) ||
        normalize(b.author).includes(q) ||
        normalize(b.publisher).includes(q)
      );
    });
  }, [books, query, status]);

  async function requestLoan(bookId: number) {
    if (!user) return;
    setNotice(null);
    setRequestingId(bookId);
    const { error } = await getSupabase()
      .from('loans')
      .insert({ book_id: bookId, borrower_id: user.id });
    setRequestingId(null);
    if (error) {
      setNotice({ bookId, kind: 'error', text: `No se pudo solicitar: ${error.message}` });
      return;
    }
    setNotice({ bookId, kind: 'ok', text: 'Solicitud enviada. Te respondemos pronto.' });
  }

  function toggleExpanded(bookId: number) {
    setExpandedId((curr) => (curr === bookId ? null : bookId));
    setDraft('');
    setNotice(null);
  }

  async function postComment(bookId: number) {
    if (!user) return;
    const body = draft.trim();
    if (!body) return;
    setNotice(null);
    setPosting(true);
    const { data, error } = await getSupabase()
      .from('book_comments')
      .insert({ book_id: bookId, author_id: user.id, body })
      .select('id, book_id, author_id, body, created_at, profiles(full_name)')
      .single();
    setPosting(false);
    if (error || !data) {
      setNotice({
        bookId,
        kind: 'error',
        text: `No se pudo publicar: ${error?.message ?? 'error desconocido'}`,
      });
      return;
    }
    const inserted = (data as unknown) as BookComment;
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId
          ? { ...b, book_comments: [...b.book_comments, inserted] }
          : b,
      ),
    );
    setDraft('');
  }

  async function deleteComment(bookId: number, commentId: number) {
    setNotice(null);
    const { error } = await getSupabase().from('book_comments').delete().eq('id', commentId);
    if (error) {
      setNotice({ bookId, kind: 'error', text: `No se pudo eliminar: ${error.message}` });
      return;
    }
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId
          ? { ...b, book_comments: b.book_comments.filter((c) => c.id !== commentId) }
          : b,
      ),
    );
  }

  if (authLoading) return <Layout><p className="loading-msg">Cargando…</p></Layout>;

  return (
    <Layout>
      <Head><title>Libros · Contrasentido</title></Head>

      <section className="books-intro">
        <div className="intro-paper">
          <div>
            <span className="intro-tag">§ Biblioteca</span>
            <h1 className="intro-title">Una colección abierta</h1>
            <p className="intro-sub">Pedidos, devoluciones y comentarios.</p>
          </div>
          <nav className="auth-nav">
            {user ? (
              <>
                <Link href="/books/my-loans">Mis préstamos</Link>
                {isAdmin && <Link href="/books/admin">Admin</Link>}
                <button onClick={() => getSupabase().auth.signOut()}>Cerrar sesión</button>
              </>
            ) : (
              <Link href="/books/login" className="signin">Iniciar sesión →</Link>
            )}
          </nav>
        </div>
      </section>

      <div className="filters" role="search">
        <label htmlFor="book-search" className="visually-hidden">Buscar libros</label>
        <input
          id="book-search"
          type="search"
          placeholder="Buscar por título, autor o editorial…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="filter-input"
        />
        <label htmlFor="book-status" className="visually-hidden">Filtrar por estado</label>
        <select
          id="book-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className="filter-select"
        >
          <option value="all">Todos</option>
          <option value="available">Disponibles</option>
          <option value="loaned">Prestados</option>
          <option value="unavailable">No disponibles</option>
        </select>
      </div>

      {loading && <p className="loading-msg">Cargando libros…</p>}
      {error && <p className="error-msg">{error}</p>}
      {!loading && (
        <p className="count" aria-live="polite">
          {filtered.length} de {books.length} {books.length === 1 ? 'libro' : 'libros'}
        </p>
      )}

      {/* Always rendered so screen readers pick up changes; the visible copy is in the card. */}
      <p className="visually-hidden" role="status">{notice?.text ?? ''}</p>

      <ul className="book-list">
        {filtered.map((b, i) => {
          const expanded = expandedId === b.id;
          const commentCount = b.book_comments?.length ?? 0;
          const tone = ['paper1', 'peach', 'sand', 'sage'][i % 4];
          return (
            <li key={b.id} className={`book-card book-${tone}`}>
              <span className={`status-stamp status-${b.status}`}>
                {BOOK_STATUS_LABEL[b.status]}
              </span>

              <div className="book-head">
                {/* Decorative: the title is right beside it, so alt text would only repeat it.
                    Plain <img>: next/image can't optimize on a static export anyway. */}
                {b.cover_url && !brokenCovers.has(b.id) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="book-cover"
                    src={b.cover_url}
                    alt=""
                    width={72}
                    height={108}
                    loading="lazy"
                    decoding="async"
                    onError={() => setBrokenCovers((prev) => new Set(prev).add(b.id))}
                  />
                ) : (
                  <span className="book-cover book-cover-blank" aria-hidden="true">
                    {b.title.trim().charAt(0)}
                  </span>
                )}
                <div className="book-info">
                  <h2 className="book-title">{b.title}</h2>
                  {b.author && <div className="book-author">por {b.author}</div>}
                  <div className="book-meta">
                    {b.publisher && <span>{b.publisher}</span>}
                    {b.description && <span>· {b.description}</span>}
                  </div>
                </div>
                <div className="book-action">
                  {user ? (
                    <button
                      className="action-btn"
                      disabled={b.status !== 'available' || requestingId === b.id}
                      onClick={() => requestLoan(b.id)}
                    >
                      {requestingId === b.id ? 'Enviando…' : 'Solicitar'}
                    </button>
                  ) : (
                    <Link href="/books/login" className="signin-cta">
                      Iniciá sesión para pedir prestado
                    </Link>
                  )}
                </div>
              </div>

              {user && (
                <button
                  className="comments-toggle"
                  aria-expanded={expanded}
                  aria-controls={`comments-${b.id}`}
                  onClick={() => toggleExpanded(b.id)}
                >
                  <span aria-hidden="true">{expanded ? '▾' : '▸'}</span> Comentarios ({commentCount})
                </button>
              )}

              {expanded && user && (
                <div className="comments" id={`comments-${b.id}`}>
                  {commentCount === 0 && <p className="empty">Aún no hay comentarios.</p>}
                  <ul className="comment-list">
                    {b.book_comments.map((c) => {
                      const canDelete = c.author_id === user.id || isAdmin;
                      const name = c.profiles?.full_name?.trim() || 'Lector';
                      return (
                        <li key={c.id} className="comment">
                          <div className="comment-head">
                            <strong>{name}</strong>
                            <span className="comment-date">
                              {new Date(c.created_at).toLocaleDateString('es-AR')}
                            </span>
                            {canDelete && (
                              <button
                                className="link delete"
                                aria-label={`Eliminar comentario de ${name}`}
                                onClick={() => deleteComment(b.id, c.id)}
                              >
                                eliminar
                              </button>
                            )}
                          </div>
                          <p>{c.body}</p>
                        </li>
                      );
                    })}
                  </ul>
                  <form
                    className="comment-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      postComment(b.id);
                    }}
                  >
                    <label htmlFor={`comment-${b.id}`} className="visually-hidden">
                      Comentario sobre {b.title}
                    </label>
                    <input
                      id={`comment-${b.id}`}
                      type="text"
                      placeholder="Escribí un comentario…"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      disabled={posting}
                    />
                    <button type="submit" disabled={posting || !draft.trim()}>
                      {posting ? 'Publicando…' : 'Publicar'}
                    </button>
                  </form>
                </div>
              )}

              {notice?.bookId === b.id && (
                <p className={`notice notice-${notice.kind}`}>{notice.text}</p>
              )}
            </li>
          );
        })}
      </ul>

      <style jsx>{`
        /* Intro paper */
        .books-intro { margin-bottom: 2rem; }

        .intro-paper {
          background: var(--paper-2);
          padding: 1.8rem 2.2rem;
          box-shadow: var(--paper-shadow-lg);
          transform: rotate(-0.4deg);
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 1.5rem;
          align-items: center;
        }

        .intro-tag {
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--accent);
          font-weight: 700;
          display: block;
          margin-bottom: 0.3rem;
        }

        .intro-title {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 1.8rem;
          letter-spacing: -0.01em;
          margin: 0;
        }

        .intro-sub {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
          margin: 0.3rem 0 0;
        }

        .auth-nav {
          display: flex;
          flex-direction: column;
          gap: 0.4rem;
          font-family: var(--sans);
          font-size: 0.85rem;
          font-weight: 500;
          align-items: flex-end;
        }

        .auth-nav :global(a),
        .auth-nav button {
          color: var(--ink);
          background: none;
          border: none;
          padding: 0;
          font: inherit;
          cursor: pointer;
          border-bottom: 1px solid transparent;
        }

        .auth-nav :global(a:hover),
        .auth-nav button:hover {
          color: var(--accent);
          border-bottom-color: var(--accent);
        }

        .auth-nav :global(.signin) {
          color: var(--accent);
          font-weight: 700;
        }

        /* Filters */
        .filters {
          display: flex;
          gap: 0.6rem;
          margin: 1.5rem 0 1rem;
          background: var(--paper-1);
          padding: 0.6rem;
          box-shadow: var(--paper-shadow);
          transform: rotate(0.2deg);
        }

        .filter-input {
          flex: 1;
          padding: 0.55rem 0.8rem;
          border: 1px dashed rgba(26, 22, 18, 0.35);
          background: transparent;
          font-family: var(--serif);
          font-size: 0.95rem;
          color: var(--ink);
          outline: none;
        }

        .filter-input::placeholder {
          color: var(--muted);
          font-style: italic;
        }

        .filter-input:focus {
          border-color: var(--accent);
          border-style: solid;
        }

        .filter-select {
          padding: 0.55rem 0.8rem;
          font-family: var(--sans);
          font-size: 0.88rem;
          font-weight: 500;
          background: var(--paper-3);
          color: var(--ink);
          border: none;
          cursor: pointer;
        }

        /* Status messages */
        .loading-msg, .count {
          font-family: var(--sans);
          font-size: 0.85rem;
          color: var(--muted);
          padding: 0.5rem 0;
        }

        .notice {
          font-family: var(--sans);
          font-size: 0.9rem;
          font-weight: 600;
          margin: 0.8rem 0 0;
          padding: 0.5rem 0.8rem;
          background: var(--paper-1);
          box-shadow: 2px 3px 0 rgba(26, 22, 18, 0.12);
        }

        .notice-ok { color: var(--ink); border-left: 3px solid var(--ink); }
        .notice-error { color: var(--accent); border-left: 3px solid var(--accent); }

        .error-msg {
          font-family: var(--sans);
          color: var(--accent);
          background: var(--paper-1);
          padding: 0.6rem 1rem;
          box-shadow: var(--paper-shadow);
          margin: 0.5rem 0;
        }

        /* Book cards */
        .book-list {
          list-style: none;
          padding: 0;
          margin: 1.5rem 0 0;
          display: flex;
          flex-direction: column;
          gap: 1.2rem;
        }

        .book-card {
          padding: 1.4rem 1.8rem;
          box-shadow: var(--paper-shadow);
          position: relative;
        }

        .book-paper1 { background: var(--paper-1); }
        .book-peach { background: var(--paper-2); }
        .book-sand { background: var(--paper-5); }
        .book-sage { background: var(--paper-3); }

        .status-stamp {
          position: absolute;
          top: 1rem;
          right: 1.5rem;
          font-family: var(--sans);
          font-size: 0.66rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          font-weight: 700;
          padding: 0.3rem 0.7rem;
          transform: rotate(2deg);
        }

        .status-available {
          background: var(--accent);
          color: var(--paper-1);
        }

        .status-loaned {
          background: var(--ink);
          color: var(--paper-1);
          opacity: 0.65;
        }

        .status-unavailable {
          background: transparent;
          color: var(--muted);
          border: 1px solid var(--muted);
        }

        .book-head {
          display: grid;
          grid-template-columns: auto 1fr auto;
          gap: 1.2rem;
          align-items: end;
        }

        .book-cover {
          display: block;
          width: 72px;
          height: 108px;
          object-fit: cover;
          background: var(--paper-4);
          box-shadow: var(--paper-shadow);
          transform: rotate(-1.5deg);
        }

        .book-cover-blank {
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--serif);
          font-style: italic;
          font-size: 2.2rem;
          text-transform: uppercase;
          color: var(--muted);
          border: 1px dashed var(--muted);
          box-shadow: none;
          background: transparent;
        }

        .book-info {
          padding-right: 6rem;
        }

        .book-title {
          font-family: var(--sans);
          font-weight: 600;
          font-size: 1.35rem;
          line-height: 1.15;
          letter-spacing: -0.01em;
          margin-bottom: 0.2rem;
        }

        .book-author {
          font-family: var(--serif);
          font-style: italic;
          color: var(--ink-soft);
          font-size: 1rem;
          margin-bottom: 0.4rem;
        }

        .book-meta {
          font-family: var(--sans);
          font-size: 0.8rem;
          color: var(--muted);
          font-weight: 500;
        }

        .book-meta span + span {
          margin-left: 0.3rem;
        }

        .action-btn {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 0.78rem;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          padding: 0.6rem 1rem;
          background: var(--ink);
          color: var(--paper-1);
          border: none;
          white-space: nowrap;
        }

        .action-btn:hover:not(:disabled) {
          background: var(--accent);
        }

        .action-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .book-action :global(a.signin-cta) {
          font-family: var(--sans);
          font-size: 0.8rem;
          color: var(--accent);
          font-weight: 600;
          white-space: nowrap;
          border-bottom: 1px solid var(--accent);
        }

        /* Comments toggle */
        .comments-toggle {
          margin-top: 0.8rem;
          background: none;
          border: none;
          padding: 0;
          font-family: var(--sans);
          font-size: 0.82rem;
          color: var(--muted);
          font-weight: 500;
          cursor: pointer;
          border-bottom: 1px dashed transparent;
        }

        .comments-toggle:hover {
          color: var(--ink);
          border-bottom-color: var(--ink);
        }

        /* Comments */
        .comments {
          margin-top: 1rem;
          padding: 1rem 1.2rem;
          background: rgba(26, 22, 18, 0.04);
          border-left: 3px solid var(--accent);
        }

        .empty {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
          font-size: 0.9rem;
          margin: 0 0 0.5rem;
        }

        .comment-list {
          list-style: none;
          padding: 0;
          margin: 0 0 0.8rem;
        }

        .comment {
          padding: 0.5rem 0;
          border-bottom: 1px dashed rgba(26, 22, 18, 0.1);
        }

        .comment:last-child { border-bottom: 0; }

        .comment p {
          font-family: var(--serif);
          margin: 0.2rem 0 0;
          font-size: 0.95rem;
          line-height: 1.45;
        }

        .comment-head {
          display: flex;
          align-items: baseline;
          gap: 0.6rem;
          font-family: var(--sans);
          font-size: 0.78rem;
          color: var(--muted);
          font-weight: 500;
        }

        .comment-head strong {
          color: var(--ink);
          font-weight: 600;
        }

        .comment-date {
          font-size: 0.72rem;
        }

        .link {
          background: none;
          border: none;
          padding: 0;
          font: inherit;
          color: inherit;
          cursor: pointer;
          text-decoration: underline;
        }

        .delete {
          color: var(--accent);
          font-size: 0.72rem;
        }

        .comment-form {
          display: flex;
          gap: 0.5rem;
          margin-top: 0.7rem;
        }

        .comment-form input {
          flex: 1;
          padding: 0.5rem 0.7rem;
          font-family: var(--serif);
          font-size: 0.92rem;
          border: 1px dashed rgba(26, 22, 18, 0.3);
          background: var(--paper-1);
          color: var(--ink);
          outline: none;
        }

        .comment-form input:focus {
          border-color: var(--accent);
          border-style: solid;
        }

        .comment-form button {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 0.78rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          padding: 0.5rem 0.9rem;
          background: var(--ink);
          color: var(--paper-1);
          border: none;
        }

        .comment-form button:hover:not(:disabled) {
          background: var(--accent);
        }

        .comment-form button:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        @media (max-width: 720px) {
          .intro-paper, .filters {
            grid-template-columns: 1fr;
            flex-direction: column;
            align-items: stretch;
          }

          .auth-nav {
            align-items: flex-start;
            flex-direction: row;
            flex-wrap: wrap;
            gap: 0.8rem;
          }

          .book-head {
            grid-template-columns: auto 1fr;
            align-items: center;
          }

          .book-cover {
            width: 56px;
            height: 84px;
          }

          .book-action {
            grid-column: 1 / -1;
          }

          .book-info {
            padding-right: 5rem;
          }

          .action-btn, .signin-cta {
            justify-self: flex-start;
          }
        }
      `}</style>
    </Layout>
  );
}
