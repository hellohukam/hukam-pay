'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Search, Inbox, Download } from 'lucide-react';
import { useTransactions } from '@/lib/hooks/useTransactions';
import { useProfile } from '@/lib/hooks/useProfile';
import TransactionItem from '@/components/transactions/TransactionItem';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { formatPKR, formatUSD, formatTimestamp, formatDateGroup, formatExchangeRate } from '@/lib/utils/currency';
import { formatIBAN } from '@/lib/utils/qr-parser';
import type { Transaction, TransactionType, TransactionStatus } from '@/types';

type FilterType = 'all' | TransactionType | TransactionStatus;

export default function HistoryPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);

  const { transactions, loading, hasMore, loadMore } = useTransactions({ limit: 20 });
  const { profile } = useProfile();
  const router = useRouter();

  const filteredTransactions = useMemo(() => {
    let filtered = transactions;

    if (filter !== 'all') {
      if (['topup', 'payment', 'refund'].includes(filter)) {
        filtered = filtered.filter(t => t.type === filter);
      } else if (['pending', 'failed'].includes(filter)) {
        filtered = filtered.filter(t => t.status === filter);
      }
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(t =>
        t.merchant_name?.toLowerCase().includes(q) ||
        t.gateway_reference?.toLowerCase().includes(q) ||
        t.type.includes(q)
      );
    }

    return filtered;
  }, [transactions, filter, search]);

  // Group transactions by date
  const groupedTransactions = useMemo(() => {
    const groups: { date: string; items: Transaction[] }[] = [];
    let currentGroup = '';

    filteredTransactions.forEach(txn => {
      const dateGroup = formatDateGroup(txn.created_at);
      if (dateGroup !== currentGroup) {
        currentGroup = dateGroup;
        groups.push({ date: dateGroup, items: [txn] });
      } else {
        groups[groups.length - 1].items.push(txn);
      }
    });

    return groups;
  }, [filteredTransactions]);

  const filterCounts = useMemo(() => ({
    all: transactions.length,
    topup: transactions.filter(t => t.type === 'topup').length,
    payment: transactions.filter(t => t.type === 'payment').length,
    pending: transactions.filter(t => t.status === 'pending' || t.status === 'processing').length,
    failed: transactions.filter(t => t.status === 'failed').length,
  }), [transactions]);

  const filters: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'topup', label: 'Top-ups' },
    { key: 'payment', label: 'Payments' },
    { key: 'pending', label: 'Pending' },
    { key: 'failed', label: 'Failed' },
  ];

  const handleExportCSV = () => {
    const headers = ['Date', 'Type', 'Status', 'Merchant', 'PKR Amount', 'USD Amount', 'Fee', 'Network', 'Reference'];
    const rows = filteredTransactions.map(t => [
      new Date(t.created_at).toISOString(),
      t.type,
      t.status,
      t.merchant_name || '',
      t.pkr_amount,
      t.intl_amount_usd || '',
      t.platform_fee_usd || '',
      t.qr_network || '',
      t.gateway_reference || '',
    ]);

    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hukampay-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="px-4 py-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-1.5 rounded-btn hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <h1 className="text-lg font-sora font-bold text-gray-900 dark:text-white">History</h1>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 text-xs font-sora text-brand-teal dark:text-brand-teal-mid hover:underline"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Summary stats */}
      {profile && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          <Card padding="sm">
            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-sora uppercase">Topped Up</p>
            <p className="text-sm font-mono font-bold text-gray-900 dark:text-white">{formatUSD(profile.total_topups_usd)}</p>
          </Card>
          <Card padding="sm">
            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-sora uppercase">Spent</p>
            <p className="text-sm font-mono font-bold text-gray-900 dark:text-white">{formatPKR(profile.total_spent_pkr)}</p>
          </Card>
          <Card padding="sm">
            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-sora uppercase">Fees</p>
            <p className="text-sm font-mono font-bold text-gray-900 dark:text-white">{formatUSD(profile.total_fees_paid_usd)}</p>
          </Card>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search by merchant name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-2 text-sm font-sora rounded-btn border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
        />
      </div>

      {/* Filters */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {filters.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 px-3 py-1.5 rounded-pill text-xs font-sora font-medium border transition-all ${
              filter === f.key
                ? 'bg-brand-teal text-white border-brand-teal'
                : 'bg-white dark:bg-gray-900 text-gray-500 border-gray-200 dark:border-gray-700'
            }`}
          >
            {f.label} {filterCounts[f.key as keyof typeof filterCounts] > 0 && (
              <span className="ml-1 opacity-70">{filterCounts[f.key as keyof typeof filterCounts]}</span>
            )}
          </button>
        ))}
      </div>

      {/* Transaction List */}
      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      ) : filteredTransactions.length === 0 ? (
        <div className="text-center py-12">
          <Inbox className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-sm text-gray-500 dark:text-gray-400 font-sora">No transactions found</p>
          {search && <p className="text-xs text-gray-400 font-sora mt-1">Try a different search term</p>}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedTransactions.map((group) => (
            <div key={group.date}>
              <p className="text-xs font-sora font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
                {group.date}
              </p>
              <div className="space-y-2">
                {group.items.map((txn) => (
                  <TransactionItem
                    key={txn.id}
                    transaction={txn}
                    onClick={() => setSelectedTxn(txn)}
                  />
                ))}
              </div>
            </div>
          ))}

          {hasMore && (
            <Button variant="ghost" fullWidth onClick={loadMore} size="sm">
              Load 20 more
            </Button>
          )}
        </div>
      )}

      {/* Transaction Detail Modal */}
      <Modal isOpen={!!selectedTxn} onClose={() => setSelectedTxn(null)} title="Transaction Details" size="md">
        {selectedTxn && (
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 font-sora">Type</span>
              <Badge variant={selectedTxn.type === 'topup' ? 'amber' : 'teal'}>
                {selectedTxn.type === 'topup' ? 'Top-up' : selectedTxn.type === 'payment' ? 'Payment' : 'Refund'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 font-sora">Status</span>
              <Badge variant={selectedTxn.status === 'success' ? 'success' : selectedTxn.status === 'failed' ? 'danger' : 'amber'}>
                {selectedTxn.status}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 font-sora">Amount (PKR)</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">{formatPKR(selectedTxn.pkr_amount)}</span>
            </div>
            {selectedTxn.intl_amount_usd && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">Amount (USD)</span>
                <span className="font-mono text-gray-700 dark:text-gray-300">{formatUSD(selectedTxn.intl_amount_usd)}</span>
              </div>
            )}
            {selectedTxn.platform_fee_usd && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">Platform Fee</span>
                <span className="font-mono text-brand-amber">{formatUSD(selectedTxn.platform_fee_usd)}</span>
              </div>
            )}
            {selectedTxn.exchange_rate && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">Exchange Rate</span>
                <span className="font-mono text-gray-700 dark:text-gray-300">₨{formatExchangeRate(selectedTxn.exchange_rate)}</span>
              </div>
            )}
            {selectedTxn.merchant_name && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">Merchant</span>
                <span className="text-sm text-gray-900 dark:text-white font-sora">{selectedTxn.merchant_name}</span>
              </div>
            )}
            {selectedTxn.merchant_iban && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">IBAN</span>
                <span className="text-xs font-mono text-gray-700 dark:text-gray-300">{formatIBAN(selectedTxn.merchant_iban)}</span>
              </div>
            )}
            {selectedTxn.qr_network && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">Network</span>
                <span className="text-sm font-sora capitalize text-gray-900 dark:text-white">{selectedTxn.qr_network}</span>
              </div>
            )}
            {selectedTxn.gateway_reference && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500 font-sora">Reference</span>
                <span className="text-xs font-mono text-gray-500">{selectedTxn.gateway_reference}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-sm text-gray-500 font-sora">Date</span>
              <span className="text-sm text-gray-700 dark:text-gray-300 font-sora">{formatTimestamp(selectedTxn.created_at)}</span>
            </div>
            {selectedTxn.failure_reason && (
              <div className="mt-3 p-2 bg-red-50 dark:bg-red-900/10 rounded-btn">
                <p className="text-xs text-danger font-sora">Failure: {selectedTxn.failure_reason}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
