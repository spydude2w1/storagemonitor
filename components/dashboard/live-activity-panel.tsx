'use client';

import React from 'react';
import Link from 'next/link';
import type { ActivityEvent, WorkerTelemetryState } from '@/types/pipeline';
import { BreathingDot } from '@/components/ui/breathing-dot';
import { NumberTicker } from '@/components/ui/number-ticker';
import { formatUtcTimeOnly } from '@/lib/format';

const EVENT_DOT_COLOR: Record<ActivityEvent['tone'], string> = {
  emerald: 'bg-[#487560] dark:bg-[#8fc1a7]',
  blue: 'bg-[#5b7fa6] dark:bg-[#9bb8db]',
  amber: 'bg-[#b88b4a] dark:bg-[#d4b07d]',
  slate: 'bg-[#80868b] dark:bg-[#8e918f]',
};

export function LiveActivityPanel({
  workerState,
  events,
  isSyncing,
  autoSyncEnabled,
  secondsUntilSync,
}: {
  workerState: WorkerTelemetryState;
  events: ActivityEvent[];
  isSyncing: boolean;
  autoSyncEnabled: boolean;
  secondsUntilSync: number;
}) {
  return (
    <aside className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] flex flex-col justify-between h-full transition-colors duration-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      {/* Recessed Worker Telemetry Header */}
      <div className="p-4 border-b border-[#e3e5e8] dark:border-[#242429] space-y-2.5 bg-[#f8f9fa]/80 dark:bg-[#0d0d0f] rounded-t-xl">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
            <BreathingDot tone={isSyncing ? 'blue' : 'emerald'} />
            <span>
              {isSyncing ? 'Ingestion Worker Scanning' : 'Autonomous Worker'}
            </span>
          </div>
          <span className="text-[11px] font-medium text-[#5f6368] dark:text-zinc-400 tabular-nums">
            {autoSyncEnabled ? `Next in ${secondsUntilSync}s` : 'Paused'}
          </span>
        </div>

        <p className="text-xs text-[#444746] dark:text-zinc-300 leading-snug">
          {isSyncing
            ? 'Scanning SharePoint directories and fitting OLS regressions...'
            : workerState.phase_label}
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] tabular-nums">
          <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] px-2.5 py-1.5">
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Evaluated
            </span>
            <NumberTicker
              value={workerState.rows_evaluated_total}
              className="font-semibold text-[#1f1f1f] dark:text-zinc-100"
            />
          </div>
          <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] px-2.5 py-1.5">
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Parse Rate
            </span>
            <span className="font-semibold text-[#2d5a45] dark:text-[#8ec4ab]">
              {workerState.parse_success_rate_pct}%
            </span>
          </div>
          <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] px-2.5 py-1.5">
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Cycles
            </span>
            <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
              #{workerState.poll_count}
            </span>
          </div>
        </div>
      </div>

      {/* Vertical Connected Event Timeline */}
      <div className="p-4 flex-1">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
            Live Operations Stream
          </span>
          <Link
            href="/ingestion"
            className="text-[11px] font-medium text-[#2e557d] dark:text-[#93b5dc] hover:underline"
          >
            All Runs &rarr;
          </Link>
        </div>

        <ol className="relative border-l border-[#e3e5e8] dark:border-[#242429] ml-1.5 space-y-3.5">
          {events.slice(0, 6).map((evt, idx) => (
            <li
              key={evt.event_id}
              className={`relative pl-4 ${idx === 0 ? 'animate-fade-slide' : ''}`}
            >
              <span
                className={`absolute -left-[4.5px] top-1.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-[#111113] ${EVENT_DOT_COLOR[evt.tone]}`}
              />
              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-[#5f6368] dark:text-zinc-500 tabular-nums">
                <span>{evt.stage}</span>
                <span>{formatUtcTimeOnly(evt.timestamp)}</span>
              </div>
              <p className="mt-0.5 text-xs text-[#444746] dark:text-zinc-300 leading-snug [overflow-wrap:anywhere]">
                {evt.message}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="border-t border-[#e3e5e8] dark:border-[#242429] px-4 py-2.5 text-xs text-[#5f6368] dark:text-zinc-400 flex items-center justify-between bg-[#f8f9fa]/60 dark:bg-[#0d0d0f] rounded-b-xl">
        <span className="font-medium text-[#1f1f1f] dark:text-zinc-200">Pipeline active</span>
        <span className="text-[#2d5a45] dark:text-[#8ec4ab] font-medium">
          No manual intervention required
        </span>
      </div>
    </aside>
  );
}
