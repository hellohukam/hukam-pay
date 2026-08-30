'use client';

import Badge from '@/components/ui/Badge';
import type { Profile } from '@/types';
import { formatPKR } from '@/lib/utils/currency';
import { formatExchangeRate } from '@/lib/utils/currency';
import { formatUSD } from '@/lib/utils/currency';

interface WalletCardProps {
  profile: Profile;
  exchangeRate: number | null;
}

export default function WalletCard({ profile, exchangeRate }: WalletCardProps) {
  const kycVariant = {
    verified: 'success' as const,
    submitted: 'amber' as const,
    unverified: 'gray' as const,
    rejected: 'danger' as const,
  };

  const kycLabel = {
    verified: 'Verified',
    submitted: 'Pending',
    unverified: 'Unverified',
    rejected: 'Rejected',
  };

  const usdEquivalent = exchangeRate && exchangeRate > 0
    ? profile.pkr_balance / exchangeRate
    : profile.usd_equivalent;

  return (
    <div className="bg-brand-teal-light dark:bg-brand-teal/10 border border-brand-teal/20 rounded-card p-5 relative overflow-hidden">
      {/* Decorative circles */}
      <div className="absolute -bottom-10 -right-10 w-36 h-36 bg-brand-teal/10 rounded-full" />
      <div className="absolute -bottom-5 -right-5 w-24 h-24 bg-brand-teal/5 rounded-full" />

      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <p className="text-sm text-brand-teal-dark dark:text-brand-teal-mid font-sora font-medium">
            PKR Wallet Balance
          </p>
          <Badge variant={kycVariant[profile.kyc_status]} size="sm">
            {kycLabel[profile.kyc_status]}
          </Badge>
        </div>

        <p className="text-4xl font-mono font-bold text-brand-teal-dark dark:text-white mt-3 tracking-tight">
          {formatPKR(profile.pkr_balance)}
        </p>

        <p className="text-xs text-brand-teal-dark/60 dark:text-gray-400 font-mono mt-1.5">
          ≈ {formatUSD(usdEquivalent)}
          {exchangeRate && (
            <span> · 1 USD = ₨{formatExchangeRate(exchangeRate)}</span>
          )}
        </p>
      </div>
    </div>
  );
}
