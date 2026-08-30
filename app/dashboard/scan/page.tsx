'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { X, CheckCircle, AlertTriangle, Home, Keyboard } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { parseQRCode, formatIBAN } from '@/lib/utils/qr-parser';
import { formatPKR } from '@/lib/utils/currency';
import { useProfile } from '@/lib/hooks/useProfile';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/lib/supabase/client';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Spinner from '@/components/ui/Spinner';
import Input from '@/components/ui/Input';
import type { ParsedQRCode } from '@/types';

type ScanStep = 'scanning' | 'confirm' | 'processing' | 'success' | 'manual';

export default function ScanPage() {
  const [step, setStep] = useState<ScanStep>('scanning');
  const [parsedQR, setParsedQR] = useState<ParsedQRCode | null>(null);
  const [amount, setAmount] = useState('');
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ newBalance: number; txnId: string } | null>(null);
  const [cameraError, setCameraError] = useState(false);
  const [manualIban, setManualIban] = useState('');

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const { profile } = useProfile();
  const { addToast } = useToast();
  const router = useRouter();
  const supabase = createClient();

  const stopScanner = useCallback(async () => {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState();
        if (state === 2) { // SCANNING
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {
      // Ignore stop errors
    }
  }, []);

  const handleScanSuccess = useCallback(async (decodedText: string) => {
    await stopScanner();
    const parsed = parseQRCode(decodedText);
    setParsedQR(parsed);
    if (parsed.amount) {
      setAmount(parsed.amount.toString());
    }
    setStep('confirm');
  }, [stopScanner]);

  useEffect(() => {
    if (step !== 'scanning') return;

    let mounted = true;

    const startScanner = async () => {
      try {
        const qr = new Html5Qrcode('qr-reader');
        scannerRef.current = qr;

        await qr.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1,
          },
          (decodedText) => {
            if (mounted) handleScanSuccess(decodedText);
          },
          () => {} // ignore scan failures
        );
      } catch {
        if (mounted) setCameraError(true);
      }
    };

    const timeout = setTimeout(startScanner, 300);

    return () => {
      mounted = false;
      clearTimeout(timeout);
      stopScanner();
    };
  }, [step, handleScanSuccess, stopScanner]);

  const handlePayment = async () => {
    if (!parsedQR || !amount || !profile) return;

    const pkrAmount = parseFloat(amount);
    if (isNaN(pkrAmount) || pkrAmount <= 0) {
      addToast({ type: 'error', title: 'Invalid amount' });
      return;
    }

    if (pkrAmount > profile.pkr_balance) {
      addToast({
        type: 'error',
        title: 'Insufficient balance',
        message: `You need ${formatPKR(pkrAmount - profile.pkr_balance)} more.`,
      });
      return;
    }

    setStep('processing');
    setProcessing(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        addToast({ type: 'error', title: 'Session expired' });
        router.push('/auth');
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/process-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          pkr_amount: pkrAmount,
          merchant_name: parsedQR.merchantName,
          merchant_iban: parsedQR.merchantIban,
          raast_id: parsedQR.raastId,
          merchant_phone: parsedQR.phoneNumber,
          qr_network: parsedQR.network,
          qr_raw_data: parsedQR.rawData,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Payment failed');
      }

      setResult({ newBalance: data.new_balance, txnId: data.transaction_id });
      setStep('success');
    } catch (err) {
      setStep('confirm');
      addToast({
        type: 'error',
        title: 'Payment failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleManualEntry = () => {
    if (!manualIban.trim()) return;
    const parsed: ParsedQRCode = {
      network: manualIban.toUpperCase().startsWith('PK') ? 'raast' : 'unknown',
      merchantName: 'Manual Entry',
      merchantIban: manualIban.toUpperCase().startsWith('PK') ? manualIban.toUpperCase() : null,
      raastId: manualIban.toUpperCase().startsWith('PK') ? manualIban.toUpperCase() : null,
      phoneNumber: /^03\d{9}$/.test(manualIban) ? manualIban : null,
      amount: null,
      currency: 'PKR',
      rawData: manualIban,
    };
    setParsedQR(parsed);
    setStep('confirm');
  };

  // Processing overlay
  if (step === 'processing') {
    return (
      <div className="fixed inset-0 z-50 bg-brand-teal flex flex-col items-center justify-center px-6">
        <Spinner size="lg" color="white" />
        <p className="text-white text-lg font-sora font-semibold mt-6">Processing payment…</p>
        <p className="text-white/70 text-sm font-sora mt-2">{parsedQR?.merchantName}</p>
      </div>
    );
  }

  // Success screen
  if (step === 'success' && result && parsedQR) {
    return (
      <div className="fixed inset-0 z-50 bg-white dark:bg-gray-950 flex flex-col items-center justify-center px-6 animate-fade-in">
        <div className="w-20 h-20 bg-brand-teal-light dark:bg-brand-teal/10 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-10 h-10 text-brand-teal dark:text-brand-teal-mid" />
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 font-sora">Paid to</p>
        <p className="text-xl font-sora font-bold text-gray-900 dark:text-white mt-1">{parsedQR.merchantName}</p>
        <p className="text-3xl font-mono font-bold text-brand-teal dark:text-brand-teal-mid mt-4">
          {formatPKR(parseFloat(amount))}
        </p>
        <p className="text-xs text-gray-400 dark:text-gray-500 font-mono mt-3">
          New balance: {formatPKR(result.newBalance)}
        </p>

        <div className="flex gap-3 mt-8 w-full max-w-xs">
          <Button variant="primary" fullWidth onClick={() => { setStep('scanning'); setParsedQR(null); setAmount(''); setResult(null); }}>
            Scan Again
          </Button>
          <Link href="/dashboard" className="flex-1">
            <Button variant="outline" fullWidth>
              <Home className="w-4 h-4" />
              Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Manual IBAN entry (camera error fallback)
  if (step === 'manual' || cameraError) {
    return (
      <div className="px-4 py-4 animate-fade-in">
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.back()} className="p-1.5 rounded-btn hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          </button>
          <h1 className="text-lg font-sora font-bold text-gray-900 dark:text-white">Manual Entry</h1>
        </div>

        {cameraError && (
          <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-btn mb-4">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
            <p className="text-xs text-amber-700 dark:text-amber-400 font-sora">
              Camera access denied. Enter the merchant IBAN or phone number manually.
            </p>
          </div>
        )}

        <Input
          label="IBAN or Phone Number"
          placeholder="PK36MEZN... or 03001234567"
          value={manualIban}
          onChange={(e) => setManualIban(e.target.value)}
          hint="Enter the merchant's IBAN (starts with PK) or mobile number"
        />

        <Button onClick={handleManualEntry} fullWidth size="lg" className="mt-4" disabled={!manualIban.trim()}>
          Continue
        </Button>

        {!cameraError && (
          <button
            onClick={() => { setStep('scanning'); setCameraError(false); }}
            className="w-full mt-3 text-sm text-brand-teal dark:text-brand-teal-mid font-sora text-center hover:underline"
          >
            ← Back to scanner
          </button>
        )}
      </div>
    );
  }

  // Payment confirmation
  if (step === 'confirm' && parsedQR) {
    const pkrAmount = parseFloat(amount) || 0;
    const insufficientFunds = profile ? pkrAmount > profile.pkr_balance : false;

    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-end">
        <div className="w-full bg-white dark:bg-gray-900 rounded-t-[24px] p-6 animate-slide-up max-w-mobile mx-auto">
          <div className="w-10 h-1 bg-gray-300 dark:bg-gray-700 rounded-full mx-auto mb-6" />

          <p className="text-2xl font-sora font-bold text-gray-900 dark:text-white">
            {parsedQR.merchantName}
          </p>

          <div className="flex items-center gap-2 mt-2">
            <Badge variant={parsedQR.network === 'raast' ? 'teal' : parsedQR.network === 'jazzcash' ? 'amber' : parsedQR.network === 'easypaisa' ? 'success' : 'gray'}>
              {parsedQR.network === 'raast' ? 'Raast' : parsedQR.network === 'jazzcash' ? 'JazzCash' : parsedQR.network === 'easypaisa' ? 'EasyPaisa' : 'Unknown'}
            </Badge>
          </div>

          {parsedQR.merchantIban && (
            <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-2">
              {formatIBAN(parsedQR.merchantIban)}
            </p>
          )}
          {parsedQR.phoneNumber && (
            <p className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-1">
              📱 {parsedQR.phoneNumber}
            </p>
          )}

          {/* Amount */}
          <div className="mt-6">
            <label className="block text-sm text-gray-500 dark:text-gray-400 font-sora mb-2">
              Amount (PKR)
            </label>
            <div className="flex items-center bg-gray-50 dark:bg-gray-800 rounded-btn p-3">
              <span className="text-2xl font-mono font-bold text-gray-300 dark:text-gray-600 mr-2">₨</span>
              <input
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="flex-1 text-2xl font-mono font-bold text-gray-900 dark:text-white bg-transparent border-none outline-none"
              />
            </div>
          </div>

          {/* Balance info */}
          {profile && (
            <p className={`text-xs font-sora mt-2 ${insufficientFunds ? 'text-danger' : 'text-gray-400 dark:text-gray-500'}`}>
              {insufficientFunds
                ? `Insufficient funds. Top up ${formatPKR(pkrAmount - profile.pkr_balance)} more.`
                : `Balance: ${formatPKR(profile.pkr_balance)}`
              }
            </p>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            <Button
              variant="ghost"
              onClick={() => { setStep('scanning'); setParsedQR(null); setAmount(''); }}
              className="flex-shrink-0"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePayment}
              disabled={!pkrAmount || pkrAmount <= 0 || insufficientFunds || processing}
              loading={processing}
              fullWidth
              size="lg"
            >
              Confirm Payment — {pkrAmount > 0 ? formatPKR(pkrAmount) : '₨0'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Scanner view
  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div className="relative h-full flex flex-col">
        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-4 bg-gradient-to-b from-black/60 to-transparent">
          <button onClick={() => router.back()} className="p-2 rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors">
            <X className="w-5 h-5" />
          </button>
          <button
            onClick={() => setStep('manual')}
            className="p-2 rounded-full bg-black/30 text-white hover:bg-black/50 transition-colors"
          >
            <Keyboard className="w-5 h-5" />
          </button>
        </div>

        {/* QR Reader */}
        <div className="flex-1 flex items-center justify-center">
          <div id="qr-reader" className="w-full max-w-sm" />
        </div>

        {/* Instruction */}
        <div className="absolute bottom-0 left-0 right-0 z-10 pb-12 pt-6 bg-gradient-to-t from-black/80 to-transparent text-center">
          <p className="text-white text-sm font-sora">
            Point at any <span className="font-semibold">Raast · JazzCash · EasyPaisa</span> QR code
          </p>
        </div>
      </div>
    </div>
  );
}

