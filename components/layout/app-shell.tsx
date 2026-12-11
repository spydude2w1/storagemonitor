'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArchitectureIcon,
  CloseIcon,
  FilesIcon,
  IngestionIcon,
  MlStageIcon,
  MoonIcon,
  OverviewIcon,
  ReviewIcon,
  RulesIcon,
  SparkIcon,
  SunIcon,
  SyncIcon,
} from '@/components/icons';
import { BreathingDot } from '@/components/ui/breathing-dot';
import { StatusPill } from '@/components/ui/status-badge';
import { NumberTicker } from '@/components/ui/number-ticker';
import { useTheme } from '@/components/layout/theme-provider';
import {
  usePipeline,
  type SyncIntervalSeconds,
} from '@/components/layout/pipeline-provider';
import { formatUtcTimeOnly } from '@/lib/format';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  matchPrefix?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: OverviewIcon },
  { href: '/ingestion', label: 'Export & Ingestion', icon: IngestionIcon },
  { href: '/files', label: 'Export Files', icon: FilesIcon, matchPrefix: true },
  { href: '/anomalies', label: 'Anomalies & Caveats', icon: ReviewIcon },
  { href: '/rules', label: 'Method & Guardrails', icon: RulesIcon },
  { href: '/ml-stage', label: 'MLOps Readiness', icon: MlStageIcon },
  { href: '/architecture', label: 'System Architecture', icon: ArchitectureIcon },
];

