import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import Layout from '../../components/layout';
import { getSupabase } from '@/lib/supabase';

export default function BooksLogin() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error } = await getSupabase().auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo:
          typeof window !== 'undefined' ? `${window.location.origin}/books/` : undefined,
      },
    });
    setSubmitting(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <Layout>
      <Head><title>Iniciar sesión · Biblioteca</title></Head>
      <h2>Iniciar sesión en la biblioteca</h2>
      {sent ? (
        <p>Revisá tu correo: te enviamos un enlace mágico.</p>
      ) : (
        <form onSubmit={onSubmit} className="login-form">
          <label>
            Correo electrónico
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? 'Enviando…' : 'Enviar enlace mágico'}
          </button>
          {error && <p style={{ color: 'crimson' }}>{error}</p>}
        </form>
      )}
      <p><Link href="/books/">← Volver a la biblioteca</Link></p>

      <style jsx>{`
        .login-form { display: flex; flex-direction: column; gap: 0.75rem; max-width: 320px; }
        input { padding: 0.5rem; font: inherit; width: 100%; }
        label { display: flex; flex-direction: column; gap: 0.25rem; }
        button { padding: 0.5rem 1rem; cursor: pointer; }
      `}</style>
    </Layout>
  );
}
