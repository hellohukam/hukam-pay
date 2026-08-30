import Card from '@/components/ui/Card';
import type { Profile } from '@/types';
import { formatUSD } from '@/lib/utils/currency';
import { formatPKR } from '@/lib/utils/currency';
import { ArrowUpCircle, ArrowDownCircle, Receipt } from 'lucide-react';

interface QuickStatsProps {
  profile: Profile;
}

export default function QuickStats({ profile }: QuickStatsProps) {
  const stats = [
    {
      label: 'Topped Up',
      value: formatUSD(profile.total_topups_usd),
      icon: ArrowUpCircle,
      color: 'text-brand-amber',
    },
    {
      label: 'Spent PKR',
      value: formatPKR(profile.total_spent_pkr),
      icon: ArrowDownCircle,
      color: 'text-brand-teal dark:text-brand-teal-mid',
    },
    {
      label: 'Fees Paid',
      value: formatUSD(profile.total_fees_paid_usd),
      icon: Receipt,
      color: 'text-gray-500',
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-2">
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label} padding="sm">
            <Icon className={`w-4 h-4 ${stat.color} mb-1.5`} />
            <p className="text-[10px] text-gray-500 dark:text-gray-400 font-sora uppercase tracking-wide">
              {stat.label}
            </p>
            <p className="text-sm font-mono font-bold text-gray-900 dark:text-white mt-0.5 truncate">
              {stat.value}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
