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

      <div className="login-wrap">
        <article className="login-paper">
          <span className="tag">§ Iniciar sesión</span>
          <h2>Iniciar sesión en la biblioteca</h2>
          <p className="sub">Te enviamos un enlace mágico a tu correo. Sin contraseñas.</p>

          {sent ? (
            <div className="confirm">
              <p>✓ Revisá tu correo: te enviamos un enlace mágico.</p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="login-form">
              <label>
                <span className="label-text">Correo electrónico</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                />
              </label>
              <button type="submit" disabled={submitting}>
                {submitting ? 'Enviando…' : 'Enviar enlace mágico'}
              </button>
              {error && <p className="error">{error}</p>}
            </form>
          )}
        </article>

        <p className="back">
          <Link href="/books/" className="back-link">← Volver a la biblioteca</Link>
        </p>
      </div>

      <style jsx>{`
        .login-wrap {
          max-width: 480px;
          margin: 1rem auto 0;
        }

        .login-paper {
          background: var(--paper-1);
          padding: 2rem 2.2rem;
          box-shadow: var(--paper-shadow-lg);
          transform: rotate(-0.3deg);
          position: relative;
        }

        .tag {
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.2em;
          text-transform: uppercase;
          color: var(--accent);
          font-weight: 700;
          display: block;
          margin-bottom: 0.4rem;
        }

        .login-paper h2 {
          font-family: var(--sans);
          font-weight: 700;
          font-size: 1.6rem;
          letter-spacing: -0.01em;
          margin-bottom: 0.5rem;
        }

        .sub {
          font-family: var(--serif);
          font-style: italic;
          color: var(--muted);
          margin-bottom: 1.5rem;
        }

        .login-form {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        label {
          display: flex;
          flex-direction: column;
          gap: 0.3rem;
        }

        .label-text {
          font-family: var(--sans);
          font-size: 0.78rem;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--muted);
          font-weight: 600;
        }

        input {
          padding: 0.6rem 0.8rem;
          font-family: var(--serif);
          font-size: 1rem;
          border: 1px dashed rgba(26, 22, 18, 0.35);
          background: transparent;
          color: var(--ink);
          outline: none;
        }

        input:focus {
          border-color: var(--accent);
          border-style: solid;
        }

        button {
          padding: 0.7rem 1rem;
          font-family: var(--sans);
          font-weight: 700;
          font-size: 0.85rem;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          background: var(--ink);
          color: var(--paper-1);
          border: none;
          cursor: pointer;
        }

        button:hover:not(:disabled) { background: var(--accent); }
        button:disabled { opacity: 0.4; cursor: not-allowed; }

        .error {
          font-family: var(--sans);
          color: var(--accent);
          font-size: 0.88rem;
          padding: 0.5rem 0.8rem;
          background: rgba(170, 58, 34, 0.08);
          border-left: 2px solid var(--accent);
        }

        .confirm {
          background: var(--paper-3);
          padding: 1rem 1.2rem;
          font-family: var(--serif);
          font-size: 1rem;
        }

        .confirm p { margin: 0; }

        .back {
          text-align: center;
          margin-top: 2rem;
        }

        .back :global(a.back-link) {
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

        .back :global(a.back-link:hover) {
          color: var(--accent);
          transform: rotate(0deg) translateY(-2px);
        }
      `}</style>
    </Layout>
  );
}
