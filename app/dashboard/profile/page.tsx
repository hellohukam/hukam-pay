'use client';

import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ArrowLeft, LogOut, Shield, Moon, Sun, ExternalLink } from 'lucide-react';
import { useProfile } from '@/lib/hooks/useProfile';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/ui/Toast';
import Badge from '@/components/ui/Badge';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Spinner from '@/components/ui/Spinner';
import { formatPKR, formatUSD, formatTimestamp } from '@/lib/utils/currency';
import { useState, useEffect } from 'react';

export default function ProfilePage() {
  const { profile, loading } = useProfile();
  const { addToast } = useToast();
  const router = useRouter();
  const supabase = createClient();
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setDarkMode(isDark);
  }, []);

  const toggleDarkMode = () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    addToast({ type: 'info', title: 'Signed out' });
    router.push('/auth');
  };

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  const kycVariant = {
    verified: 'success' as const,
    submitted: 'amber' as const,
    unverified: 'gray' as const,
    rejected: 'danger' as const,
  };

  return (
    <div className="px-4 py-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="p-1.5 rounded-btn hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        <h1 className="text-lg font-sora font-bold text-gray-900 dark:text-white">Profile</h1>
      </div>

      {/* Avatar & Name */}
      <div className="text-center mb-6">
        {profile.avatar_url ? (
          <Image
            src={profile.avatar_url}
            alt={profile.full_name || 'Avatar'}
            width={80}
            height={80}
            className="rounded-full border-4 border-brand-teal-light dark:border-brand-teal/30 mx-auto"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-brand-teal-light dark:bg-brand-teal/20 flex items-center justify-center mx-auto">
            <span className="text-2xl font-bold text-brand-teal dark:text-brand-teal-mid font-sora">
              {profile.full_name?.charAt(0) || '?'}
            </span>
          </div>
        )}
        <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white mt-3">
          {profile.full_name || 'Anonymous'}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 font-sora">{profile.email}</p>
        <Badge variant={kycVariant[profile.kyc_status]} className="mt-2">
          <Shield className="w-3 h-3" />
          KYC: {profile.kyc_status}
        </Badge>
      </div>

      {/* Account Details */}
      <Card className="mb-4">
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Nationality</span>
            <span className="text-sm text-gray-900 dark:text-white font-sora">{profile.nationality || 'Not set'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Passport</span>
            <span className="text-sm font-mono text-gray-900 dark:text-white">{profile.passport_number || '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Member since</span>
            <span className="text-sm text-gray-900 dark:text-white font-sora">
              {formatTimestamp(profile.created_at)}
            </span>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <Card className="mb-4">
        <h3 className="text-sm font-sora font-semibold text-gray-900 dark:text-white mb-3">Account Stats</h3>
        <div className="space-y-2.5">
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Balance</span>
            <span className="text-sm font-mono font-bold text-brand-teal dark:text-brand-teal-mid">{formatPKR(profile.pkr_balance)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Total topped up</span>
            <span className="text-sm font-mono text-gray-900 dark:text-white">{formatUSD(profile.total_topups_usd)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Total spent</span>
            <span className="text-sm font-mono text-gray-900 dark:text-white">{formatPKR(profile.total_spent_pkr)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500 dark:text-gray-400 font-sora">Fees paid</span>
            <span className="text-sm font-mono text-brand-amber">{formatUSD(profile.total_fees_paid_usd)}</span>
          </div>
        </div>
      </Card>

      {/* Settings */}
      <Card className="mb-4">
        <h3 className="text-sm font-sora font-semibold text-gray-900 dark:text-white mb-3">Settings</h3>

        <button
          onClick={toggleDarkMode}
          className="w-full flex items-center justify-between py-2"
        >
          <div className="flex items-center gap-3">
            {darkMode ? <Moon className="w-4 h-4 text-gray-400" /> : <Sun className="w-4 h-4 text-gray-400" />}
            <span className="text-sm text-gray-700 dark:text-gray-300 font-sora">Dark Mode</span>
          </div>
          <div className={`w-10 h-6 rounded-full transition-colors ${darkMode ? 'bg-brand-teal' : 'bg-gray-300'} flex items-center px-0.5`}>
            <div className={`w-5 h-5 bg-white rounded-full transition-transform ${darkMode ? 'translate-x-4' : ''}`} />
          </div>
        </button>

        {profile.role === 'admin' && (
          <button
            onClick={() => router.push('/admin')}
            className="w-full flex items-center justify-between py-2 mt-2"
          >
            <div className="flex items-center gap-3">
              <ExternalLink className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-700 dark:text-gray-300 font-sora">Admin Panel</span>
            </div>
            <span className="text-xs text-brand-teal font-sora">→</span>
          </button>
        )}
      </Card>

      {/* Sign Out */}
      <Button variant="danger" fullWidth onClick={handleSignOut} className="mt-2">
        <LogOut className="w-4 h-4" />
        Sign Out
      </Button>

      <p className="text-center text-xs text-gray-400 dark:text-gray-500 font-sora mt-4">
        Hukam Pay v1.0.0
      </p>
    </div>
  );
}
