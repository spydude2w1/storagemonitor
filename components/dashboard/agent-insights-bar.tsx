'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type {
  DashboardOverview,
  ResourceTrendResult,
  WorkerTelemetryState,
} from '@/types/pipeline';
import { SparkIcon, SyncIcon } from '@/components/icons';
import { BreathingDot } from '@/components/ui/breathing-dot';

interface AgentInsightsBarProps {
  overview: DashboardOverview;
  workerState: WorkerTelemetryState;
  trends: ResourceTrendResult[];
  isSyncing: boolean;
  onInspectResource: (trend: ResourceTrendResult) => void;
  onRunSweep: () => void;
}

export function AgentInsightsBar({
  overview,
  workerState,
  trends,
  isSyncing,
  onInspectResource,
  onRunSweep,
}: AgentInsightsBarProps) {
  const [phaseIdx, setPhaseIdx] = useState(0);

  const projectedTrends = trends
    .filter(
      (t) =>
        t.breach_projection.status === 'projected' &&
        t.breach_projection.days_remaining !== null
    )
    .sort(
      (a, b) =>
        (a.breach_projection.days_remaining ?? Infinity) -
        (b.breach_projection.days_remaining ?? Infinity)
    );

  const nearestBreach = projectedTrends[0] ?? null;
  const insufficientCount = trends.filter((t) => !t.sufficient_data).length;
  const missingThresholdCount = trends.filter((t) => t.threshold === null).length;

  const observations = [
    `Continuous SharePoint monitor checking regional utilization drops (${workerState.rows_evaluated_total.toLocaleString()} rows validated).`,
    nearestBreach && nearestBreach.breach_projection.days_remaining !== null
      ? `Earliest projected threshold breach: ${nearestBreach.resource} in ~${Math.round(nearestBreach.breach_projection.days_remaining)} days (${nearestBreach.breach_projection.projected_date ?? 'scheduled'}) assuming linear rate continues.`
      : 'All thresholded resources remain within capacity limits under current linear slopes.',
    `${overview.anomalies_excluded_count} transient >2σ outlier(s) isolated from OLS slope regression across ${overview.total_resources_monitored} tracked systems.`,
    insufficientCount > 0 || missingThresholdCount > 0
      ? `Guardrail audit holding ${insufficientCount} insufficient-window series (<14 pts) and ${missingThresholdCount} unthresholded series from breach extrapolation.`
      : 'All monitored resources satisfy >=14-point window and explicit threshold guardrails.',
  ];

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % observations.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, [observations.length]);

  const activeMessage = isSyncing
    ? 'Scanning SharePoint directories, enforcing >=14d OLS guardrails, and recalculating linear runway projections...'
    : observations[phaseIdx % observations.length];

  return (
    <section
      aria-label="Autonomous Capacity Monitor"
      className="rounded-2xl border border-[#dce3ec] dark:border-[#242429] bg-white dark:bg-[#111113] px-4 py-3.5 sm:px-5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors duration-200 animate-fade-slide"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff4fa] text-[#2e557d] border border-[#cfdeee] dark:bg-[#111924] dark:text-[#93b5dc] dark:border-[#233347]">
            <SparkIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
                Autonomous Capacity Agent
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef5f1] border border-[#cfe0d7] px-2 py-0.5 text-[11px] font-medium text-[#2d5a45] dark:bg-[#101c17] dark:border-[#21382e] dark:text-[#8ec4ab]">
                <BreathingDot tone={isSyncing ? 'blue' : 'emerald'} />
                <span>{isSyncing ? 'Verifying Rules' : 'Pipeline active'}</span>
              </span>
              <span className="text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums">
                Cycle #{workerState.poll_count} &middot; {workerState.parse_success_rate_pct}% clean
              </span>
            </div>
            <p
              key={isSyncing ? 'sync' : phaseIdx}
              className="text-xs text-[#444746] dark:text-zinc-300 leading-relaxed animate-fade-slide"
            >
              {activeMessage}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 lg:pl-0">
          {nearestBreach ? (
            <button
              type="button"
              onClick={() => onInspectResource(nearestBreach)}
              className="rounded-full border border-[#ead8bc] bg-[#fbf5eb] hover:bg-[#f5ebd9] px-3 py-1.5 text-xs font-medium text-[#785320] dark:border-[#382c1c] dark:bg-[#1c160e] dark:text-[#d6b17a] dark:hover:bg-[#241c12] transition-colors cursor-pointer"
            >
              Inspect {nearestBreach.resource}
            </button>
          ) : null}

          <Link
            href="/anomalies"
            className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] hover:bg-[#f1f3f4] dark:hover:bg-[#222226] px-3 py-1.5 text-xs font-medium text-[#444746] dark:text-zinc-200 transition-colors"
          >
            Review Caveats ({overview.anomalies_excluded_count + insufficientCount + missingThresholdCount})
          </Link>

          <button
            type="button"
            onClick={onRunSweep}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#cfdeee] bg-[#eff4fa] hover:bg-[#e4edf7] px-3 py-1.5 text-xs font-medium text-[#2e557d] dark:border-[#233347] dark:bg-[#111924] dark:text-[#93b5dc] dark:hover:bg-[#182332] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <SyncIcon className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Sweeping...' : 'Verify Now'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
