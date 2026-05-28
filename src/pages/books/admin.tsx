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
    const { error } = await getSupabase().from('books').insert({ title, author: author || null });
    if (error) { alert(error.message); return; }
    setTitle(''); setAuthor('');
    refresh();
  }

  async function decideLoan(id: number, status: 'approved' | 'declined' | 'returned') {
    const patch: Record<string, unknown> = { status, decided_at: new Date().toISOString() };
    if (status === 'returned') patch.returned_at = new Date().toISOString();
    const { error } = await getSupabase().from('loans').update(patch).eq('id', id);
    if (error) { alert(error.message); return; }
    refresh();
  }

  if (authLoading) return <Layout><p>Cargando…</p></Layout>;
  if (!user) return <Layout><p><Link href="/books/login">Iniciá sesión</Link>.</p></Layout>;
  if (!isAdmin) return <Layout><p>No autorizado.</p></Layout>;

  const BOOK_STATUS_LABEL: Record<Book['status'], string> = {
    available: 'disponible',
    loaned: 'prestado',
    unavailable: 'no disponible',
  };

  return (
    <Layout>
      <Head><title>Admin · Biblioteca</title></Head>
      <h2>Admin</h2>
      <p><Link href="/books/">← Biblioteca</Link></p>

      <h3>Agregar un libro</h3>
      <form onSubmit={addBook} className="add-form">
        <input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input placeholder="Autor" value={author} onChange={(e) => setAuthor(e.target.value)} />
        <button type="submit">Agregar</button>
      </form>

      <h3>Solicitudes pendientes</h3>
      <ul className="list">
        {loans.filter((l) => l.status === 'requested').map((l) => (
          <li key={l.id}>
            <strong>{l.books?.title}</strong>
            <div className="actions">
              <button onClick={() => decideLoan(l.id, 'approved')}>Aprobar</button>
              <button onClick={() => decideLoan(l.id, 'declined')}>Rechazar</button>
            </div>
          </li>
        ))}
      </ul>

      <h3>Préstamos activos</h3>
      <ul className="list">
        {loans.filter((l) => l.status === 'approved').map((l) => (
          <li key={l.id}>
            <strong>{l.books?.title}</strong>
            <button onClick={() => decideLoan(l.id, 'returned')}>Marcar como devuelto</button>
          </li>
        ))}
      </ul>

      <h3>Todos los libros ({books.length})</h3>
      <ul className="list">
        {books.map((b) => (
          <li key={b.id}>
            <strong>{b.title}</strong>{b.author && ` — ${b.author}`} · <em>{BOOK_STATUS_LABEL[b.status]}</em>
          </li>
        ))}
      </ul>

      <style jsx>{`
        .add-form { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1.5rem; }
        .add-form input { padding: 0.4rem; font: inherit; flex: 1; min-width: 150px; }
        .list { list-style: none; padding: 0; }
        .list li { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0; border-bottom: 1px solid #eaeaea; gap: 1rem; }
        .actions { display: flex; gap: 0.5rem; }
        button { cursor: pointer; padding: 0.3rem 0.75rem; }
      `}</style>
    </Layout>
  );
}
