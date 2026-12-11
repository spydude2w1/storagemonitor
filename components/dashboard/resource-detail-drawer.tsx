'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { ResourceTrendResult } from '@/types/pipeline';
import { CloseIcon } from '@/components/icons';
import {
  ConfidenceBadge,
  StatusPill,
  TrendDirectionBadge,
} from '@/components/ui/status-badge';
import { UtilizationTrendChart } from '@/components/charts/utilization-trend-chart';

export function ResourceDetailDrawer({
  trend,
  onClose,
}: {
  trend: ResourceTrendResult | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!trend) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [trend, onClose]);

  if (!trend || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Resource Trend Verification for ${trend.resource}`}
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-[2px] animate-backdrop-fade"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-3xl max-h-[88vh] bg-white dark:bg-[#111113] border border-[#dadce0] dark:border-[#242429] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-modal-in">
        {/* Sticky Modal Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] px-6 py-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
              Resource Trend &amp; Projection Verification
            </p>
            <h3 className="text-sm font-semibold text-[#1f1f1f] dark:text-zinc-100">
              {trend.resource} · {trend.metric}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#dadce0] dark:border-[#323238] p-1.5 text-[#5f6368] dark:text-zinc-400 hover:bg-[#f1f3f4] dark:hover:bg-[#18181b] hover:text-[#1f1f1f] dark:hover:text-zinc-100 cursor-pointer transition-colors"
            aria-label="Close resource detail popup"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Header Badges */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <TrendDirectionBadge direction={trend.trend_direction} />
              <ConfidenceBadge
                confidence={trend.confidence}
                isUnreliable={trend.is_unreliable}
              />
            </div>
            <span className="text-[#5f6368] dark:text-zinc-400">
              Source:{' '}
              <strong className="text-[#1f1f1f] dark:text-zinc-100">
                {trend.source_file}
              </strong>
            </span>
          </div>

          {/* Trend Scatter & OLS Line */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
              Least-Squares Linear Trend &amp; 2σ Anomaly Exclusion Plot
            </h4>
            <UtilizationTrendChart trend={trend} />
          </div>

          {/* Breach Projection Formula Box */}
          <div className="rounded-xl border-l-[3px] border-l-[#5b7fa6] dark:border-l-[#82a8d1] border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
                Breach Projection &amp; Confidence Interval
              </h4>
              <span className="text-[11px] text-[#5f6368] dark:text-zinc-400 tabular-nums">
                {trend.clean_points_count}/{trend.raw_points_count} clean pts ·{' '}
                {trend.span_days}d span
              </span>
            </div>
            <p className="font-medium text-[#1f1f1f] dark:text-zinc-100">
              {trend.breach_projection.summary_text}
            </p>
            {trend.breach_projection.formula_used ? (
              <p className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] px-3 py-2 text-[11px] text-[#444746] dark:text-zinc-200 tabular-nums">
                Formula: {trend.breach_projection.formula_used}
              </p>
            ) : null}
            {trend.breach_projection.ci_label ? (
              <p className="text-[11px] text-[#444746] dark:text-zinc-300 tabular-nums">
                {trend.breach_projection.ci_label}
              </p>
            ) : null}
            <p className="text-[11px] text-[#5f6368] dark:text-zinc-400">
              {trend.breach_projection.assumption_label}
            </p>
            <p className="text-[11px] text-[#5f6368] dark:text-zinc-400 border-t border-[#e3e5e8] dark:border-[#242429] pt-2">
              <strong>Confidence Rubric:</strong> {trend.confidence_reason}
            </p>
          </div>

          {/* Regression Diagnostics Strip */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
              OLS Statistical Diagnostics
            </h4>
            <dl className="grid grid-cols-2 sm:grid-cols-3 border border-[#e3e5e8] dark:border-[#242429] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#e3e5e8] dark:divide-[#242429] bg-white dark:bg-[#111113] text-xs tabular-nums overflow-hidden">
              <div className="p-3">
                <dt className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                  Current Value
                </dt>
                <dd className="font-semibold text-[#1f1f1f] dark:text-zinc-100 mt-0.5">
                  {trend.current_value.toFixed(2)}
                  {trend.unit}
                </dd>
              </div>
              <div className="p-3">
                <dt className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                  Slope (per week)
                </dt>
                <dd className="font-semibold text-[#1f1f1f] dark:text-zinc-100 mt-0.5">
                  {trend.slope_per_week !== null
                    ? `${trend.slope_per_week >= 0 ? '+' : ''}${trend.slope_per_week.toFixed(2)}/wk`
                    : 'Not fitted'}
                </dd>
              </div>
              <div className="p-3">
                <dt className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                  Residual Std Dev (σ)
                </dt>
                <dd className="font-semibold text-[#1f1f1f] dark:text-zinc-100 mt-0.5">
                  {trend.residual_std_dev !== null
                    ? trend.residual_std_dev.toFixed(2)
                    : '—'}
                </dd>
              </div>
              <div className="p-3 border-t border-[#e3e5e8] dark:border-[#242429]">
                <dt className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                  Slope (per day)
                </dt>
                <dd className="font-semibold text-[#1f1f1f] dark:text-zinc-100 mt-0.5">
                  {trend.slope_per_day !== null
                    ? `${trend.slope_per_day >= 0 ? '+' : ''}${trend.slope_per_day.toFixed(4)}/d`
                    : 'Not fitted'}
                </dd>
              </div>
              <div className="p-3 border-t border-[#e3e5e8] dark:border-[#242429]">
                <dt className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                  R² Fit
                </dt>
                <dd className="font-semibold text-[#1f1f1f] dark:text-zinc-100 mt-0.5">
                  {trend.r_squared !== null ? trend.r_squared.toFixed(3) : '—'}
                </dd>
              </div>
              <div className="p-3 border-t border-[#e3e5e8] dark:border-[#242429]">
                <dt className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                  Baseline Delta
                </dt>
                <dd className="font-semibold text-[#1f1f1f] dark:text-zinc-100 mt-0.5">
                  {trend.delta_vs_baseline !== null
                    ? `${trend.delta_vs_baseline >= 0 ? '+' : ''}${trend.delta_vs_baseline.toFixed(1)}${trend.unit}`
                    : 'No baseline'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Excluded Anomalies for this Resource */}
          {trend.excluded_anomalies.length > 0 ? (
            <div className="rounded-xl border-l-[3px] border-l-[#b88b4a] border border-[#ead8bc] dark:border-[#382c1c] bg-[#fbf5eb]/70 dark:bg-[#1c160e]/70 p-4 space-y-2 text-xs">
              <h4 className="font-semibold text-[#785320] dark:text-[#d6b17a]">
                Excluded &gt;2σ Anomalies ({trend.excluded_anomalies.length})
              </h4>
              {trend.excluded_anomalies.map((a) => (
                <div
                  key={a.anomaly_id}
                  className="rounded-lg border border-[#ead8bc] dark:border-[#382c1c] bg-white dark:bg-[#111113] px-3 py-2 tabular-nums"
                >
                  <div className="flex items-center justify-between font-medium text-[#1f1f1f] dark:text-zinc-100">
                    <span>{a.timestamp.slice(0, 10)}</span>
                    <span>
                      Value: {a.value.toFixed(2)}
                      {trend.unit} (Expected {a.expected_trend_value.toFixed(2)}
                      {trend.unit})
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#785320] dark:text-[#d6b17a]">
                    Deviation: {a.deviation_value >= 0 ? '+' : ''}
                    {a.deviation_value.toFixed(2)} ({a.deviation_sigma.toFixed(2)}σ) —{' '}
                    {a.reason}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {/* Timestamped Observations Table */}
          <div className="rounded-xl border border-[#e3e5e8] dark:border-[#242429] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#1f1f1f] dark:text-zinc-100">
                Timestamped Observations ({trend.points.length})
              </h4>
              <span className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                Chronological order
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-[#f8f9fa] dark:bg-[#0d0d0f] border-b border-[#e3e5e8] dark:border-[#242429] text-[10px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                  <tr>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3 text-right">Value</th>
                    <th className="py-2 px-3 text-right">Fitted</th>
                    <th className="py-2 px-3 text-right">Residual</th>
                    <th className="py-2 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-[11px] tabular-nums">
                  {trend.points.map((pt) => (
                    <tr
                      key={pt.row_number}
                      className={
                        pt.is_anomaly
                          ? 'bg-[#fbf5eb]/70 dark:bg-[#1c160e]/60'
                          : undefined
                      }
                    >
                      <td className="py-1.5 px-3 text-[#444746] dark:text-zinc-300">
                        {pt.timestamp.slice(0, 10)}
                      </td>
                      <td className="py-1.5 px-3 text-right font-medium text-[#1f1f1f] dark:text-zinc-100">
                        {pt.value.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-3 text-right text-[#5f6368] dark:text-zinc-400">
                        {pt.fitted_final !== null
                          ? pt.fitted_final.toFixed(2)
                          : '—'}
                      </td>
                      <td className="py-1.5 px-3 text-right text-[#5f6368] dark:text-zinc-400">
                        {pt.deviation_sigma !== null
                          ? `${pt.deviation_sigma.toFixed(2)}σ`
                          : '—'}
                      </td>
                      <td className="py-1.5 px-3 text-right">
                        <StatusPill
                          label={pt.is_anomaly ? 'Excluded >2σ' : 'Clean'}
                          tone={pt.is_anomaly ? 'amber' : 'emerald'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
