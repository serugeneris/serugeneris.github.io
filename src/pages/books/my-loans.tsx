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

  if (authLoading) return <Layout><p>Cargando…</p></Layout>;
  if (!user) return (
    <Layout>
      <p><Link href="/books/login">Iniciá sesión</Link>.</p>
    </Layout>
  );

  return (
    <Layout>
      <Head><title>Mis préstamos · Biblioteca</title></Head>
      <h2>Mis préstamos</h2>
      <p><Link href="/books/">← Biblioteca</Link></p>
      {loading ? <p>Cargando…</p> : loans.length === 0 ? (
        <p>Aún no tenés préstamos.</p>
      ) : (
        <ul className="loans">
          {loans.map((l) => (
            <li key={l.id}>
              <strong>{l.books?.title ?? `Libro #${l.book_id}`}</strong>
              {l.books?.author && <> — {l.books.author}</>}
              <div className="meta">
                Estado: {LOAN_STATUS_LABEL[l.status]} · Solicitado el {new Date(l.requested_at).toLocaleDateString()}
              </div>
            </li>
          ))}
        </ul>
      )}
      <style jsx>{`
        .loans { list-style: none; padding: 0; }
        .loans li { padding: 0.75rem 0; border-bottom: 1px solid #eaeaea; }
        .meta { color: #666; font-size: 0.85rem; margin-top: 0.25rem; }
      `}</style>
    </Layout>
  );
}
