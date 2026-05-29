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

  async function onGoogle() {
    setError(null);
    const { error } = await getSupabase().auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo:
          typeof window !== 'undefined' ? `${window.location.origin}/books/` : undefined,
      },
    });
    if (error) setError(error.message);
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
            <>
              <button type="button" className="google-btn" onClick={onGoogle}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continuar con Google
              </button>

              <div className="divider"><span>o con tu correo</span></div>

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
              </form>

              {error && <p className="error">{error}</p>}
            </>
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

        .google-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.7rem;
          width: 100%;
          padding: 0.75rem 1rem;
          font-family: var(--sans);
          font-weight: 600;
          font-size: 0.95rem;
          background: var(--paper-1);
          color: var(--ink);
          border: 1.5px solid var(--ink);
          cursor: pointer;
          box-shadow: 2px 3px 0 rgba(26, 22, 18, 0.18);
          transition: transform 0.15s, box-shadow 0.15s;
          text-transform: none;
          letter-spacing: 0;
        }

        .google-btn:hover {
          transform: translate(-1px, -1px);
          box-shadow: 3px 4px 0 rgba(26, 22, 18, 0.22);
        }

        .google-btn svg {
          flex-shrink: 0;
        }

        .divider {
          display: flex;
          align-items: center;
          gap: 0.8rem;
          margin: 1.2rem 0;
          font-family: var(--serif);
          font-style: italic;
          font-size: 0.88rem;
          color: var(--muted);
        }

        .divider::before,
        .divider::after {
          content: '';
          flex: 1;
          border-top: 1px dashed rgba(26, 22, 18, 0.25);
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
