'use client';

import Link from 'next/link';
import type { Transaction } from '@/types';
import TransactionItem from '@/components/transactions/TransactionItem';
import { Inbox } from 'lucide-react';

interface RecentTransactionsProps {
  transactions: Transaction[];
  loading: boolean;
}

export default function RecentTransactions({ transactions, loading }: RecentTransactionsProps) {
  if (loading) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-sora font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-btn animate-pulse" />
        ))}
      </div>
    );
  }

  const recent = transactions.slice(0, 5);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-sora font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
        {transactions.length > 0 && (
          <Link
            href="/dashboard/history"
            className="text-xs font-sora text-brand-teal dark:text-brand-teal-mid hover:underline"
          >
            View all →
          </Link>
        )}
      </div>

      {recent.length === 0 ? (
        <div className="text-center py-8 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card">
          <Inbox className="w-10 h-10 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
          <p className="text-sm text-gray-500 dark:text-gray-400 font-sora">No transactions yet</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 font-sora mt-1">Top up your wallet to get started</p>
        </div>
      ) : (
        <div className="space-y-2">
          {recent.map((txn) => (
            <TransactionItem key={txn.id} transaction={txn} compact />
          ))}
        </div>
      )}
    </div>
  );
}
