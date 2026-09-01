import Link from 'next/link';
import { ArrowRight, QrCode, Globe, ShieldCheck } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      {/* Navigation */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-900">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-1.5">
            <span className="text-xl font-mono font-bold text-brand-teal dark:text-brand-teal-mid">Hukam</span>
            <span className="text-xl font-mono font-bold text-gray-900 dark:text-white">Pay</span>
          </div>
          <Link
            href="/auth"
            className="text-sm font-sora font-medium text-brand-teal hover:text-brand-teal-dark dark:text-brand-teal-mid dark:hover:text-brand-teal-light transition-colors"
            aria-label="Sign in to Hukam Pay"
          >
            Sign in →
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        {/* Decorative gradient orbs */}
        <div className="absolute top-20 -left-32 w-96 h-96 bg-brand-teal/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 -right-32 w-96 h-96 bg-brand-amber/5 rounded-full blur-3xl" />

        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-pill bg-brand-teal-light dark:bg-brand-teal/10 border border-brand-teal/20 mb-8">
            <div className="w-2 h-2 bg-brand-teal-mid rounded-full animate-pulse-soft" />
            <span className="text-xs font-sora font-medium text-brand-teal-dark dark:text-brand-teal-mid">
              Now serving Pakistan
            </span>
          </div>

          <h1 className="text-5xl sm:text-7xl font-sora font-bold text-gray-900 dark:text-white leading-[1.1] tracking-tight">
            Pakistan in
            <br />
            <span className="gradient-text">your pocket.</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto font-sora leading-relaxed">
            Top up a PKR wallet with Apple Pay and scan any local QR code.
            <span className="block mt-1 text-base text-gray-400 dark:text-gray-500">
              JazzCash · EasyPaisa · Raast — all in one app.
            </span>
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/auth"
              className="inline-flex items-center gap-2 px-8 py-3.5 bg-brand-teal text-white rounded-btn font-sora font-medium text-base hover:bg-brand-teal-dark transition-all duration-150 active:scale-[0.98]"
              aria-label="Get started with Hukam Pay"
            >
              Get started — it&apos;s free
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#features"
              className="text-sm font-sora font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              aria-label="Learn more about features"
            >
              Learn more ↓
            </a>
          </div>

          {/* Mock balance display */}
          <div className="mt-16 max-w-sm mx-auto">
            <div className="bg-brand-teal-light dark:bg-brand-teal/10 border border-brand-teal/20 rounded-card p-6 relative overflow-hidden">
              <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-brand-teal/10 rounded-full" />
              <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-brand-teal/5 rounded-full" />
              <p className="text-sm text-brand-teal-dark dark:text-brand-teal-mid font-sora">PKR Wallet Balance</p>
              <p className="text-4xl font-mono font-bold text-brand-teal-dark dark:text-white mt-2">₨ 27,571</p>
              <p className="text-xs text-brand-teal-dark/60 dark:text-gray-400 font-mono mt-1">
                ≈ $99.00 USD · 1 USD = ₨278.50
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6 bg-gray-50 dark:bg-gray-900/50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-sora font-bold text-gray-900 dark:text-white">
              Everything you need
            </h2>
            <p className="mt-3 text-gray-500 dark:text-gray-400 font-sora">
              From landing to paying — in under 5 minutes.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card p-6 hover:scale-[1.02] transition-all duration-150">
              <div className="w-12 h-12 bg-brand-teal-light dark:bg-brand-teal/10 rounded-card flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6 text-brand-teal dark:text-brand-teal-mid" />
              </div>
              <h3 className="text-lg font-sora font-semibold text-gray-900 dark:text-white">Instant KYC</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 font-sora leading-relaxed">
                Upload your passport and selfie. Get verified in minutes, not days.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card p-6 hover:scale-[1.02] transition-all duration-150">
              <div className="w-12 h-12 bg-brand-amber-light dark:bg-brand-amber/10 rounded-card flex items-center justify-center mb-4">
                <Globe className="w-6 h-6 text-brand-amber" />
              </div>
              <h3 className="text-lg font-sora font-semibold text-gray-900 dark:text-white">Live Exchange Rates</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 font-sora leading-relaxed">
                Real-time USD→PKR rates. Know exactly what you&apos;ll get before you top up.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-card p-6 hover:scale-[1.02] transition-all duration-150">
              <div className="w-12 h-12 bg-brand-teal-light dark:bg-brand-teal/10 rounded-card flex items-center justify-center mb-4">
                <QrCode className="w-6 h-6 text-brand-teal dark:text-brand-teal-mid" />
              </div>
              <h3 className="text-lg font-sora font-semibold text-gray-900 dark:text-white">Scan Any QR</h3>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 font-sora leading-relaxed">
                JazzCash, EasyPaisa, Raast — one scan pays them all. No separate apps needed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-sora font-bold text-gray-900 dark:text-white">
              How it works
            </h2>
          </div>

          <div className="grid sm:grid-cols-4 gap-8">
            {[
              { step: '1', title: 'Sign up', desc: 'One tap with Google. No passwords.' },
              { step: '2', title: 'Verify', desc: 'Upload passport + selfie for KYC.' },
              { step: '3', title: 'Top up', desc: 'Add PKR with Apple Pay or card.' },
              { step: '4', title: 'Scan & pay', desc: 'Point at any merchant QR code.' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="w-10 h-10 mx-auto bg-brand-teal text-white rounded-full flex items-center justify-center font-mono font-bold text-sm mb-3">
                  {item.step}
                </div>
                <h3 className="font-sora font-semibold text-gray-900 dark:text-white">{item.title}</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 font-sora">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex items-center justify-center gap-1.5 mb-4">
            <span className="text-lg font-mono font-bold text-brand-teal dark:text-brand-teal-mid">Hukam</span>
            <span className="text-lg font-mono font-bold text-gray-900 dark:text-white">Pay</span>
          </div>
          <p className="text-sm text-gray-400 dark:text-gray-500 font-sora">
            Powered by Raast · Supabase · Open Exchange Rates
          </p>
          <p className="text-xs text-gray-300 dark:text-gray-600 font-sora mt-2">
            © {new Date().getFullYear()} Hukam Pay. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
