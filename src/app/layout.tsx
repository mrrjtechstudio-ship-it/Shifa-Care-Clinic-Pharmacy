import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono, Noto_Sans_Bengali, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-bengali',
});

export const metadata: Metadata = {
  title: 'Shifa Care Clinic & Pharmacy — Doctor Check-ups & Online Medicine Store',
  description:
    'Book physician check-ups with Dr. Tariq Rahman, upload prescriptions, and order authentic batch-tracked medicines with home delivery.',
  openGraph: {
    title: 'Shifa Care Clinic & Pharmacy — Doctor Check-ups & Online Medicine Store',
    description:
      'Integrated medical clinic and pharmacy management: online medicine orders, Rx verification, doctor consultations, and daily clinic operations.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} ${notoBengali.variable}`}
    >
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
