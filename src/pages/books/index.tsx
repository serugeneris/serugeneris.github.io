import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Head from 'next/head';
import Layout from '../../components/layout';
import { getSupabase, type Book, type BookComment } from '@/lib/supabase';
import { useUser, useIsAdmin } from '@/lib/useUser';

type StatusFilter = 'all' | 'available' | 'loaned' | 'unavailable';
type BookWithComments = Book & { book_comments: BookComment[] };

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
    setRequestingId(bookId);
    const { error } = await getSupabase()
      .from('loans')
      .insert({ book_id: bookId, borrower_id: user.id });
    setRequestingId(null);
    if (error) {
      alert(`No se pudo solicitar: ${error.message}`);
      return;
    }
    alert('Solicitud enviada. Te respondemos pronto.');
  }

  function toggleExpanded(bookId: number) {
    setExpandedId((curr) => (curr === bookId ? null : bookId));
    setDraft('');
  }

  async function postComment(bookId: number) {
    if (!user) return;
    const body = draft.trim();
    if (!body) return;
    setPosting(true);
    const { data, error } = await getSupabase()
      .from('book_comments')
      .insert({ book_id: bookId, author_id: user.id, body })
      .select('id, book_id, author_id, body, created_at, profiles(full_name)')
      .single();
    setPosting(false);
    if (error || !data) {
      alert(`No se pudo publicar: ${error?.message ?? 'error desconocido'}`);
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
    const { error } = await getSupabase().from('book_comments').delete().eq('id', commentId);
    if (error) {
      alert(`No se pudo eliminar: ${error.message}`);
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

  if (authLoading) return <Layout><p>Cargando…</p></Layout>;

  return (
    <Layout>
      <Head><title>Libros · Contrasentido</title></Head>
      <div className="books-header">
        <h2>Biblioteca</h2>
        <nav>
          {user ? (
            <>
              <Link href="/books/my-loans">Mis préstamos</Link>
              {isAdmin && <> · <Link href="/books/admin">Admin</Link></>}
              {' · '}
              <button onClick={() => getSupabase().auth.signOut()}>Cerrar sesión</button>
            </>
          ) : (
            <Link href="/books/login">Iniciar sesión →</Link>
          )}
        </nav>
      </div>

      <div className="filters">
        <input
          type="search"
          placeholder="Buscar por título, autor o editorial…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="search"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
          <option value="all">Todos</option>
          <option value="available">Disponibles</option>
          <option value="loaned">Prestados</option>
          <option value="unavailable">No disponibles</option>
        </select>
      </div>

      {loading && <p>Cargando libros…</p>}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {!loading && (
        <p className="count">
          {filtered.length} de {books.length} {books.length === 1 ? 'libro' : 'libros'}
        </p>
      )}

      <ul className="book-list">
        {filtered.map((b) => {
          const expanded = expandedId === b.id;
          const commentCount = b.book_comments?.length ?? 0;
          return (
            <li key={b.id} className="book-item">
              <div className="row">
                <div className="info">
                  <strong>{b.title}</strong>
                  {b.author && <span> — {b.author}</span>}
                  <div className="meta">
                    {b.publisher && <>{b.publisher} · </>}
                    Estado: {BOOK_STATUS_LABEL[b.status]}
                    {b.description && <> · {b.description}</>}
                  </div>
                  {user && (
                    <button className="link" onClick={() => toggleExpanded(b.id)}>
                      {expanded ? '▾' : '▸'} Comentarios ({commentCount})
                    </button>
                  )}
                </div>
                {user ? (
                  <button
                    disabled={b.status !== 'available' || requestingId === b.id}
                    onClick={() => requestLoan(b.id)}
                  >
                    {requestingId === b.id ? 'Enviando…' : 'Solicitar'}
                  </button>
                ) : (
                  <Link href="/books/login" className="signin-cta">Iniciá sesión para pedir prestado</Link>
                )}
              </div>

              {expanded && user && (
                <div className="comments">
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
                              {new Date(c.created_at).toLocaleDateString()}
                            </span>
                            {canDelete && (
                              <button
                                className="link delete"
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
                    <input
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
            </li>
          );
        })}
      </ul>

      <style jsx>{`
        .books-header { display: flex; justify-content: space-between; align-items: baseline; width: 100%; }
        .books-header button { background: none; border: none; cursor: pointer; color: inherit; padding: 0; font: inherit; text-decoration: underline; }
        .filters { display: flex; gap: 0.5rem; width: 100%; margin: 1rem 0; }
        .filters .search { flex: 1; padding: 0.5rem; font: inherit; border: 1px solid #ddd; border-radius: 4px; }
        .filters select { padding: 0.5rem; font: inherit; border: 1px solid #ddd; border-radius: 4px; background: white; }
        .count { color: #666; font-size: 0.85rem; margin: 0.5rem 0; }
        .book-list { list-style: none; padding: 0; width: 100%; }
        .book-item { padding: 1rem 0; border-bottom: 1px solid #eaeaea; }
        .row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
        .info { flex: 1; }
        .meta { color: #666; font-size: 0.85rem; margin-top: 0.25rem; }
        .link { background: none; border: none; padding: 0; color: #555; font: inherit; font-size: 0.85rem; cursor: pointer; text-decoration: underline; margin-top: 0.25rem; }
        .comments { margin-top: 0.75rem; padding-left: 1rem; border-left: 2px solid #eaeaea; }
        .empty { color: #888; font-size: 0.85rem; margin: 0 0 0.5rem; }
        .comment-list { list-style: none; padding: 0; margin: 0 0 0.5rem; }
        .comment { padding: 0.4rem 0; }
        .comment p { margin: 0.15rem 0 0; font-size: 0.9rem; }
        .comment-head { display: flex; align-items: baseline; gap: 0.5rem; font-size: 0.8rem; color: #666; }
        .comment-head strong { color: #222; }
        .comment-date { font-size: 0.75rem; }
        .delete { color: crimson; }
        .comment-form { display: flex; gap: 0.5rem; margin-top: 0.5rem; }
        .comment-form input { flex: 1; padding: 0.4rem; font: inherit; border: 1px solid #ddd; border-radius: 4px; }
        .signin-cta { font-size: 0.85rem; color: #555; text-decoration: underline; white-space: nowrap; }
        button:disabled { opacity: 0.5; cursor: not-allowed; }
        @media (max-width: 768px) {
          .filters { flex-direction: column; }
        }
      `}</style>
    </Layout>
  );
}
