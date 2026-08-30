'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/Toast';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Spinner from '@/components/ui/Spinner';
import { formatUSD, formatPKR, formatTimestamp } from '@/lib/utils/currency';
import { Search, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Profile, Transaction, KYCStatus } from '@/types';

type FilterStatus = 'all' | KYCStatus | 'suspended';
const PAGE_SIZE = 20;

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [userTransactions, setUserTransactions] = useState<Transaction[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<Profile | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { addToast } = useToast();
  const supabase = createClient();

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('profiles')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (filter === 'suspended') {
        query = query.eq('is_suspended', true);
      } else if (filter !== 'all') {
        query = query.eq('kyc_status', filter);
      }

      if (search.trim()) {
        query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);
      }

      const { data, count, error } = await query;
      if (error) throw error;

      setUsers((data || []) as Profile[]);
      setTotalCount(count || 0);
    } catch {
      addToast({ type: 'error', title: 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  }, [supabase, filter, search, page, addToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleViewUser = async (user: Profile) => {
    setSelectedUser(user);
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);
    setUserTransactions((data || []) as Transaction[]);
  };

  const handleSuspend = async (userId: string, suspend: boolean) => {
    setActionLoading(userId);
    try {
      const fn = suspend ? 'suspend_user' : 'unsuspend_user';
      const { error } = await supabase.rpc(fn, { target_user_id: userId });
      if (error) throw error;
      addToast({ type: 'success', title: suspend ? 'User Suspended' : 'User Unsuspended' });
      fetchUsers();
      if (selectedUser?.id === userId) setSelectedUser(null);
    } catch {
      addToast({ type: 'error', title: 'Action failed' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleApproveKYC = async (userId: string) => {
    setActionLoading(userId);
    try {
      const { error } = await supabase.rpc('approve_kyc', { target_user_id: userId });
      if (error) throw error;
      addToast({ type: 'success', title: 'KYC Approved' });
      fetchUsers();
    } catch {
      addToast({ type: 'error', title: 'Failed' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectKYC = async () => {
    if (!rejectModal || !rejectReason.trim()) return;
    setActionLoading(rejectModal.id);
    try {
      const { error } = await supabase.rpc('reject_kyc', { target_user_id: rejectModal.id, reason: rejectReason });
      if (error) throw error;
      addToast({ type: 'success', title: 'KYC Rejected' });
      setRejectModal(null);
      setRejectReason('');
      fetchUsers();
    } catch {
      addToast({ type: 'error', title: 'Failed' });
    } finally {
      setActionLoading(null);
    }
  };

  const kycBadge = (status: KYCStatus) => {
    const map = { verified: 'success', submitted: 'amber', unverified: 'gray', rejected: 'danger' } as const;
    return <Badge variant={map[status]}>{status}</Badge>;
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const filters: { key: FilterStatus; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'verified', label: 'Verified' },
    { key: 'submitted', label: 'Pending' },
    { key: 'unverified', label: 'Unverified' },
    { key: 'rejected', label: 'Rejected' },
    { key: 'suspended', label: 'Suspended' },
  ];

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-sora font-bold mb-6">Users & KYC</h1>

      {/* Search & Filters */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            className="w-full pl-9 pr-3 py-2 text-sm font-sora rounded-btn border border-gray-700 bg-gray-800 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
        </div>
        <div className="flex gap-1.5">
          {filters.map(f => (
            <button
              key={f.key}
              onClick={() => { setFilter(f.key); setPage(0); }}
              className={`px-3 py-1.5 rounded-pill text-xs font-sora font-medium border transition-all ${
                filter === f.key
                  ? 'bg-brand-teal text-white border-brand-teal'
                  : 'text-gray-400 border-gray-700 hover:border-gray-500'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex justify-center py-12"><Spinner size="lg" color="teal" /></div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 text-left">
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">User</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">KYC</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Balance</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Total In</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Fees</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase">Joined</th>
                <th className="px-4 py-3 text-xs font-sora font-semibold text-gray-400 uppercase text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-brand-teal/20 flex items-center justify-center shrink-0">
                        <span className="text-xs font-bold text-brand-teal-mid font-sora">
                          {user.full_name?.charAt(0) || '?'}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-sora text-white">{user.full_name || 'No name'}</p>
                        <p className="text-xs text-gray-500 font-sora">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => user.kyc_status === 'submitted' ? null : null}>
                      {kycBadge(user.kyc_status)}
                    </button>
                    {user.is_suspended && <Badge variant="danger" className="ml-1">Suspended</Badge>}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono text-white">{formatPKR(user.pkr_balance)}</td>
                  <td className="px-4 py-3 text-sm font-mono text-gray-300">{formatUSD(user.total_topups_usd)}</td>
                  <td className="px-4 py-3 text-sm font-mono text-brand-amber">{formatUSD(user.total_fees_paid_usd)}</td>
                  <td className="px-4 py-3 text-xs text-gray-400 font-sora">{formatTimestamp(user.created_at)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button variant="ghost" size="sm" onClick={() => handleViewUser(user)}>View</Button>
                      {user.kyc_status === 'submitted' && (
                        <>
                          <Button variant="primary" size="sm" loading={actionLoading === user.id} onClick={() => handleApproveKYC(user.id)}>
                            Approve
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => setRejectModal(user)}>Reject</Button>
                        </>
                      )}
                      <Button
                        variant={user.is_suspended ? 'outline' : 'danger'}
                        size="sm"
                        loading={actionLoading === user.id}
                        onClick={() => handleSuspend(user.id, !user.is_suspended)}
                      >
                        {user.is_suspended ? 'Unsuspend' : 'Suspend'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800">
              <p className="text-xs text-gray-500 font-sora">
                Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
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

      {/* User Detail Drawer */}
      <Modal isOpen={!!selectedUser} onClose={() => setSelectedUser(null)} title={selectedUser?.full_name || 'User Details'} size="lg">
        {selectedUser && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-gray-500 font-sora">Email:</span> <span className="text-white font-sora ml-1">{selectedUser.email}</span></div>
              <div><span className="text-gray-500 font-sora">KYC:</span> <span className="ml-1">{kycBadge(selectedUser.kyc_status)}</span></div>
              <div><span className="text-gray-500 font-sora">Nationality:</span> <span className="text-white font-sora ml-1">{selectedUser.nationality || '—'}</span></div>
              <div><span className="text-gray-500 font-sora">Passport:</span> <span className="text-white font-mono ml-1">{selectedUser.passport_number || '—'}</span></div>
              <div><span className="text-gray-500 font-sora">Balance:</span> <span className="text-white font-mono ml-1">{formatPKR(selectedUser.pkr_balance)}</span></div>
              <div><span className="text-gray-500 font-sora">Total In:</span> <span className="text-white font-mono ml-1">{formatUSD(selectedUser.total_topups_usd)}</span></div>
            </div>

            <h4 className="text-sm font-sora font-semibold text-white pt-2">Recent Transactions</h4>
            {userTransactions.length === 0 ? (
              <p className="text-xs text-gray-500 font-sora">No transactions</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {userTransactions.map(txn => (
                  <div key={txn.id} className="flex justify-between text-xs p-2 bg-gray-800 rounded-btn">
                    <div>
                      <span className="text-white font-sora capitalize">{txn.type}</span>
                      <span className="text-gray-500 ml-2">{txn.merchant_name || ''}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-white">{formatPKR(txn.pkr_amount)}</span>
                      <Badge variant={txn.status === 'success' ? 'success' : txn.status === 'failed' ? 'danger' : 'amber'} className="ml-2">
                        {txn.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject KYC" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-gray-400 font-sora">
            Rejecting KYC for <span className="text-white font-medium">{rejectModal?.full_name || rejectModal?.email}</span>
          </p>
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter rejection reason..."
            rows={3}
            className="w-full rounded-btn border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-white font-sora placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setRejectModal(null)} className="flex-1">Cancel</Button>
            <Button variant="danger" onClick={handleRejectKYC} disabled={!rejectReason.trim()} loading={!!actionLoading} className="flex-1">Reject</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
