'use client';

import React, { useMemo, useState } from 'react';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { SectionHeader } from '@/components/ui/section-header';
import { ConfidenceBadge, StatusPill } from '@/components/ui/status-badge';
import {
  HIGH_CONFIDENCE_MIN_POINTS,
  LOW_VARIANCE_MAX_SIGMA,
  MIN_DATA_POINTS,
  MIN_SPAN_DAYS,
  MODERATE_VARIANCE_MAX_SIGMA,
} from '@/lib/pipeline/trend-math';

interface SimulatorInput {
  cleanPoints: string;
  spanDays: string;
  currentValue: string;
  threshold: string;
  slopePerWeek: string;
  residualSigma: string;
}

export function RulesClient() {
  const { dashboard } = usePipeline();
  const [sim, setSim] = useState<SimulatorInput>({
    cleanPoints: '32',
    spanDays: '31',
    currentValue: '73.9',
    threshold: '85',
    slopePerWeek: '2.17',
    residualSigma: '0.25',
  });

  const simResult = useMemo(() => {
    const pts = Number(sim.cleanPoints);
    const span = Number(sim.spanDays);
    const curr = Number(sim.currentValue);
    const thr = sim.threshold.trim() === '' ? null : Number(sim.threshold);
    const slopeWk = Number(sim.slopePerWeek);
    const sigma = Number(sim.residualSigma);

    if (
      !Number.isFinite(pts) ||
      !Number.isFinite(span) ||
      !Number.isFinite(curr) ||
      !Number.isFinite(slopeWk) ||
      !Number.isFinite(sigma)
    ) {
      return {
        sufficient: false,
        confidence: 'Low' as const,
        unreliable: true,
        outcome: 'Invalid numeric input in guardrail simulator.',
        formula: null,
      };
    }

    if (pts < MIN_DATA_POINTS || span < MIN_SPAN_DAYS) {
      return {
        sufficient: false,
        confidence: 'Low' as const,
        unreliable: true,
        outcome: `GRD-MIN-14 triggered: Insufficient data for trend (${pts} points, ${span} days; requires >= 14 points over >= 14 days).`,
        formula: null,
      };
    }

    const unreliable = sigma > MODERATE_VARIANCE_MAX_SIGMA;
    const confidence: 'High' | 'Medium' | 'Low' = unreliable
      ? 'Low'
      : pts >= HIGH_CONFIDENCE_MIN_POINTS && sigma <= LOW_VARIANCE_MAX_SIGMA
        ? 'High'
        : 'Medium';

    if (thr === null || !Number.isFinite(thr)) {
      return {
        sufficient: true,
        confidence,
        unreliable,
        outcome:
          'GRD-THR-REQ triggered: Threshold is missing — breach forecast cannot be calculated without an explicit capacity threshold.',
        formula: null,
      };
    }

    if (curr >= thr) {
      return {
        sufficient: true,
        confidence,
        unreliable,
        outcome: `Threshold already breached (${curr} >= ${thr}).`,
        formula: `current (${curr}) >= threshold (${thr})`,
      };
    }

    if (slopeWk <= 0.05) {
      return {
        sufficient: true,
        confidence,
        unreliable,
        outcome: 'No breach projected (stable or decreasing linear slope).',
        formula: `slope = ${slopeWk}/wk (<= +0.05/wk)`,
      };
    }

    const slopeDay = slopeWk / 7;
    const days = (thr - curr) / slopeDay;
    const projectedDate = new Date(Date.UTC(2026, 11, 10) + days * 86_400_000)
      .toISOString()
      .slice(0, 10);

    return {
      sufficient: true,
      confidence,
      unreliable,
      outcome: `Projected breach on ${projectedDate} (${Math.round(days)} days from 2026-12-10), assuming current linear rate continues unchanged.${unreliable ? ' Note: Low confidence — projection is unreliable.' : ''}`,
      formula: `2026-12-10 + (${thr} - ${curr}) / ${slopeDay.toFixed(4)}/day = ${projectedDate}`,
    };
  }, [sim]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
          Deterministic Method &amp; Analytical Guardrails
        </h1>
        <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
          Explicit mathematical gates guaranteeing identical inputs always yield identical trend projections with zero invented thresholds.
        </p>
      </div>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-5 border-b border-[#e3e5e8] dark:border-[#242429]">
          <SectionHeader
            title="Enforced Pipeline Guardrails"
            description="Deterministic rules executed on every utilization export before generating outputs."
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                <th className="py-2.5 px-3">Rule ID</th>
                <th className="py-2.5 px-3">Guardrail</th>
                <th className="py-2.5 px-3">Formal Specification</th>
                <th className="py-2.5 px-3">Enforcement Behavior</th>
                <th className="py-2.5 px-3">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs">
              {dashboard.guardrails.map((rule) => (
                <tr
                  key={rule.rule_id}
                  className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors"
                >
                  <td className="py-3 px-3 font-semibold text-[#1f1f1f] dark:text-zinc-100 whitespace-nowrap">
                    {rule.rule_id}
                  </td>
                  <td className="py-3 px-3 font-medium text-[#1f1f1f] dark:text-zinc-100 max-w-[180px]">
                    {rule.name}
                  </td>
                  <td className="py-3 px-3 max-w-[230px]">
                    <span className="inline-block rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] px-2.5 py-1 text-[11px] text-[#444746] dark:text-zinc-200">
                      {rule.specification}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 max-w-md">
                    {rule.enforcement}
                  </td>
                  <td className="py-3 px-3">
                    <StatusPill label="Active" tone="emerald" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <SectionHeader
          title="Interactive Breach Formula &amp; Guardrail Verifier"
          description="Test how the 14-point gate, missing-threshold guardrail, variance rubric, and linear breach formula respond to specific series parameters."
        />

        <div className="flex flex-wrap gap-2">
          {[
            {
              label: 'High Confidence',
              state: {
                cleanPoints: '32',
                spanDays: '31',
                currentValue: '73.9',
                threshold: '85',
                slopePerWeek: '2.17',
                residualSigma: '0.25',
              },
            },
            {
              label: '<14 Points Insufficient',
              state: {
                cleanPoints: '10',
                spanDays: '9',
                currentValue: '66.9',
                threshold: '75',
                slopePerWeek: '3.85',
                residualSigma: '0.1',
              },
            },
            {
              label: 'Missing Threshold',
              state: {
                cleanPoints: '31',
                spanDays: '30',
                currentValue: '56.7',
                threshold: '',
                slopePerWeek: '1.33',
                residualSigma: '0.2',
              },
            },
            {
              label: 'High Variance Unreliable',
              state: {
                cleanPoints: '20',
                spanDays: '19',
                currentValue: '73.7',
                threshold: '80',
                slopePerWeek: '1.54',
                residualSigma: '8.4',
              },
            },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setSim(preset.state)}
              className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-3 py-1 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] cursor-pointer transition-colors"
            >
              Preset: {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs tabular-nums">
          <label className="block">
            <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
              Clean Points
            </span>
            <input
              type="text"
              value={sim.cleanPoints}
              onChange={(e) => setSim({ ...sim, cleanPoints: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-2.5 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
            />
          </label>
          <label className="block">
            <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
              Span (Days)
            </span>
            <input
              type="text"
              value={sim.spanDays}
              onChange={(e) => setSim({ ...sim, spanDays: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-2.5 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
            />
          </label>
          <label className="block">
            <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
              Current Value
            </span>
            <input
              type="text"
              value={sim.currentValue}
              onChange={(e) => setSim({ ...sim, currentValue: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-2.5 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
            />
          </label>
          <label className="block">
            <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
              Threshold (opt)
            </span>
            <input
              type="text"
              value={sim.threshold}
              onChange={(e) => setSim({ ...sim, threshold: e.target.value })}
              placeholder="Blank = none"
              className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-2.5 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
            />
          </label>
          <label className="block">
            <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
              Slope (/week)
            </span>
            <input
              type="text"
              value={sim.slopePerWeek}
              onChange={(e) => setSim({ ...sim, slopePerWeek: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-2.5 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
            />
          </label>
          <label className="block">
            <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
              Residual σ
            </span>
            <input
              type="text"
              value={sim.residualSigma}
              onChange={(e) => setSim({ ...sim, residualSigma: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-2.5 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
            />
          </label>
        </div>

        <div className="rounded-xl border-l-[3px] border-l-[#5b7fa6] dark:border-l-[#82a8d1] border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-4 space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
              Confidence:
            </span>
            <ConfidenceBadge
              confidence={simResult.confidence}
              isUnreliable={simResult.unreliable}
            />
          </div>
          <p className="text-[#1f1f1f] dark:text-zinc-200 font-medium">
            {simResult.outcome}
          </p>
          {simResult.formula ? (
            <p className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-white dark:bg-[#111113] px-3 py-2 text-[11px] text-[#444746] dark:text-zinc-300 tabular-nums">
              Formula: {simResult.formula}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
