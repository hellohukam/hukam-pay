'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Upload, Camera, Clock, AlertCircle, CheckCircle, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useProfile } from '@/lib/hooks/useProfile';
import { useToast } from '@/components/ui/Toast';
import { createClient } from '@/lib/supabase/client';
import { isValidPassportNumber, isValidDateOfBirth, isValidKYCFile, NATIONALITIES } from '@/lib/utils/validators';
import Spinner from '@/components/ui/Spinner';

type KYCStep = 1 | 2 | 3 | 4;

export default function KYCPage() {
  const [currentStep, setCurrentStep] = useState<KYCStep>(1);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [nationality, setNationality] = useState('');
  const [passportNumber, setPassportNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  // File state
  const [passportFront, setPassportFront] = useState<File | null>(null);
  const [passportBack, setPassportBack] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);

  // Preview URLs
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [backPreview, setBackPreview] = useState<string | null>(null);
  const [selfiePreview, setSelfiePreview] = useState<string | null>(null);

  const { profile, refetch } = useProfile();
  const { addToast } = useToast();
  const router = useRouter();
  const supabase = createClient();

  // If already submitted or verified, show status
  if (profile?.kyc_status === 'verified') {
    return (
      <div className="px-4 py-8 animate-fade-in">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto bg-brand-teal-light dark:bg-brand-teal/10 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="w-8 h-8 text-brand-teal dark:text-brand-teal-mid" />
          </div>
          <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white">Identity Verified</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-2">
            Your KYC verification is complete. You can now use all features.
          </p>
          <Button onClick={() => router.push('/dashboard')} className="mt-6">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (profile?.kyc_status === 'submitted') {
    return (
      <div className="px-4 py-8 animate-fade-in">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto bg-brand-amber-light dark:bg-brand-amber/10 rounded-full flex items-center justify-center mb-4">
            <Clock className="w-8 h-8 text-brand-amber" />
          </div>
          <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white">Under Review</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-2">
            Your documents are under review. We&apos;ll notify you within 24 hours.
          </p>
          <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-900 rounded-card border border-gray-200 dark:border-gray-800 text-left text-xs font-sora text-gray-500 dark:text-gray-400">
            <p>Submitted: {profile.kyc_submitted_at ? new Date(profile.kyc_submitted_at).toLocaleDateString() : 'Recently'}</p>
          </div>
          <Button variant="outline" onClick={() => router.push('/dashboard')} className="mt-6">
            Back to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  const handleFileSelect = (setter: (f: File | null) => void, previewSetter: (s: string | null) => void) => {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const validation = isValidKYCFile(file);
      if (!validation.valid) {
        addToast({ type: 'error', title: 'Invalid file', message: validation.error || '' });
        return;
      }

      setter(file);
      const url = URL.createObjectURL(file);
      previewSetter(url);
    };
  };

  const handleSubmit = async () => {
    if (!profile) return;

    setSubmitting(true);
    try {
      const uploads: { docType: string; file: File }[] = [];
      if (passportFront) uploads.push({ docType: 'passport_front', file: passportFront });
      if (passportBack) uploads.push({ docType: 'passport_back', file: passportBack });
      if (selfie) uploads.push({ docType: 'selfie', file: selfie });

      for (const upload of uploads) {
        const ext = upload.file.name.split('.').pop() || 'jpg';
        const path = `${profile.id}/${upload.docType}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('kyc-documents')
          .upload(path, upload.file, { upsert: true });

        if (uploadError) {
          throw new Error(`Failed to upload ${upload.docType}: ${uploadError.message}`);
        }

        await supabase.from('kyc_documents').insert({
          user_id: profile.id,
          doc_type: upload.docType,
          storage_path: path,
          file_size: upload.file.size,
          mime_type: upload.file.type,
        });
      }

      // Update profile
      await supabase
        .from('profiles')
        .update({
          kyc_status: 'submitted',
          kyc_submitted_at: new Date().toISOString(),
          nationality,
          passport_number: passportNumber,
          date_of_birth: dateOfBirth || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', profile.id);

      await refetch();
      setCurrentStep(4);
      addToast({ type: 'success', title: 'KYC submitted!', message: 'We\'ll review your documents shortly.' });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Submission failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Rejected state
  if (profile?.kyc_status === 'rejected') {
    if (currentStep === 1) {
      return (
        <div className="px-4 py-8 animate-fade-in">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mb-4">
              <AlertCircle className="w-8 h-8 text-danger" />
            </div>
            <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white">Verification Rejected</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-2">
              {profile.kyc_rejection_reason || 'Your documents could not be verified.'}
            </p>
            <Button onClick={() => setCurrentStep(2)} className="mt-6">
              Resubmit Documents
            </Button>
          </div>
        </div>
      );
    }
  }

  const canProceedStep2 = nationality && passportNumber && isValidPassportNumber(passportNumber) && dateOfBirth && isValidDateOfBirth(dateOfBirth);
  const canProceedStep3 = passportFront && passportBack;
  const canSubmit = selfie;

  return (
    <div className="px-4 py-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => currentStep === 1 ? router.back() : setCurrentStep((currentStep - 1) as KYCStep)}
          className="p-1.5 rounded-btn hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        <h1 className="text-lg font-sora font-bold text-gray-900 dark:text-white">Verify Identity</h1>
      </div>

      {/* Progress bar */}
      <div className="flex gap-1.5 mb-6">
        {[1, 2, 3, 4].map((s) => (
          <div key={s} className={`h-1 flex-1 rounded-full transition-colors ${s <= currentStep ? 'bg-brand-teal dark:bg-brand-teal-mid' : 'bg-gray-200 dark:bg-gray-800'}`} />
        ))}
      </div>

      {/* Step 1 — Introduction */}
      {currentStep === 1 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white">Verify your identity</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-2">
              Required by Pakistan&apos;s SBP for all foreign nationals using digital wallets.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-sora font-medium text-gray-700 dark:text-gray-300">What you&apos;ll need:</p>
            {[
              { icon: '🛂', text: 'Valid passport (front & back photos)' },
              { icon: '🤳', text: 'A selfie for liveness verification' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-900 rounded-btn border border-gray-200 dark:border-gray-800">
                <span className="text-lg">{item.icon}</span>
                <span className="text-sm text-gray-700 dark:text-gray-300 font-sora">{item.text}</span>
              </div>
            ))}
          </div>

          <Button onClick={() => setCurrentStep(2)} fullWidth size="lg">
            Start Verification <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Step 2 — Document Upload & Details */}
      {currentStep === 2 && (
        <div className="space-y-4">
          <h2 className="text-lg font-sora font-bold text-gray-900 dark:text-white">Personal Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 font-sora mb-1.5">Nationality</label>
            <select
              value={nationality}
              onChange={(e) => setNationality(e.target.value)}
              className="w-full rounded-btn border border-gray-300 bg-white px-3 py-2.5 text-sm font-sora dark:bg-gray-900 dark:border-gray-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-teal"
            >
              <option value="">Select nationality</option>
              {NATIONALITIES.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <Input
            label="Passport Number"
            placeholder="AB1234567"
            value={passportNumber}
            onChange={(e) => setPassportNumber(e.target.value.toUpperCase())}
            error={passportNumber && !isValidPassportNumber(passportNumber) ? 'Invalid passport number' : undefined}
          />

          <Input
            label="Date of Birth"
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            error={dateOfBirth && !isValidDateOfBirth(dateOfBirth) ? 'Must be at least 18 years old' : undefined}
          />

          {/* Passport uploads */}
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 font-sora pt-2">Passport Photos</p>

          <div className="grid grid-cols-2 gap-3">
            {/* Front */}
            <label className="cursor-pointer">
              <div className={`border-2 border-dashed rounded-card p-4 text-center transition-colors ${frontPreview ? 'border-brand-teal' : 'border-gray-300 dark:border-gray-700 hover:border-brand-teal'}`}>
                {frontPreview ? (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={frontPreview} alt="Passport front" className="w-full h-24 object-cover rounded-btn" />
                    <button
                      onClick={(e) => { e.preventDefault(); setPassportFront(null); setFrontPreview(null); }}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-danger text-white rounded-full flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                    <p className="text-xs text-gray-500 font-sora">Passport Front</p>
                  </>
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect(setPassportFront, setFrontPreview)} />
            </label>

            {/* Back */}
            <label className="cursor-pointer">
              <div className={`border-2 border-dashed rounded-card p-4 text-center transition-colors ${backPreview ? 'border-brand-teal' : 'border-gray-300 dark:border-gray-700 hover:border-brand-teal'}`}>
                {backPreview ? (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={backPreview} alt="Passport back" className="w-full h-24 object-cover rounded-btn" />
                    <button
                      onClick={(e) => { e.preventDefault(); setPassportBack(null); setBackPreview(null); }}
                      className="absolute -top-2 -right-2 w-5 h-5 bg-danger text-white rounded-full flex items-center justify-center"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                    <p className="text-xs text-gray-500 font-sora">Passport Back</p>
                  </>
                )}
              </div>
              <input type="file" accept="image/*" className="hidden" onChange={handleFileSelect(setPassportBack, setBackPreview)} />
            </label>
          </div>

          <Button onClick={() => setCurrentStep(3)} fullWidth size="lg" disabled={!canProceedStep2 || !canProceedStep3}>
            Continue <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Step 3 — Selfie */}
      {currentStep === 3 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-lg font-sora font-bold text-gray-900 dark:text-white">Liveness Selfie</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-1">
              Take a clear selfie. Make sure your face is well-lit and centered.
            </p>
          </div>

          <div className="text-center">
            {selfiePreview ? (
              <div className="relative inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selfiePreview} alt="Selfie" className="w-48 h-48 object-cover rounded-full border-4 border-brand-teal mx-auto" />
                <button
                  onClick={() => { setSelfie(null); setSelfiePreview(null); }}
                  className="absolute top-0 right-0 w-8 h-8 bg-danger text-white rounded-full flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="cursor-pointer inline-block">
                <div className="w-48 h-48 mx-auto border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-full flex flex-col items-center justify-center hover:border-brand-teal transition-colors">
                  <Camera className="w-10 h-10 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500 font-sora">Take Selfie</p>
                </div>
                <input type="file" accept="image/*" capture="user" className="hidden" onChange={handleFileSelect(setSelfie, setSelfiePreview)} />
              </label>
            )}
          </div>

          <p className="text-xs text-gray-400 dark:text-gray-500 font-sora text-center">
            In production, Sumsub&apos;s SDK handles liveness detection.
          </p>

          <Button onClick={handleSubmit} fullWidth size="lg" disabled={!canSubmit || submitting} loading={submitting}>
            Submit for Review
          </Button>
        </div>
      )}

      {/* Step 4 — Pending */}
      {currentStep === 4 && (
        <div className="text-center py-8">
          <div className="w-16 h-16 mx-auto bg-brand-amber-light dark:bg-brand-amber/10 rounded-full flex items-center justify-center mb-4">
            <Clock className="w-8 h-8 text-brand-amber" />
          </div>
          <h2 className="text-xl font-sora font-bold text-gray-900 dark:text-white">Documents Submitted</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-sora mt-2">
            Your documents are under review. We&apos;ll notify you within 24 hours.
          </p>
          <Button variant="outline" onClick={() => router.push('/dashboard')} className="mt-6">
            Back to Dashboard
          </Button>
        </div>
      )}
    </div>
  );
}
