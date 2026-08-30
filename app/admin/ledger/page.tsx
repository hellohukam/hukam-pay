'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/Toast';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';
import { formatUSD, formatPKR, formatTimestamp } from '@/lib/utils/currency';
import { Download, DollarSign, Globe, Hash, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Transaction } from '@/types';

const PAGE_SIZE = 20;

export default function AdminLedgerPage() {
  const [transactions, setTransactions] = useState<(Transaction & { user_email?: string; user_name?: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [filterType, setFilterType] = useState<'all' | 'topup' | 'payment'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'success' | 'failed' | 'pending'>('all');
  const [summaryData, setSummaryData] = useState({ totalRevenue: 0, totalPKR: 0, txnCount: 0 });

  const { addToast } = useToast();
  const supabase = createClient();

  const fetchLedger = useCallback(async () => {
    setLoading(true);
    try {
      // Summary stats
      const { data: allTxns } = await supabase
        .from('transactions')
        .select('platform_fee_usd, pkr_amount, type, status');

      let totalRevenue = 0;
      let totalPKR = 0;
      let txnCount = 0;

      (allTxns || []).forEach((t) => {
        if (t.status === 'success') {
          totalRevenue += parseFloat(String(t.platform_fee_usd || 0));
          totalPKR += parseFloat(String(t.pkr_amount || 0));
        }
        txnCount++;
      });

      setSummaryData({ totalRevenue, totalPKR, txnCount });

      // Paginated transactions
      let query = supabase
        .from('transactions')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (filterType !== 'all') {
        query = query.eq('type', filterType);
      }
      if (filterStatus !== 'all') {
        if (filterStatus === 'pending') {
          query = query.in('status', ['pending', 'processing']);
        } else {
          query = query.eq('status', filterStatus);
        }
      }

      const { data, count, error } = await query;
      if (error) throw error;

      // Fetch user info for each transaction
      const userIds = Array.from(new Set((data || []).map(t => t.user_id)));
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      const profileMap = new Map<string, { name: string; email: string }>();
      (profiles || []).forEach(p => {
        profileMap.set(p.id, { name: p.full_name || 'Unknown', email: p.email });
      });

      const enriched = (data || []).map(t => ({
        ...t as Transaction,
        user_name: profileMap.get(t.user_id)?.name,
        user_email: profileMap.get(t.user_id)?.email,
      }));

      setTransactions(enriched);
      setTotalCount(count || 0);
    } catch {
      addToast({ type: 'error', title: 'Failed to load ledger' });
    } finally {
      setLoading(false);
    }
  }, [supabase, page, filterType, filterStatus, addToast]);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  const handleExportCSV = () => {
    const headers = ['Date', 'User', 'Email', 'Type', 'Status', 'Intl Amount (USD)', 'Fee (USD)', 'PKR Amount', 'Network', 'Reference'];
    const rows = transactions.map(t => [
      new Date(t.created_at).toISOString(),
      t.user_name || '',
      t.user_email || '',
      t.type,
      t.status,
      t.intl_amount_usd || '',
      t.platform_fee_usd || '',
      t.pkr_amount,
      t.qr_network || '',
      t.gateway_reference || '',
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hukampay-ledger-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-sora font-bold">Master Ledger</h1>
        <Button variant="outline" size="sm" onClick={handleExportCSV}>
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-card p-5">
          <DollarSign className="w-5 h-5 text-emerald-400 mb-2" />
          <p className="text-2xl font-mono font-bold text-white">{formatUSD(summaryData.totalRevenue)}</p>
          <p className="text-xs text-gray-400 font-sora mt-1">Total Revenue (Fees)</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-card p-5">
          <Globe className="w-5 h-5 text-brand-teal-mid mb-2" />
          <p className="text-2xl font-mono font-bold text-white">{formatPKR(summaryData.totalPKR)}</p>
          <p className="text-xs text-gray-400 font-sora mt-1">Total PKR Moved</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-card p-5">
          <Hash className="w-5 h-5 text-purple-400 mb-2" />
          <p className="text-2xl font-mono font-bold text-white">{summaryData.txnCount.toLocaleString()}</p>
          <p className="text-xs text-gray-400 font-sora mt-1">Total Transactions</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex gap-1.5">
          {[
            { key: 'all' as const, label: 'All Types' },
            { key: 'topup' as const, label: 'Top-ups' },
            { key: 'payment' as const, label: 'Payments' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => { setFilterType(f.key); setPage(0); }}
              className={`px-3 py-1.5 rounded-pill text-xs font-sora font-medium border transition-all ${
                filterType === f.key ? 'bg-brand-teal text-white border-brand-teal' : 'text-gray-400 border-gray-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="w-px h-6 bg-gray-700" />
        <div className="flex gap-1.5">
          {[
            { key: 'all' as const, label: 'All Status' },
            { key: 'success' as const, label: 'Success' },
            { key: 'failed' as const, label: 'Failed' },
            { key: 'pending' as const, label: 'Pending' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => { setFilterStatus(f.key); setPage(0); }}
              className={`px-3 py-1.5 rounded-pill text-xs font-sora font-medium border transition-all ${
                filterStatus === f.key ? 'bg-brand-amber text-white border-brand-amber' : 'text-gray-400 border-gray-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ledger Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" color="teal" /></div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 text-left">
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">User</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Type</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Intl Amount</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Fee</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">PKR</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Status</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Date</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((txn) => (
                <tr key={txn.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-sm text-white font-sora">{txn.user_name || 'Unknown'}</p>
                    <p className="text-xs text-gray-500 font-sora">{txn.user_email || ''}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={txn.type === 'topup' ? 'amber' : txn.type === 'payment' ? 'teal' : 'gray'}>
                      {txn.type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-300">
                    {txn.intl_amount_usd ? formatUSD(txn.intl_amount_usd) : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-brand-amber">
                    {txn.platform_fee_usd ? formatUSD(txn.platform_fee_usd) : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-white">{formatPKR(txn.pkr_amount)}</td>
                  <td className="px-4 py-3">
                    <Badge variant={txn.status === 'success' ? 'success' : txn.status === 'failed' ? 'danger' : 'amber'}>
                      {txn.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 font-sora">{formatTimestamp(txn.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
              <p className="text-xs text-gray-500 font-sora">
                {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
              </p>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
