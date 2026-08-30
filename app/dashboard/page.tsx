'use client';

import { useProfile } from '@/lib/hooks/useProfile';
import { useTransactions } from '@/lib/hooks/useTransactions';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';
import WalletCard from '@/components/dashboard/WalletCard';
import ActionButtons from '@/components/dashboard/ActionButtons';
import QuickStats from '@/components/dashboard/QuickStats';
import RecentTransactions from '@/components/dashboard/RecentTransactions';
import Spinner from '@/components/ui/Spinner';

export default function DashboardPage() {
  const { profile, loading: profileLoading } = useProfile();
  const { transactions, loading: txnLoading } = useTransactions({ limit: 5 });
  const { rate } = useExchangeRate();

  if (profileLoading || !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile.full_name?.split(' ')[0] || 'there';

  return (
    <div className="px-4 py-4 space-y-4 animate-fade-in">
      {/* Greeting */}
      <p className="text-sm text-gray-500 dark:text-gray-400 font-sora">
        {greeting}, <span className="text-gray-900 dark:text-white font-medium">{firstName}</span>
      </p>

      {/* Wallet Card */}
      <WalletCard profile={profile} exchangeRate={rate?.usd_to_pkr || null} />

      {/* Action Buttons */}
      <ActionButtons kycStatus={profile.kyc_status} />

      {/* Quick Stats */}
      <QuickStats profile={profile} />

      {/* Recent Transactions */}
      <RecentTransactions transactions={transactions} loading={txnLoading} />
    </div>
  );
}