function formatRelativeSeconds(sec: number | null): string {
  if (sec === null || sec < 3) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const mins = Math.floor(sec / 60);
  return `${mins}m ${sec % 60}s ago`;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const {
    dashboard,
    isSyncing,
    autoSyncEnabled,
    setAutoSyncEnabled,
    syncIntervalSec,
    setSyncIntervalSec,
    secondsUntilSync,
    secondsSinceSync,
    lastRunNotice,
    triggerSyncCycle,
    clearNotice,
  } = usePipeline();

  const { overview, worker_state } = dashboard;

  const healthTone =
    overview.pipeline_health === 'warning' ? 'amber' : 'emerald';

  const healthLabel =
    overview.pipeline_health === 'warning'
      ? 'Pipeline Warning'
      : 'Pipeline Healthy';

  const syncProgressPct = autoSyncEnabled
    ? Math.max(
        4,
        Math.min(
          100,
          ((syncIntervalSec - secondsUntilSync) / syncIntervalSec) * 100
        )
      )
    : 0;

  const isActive = (item: NavItem) => {
    if (item.matchPrefix) {
      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    }
    return pathname === item.href;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="border-b border-[#e3e5e8] dark:border-[#242429] px-5 py-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 whitespace-nowrap">
              <SparkIcon className="w-3.5 h-3.5 text-[#47698f] dark:text-[#93b5dc]" />
              <span>Global Storage Ops</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#2d5a45] dark:text-[#8ec4ab]">
              <BreathingDot tone={isSyncing ? 'blue' : 'emerald'} />
              <span>{isSyncing ? 'Syncing' : 'Live'}</span>
            </span>
          </div>
          <h1 className="mt-1.5 text-base font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
            Storage Monitor
          </h1>
          <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
            Autonomous Capacity &amp; Ingestion
          </p>
        </div>

        <nav className="px-3 py-4 space-y-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            const showAnomalyBadge =
              item.href === '/anomalies' && overview.anomalies_excluded_count > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center justify-between rounded-full px-3.5 py-2 text-[13px] font-medium transition-all duration-150 ${
                  active
                    ? 'bg-[#e8f0fe] text-[#1f4e78] font-semibold dark:bg-[#1a1c22] dark:text-[#a8c7fa] dark:border dark:border-[#283140]'
                    : 'text-[#444746] hover:bg-[#f1f3f4] hover:text-[#1f1f1f] dark:text-zinc-400 dark:hover:bg-[#18181b] dark:hover:text-zinc-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${
                      active
                        ? 'text-[#2e557d] dark:text-[#a8c7fa]'
                        : 'text-[#5f6368] dark:text-zinc-500'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {showAnomalyBadge ? (
                  <span
                    className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                      active
                        ? 'bg-[#d8e4f5] text-[#1f4e78] dark:bg-[#222938] dark:text-[#a8c7fa]'
                        : 'bg-[#fbf5eb] text-[#785320] dark:bg-[#1c160e] dark:text-[#d6b17a]'
                    }`}
                  >
                    {overview.anomalies_excluded_count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Autonomous Telemetry Rail Footer */}
      <div className="border-t border-[#e3e5e8] dark:border-[#242429] bg-[#f1f3f4]/80 dark:bg-[#0d0d0f] px-4 py-3.5 text-xs text-[#5f6368] dark:text-zinc-400 space-y-2 tabular-nums">
        <div className="flex items-center justify-between">
          <span>Worker Status</span>
          <span className="font-medium text-[#2d5a45] dark:text-[#8ec4ab]">
            {isSyncing ? 'Processing...' : 'Watching SharePoint'}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Parse Health</span>
          <span className="font-medium text-[#1f1f1f] dark:text-zinc-200">
            {worker_state.parse_success_rate_pct}%
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span>Rows Processed</span>
          <NumberTicker
            value={worker_state.rows_evaluated_total}
            className="font-medium text-[#1f1f1f] dark:text-zinc-200"
          />
        </div>
        <div className="flex items-center justify-between">
          <span>Sync Cycle</span>
          <span className="font-medium text-[#1f1f1f] dark:text-zinc-200">
            #{worker_state.poll_count}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8f9fa] dark:bg-[#09090b] text-[#1f1f1f] dark:text-zinc-100 flex transition-colors duration-200">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] transition-colors duration-200">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px] animate-backdrop-fade"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-[#111113] border-r border-[#e3e5e8] dark:border-[#242429] h-full overflow-y-auto">
            <div className="flex justify-end p-2 border-b border-[#e3e5e8] dark:border-[#242429]">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-full text-[#5f6368] hover:text-[#1f1f1f] hover:bg-[#f1f3f4] dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-[#18181b]"
                aria-label="Close navigation menu"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-[#e3e5e8] dark:border-[#242429] bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md transition-colors duration-200">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:flex-nowrap">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1.5 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226]"
              >
                Menu
              </button>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5f6368] dark:text-zinc-400 min-w-0">
                <StatusPill label={healthLabel} tone={healthTone} />
                <span className="hidden sm:inline text-[#dadce0] dark:text-zinc-700">
                  |
                </span>
                <span className="hidden sm:inline truncate">
                  SharePoint:{' '}
                  <span className="font-medium text-[#1f1f1f] dark:text-zinc-200">
                    GlobalOps-Storage
                  </span>
                </span>
                <span className="hidden md:inline text-[#dadce0] dark:text-zinc-700">
                  |
                </span>
                <span className="tabular-nums whitespace-nowrap">
                  Last synchronized{' '}
                  <span className="font-medium text-[#1f1f1f] dark:text-zinc-100">
                    {formatRelativeSeconds(secondsSinceSync)}
                  </span>{' '}
                  <span className="text-[#80868b] dark:text-zinc-500">
                    ({formatUtcTimeOnly(overview.last_sync_timestamp)})
                  </span>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
              <button
                type="button"
                onClick={() => setAutoSyncEnabled(!autoSyncEnabled)}
                className={`rounded-full border px-3 py-1 font-medium cursor-pointer transition-all duration-150 active:scale-[0.98] ${
                  autoSyncEnabled
                    ? 'border-[#cfe0d7] bg-[#eef5f1] text-[#2d5a45] hover:bg-[#e3eee8] dark:border-[#21382e] dark:bg-[#101c17] dark:text-[#8ec4ab] dark:hover:bg-[#16261f]'
                    : 'border-[#dadce0] bg-[#f1f3f4] text-[#444746] hover:bg-[#e8eaed] dark:border-[#323238] dark:bg-[#18181b] dark:text-zinc-300'
                }`}
              >
                {autoSyncEnabled ? 'Auto Sync: On' : 'Auto Sync: Paused'}
              </button>

              <select
                aria-label="Auto sync refresh interval"
                value={syncIntervalSec}
                onChange={(e) =>
                  setSyncIntervalSec(Number(e.target.value) as SyncIntervalSeconds)
                }
                className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1 text-xs text-[#444746] dark:text-zinc-200 tabular-nums transition-colors cursor-pointer"
              >
                <option value={15}>15s</option>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
              </select>

              {autoSyncEnabled ? (
                <span className="hidden sm:inline text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums min-w-[54px]">
                  Next: {secondsUntilSync}s
                </span>
              ) : null}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                className="inline-flex items-center justify-center rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] p-1.5 text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] transition-all duration-150 active:scale-[0.96] cursor-pointer"
              >
                {theme === 'dark' ? (
                  <SunIcon className="w-3.5 h-3.5" />
                ) : (
                  <MoonIcon className="w-3.5 h-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void triggerSyncCycle('manual_sync')}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3a5a80] hover:bg-[#314e70] text-white dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white px-3.5 py-1.5 text-xs font-medium disabled:opacity-60 transition-all duration-150 active:scale-[0.98] cursor-pointer shadow-xs"
              >
                <SyncIcon
                  className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                />
                <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            </div>
          </div>

          {/* Continuous Agentic Sync Progress Hairline */}
          <div className="h-[2px] w-full bg-[#f1f3f4] dark:bg-[#18181b] overflow-hidden relative">
            {isSyncing ? (
              <div className="h-full w-1/3 bg-[#5b7fa6] dark:bg-zinc-300 animate-beam-travel" />
            ) : autoSyncEnabled ? (
              <div
                className="h-full bg-[#5b7fa6]/75 dark:bg-[#82a8d1]/75 transition-[width] duration-700 ease-linear"
                style={{ width: `${syncProgressPct}%` }}
              />
            ) : null}
          </div>

          {lastRunNotice ? (
            <div className="border-t border-[#e3e5e8] dark:border-[#242429] bg-[#f1f3f4]/85 dark:bg-[#18181b] px-4 py-1.5 sm:px-6 animate-fade-slide">
              <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-xs text-[#1f1f1f] dark:text-zinc-200">
                <span>
                  <strong className="font-semibold">Pipeline Event:</strong>{' '}
                  {lastRunNotice}
                </span>
                <button
                  type="button"
                  onClick={clearNotice}
                  className="text-[#5f6368] dark:text-zinc-400 hover:underline font-medium shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ) : null}
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 animate-page-fade">
          {children}
        </main>
      </div>
    </div>
  );
}
