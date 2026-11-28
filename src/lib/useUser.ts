import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabase } from './supabase';

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { user, loading };
}

export function useIsAdmin(userId: string | undefined) {
  // Remember which user the answer is for, so a stale response (or a signed-out
  // user) never reads as admin, without resetting state synchronously in the effect.
  const [result, setResult] = useState<{ userId: string; isAdmin: boolean } | null>(null);
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    getSupabase()
      .from('admins')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setResult({ userId, isAdmin: !!data });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);
  return !!userId && result?.userId === userId && result.isAdmin;
}
