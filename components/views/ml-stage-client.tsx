'use client';

import React from 'react';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { MetricCard } from '@/components/ui/metric-card';
import { SectionHeader } from '@/components/ui/section-header';
import { ConfidenceBadge, StatusPill } from '@/components/ui/status-badge';

export function MlStageClient() {
  const { dashboard } = usePipeline();
  const trends = dashboard.narrative.resource_trends;

  const highConf = trends.filter((t) => t.confidence === 'High').length;
  const lowOrUnreliable = trends.filter((t) => t.is_unreliable).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
            MLOps &amp; Forecast Model Readiness
          </h1>
          <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
            Disciplined progression from deterministic OLS baseline to monitored seasonal/changepoint forecasting with explicit promotion gates.
          </p>
        </div>
        <StatusPill label="Deterministic OLS Active · ML Gated" tone="slate" />
      </div>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Active Baseline Engine"
          value="OLS + 2σ"
          subtitle="100% deterministic & reproducible"
          tone="success"
        />
        <MetricCard
          label="High-Confidence Series"
          value={highConf}
          subtitle="30+ clean pts & low residual σ"
        />
        <MetricCard
          label="Unreliable / Drift Candidates"
          value={lowOrUnreliable}
          subtitle="High variance or short window"
          tone={lowOrUnreliable > 0 ? 'warning' : 'default'}
        />
        <MetricCard
          label="Model Registry Status"
          value="Gated"
          subtitle="Seasonal ML promotion in Phase 2"
        />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-2.5 text-xs shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <SectionHeader
            title="Why Deterministic OLS First (Baseline Principle)"
            description="Every ML forecaster must beat a simple, auditable baseline on rolling backtest error before deployment."
          />
          <ul className="space-y-2 text-[#444746] dark:text-zinc-300 pt-1">
            <li>
              <strong>1. Zero Reproducibility Drift:</strong> Identical CSV / SharePoint exports produce identical slopes, anomalies, and breach dates on every run.
            </li>
            <li>
              <strong>2. Transparent Residual Auditing:</strong> Analysts can inspect exact residuals, σ, and R² rather than trusting opaque black-box forecasts.
            </li>
            <li>
              <strong>3. Hard Abstention Gate:</strong> When data falls below 14 points or variance exceeds σ &gt; 6.5, the pipeline explicitly refuses to project or marks Low confidence.
            </li>
          </ul>
        </div>

        <div className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-2.5 text-xs shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <SectionHeader
            title="Phase 2 MLOps Promotion Gates"
            description="Conditions required before promoting a non-linear or seasonal forecaster."
          />
          <ul className="space-y-2 text-[#444746] dark:text-zinc-300 pt-1">
            <li>
              <strong>1. Experiment Tracking:</strong> Log rolling-origin CV MAE / RMSE across 90+ days of SharePoint history against the OLS baseline in MLflow.
            </li>
            <li>
              <strong>2. Residual Drift Alerts:</strong> Trigger retraining or fallback to manual review whenever residual σ crosses 6.5 or data distribution shifts.
            </li>
            <li>
              <strong>3. Safe Fallback Contract:</strong> Any ML forecast service (`ML_CLASSIFIER_URL`) must emit confidence intervals and fall back to OLS/Insufficient-Data on weak calibration.
            </li>
          </ul>
        </div>
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-5 border-b border-[#e3e5e8] dark:border-[#242429]">
          <SectionHeader
            title="Per-Series Statistical Fit &amp; Drift Telemetry"
            description="Live diagnostics tracking sample coverage, residual standard error, R², and suitability for automated forecasting."
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                <th className="py-2.5 px-3">Resource &amp; Metric</th>
                <th className="py-2.5 px-3 text-right">Clean / Raw</th>
                <th className="py-2.5 px-3 text-right">R²</th>
                <th className="py-2.5 px-3 text-right">Residual σ</th>
                <th className="py-2.5 px-3 text-right">SE(slope)</th>
                <th className="py-2.5 px-3">Confidence</th>
                <th className="py-2.5 px-3">Diagnostic Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
              {trends.map((t) => (
                <tr
                  key={t.resource_id}
                  className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors"
                >
                  <td className="py-3 px-3">
                    <p className="font-medium text-[#1f1f1f] dark:text-zinc-100">
                      {t.resource}
                    </p>
                    <p className="text-[11px] text-[#5f6368] dark:text-zinc-400">
                      {t.metric}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-right text-[#1f1f1f] dark:text-zinc-100">
                    {t.clean_points_count}/{t.raw_points_count}
                  </td>
                  <td className="py-3 px-3 text-right text-[#444746] dark:text-zinc-300">
                    {t.r_squared !== null ? t.r_squared.toFixed(3) : '—'}
                  </td>
                  <td className="py-3 px-3 text-right font-medium text-[#1f1f1f] dark:text-zinc-100">
                    {t.residual_std_dev !== null
                      ? t.residual_std_dev.toFixed(2)
                      : '—'}
                  </td>
                  <td className="py-3 px-3 text-right text-[#444746] dark:text-zinc-300">
                    {t.slope_std_error !== null
                      ? t.slope_std_error.toFixed(4)
                      : '—'}
                  </td>
                  <td className="py-3 px-3">
                    <ConfidenceBadge
                      confidence={t.confidence}
                      isUnreliable={t.is_unreliable}
                    />
                  </td>
                  <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 max-w-sm">
                    {t.confidence_reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
