'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Transaction } from '@/types';

interface UseTransactionsOptions {
  limit?: number;
  type?: 'topup' | 'payment' | 'refund' | null;
  status?: 'pending' | 'processing' | 'success' | 'failed' | null;
}

export function useTransactions(options: UseTransactionsOptions = {}) {
  const { limit = 20, type = null, status = null } = options;
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);

  const supabase = createClient();

  const fetchTransactions = useCallback(async (offset = 0, append = false) => {
    try {
      if (!append) setLoading(true);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      let query = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (type) query = query.eq('type', type);
      if (status) query = query.eq('status', status);

      const { data, error: fetchError } = await query;

      if (fetchError) {
        setError(fetchError.message);
      } else {
        const txns = (data || []) as Transaction[];
        if (append) {
          setTransactions(prev => [...prev, ...txns]);
        } else {
          setTransactions(txns);
        }
        setHasMore(txns.length === limit);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  }, [supabase, limit, type, status]);

  const loadMore = useCallback(() => {
    fetchTransactions(transactions.length, true);
  }, [fetchTransactions, transactions.length]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Real-time subscription for new transactions
  useEffect(() => {
    const setupSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const channel = supabase
        .channel('transaction-changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'transactions',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            setTransactions(prev => [payload.new as Transaction, ...prev]);
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'transactions',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            setTransactions(prev =>
              prev.map(t => t.id === payload.new.id ? payload.new as Transaction : t)
            );
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    const cleanup = setupSubscription();
    return () => {
      cleanup.then(fn => fn?.());
    };
  }, [supabase]);

  return { transactions, loading, error, hasMore, loadMore, refetch: () => fetchTransactions() };
}
