import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let cached: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (cached) return cached;
  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. ' +
        'Set them in .env.local for dev and as repo secrets for the GitHub Pages build.',
    );
  }
  cached = createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return cached;
}

export type Book = {
  id: number;
  title: string;
  author: string | null;
  publisher: string | null;
  isbn: string | null;
  cover_url: string | null;
  description: string | null;
  status: 'available' | 'loaned' | 'unavailable';
  added_at: string;
};

export type BookComment = {
  id: number;
  book_id: number;
  author_id: string;
  body: string;
  created_at: string;
  profiles?: { full_name: string | null } | null;
};

export type Loan = {
  id: number;
  book_id: number;
  borrower_id: string;
  status: 'requested' | 'approved' | 'declined' | 'returned';
  requested_at: string;
  decided_at: string | null;
  returned_at: string | null;
  message: string | null;
};

export type Profile = {
  id: string;
  full_name: string | null;
  created_at: string;
};
