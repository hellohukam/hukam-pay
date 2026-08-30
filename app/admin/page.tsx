'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';
import { useToast } from '@/components/ui/Toast';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { formatUSD, formatPKR, formatTimestamp, formatExchangeRate } from '@/lib/utils/currency';
import { Users, Clock, DollarSign, Receipt, Activity, TrendingUp, Globe } from 'lucide-react';
import type { Profile } from '@/types';

interface AdminMetrics {
  totalUsers: number;
  kycPending: number;
  totalVolumeUsd: number;
  feesCollected: number;
  transactionsToday: number;
  averageTopUp: number;
}

export default function AdminOverview() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [kycQueue, setKycQueue] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejectModalUser, setRejectModalUser] = useState<Profile | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const { rate } = useExchangeRate();
  const { addToast } = useToast();
  const supabase = createClient();

  const fetchData = useCallback(async () => {
    try {
      // Total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // KYC pending count
      const { count: kycPending } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('kyc_status', 'submitted');

      // Total volume & fees
      const { data: volumeData } = await supabase
        .from('profiles')
        .select('total_topups_usd, total_fees_paid_usd');

      let totalVolumeUsd = 0;
      let feesCollected = 0;
      (volumeData || []).forEach((p) => {
        totalVolumeUsd += parseFloat(String(p.total_topups_usd || 0));
        feesCollected += parseFloat(String(p.total_fees_paid_usd || 0));
      });

      // Transactions today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { count: transactionsToday } = await supabase
        .from('transactions')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', today.toISOString());

      // Average top-up
      const { data: topups } = await supabase
        .from('transactions')
        .select('intl_amount_usd')
        .eq('type', 'topup')
        .eq('status', 'success');

      const topupAmounts = (topups || []).map(t => parseFloat(String(t.intl_amount_usd || 0)));
      const averageTopUp = topupAmounts.length > 0
        ? topupAmounts.reduce((a, b) => a + b, 0) / topupAmounts.length
        : 0;

      setMetrics({
        totalUsers: totalUsers || 0,
        kycPending: kycPending || 0,
        totalVolumeUsd,
        feesCollected,
        transactionsToday: transactionsToday || 0,
        averageTopUp,
      });

      // KYC queue
      const { data: kycUsers } = await supabase
        .from('profiles')
        .select('*')
        .eq('kyc_status', 'submitted')
        .order('kyc_submitted_at', { ascending: true });

      setKycQueue((kycUsers || []) as Profile[]);
    } catch (err) {
      console.error('Failed to fetch admin metrics:', err);
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApproveKYC = async (userId: string) => {
    setActionLoading(userId);
    try {
      const { error } = await supabase.rpc('approve_kyc', { target_user_id: userId });
      if (error) throw error;
      addToast({ type: 'success', title: 'KYC Approved' });
      fetchData();
    } catch {
      addToast({ type: 'error', title: 'Failed to approve KYC' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectKYC = async () => {
    if (!rejectModalUser || !rejectReason.trim()) return;
    setActionLoading(rejectModalUser.id);
    try {
      const { error } = await supabase.rpc('reject_kyc', {
        target_user_id: rejectModalUser.id,
        reason: rejectReason,
      });
      if (error) throw error;
      addToast({ type: 'success', title: 'KYC Rejected' });
      setRejectModalUser(null);
      setRejectReason('');
      fetchData();
    } catch {
      addToast({ type: 'error', title: 'Failed to reject KYC' });
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Spinner size="lg" color="teal" /></div>;
  }

  const metricCards = [
    { label: 'Total Users', value: metrics?.totalUsers.toString() || '0', icon: Users, color: 'text-brand-teal-mid' },
    { label: 'KYC Pending', value: metrics?.kycPending.toString() || '0', icon: Clock, color: 'text-brand-amber' },
    { label: 'Total Volume', value: formatUSD(metrics?.totalVolumeUsd || 0), icon: DollarSign, color: 'text-emerald-400' },
    { label: 'Fees Collected', value: formatUSD(metrics?.feesCollected || 0), icon: Receipt, color: 'text-purple-400' },
  ];

  const secondaryMetrics = [
    { label: 'Transactions Today', value: metrics?.transactionsToday.toString() || '0', icon: Activity },
    { label: 'Average Top-Up', value: formatUSD(metrics?.averageTopUp || 0), icon: TrendingUp },
    { label: 'Live Rate (USD→PKR)', value: rate ? `₨${formatExchangeRate(rate.usd_to_pkr)}` : 'Loading...', icon: Globe },
  ];

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-sora font-bold mb-6">Dashboard Overview</h1>

      {/* Primary metrics */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {metricCards.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="bg-gray-900 border border-gray-800 rounded-card p-5">
              <div className="flex items-center justify-between mb-3">
                <Icon className={`w-5 h-5 ${m.color}`} />
              </div>
              <p className="text-2xl font-mono font-bold text-white">{m.value}</p>
              <p className="text-xs text-gray-400 font-sora mt-1">{m.label}</p>
            </div>
          );
        })}
      </div>

      {/* Secondary metrics */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {secondaryMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="bg-gray-900 border border-gray-800 rounded-card p-4 flex items-center gap-3">
              <Icon className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-sm font-mono font-bold text-white">{m.value}</p>
                <p className="text-xs text-gray-500 font-sora">{m.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* KYC Queue */}
      <div>
        <h2 className="text-lg font-sora font-bold mb-4">KYC Review Queue</h2>

        {kycQueue.length === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-card p-8 text-center">
            <p className="text-sm text-gray-500 font-sora">No pending KYC reviews</p>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-card overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800 text-left">
                  <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Name / Email</th>
                  <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Submitted</th>
                  <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Nationality</th>
                  <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {kycQueue.map((user) => (
                  <tr key={user.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-sm font-sora text-white">{user.full_name || 'No name'}</p>
                      <p className="text-xs text-gray-500 font-sora">{user.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 font-sora">
                      {user.kyc_submitted_at ? formatTimestamp(user.kyc_submitted_at) : '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-300 font-sora">
                      {user.nationality || '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="primary"
                          size="sm"
                          loading={actionLoading === user.id}
                          onClick={() => handleApproveKYC(user.id)}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setRejectModalUser(user)}
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      <Modal isOpen={!!rejectModalUser} onClose={() => setRejectModalUser(null)} title="Reject KYC" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-400 font-sora">
            Rejecting KYC for <span className="text-white font-medium">{rejectModalUser?.full_name || rejectModalUser?.email}</span>
          </p>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter rejection reason..."
            rows={3}
            className="w-full rounded-btn border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white font-sora placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setRejectModalUser(null)} className="flex-1">Cancel</Button>
            <Button variant="danger" onClick={handleRejectKYC} disabled={!rejectReason.trim()} loading={!!actionLoading} className="flex-1">
              Reject
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
