'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw, CheckCircle, QrCode, Home } from 'lucide-react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import { useProfile } from '@/lib/hooks/useProfile';
import { useExchangeRate } from '@/lib/hooks/useExchangeRate';
import { useToast } from '@/components/ui/Toast';
import { calculateTopUpFee, validateTopUpAmount, formatPKR, formatUSD } from '@/lib/utils/fee-calculator';
import { formatExchangeRate, formatRelativeTime } from '@/lib/utils/currency';
import { createClient } from '@/lib/supabase/client';
import Spinner from '@/components/ui/Spinner';
import type { PaymentMethod } from '@/types';

type TopUpStep = 'amount' | 'processing' | 'success';

export default function TopUpPage() {
  const [step, setStep] = useState<TopUpStep>('amount');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('apple_pay');
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ pkrCredited: number; newBalance: number } | null>(null);

  const { profile } = useProfile();
  const { rate, isStale, refetch: refetchRate } = useExchangeRate();
  const { addToast } = useToast();
  const router = useRouter();
  const supabase = createClient();

  const numericAmount = parseFloat(amount) || 0;
  const exchangeRate = rate?.usd_to_pkr || 278.5;
  const feeCalc = numericAmount > 0 ? calculateTopUpFee(numericAmount, exchangeRate) : null;
  const validationError = numericAmount > 0 ? validateTopUpAmount(numericAmount) : null;

  const handleTopUp = async () => {
    if (validationError || !feeCalc) return;

    setStep('processing');
    setProcessing(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast({ type: 'error', title: 'Session expired', message: 'Please sign in again.' });
        router.push('/auth');
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-topup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          amount_usd: numericAmount,
          payment_method: paymentMethod,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Top-up failed');
      }

      setResult({
        pkrCredited: data.pkr_credited,
        newBalance: data.new_balance,
      });
      setStep('success');
      addToast({ type: 'success', title: 'Top-up successful!', message: `${formatPKR(data.pkr_credited)} added to your wallet.` });
    } catch (err) {
      setStep('amount');
      addToast({
        type: 'error',
        title: 'Top-up failed',
        message: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  // Processing screen
  if (step === 'processing') {
    return (
      <div className="fixed inset-0 z-50 bg-brand-teal flex flex-col items-center justify-center px-6">
        <Spinner size="lg" color="white" />
        <p className="text-white text-lg font-sora font-semibold mt-6">Processing your payment…</p>
        <p className="text-white/70 text-sm font-sora mt-2 text-center">
          Your PKR wallet will be credited instantly.
        </p>
      </div>
    );
  }

  // Success screen
  if (step === 'success' && result) {
    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-gray-950 flex flex-col items-center justify-center px-6 animate-fade-in">
        <div className="w-20 h-20 bg-brand-teal-light dark:bg-brand-teal/10 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-10 h-10 text-brand-teal dark:text-brand-teal-mid" />
        </div>
        <p className="text-3xl font-mono font-bold text-gray-900 dark:text-white">
          {formatPKR(result.pkrCredited)}
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-2">
          added to your wallet!
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 font-mono mt-4">
          New balance: {formatPKR(result.newBalance)}
        </p>

        <div className="flex gap-3 mt-8 w-full max-w-xs">
          <Link href="/dashboard/scan" className="flex-1">
            <Button variant="primary" fullWidth size="md">
              <QrCode className="w-4 h-4" />
              Pay with QR
            </Button>
          </Link>
          <Link href="/dashboard" className="flex-1">
            <Button variant="outline" fullWidth size="md">
              <Home className="w-4 h-4" />
              Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Amount entry screen
  return (
    <div className="px-4 py-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="p-1.5 rounded-btn hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        <h1 className="text-lg font-sora font-bold text-gray-900 dark:text-white">Add Money</h1>
      </div>

      {/* Amount Input */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card p-6 mb-4">
        <label className="block text-sm text-gray-500 dark:text-gray-400 font-sora mb-2">
          Enter amount in USD
        </label>
        <div className="flex items-center">
          <span className="text-3xl font-mono font-bold text-gray-300 dark:text-gray-600 mr-2">$</span>
          <input
            type="number"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="flex-1 text-3xl font-mono font-bold text-gray-900 dark:text-white bg-transparent border-none outline-none placeholder:text-gray-200 dark:placeholder:text-gray-700"
            min="5"
            max="10000"
            step="0.01"
          />
        </div>
        {validationError && (
          <p className="text-xs text-danger font-sora mt-2">{validationError}</p>
        )}
      </div>

      {/* Fee Breakdown */}
      {feeCalc && !validationError && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card p-4 mb-4 space-y-2.5 animate-fade-in">
          <div className="flex justify-between text-sm font-sora">
            <span className="text-gray-500 dark:text-gray-400">Amount entered</span>
            <span className="font-mono font-medium text-gray-900 dark:text-white">{formatUSD(feeCalc.amountPaid)}</span>
          </div>
          <div className="flex justify-between text-sm font-sora">
            <span className="text-brand-amber">Platform fee (10%)</span>
            <span className="font-mono font-medium text-brand-amber">-{formatUSD(feeCalc.platformFee)}</span>
          </div>
          <div className="border-t border-gray-200 dark:border-gray-800 pt-2.5">
            <div className="flex justify-between text-sm font-sora">
              <span className="text-gray-500 dark:text-gray-400">Net converted</span>
              <span className="font-mono font-medium text-gray-900 dark:text-white">{formatUSD(feeCalc.netAmount)}</span>
            </div>
          </div>
          <div className="flex justify-between text-sm font-sora">
            <span className="text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              Live rate (USD)
              <button onClick={refetchRate} className="p-0.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <RefreshCw className="w-3 h-3" />
              </button>
            </span>
            <span className="font-mono text-xs text-gray-500 dark:text-gray-400">₨{formatExchangeRate(feeCalc.exchangeRate)}</span>
          </div>
          <div className="border-t border-gray-200 dark:border-gray-800 pt-2.5">
            <div className="flex justify-between">
              <span className="text-sm font-sora font-semibold text-brand-teal dark:text-brand-teal-mid">PKR credited</span>
              <span className="text-lg font-mono font-bold text-brand-teal dark:text-brand-teal-mid">{formatPKR(feeCalc.pkrCredited)}</span>
            </div>
          </div>
          {isStale && (
            <p className="text-[10px] text-amber-600 dark:text-amber-400 font-sora">
              ⚠ Using cached rate{rate?.fetched_at ? ` from ${formatRelativeTime(rate.fetched_at)}` : ''}
            </p>
          )}
        </div>
      )}

      {/* Payment Method */}
      <div className="mb-6">
        <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mb-3">Payment method</p>
        <div className="flex gap-2">
          {([
            { id: 'apple_pay' as const, label: 'Apple Pay', icon: '' },
            { id: 'google_pay' as const, label: 'Google Pay', icon: 'G' },
            { id: 'card' as const, label: 'Card', icon: '💳' },
          ]).map((method) => (
            <button
              key={method.id}
              onClick={() => setPaymentMethod(method.id)}
              className={`flex-1 py-2.5 px-3 rounded-pill text-xs font-sora font-medium border transition-all duration-150 ${
                paymentMethod === method.id
                  ? 'bg-brand-teal text-white border-brand-teal'
                  : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-brand-teal'
              }`}
            >
              {method.id === 'apple_pay' ? (
                <span className="flex items-center justify-center gap-1">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                  </svg>
                  Pay
                </span>
              ) : method.id === 'google_pay' ? (
                <span className="flex items-center justify-center gap-1">
                  <span className="font-bold text-sm" style={{ fontFamily: 'sans-serif' }}>G</span>
                  Pay
                </span>
              ) : (
                <span>💳 Card</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Continue Button */}
      <Button
        onClick={handleTopUp}
        disabled={!feeCalc || !!validationError || processing}
        loading={processing}
        fullWidth
        size="lg"
      >
        Continue — {feeCalc ? formatPKR(feeCalc.pkrCredited) : '₨0'}
      </Button>

      {profile && (
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 font-sora mt-3">
          Current balance: {formatPKR(profile.pkr_balance)}
        </p>
      )}
    </div>
  );
}
