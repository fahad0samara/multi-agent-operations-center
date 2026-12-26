import type { Metadata } from 'next';
import {
  Plus_Jakarta_Sans,
  JetBrains_Mono,
  IBM_Plex_Sans_Arabic,
} from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Multi-Agent Operations Center',
  description:
    'Dark ops console for simulated multi-agent orchestration with interactive DAG, span traces, evaluations, human approval queue, cost/latency analytics, and live synthetic run simulation.',
  openGraph: {
    title: 'Multi-Agent Operations Center',
    description:
      'Dark ops console for simulated multi-agent orchestration with interactive DAG, span traces, evaluations, human approval queue, cost/latency analytics, and live synthetic run simulation.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Multi-Agent Operations Center',
    description:
      'Dark ops console for simulated multi-agent orchestration with interactive DAG, span traces, evaluations, human approval queue, cost/latency analytics, and live synthetic run simulation.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} ${ibmPlexArabic.variable} dark`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#080b10] text-[#e6ecf5] antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
