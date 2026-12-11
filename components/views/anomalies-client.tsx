'use client';

import React, { useState } from 'react';
import type { ResourceTrendResult } from '@/types/pipeline';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { MetricCard } from '@/components/ui/metric-card';
import { SectionHeader } from '@/components/ui/section-header';
import { ConfidenceBadge, StatusPill } from '@/components/ui/status-badge';
import { ResourceDetailDrawer } from '@/components/dashboard/resource-detail-drawer';

export function AnomaliesClient() {
  const { dashboard } = usePipeline();
  const { narrative, overview } = dashboard;
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(
    null
  );

  const selectedTrend: ResourceTrendResult | null =
    narrative.resource_trends.find(
      (t) => t.resource_id === selectedResourceId
    ) ?? null;

  const flaggedSeries = narrative.resource_trends.filter(
    (t) =>
      !t.sufficient_data ||
      t.threshold === null ||
      t.is_unreliable ||
      t.excluded_anomalies_count > 0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
          Excluded Anomalies &amp; Data Caveats
        </h1>
        <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
          Full transparency audit: points deviating &gt; 2σ are excluded from slope fitting and reported separately alongside data caveats.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Anomalies Excluded"
          value={overview.anomalies_excluded_count}
          subtitle="Deviated > 2σ from initial OLS line"
          tone={overview.anomalies_excluded_count > 0 ? 'warning' : 'default'}
        />
        <MetricCard
          label="Insufficient Data"
          value={overview.insufficient_data_count}
          subtitle="< 14 observations or < 14 days"
          tone={overview.insufficient_data_count > 0 ? 'danger' : 'default'}
        />
        <MetricCard
          label="Missing Threshold"
          value={overview.missing_threshold_count}
          subtitle="Breach forecast withheld"
        />
        <MetricCard
          label="Low Confidence / Noisy"
          value={narrative.resource_trends.filter((t) => t.is_unreliable).length}
          subtitle="Marked unreliable explicitly"
        />
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-5 border-b border-[#e3e5e8] dark:border-[#242429]">
          <SectionHeader
            title={`Anomalies Excluded from Trend Calculation (${narrative.excluded_anomalies.length})`}
            description="Every outlier excluded by the >2σ residual filter is documented here with timestamp, value, and signed deviation."
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                <th className="py-2.5 px-3">Resource</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3 text-right">Observed</th>
                <th className="py-2.5 px-3 text-right">Expected</th>
                <th className="py-2.5 px-3 text-right">Deviation</th>
                <th className="py-2.5 px-3">Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
              {narrative.excluded_anomalies.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 px-4 text-center text-[#5f6368] dark:text-zinc-400"
                  >
                    No anomalies excluded across current series.
                  </td>
                </tr>
              ) : (
                narrative.excluded_anomalies.map((anom) => (
                  <tr
                    key={anom.anomaly_id}
                    className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors"
                  >
                    <td className="py-3 px-3 font-medium text-[#1f1f1f] dark:text-zinc-100">
                      {anom.resource}
                    </td>
                    <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 whitespace-nowrap">
                      {anom.timestamp.slice(0, 10)}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-[#1f1f1f] dark:text-zinc-100">
                      {anom.value.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right text-[#5f6368] dark:text-zinc-400">
                      {anom.expected_trend_value.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <StatusPill
                        label={`${anom.deviation_value >= 0 ? '+' : ''}${anom.deviation_value.toFixed(2)} (${anom.deviation_sigma.toFixed(2)}σ)`}
                        tone="amber"
                      />
                    </td>
                    <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 max-w-sm">
                      {anom.reason}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-5 border-b border-[#e3e5e8] dark:border-[#242429]">
          <SectionHeader
            title="Series With Guardrail Caveats"
            description="Resources affected by short windows, missing thresholds, high variance, or excluded anomalies."
          />
        </div>
        <div className="divide-y divide-[#e3e5e8] dark:divide-[#242429]">
          {flaggedSeries.map((trend) => (
            <div
              key={trend.resource_id}
              className="p-4 sm:px-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
                    {trend.resource} ({trend.metric})
                  </span>
                  <ConfidenceBadge
                    confidence={trend.confidence}
                    isUnreliable={trend.is_unreliable}
                  />
                </div>
                <ul className="space-y-0.5 text-[#5f6368] dark:text-zinc-400">
                  {trend.caveats.map((c, idx) => (
                    <li key={idx}>• {c}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => setSelectedResourceId(trend.resource_id)}
                className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-3.5 py-1.5 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] cursor-pointer shrink-0 transition-colors"
              >
                Inspect Chart &amp; Residuals
              </button>
            </div>
          ))}
        </div>
      </section>

      <ResourceDetailDrawer
        trend={selectedTrend}
        onClose={() => setSelectedResourceId(null)}
      />
    </div>
  );
}
