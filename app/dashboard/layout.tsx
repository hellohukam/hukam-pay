'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import BottomNav from '@/components/layout/BottomNav';
import TopBar from '@/components/layout/TopBar';
import { useProfile } from '@/lib/hooks/useProfile';
import { WifiOff, Ban } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile, loading, error } = useProfile();
  const [isOnline, setIsOnline] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) router.push('/auth');
    };
    checkAuth();
  }, [supabase, router]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950">
        <div className="text-center animate-fade-in">
          <div className="flex items-center justify-center gap-1.5 mb-4">
            <span className="text-2xl font-mono font-bold text-brand-teal dark:text-brand-teal-mid">Hukam</span>
            <span className="text-2xl font-mono font-bold text-gray-900 dark:text-white">Pay</span>
          </div>
          <div className="w-8 h-8 border-3 border-brand-teal/20 border-t-brand-teal rounded-full animate-spin mx-auto" />
        </div>
      </div>
    );
  }

  // Profile failed to load — show retry screen instead of infinite spinner
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-950 px-6">
        <div className="text-center max-w-sm animate-fade-in">
          <div className="flex items-center justify-center gap-1.5 mb-4">
            <span className="text-2xl font-mono font-bold text-brand-teal dark:text-brand-teal-mid">Hukam</span>
            <span className="text-2xl font-mono font-bold text-gray-900 dark:text-white">Pay</span>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mb-2">
            Could not load your profile.
          </p>
          {error && (
            <p className="text-xs text-red-500 font-mono bg-red-50 dark:bg-red-950/20 p-3 rounded-btn mb-6 break-words">
              {error}
            </p>
          )}
          {!error && (
            <p className="text-xs text-gray-400 font-sora mb-6">
              This usually means the database tables or policies need to be set up.
            </p>
          )}
          <div className="flex flex-col gap-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full px-4 py-2.5 bg-brand-teal text-white rounded-btn text-sm font-sora font-medium hover:bg-brand-teal-dark transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                router.push('/auth');
              }}
              className="w-full px-4 py-2.5 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-btn text-sm font-sora font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Suspended user screen
  if (profile?.is_suspended) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6 bg-white dark:bg-gray-950">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4">
            <Ban className="w-8 h-8 text-danger" />
          </div>
          <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white">Account Suspended</h2>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 font-sora">
            Your account has been suspended. Please contact support for assistance.
          </p>
          <a href="mailto:support@hukampay.com" className="mt-4 inline-block text-sm font-sora text-brand-teal hover:underline">
            support@hukampay.com
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Offline banner */}
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-500 text-white text-center py-2 px-4 text-xs font-sora font-medium flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          You&apos;re offline. Payments paused.
        </div>
      )}

      <TopBar profile={profile} />

      <main className={`max-w-mobile mx-auto pb-24 ${!isOnline ? 'pt-8' : ''}`}>
        {children}
      </main>

      <BottomNav />
    </div>
  );
}
