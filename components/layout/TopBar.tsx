'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Bell } from 'lucide-react';
import type { Profile } from '@/types';

interface TopBarProps {
  profile: Profile | null;
}

export default function TopBar({ profile }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-mobile mx-auto flex items-center justify-between px-4 py-3">
        <Link href="/dashboard" className="flex items-center gap-1.5">
          <span className="text-lg font-mono font-bold text-brand-teal dark:text-brand-teal-mid">Hukam</span>
          <span className="text-lg font-mono font-bold text-gray-900 dark:text-white">Pay</span>
        </Link>

        <div className="flex items-center gap-3">
          <button className="relative p-2 rounded-btn text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-300 dark:hover:bg-gray-800 transition-all duration-150">
            <Bell className="w-5 h-5" />
          </button>

          <Link
            href="/dashboard/profile"
            className="flex items-center gap-2"
          >
            {profile?.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.full_name || 'Avatar'}
                width={32}
                height={32}
                className="rounded-full border-2 border-brand-teal-light dark:border-brand-teal/30"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-brand-teal-light dark:bg-brand-teal/20 flex items-center justify-center">
                <span className="text-sm font-semibold text-brand-teal dark:text-brand-teal-mid font-sora">
                  {profile?.full_name?.charAt(0) || '?'}
                </span>
              </div>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
