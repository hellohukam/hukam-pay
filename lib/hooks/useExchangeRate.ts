'use client';

import { useEffect, useState, useCallback } from 'react';
import type { ExchangeRate } from '@/types';

export function useExchangeRate() {
  const [rate, setRate] = useState<ExchangeRate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);

  const fetchRate = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/exchange-rate');
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to fetch exchange rate');
        return;
      }

      setRate({
        usd_to_pkr: data.usd_to_pkr,
        gbp_to_pkr: data.gbp_to_pkr || 0,
        eur_to_pkr: data.eur_to_pkr || 0,
        fetched_at: data.fetched_at,
      });

      setIsStale(data.source === 'stale_cache' || data.source === 'fallback');
      setError(data.warning || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch rate');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRate();

    // Refresh every 10 minutes
    const interval = setInterval(fetchRate, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [fetchRate]);

  return { rate, loading, error, isStale, refetch: fetchRate };
}
