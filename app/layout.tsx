import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Smart Safety Monitoring PPE — 3D Interactive Patent Showcase',
  description:
    'Interactive 3D CAD WebGL presentation and telemetry HUD for Smart Safety Monitoring PPE (YOLOv8 Vision + Arduino Pin 3 Tactile Latch + Turnstile Interlock), Politeknik Gajah Tunggal 2026.',
  openGraph: {
    title: 'Smart Safety Monitoring PPE — 3D Interactive Patent Showcase',
    description:
      'Interactive 3D CAD WebGL presentation and telemetry HUD for Smart Safety Monitoring PPE (YOLOv8 Vision + Arduino Pin 3 Tactile Latch + Turnstile Interlock).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Smart Safety Monitoring PPE — 3D Interactive Patent Showcase',
    description:
      'Interactive 3D CAD WebGL presentation and telemetry HUD for Smart Safety Monitoring PPE.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-alabaster-canvas dark:bg-slate-canvas text-deep-slate dark:text-dark-on-surface font-body antialiased selection:bg-sky-telemetry/20 dark:selection:bg-emerald-active/30"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
