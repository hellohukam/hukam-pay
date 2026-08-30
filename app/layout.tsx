import type { Metadata } from 'next';
import { Sora, Space_Mono } from 'next/font/google';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-sora',
  display: 'swap',
});

const spaceMono = Space_Mono({
  weight: ['400', '700'],
  subsets: ['latin'],
  variable: '--font-space-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Hukam Pay — Pakistan in your pocket',
  description: 'Top up a PKR wallet with Apple Pay or Google Pay and scan any local QR code to pay merchants across Pakistan. Built for tourists, expats, and travelers.',
  keywords: ['Pakistan', 'digital wallet', 'PKR', 'tourist', 'QR payment', 'Raast', 'JazzCash', 'EasyPaisa', 'Apple Pay'],
  authors: [{ name: 'Hukam Pay' }],
  openGraph: {
    title: 'Hukam Pay — Pakistan in your pocket',
    description: 'Top up a PKR wallet and scan any local QR code to pay merchants across Pakistan.',
    type: 'website',
    locale: 'en_US',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sora.variable} ${spaceMono.variable}`} suppressHydrationWarning>
      <body className="font-sora antialiased" suppressHydrationWarning>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
