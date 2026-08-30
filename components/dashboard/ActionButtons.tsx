'use client';

import Link from 'next/link';
import { QrCode, Plus, Lock } from 'lucide-react';
import type { KYCStatus } from '@/types';

interface ActionButtonsProps {
  kycStatus: KYCStatus;
}

export default function ActionButtons({ kycStatus }: ActionButtonsProps) {
  const isVerified = kycStatus === 'verified';

  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Scan to Pay */}
      <Link
        href={isVerified ? '/dashboard/scan' : '/dashboard/kyc'}
        className="relative group"
      >
        <div className="bg-brand-teal text-white rounded-card p-4 hover:bg-brand-teal-dark transition-all duration-150 active:scale-[0.98]">
          {!isVerified && (
            <div className="absolute inset-0 bg-black/40 rounded-card flex items-center justify-center backdrop-blur-sm z-10">
              <div className="text-center">
                <Lock className="w-5 h-5 mx-auto mb-1" />
                <p className="text-xs font-sora">Complete KYC</p>
              </div>
            </div>
          )}
          <QrCode className="w-6 h-6 mb-2" />
          <p className="text-sm font-sora font-semibold">Scan to Pay</p>
          <p className="text-xs font-sora text-white/70 mt-0.5">
            JazzCash · EasyPaisa · Raast
          </p>
        </div>
      </Link>

      {/* Top Up */}
      <Link
        href={isVerified ? '/dashboard/topup' : '/dashboard/kyc'}
        className="relative group"
      >
        <div className="bg-brand-amber text-white rounded-card p-4 hover:bg-amber-700 transition-all duration-150 active:scale-[0.98]">
          {!isVerified && (
            <div className="absolute inset-0 bg-black/40 rounded-card flex items-center justify-center backdrop-blur-sm z-10">
              <div className="text-center">
                <Lock className="w-5 h-5 mx-auto mb-1" />
                <p className="text-xs font-sora">Complete KYC</p>
              </div>
            </div>
          )}
          <Plus className="w-6 h-6 mb-2" />
          <p className="text-sm font-sora font-semibold">Top Up</p>
          <p className="text-xs font-sora text-white/70 mt-0.5">
            Apple Pay · Google Pay · Card
          </p>
        </div>
      </Link>
    </div>
  );
}
