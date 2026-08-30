'use client';

import Badge from '@/components/ui/Badge';
import type { Transaction } from '@/types';
import { formatPKR, formatRelativeTime } from '@/lib/utils/currency';
import { ArrowUpCircle, ArrowDownCircle, RotateCcw } from 'lucide-react';

interface TransactionItemProps {
  transaction: Transaction;
  compact?: boolean;
  onClick?: () => void;
}

export default function TransactionItem({ transaction, compact = false, onClick }: TransactionItemProps) {
  const isTopUp = transaction.type === 'topup';
  const isRefund = transaction.type === 'refund';
  const isPayment = transaction.type === 'payment';

  const icon = isTopUp
    ? ArrowUpCircle
    : isRefund
    ? RotateCcw
    : ArrowDownCircle;

  const Icon = icon;

  const iconColor = isTopUp
    ? 'text-brand-amber bg-brand-amber-light dark:bg-brand-amber/10'
    : isRefund
    ? 'text-blue-500 bg-blue-100 dark:bg-blue-900/20'
    : 'text-brand-teal bg-brand-teal-light dark:bg-brand-teal/10';

  const amountColor =
    transaction.status === 'failed'
      ? 'text-gray-400'
      : transaction.status === 'pending' || transaction.status === 'processing'
      ? 'text-gray-400'
      : isTopUp || isRefund
      ? 'text-success dark:text-emerald-400'
      : 'text-danger dark:text-red-400';

  const amountPrefix = isTopUp || isRefund ? '+' : '-';

  const title = isTopUp
    ? `Top-up via ${(transaction.payment_method || 'card').replace('_', ' ')}`
    : transaction.merchant_name || 'Payment';

  const statusVariant = {
    pending: 'gray' as const,
    processing: 'amber' as const,
    success: 'success' as const,
    failed: 'danger' as const,
  };

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-150 text-left"
    >
      <div className={`shrink-0 w-10 h-10 rounded-card flex items-center justify-center ${iconColor}`}>
        <Icon className="w-5 h-5" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-sora font-medium text-gray-900 dark:text-white truncate">
            {title}
          </p>
          {isPayment && transaction.qr_network && transaction.qr_network !== 'unknown' && (
            <Badge variant={transaction.qr_network === 'raast' ? 'teal' : 'amber'} size="sm">
              {transaction.qr_network === 'raast' ? 'Raast' : transaction.qr_network === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'}
            </Badge>
          )}
        </div>
        {!compact && (
          <p className="text-xs text-gray-400 dark:text-gray-500 font-sora mt-0.5">
            {formatRelativeTime(transaction.created_at)}
          </p>
        )}
      </div>

      <div className="text-right shrink-0">
        <p className={`text-sm font-mono font-bold ${amountColor}`}>
          {amountPrefix}{formatPKR(transaction.pkr_amount)}
        </p>
        {!compact && transaction.status !== 'success' && (
          <Badge variant={statusVariant[transaction.status]} size="sm">
            {transaction.status}
          </Badge>
        )}
        {compact && (
          <p className="text-[10px] text-gray-400 dark:text-gray-500 font-sora mt-0.5">
            {formatRelativeTime(transaction.created_at)}
          </p>
        )}
      </div>
    </button>
  );
}
