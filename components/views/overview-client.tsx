'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { AudienceRole, ResourceTrendResult } from '@/types/pipeline';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { BreathingDot } from '@/components/ui/breathing-dot';
import { NumberTicker } from '@/components/ui/number-ticker';
import {
  ConfidenceBadge,
  StatusPill,
  TrendDirectionBadge,
} from '@/components/ui/status-badge';
import { MiniSparkline } from '@/components/charts/mini-sparkline';
import { MultiResourceTrajectoryChart } from '@/components/charts/multi-resource-trajectory-chart';
import { IngestionThroughputChart } from '@/components/charts/ingestion-throughput-chart';
import { GuardrailDistributionChart } from '@/components/charts/guardrail-distribution-chart';
import { LiveActivityPanel } from '@/components/dashboard/live-activity-panel';
import { AgentInsightsBar } from '@/components/dashboard/agent-insights-bar';
import { ResourceDetailDrawer } from '@/components/dashboard/resource-detail-drawer';

type BottomTab = 'series' | 'anomalies' | 'caveats' | 'narrative';

const PIPELINE_STEPS = [
  'SharePoint Watch',
  'CSV / Schema Parse',
  'OLS Trend Fit',
  '2σ Outlier Filter',
  'Breach Projection',
];

export function OverviewClient() {
  const {
    dashboard,
    isSyncing,
    autoSyncEnabled,
    syncIntervalSec,
    secondsUntilSync,
    triggerSyncCycle,
    updateNarrativeContext,
  } = usePipeline();

  const {
    overview,
    worker_state,
    throughput_series,
    guardrail_breakdown,
    activity_feed,
    narrative,
  } = dashboard;

  const [activeTab, setActiveTab] = useState<BottomTab>('series');
  const [audience, setAudience] = useState<AudienceRole>(narrative.audience);
  const [systemContext, setSystemContext] = useState(narrative.system_context);
  const [periodLabel, setPeriodLabel] = useState(narrative.period_label);
  const [copied, setCopied] = useState(false);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(
    null
  );

  const selectedTrend: ResourceTrendResult | null =
    narrative.resource_trends.find(
      (t) => t.resource_id === selectedResourceId
    ) ?? null;

  const reliableNearestBreach = narrative.resource_trends.find(
    (t) => t.breach_projection.status === 'projected' && !t.is_unreliable
  );

  const unreliableTrends = narrative.resource_trends.filter(
    (t) => t.sufficient_data && t.is_unreliable
  );

  const handleContextApply = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateNarrativeContext({ audience, systemContext, periodLabel });
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(narrative.markdown_report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. TOP: Title & Live Pipeline Flow Stepper */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
              Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cfe0d7] dark:border-[#21382e] bg-[#eef5f1] dark:bg-[#101c17] px-2.5 py-0.5 text-xs font-medium text-[#2d5a45] dark:text-[#8ec4ab]">
              <BreathingDot tone={isSyncing ? 'blue' : 'emerald'} />
              <span>{isSyncing ? 'Syncing telemetry...' : 'Pipeline active'}</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-[#5f6368] dark:text-zinc-400">
            {worker_state.phase_label} · {worker_state.substatus_label}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3.5 py-1.5 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] whitespace-nowrap cursor-pointer transition-all duration-150 active:scale-[0.98]"
          >
            {copied ? 'Copied Markdown' : 'Copy Narrative'}
          </button>
          <Link
            href="/ingestion"
            className="rounded-full bg-[#3a5a80] hover:bg-[#314e70] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white px-4 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-all duration-150 active:scale-[0.98] shadow-xs"
          >
            Import Export
          </Link>
        </div>
      </div>

      <AgentInsightsBar
        overview={overview}
        workerState={worker_state}
        trends={narrative.resource_trends}
        isSyncing={isSyncing}
        onInspectResource={(t) => setSelectedResourceId(t.resource_id)}
        onRunSweep={() => void triggerSyncCycle('manual_sync')}
      />

      {/* Autonomous Pipeline Stepper Strip */}
      <div className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-[11px]">
        <div className="flex flex-wrap items-center gap-1.5">
          {PIPELINE_STEPS.map((step, idx) => (
            <React.Fragment key={step}>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] px-2.5 py-0.5 font-medium text-[#444746] dark:text-zinc-300">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isSyncing
                      ? 'bg-[#5b7fa6] dark:bg-[#82a8d1] animate-pulse'
                      : 'bg-[#487560] dark:bg-[#8ec4ab]'
                  }`}
                />
                {step}
              </span>
              {idx < PIPELINE_STEPS.length - 1 ? (
                <span className="text-[#9aa0a6] dark:text-zinc-600">&rarr;</span>
              ) : null}
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[#5f6368] dark:text-zinc-400 tabular-nums">
          <span>
            Interval:{' '}
            <strong className="text-[#1f1f1f] dark:text-zinc-200">
              {autoSyncEnabled ? `${syncIntervalSec}s` : 'Manual'}
            </strong>
          </span>
          {autoSyncEnabled ? (
            <span>
              Next poll:{' '}
              <strong className="text-[#1f1f1f] dark:text-zinc-200">
                {secondsUntilSync}s
              </strong>
            </span>
          ) : null}
          <span>
            Queued drops:{' '}
            <strong className="text-[#1f1f1f] dark:text-zinc-200">
              {overview.staged_files_pending}
            </strong>
          </span>
        </div>
      </div>

      {/* 2. TOP: Unified Horizontal Telemetry Strip */}
      <section className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#e3e5e8] dark:divide-[#242429] transition-colors duration-200 animate-fade-slide shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="px-4 py-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 block">
            Pipeline Health
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-xl font-semibold ${
                overview.pipeline_health === 'warning'
                  ? 'text-[#785320] dark:text-[#d6b17a]'
                  : 'text-[#2d5a45] dark:text-[#8ec4ab]'
              }`}
            >
              {overview.pipeline_health === 'warning' ? 'Warnings' : 'Healthy'}
            </span>
            <span className="text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums">
              {worker_state.parse_success_rate_pct}% parse
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 block">
            Monitored Series
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker
              value={overview.total_resources_monitored}
              className="text-xl font-semibold text-[#1f1f1f] dark:text-zinc-100"
            />
            <span className="text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums">
              {overview.sufficient_trend_count} fitted · {overview.insufficient_data_count} short
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 block">
            Projected Breaches
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker
              value={overview.breach_projected_count}
              className="text-xl font-semibold text-[#785320] dark:text-[#d6b17a]"
            />
            <span className="text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums">
              {reliableNearestBreach
                ? `Nearest ${Math.round(reliableNearestBreach.breach_projection.days_remaining ?? 0)}d`
                : 'No reliable breach'}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 block">
            Outliers Excluded
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker
              value={overview.anomalies_excluded_count}
              className="text-xl font-semibold text-[#1f1f1f] dark:text-zinc-100"
            />
            <span className="text-[11px] text-[#5f6368] dark:text-zinc-400">
              &gt;2σ isolated
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5 col-span-2 sm:col-span-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 block">
            Active Observations
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <NumberTicker
              value={overview.total_observations_parsed}
              className="text-xl font-semibold text-[#1f1f1f] dark:text-zinc-100"
            />
            <span className="text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums">
              {overview.exports_ingested_count} file(s)
            </span>
          </div>
        </div>
      </section>

      {/* 3. TOP: Left-Bordered Inline Capacity Alert */}
      {reliableNearestBreach || unreliableTrends.length > 0 ? (
        <div className="rounded-xl border-l-[3px] border-l-[#b88b4a] border border-[#ead8bc] dark:border-[#382c1c] bg-[#fbf5eb]/70 dark:bg-[#1c160e]/70 px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs animate-fade-slide">
          <div className="flex flex-wrap items-center gap-2 text-[#4a3519] dark:text-[#e6cfa8]">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#785320] dark:text-[#d6b17a]">
              Runway Alert
            </span>
            {reliableNearestBreach ? (
              <span>
                <strong>{reliableNearestBreach.resource}</strong> projected to reach{' '}
                {reliableNearestBreach.threshold}
                {reliableNearestBreach.unit} on{' '}
                <strong className="tabular-nums">
                  {reliableNearestBreach.breach_projection.projected_date}
                </strong>{' '}
                ({Math.round(reliableNearestBreach.breach_projection.days_remaining ?? 0)}d at{' '}
                <span className="tabular-nums">
                  +{reliableNearestBreach.slope_per_week?.toFixed(2)}
                  {reliableNearestBreach.unit}/wk
                </span>
                , {reliableNearestBreach.confidence} confidence).
              </span>
            ) : null}
            {unreliableTrends.length > 0 ? (
              <span className="text-[#785320] dark:text-[#d6b17a]">
                · {unreliableTrends.length} high-variance series marked unreliable.
              </span>
            ) : null}
          </div>
          {reliableNearestBreach ? (
            <button
              type="button"
              onClick={() =>
                setSelectedResourceId(reliableNearestBreach.resource_id)
              }
              className="rounded-full bg-white/85 dark:bg-[#111113] border border-[#ead8bc] dark:border-[#382c1c] px-3 py-1 text-xs font-medium text-[#785320] dark:text-[#d6b17a] hover:bg-white dark:hover:bg-[#18181b] cursor-pointer shrink-0 transition-colors"
            >
              Inspect Trajectory &rarr;
            </button>
          ) : null}
        </div>
      ) : null}

      {/* 4. MIDDLE: Asymmetric Visual Analytics Workspace */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Primary Visual Analytics Surface */}
        <div className="lg:col-span-8 rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] divide-y divide-[#e3e5e8] dark:divide-[#242429] transition-colors duration-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[#1f1f1f] dark:text-zinc-100">
                  Priority Resource Utilization Trajectories
                </h2>
                <p className="text-xs text-[#5f6368] dark:text-zinc-400">
                  Top 6 active time-series paths against the 85% reference zone
                </p>
              </div>
              <span className="rounded-full border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#18181b] px-2.5 py-0.5 text-[11px] font-medium text-[#5f6368] dark:text-zinc-400 tabular-nums">
                2σ Outliers Excluded
              </span>
            </div>
            <MultiResourceTrajectoryChart
              trends={narrative.resource_trends}
              onSelectResource={(id) => setSelectedResourceId(id)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#e3e5e8] dark:divide-[#242429]">
            <div className="p-5 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
                Ingestion &amp; Outlier Throughput
              </h3>
              <IngestionThroughputChart series={throughput_series} />
            </div>

            <div className="p-5 space-y-2.5">
              <h3 className="text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
                Classification &amp; Guardrail Posture
              </h3>
              <GuardrailDistributionChart
                items={guardrail_breakdown}
                parseSuccessRate={worker_state.parse_success_rate_pct}
              />
            </div>
          </div>
        </div>

        {/* Recessed Agentic Operations Console Rail */}
        <div className="lg:col-span-4">
          <LiveActivityPanel
            workerState={worker_state}
            events={activity_feed}
            isSyncing={isSyncing}
            autoSyncEnabled={autoSyncEnabled}
            secondsUntilSync={secondsUntilSync}
          />
        </div>
      </section>

      {/* 5. BOTTOM: Segmented Tabbed Operational Ledger */}
      <section className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] overflow-hidden transition-colors duration-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="px-4 py-2.5 border-b border-[#e3e5e8] dark:border-[#242429] flex flex-wrap items-center justify-between gap-2 bg-[#f8f9fa] dark:bg-[#0d0d0f]">
          <div className="flex flex-wrap items-center gap-1" role="tablist">
            {(
              [
                {
                  id: 'series',
                  label: `Active Series (${narrative.resource_trends.length})`,
                },
                {
                  id: 'anomalies',
                  label: `Excluded Outliers (${narrative.excluded_anomalies.length})`,
                },
                {
                  id: 'caveats',
                  label: `Caveats (${narrative.data_caveats.length})`,
                },
                {
                  id: 'narrative',
                  label: 'Trend Narrative Brief',
                },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#e8f0fe] text-[#1f4e78] dark:bg-[#1a1c22] dark:text-[#a8c7fa] dark:border dark:border-[#283140]'
                      : 'text-[#5f6368] dark:text-zinc-400 hover:bg-[#f1f3f4] dark:hover:bg-[#18181b] hover:text-[#1f1f1f] dark:hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <Link
            href="/anomalies"
            className="text-[11px] font-medium text-[#2e557d] dark:text-[#93b5dc] hover:underline"
          >
            Open Full Audit &rarr;
          </Link>
        </div>

        {/* Tab 1: Active Series Table with Inline Sparklines */}
        {activeTab === 'series' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa]/70 dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                  <th className="py-2.5 px-3">Resource</th>
                  <th className="py-2.5 px-2">Shape</th>
                  <th className="py-2.5 px-2 text-right">Current</th>
                  <th className="py-2.5 px-2 text-right">Slope</th>
                  <th className="py-2.5 px-2">Direction</th>
                  <th className="py-2.5 px-2">Projected Breach (Linear)</th>
                  <th className="py-2.5 px-2">Confidence</th>
                  <th className="py-2.5 px-2 text-right">Pts</th>
                  <th className="py-2.5 px-3 text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
                {narrative.resource_trends.map((trend) => (
                  <tr
                    key={trend.resource_id}
                    className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors"
                  >
                    <td className="py-2.5 px-3 max-w-[165px]">
                      <button
                        type="button"
                        onClick={() => setSelectedResourceId(trend.resource_id)}
                        className="font-medium text-[#1f1f1f] dark:text-zinc-100 hover:text-[#2e557d] dark:hover:text-[#93b5dc] hover:underline text-left block truncate w-full cursor-pointer"
                        title={`${trend.resource} (${trend.metric})`}
                      >
                        {trend.resource}
                      </button>
                      <p className="text-[11px] text-[#5f6368] dark:text-zinc-400 truncate">
                        {trend.metric}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <MiniSparkline
                        points={trend.points}
                        direction={trend.trend_direction}
                      />
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
                        {trend.current_value.toFixed(1)}
                        {trend.unit}
                      </span>
                      <p className="text-[10px] text-[#5f6368] dark:text-zinc-400">
                        {trend.threshold !== null
                          ? `Cap ${trend.threshold}${trend.unit}`
                          : 'No threshold'}
                      </p>
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      {trend.sufficient_data && trend.slope_per_week !== null ? (
                        <div>
                          <span className="font-medium text-[#1f1f1f] dark:text-zinc-100">
                            {trend.slope_per_week >= 0 ? '+' : ''}
                            {trend.slope_per_week.toFixed(2)}/wk
                          </span>
                          <p className="text-[10px] text-[#5f6368] dark:text-zinc-400">
                            {trend.slope_per_day !== null
                              ? `${trend.slope_per_day >= 0 ? '+' : ''}${trend.slope_per_day.toFixed(3)}/d`
                              : ''}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[#5f6368] dark:text-zinc-400">
                          Not fitted
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <TrendDirectionBadge direction={trend.trend_direction} />
                    </td>
                    <td className="py-2.5 px-2 max-w-[165px]">
                      {trend.breach_projection.status === 'projected' ? (
                        <div>
                          <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
                            {trend.breach_projection.projected_date}
                          </span>{' '}
                          <span className="text-[#785320] dark:text-[#d6b17a] font-medium">
                            ({Math.round(trend.breach_projection.days_remaining ?? 0)}d)
                          </span>
                          <p
                            className="text-[10px] text-[#5f6368] dark:text-zinc-400 truncate"
                            title={trend.breach_projection.ci_label ?? ''}
                          >
                            {trend.breach_projection.ci_label ??
                              'Assumes linear rate'}
                          </p>
                        </div>
                      ) : trend.breach_projection.status === 'no_threshold' ? (
                        <span className="text-[#5f6368] dark:text-zinc-400">
                          Unavailable — no threshold
                        </span>
                      ) : trend.breach_projection.status === 'non_increasing' ? (
                        <span className="text-[#2d5a45] dark:text-[#8ec4ab]">
                          No breach projected
                        </span>
                      ) : trend.breach_projection.status === 'already_breached' ? (
                        <span className="font-semibold text-[#7c3942] dark:text-[#d4969e]">
                          Already breached
                        </span>
                      ) : (
                        <span className="text-[#7c3942] dark:text-[#d4969e]">
                          Insufficient data (&lt;14 pts)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2">
                      <ConfidenceBadge
                        confidence={trend.confidence}
                        isUnreliable={trend.is_unreliable}
                      />
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <span className="font-medium text-[#1f1f1f] dark:text-zinc-100">
                        {trend.clean_points_count}/{trend.raw_points_count}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedResourceId(trend.resource_id)}
                        className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-3 py-1 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] cursor-pointer transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Tab 2: Excluded Outliers (>2σ) */}
        {activeTab === 'anomalies' ? (
          <div className="overflow-x-auto animate-fade-slide">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa]/70 dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                  <th className="py-2.5 px-3">Resource</th>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3 text-right">Value</th>
                  <th className="py-2.5 px-3 text-right">Expected</th>
                  <th className="py-2.5 px-3 text-right">Deviation</th>
                  <th className="py-2.5 px-3">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
                {narrative.excluded_anomalies.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 px-4 text-center text-[#5f6368] dark:text-zinc-400"
                    >
                      No observations deviated &gt; 2σ across active series.
                    </td>
                  </tr>
                ) : (
                  narrative.excluded_anomalies.map((anom) => (
                    <tr key={anom.anomaly_id}>
                      <td className="py-2.5 px-3 font-medium text-[#1f1f1f] dark:text-zinc-100">
                        {anom.resource}
                      </td>
                      <td className="py-2.5 px-3 text-[#5f6368] dark:text-zinc-400">
                        {anom.timestamp.slice(0, 10)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-[#1f1f1f] dark:text-zinc-100">
                        {anom.value.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#5f6368] dark:text-zinc-400">
                        {anom.expected_trend_value.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <StatusPill
                          label={`${anom.deviation_value >= 0 ? '+' : ''}${anom.deviation_value.toFixed(2)} (${anom.deviation_sigma.toFixed(2)}σ)`}
                          tone="amber"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-[#5f6368] dark:text-zinc-400">
                        {anom.reason}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : null}

        {/* Tab 3: Data Caveats */}
        {activeTab === 'caveats' ? (
          <div className="p-4 space-y-2 text-xs animate-fade-slide">
            {narrative.data_caveats.map((caveat, idx) => (
              <div
                key={idx}
                className="rounded-lg border-l-2 border-l-[#9aa0a6] dark:border-l-zinc-600 bg-[#f8f9fa] dark:bg-[#0d0d0f] px-3.5 py-2.5 text-[#444746] dark:text-zinc-300"
              >
                {caveat}
              </div>
            ))}
          </div>
        ) : null}

        {/* Tab 4: Narrative Brief & Markdown Export */}
        {activeTab === 'narrative' ? (
          <div className="p-4 space-y-4 animate-fade-slide">
            <form
              onSubmit={handleContextApply}
              className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end text-xs border-b border-[#e3e5e8] dark:border-[#242429] pb-4"
            >
              <label className="block">
                <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
                  Audience
                </span>
                <select
                  value={audience}
                  onChange={(e) => setAudience(e.target.value as AudienceRole)}
                  className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
                >
                  <option value="Infrastructure Leadership">
                    Infrastructure Leadership
                  </option>
                  <option value="Service Owners">Service Owners</option>
                  <option value="Capacity Review Board">
                    Capacity Review Board
                  </option>
                </select>
              </label>
              <label className="block">
                <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
                  System / Scope
                </span>
                <input
                  type="text"
                  value={systemContext}
                  onChange={(e) => setSystemContext(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
                />
              </label>
              <label className="block">
                <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
                  Period Window
                </span>
                <input
                  type="text"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
                />
              </label>
              <button
                type="submit"
                disabled={isSyncing}
                className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-4 py-1.5 text-xs font-medium text-[#1f1f1f] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] disabled:opacity-50 cursor-pointer transition-colors"
              >
                Update Framing
              </button>
            </form>

            <div className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] px-4 py-3 text-xs text-[#444746] dark:text-zinc-300">
              <strong className="text-[#1f1f1f] dark:text-zinc-100">
                Method Used:{' '}
              </strong>
              {narrative.method_used}
            </div>

            <p className="text-xs text-[#444746] dark:text-zinc-300 leading-relaxed">
              {narrative.executive_summary}
            </p>
          </div>
        ) : null}
      </section>

      <ResourceDetailDrawer
        trend={selectedTrend}
        onClose={() => setSelectedResourceId(null)}
      />
    </div>
  );
}
