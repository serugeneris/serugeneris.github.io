// components/search.js
import { useState } from 'react';

export default function Search({ onSearch }) {
  const [query, setQuery] = useState('');

  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    onSearch(value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <form className="search-form" role="search" onSubmit={handleSubmit}>
      <label htmlFor="post-search" className="visually-hidden">Buscar entradas</label>
      <input
        id="post-search"
        type="search"
        value={query}
        onChange={handleChange}
        placeholder="Buscar entradas…"
        className="search-input"
      />
      <button type="submit" className="search-button">
        Buscar
      </button>

      <style jsx>{`
        .search-form {
          display: flex;
          gap: 0.6rem;
          width: 100%;
          background: var(--paper-1);
          padding: 0.6rem;
          box-shadow: var(--paper-shadow);
          transform: rotate(-0.2deg);
        }

        .search-input {
          flex: 1;
          padding: 0.55rem 0.8rem;
          border: 1px dashed rgba(26, 22, 18, 0.35);
          background: transparent;
          font-family: var(--serif);
          font-size: 0.95rem;
          color: var(--ink);
          outline: none;
        }

        .search-input::placeholder {
          color: var(--muted);
          font-style: italic;
        }

        .search-input:focus {
          border-color: var(--accent);
          border-style: solid;
        }

        .search-button {
          padding: 0.55rem 1rem;
          background: var(--ink);
          color: var(--paper-1);
          border: none;
          font-family: var(--sans);
          font-weight: 600;
          font-size: 0.82rem;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .search-button:hover {
          background: var(--accent);
        }

        @media (max-width: 480px) {
          .search-form {
            flex-direction: column;
          }
        }
      `}</style>
    </form>
  );
}
