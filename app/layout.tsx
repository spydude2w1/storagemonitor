import type { Metadata } from 'next';
import { Lexend } from 'next/font/google';
import '@/styles/globals.css';
import { getDataSource } from '@/lib/data-source';
import { ThemeProvider } from '@/components/layout/theme-provider';
import { PipelineProvider } from '@/components/layout/pipeline-provider';
import { AppShell } from '@/components/layout/app-shell';

const lexend = Lexend({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-lexend',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Storage Operations Monitor | Capacity & Pipeline Telemetry',
  description:
    'Enterprise SharePoint utilization ingestion, OLS trend calculation, anomaly isolation, and threshold breach projection console.',
};

export const dynamic = 'force-dynamic';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('storage-monitor-theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialDashboard = await getDataSource().getDashboard();

  return (
    <html lang="en" className={lexend.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased bg-[#f8f9fa] text-[#1f1f1f] dark:bg-[#09090b] dark:text-zinc-100">
        <ThemeProvider>
          <PipelineProvider initialDashboard={initialDashboard}>
            <AppShell>{children}</AppShell>
          </PipelineProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
