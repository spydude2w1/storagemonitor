'use client';

import React, { useState } from 'react';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { SectionHeader } from '@/components/ui/section-header';
import { StatusPill } from '@/components/ui/status-badge';

const SWAP_POINTS = [
  {
    layer: '1. SharePoint / Export Ingestion Source',
    currentLayer:
      'SharePoint library connector + CSV upload/paste via lib/pipeline/csv-parser.ts',
    targetProduction:
      'Microsoft Graph API (/sites/{siteId}/drives/{driveId}/items) polling scheduled SharePoint Excel/CSV exports with SHA-256 deduplication.',
    envVars: 'SHAREPOINT_TENANT_ID, SHAREPOINT_CLIENT_ID, SHAREPOINT_SITE_ID, SHAREPOINT_DRIVE_ID',
  },
  {
    layer: '2. Deterministic Trend & Anomaly Engine',
    currentLayer: 'lib/pipeline/trend-math.ts (OLS regression, 2σ exclusion, breach CI)',
    targetProduction:
      'Runs identically in Node/TypeScript or mirrors into Python/SQL batch workers with identical 14-point, 2σ, and threshold guardrails.',
    envVars: 'Deterministic statistical math — zero unverified model dependencies',
  },
  {
    layer: '3. Persistence & API Contract',
    currentLayer: 'In-process repository implementing UtilizationDataSource (lib/data-source/index.ts)',
    targetProduction:
      'Implement ApiUtilizationDataSource backed by PostgreSQL/SQLite time-series storage and set PIPELINE_DATA_SOURCE=api.',
    envVars: 'PIPELINE_DATA_SOURCE=api, PIPELINE_API_BASE_URL',
  },
  {
    layer: '4. Narrative Export & MLOps Promotion',
    currentLayer: 'lib/pipeline/narrative-generator.ts + /ml-stage telemetry',
    targetProduction:
      'Publish daily Markdown/JSON narratives to leadership reports and log rolling RMSE/drift to MLflow before promoting seasonal models.',
    envVars: 'ML_CLASSIFIER_MODE, ML_CLASSIFIER_URL',
  },
];

export function ArchitectureClient() {
  const { dashboard } = usePipeline();
  const [showJson, setShowJson] = useState(false);

  const contractPreview = {
    overview: dashboard.overview,
    worker_state: dashboard.worker_state,
    method_used: dashboard.narrative.method_used,
    sample_resource_trend: dashboard.narrative.resource_trends[0]
      ? {
          resource: dashboard.narrative.resource_trends[0].resource,
          metric: dashboard.narrative.resource_trends[0].metric,
          current_value: dashboard.narrative.resource_trends[0].current_value,
          slope_per_week: dashboard.narrative.resource_trends[0].slope_per_week,
          trend_direction: dashboard.narrative.resource_trends[0].trend_direction,
          breach_projection:
            dashboard.narrative.resource_trends[0].breach_projection,
          confidence: dashboard.narrative.resource_trends[0].confidence,
        }
      : null,
    sample_excluded_anomaly: dashboard.narrative.excluded_anomalies[0] ?? null,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
            System Architecture &amp; Integration Guide
          </h1>
          <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
            Modular Next.js App Router scaffold separating UI presentation, deterministic trend math, and SharePoint ingestion adapters.
          </p>
        </div>
        <StatusPill label="Zero Unapproved Dependencies" tone="emerald" />
      </div>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {SWAP_POINTS.map((item) => (
          <div
            key={item.layer}
            className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-2.5 text-xs shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          >
            <h2 className="text-[15px] font-semibold text-[#1f1f1f] dark:text-zinc-100">
              {item.layer}
            </h2>
            <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400 block">
                Current Adapter Layer
              </span>
              <p className="mt-0.5 text-[#1f1f1f] dark:text-zinc-200">
                {item.currentLayer}
              </p>
            </div>
            <div className="rounded-lg border border-[#cfdeee] dark:border-[#233347] bg-[#eff4fa]/70 dark:bg-[#111924]/70 p-3">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#2e557d] dark:text-[#93b5dc] block">
                Target Production Integration
              </span>
              <p className="mt-0.5 text-[#1f1f1f] dark:text-zinc-200 leading-relaxed">
                {item.targetProduction}
              </p>
            </div>
            <p className="text-[11px] text-[#5f6368] dark:text-zinc-400">
              <strong>Env / Notes:</strong> {item.envVars}
            </p>
          </div>
        ))}
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <SectionHeader
          title="Exposed API Routes &amp; Module Map"
          description="Stable JSON contract ready for external SharePoint ingestion workers."
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
          <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3.5 space-y-1 text-[#444746] dark:text-zinc-300">
            <p className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
              Core Modules
            </p>
            <p>• <strong>lib/pipeline/trend-math.ts</strong> — OLS, 2σ anomaly exclusion, breach CI</p>
            <p>• <strong>lib/pipeline/csv-parser.ts</strong> — CSV/TSV parser &amp; header mapper</p>
            <p>• <strong>lib/pipeline/narrative-generator.ts</strong> — Markdown &amp; prose generator</p>
            <p>• <strong>lib/data-source/</strong> — Single swap point (`UtilizationDataSource`)</p>
          </div>
          <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3.5 space-y-1 text-[#444746] dark:text-zinc-300">
            <p className="font-semibold text-[#1f1f1f] dark:text-zinc-100">
              API Endpoints
            </p>
            <p>• <strong>GET /api/dashboard</strong> — Full `DashboardContract` + telemetry</p>
            <p>• <strong>POST /api/ingest/csv</strong> — Parse pasted or uploaded CSV export</p>
            <p>• <strong>POST /api/pipeline/run</strong> — Poll queued SharePoint exports</p>
            <p>• <strong>PATCH /api/narrative/context</strong> — Update audience &amp; period framing</p>
            <p>• <strong>GET /api/resources/[resourceId]</strong> — Time-series points &amp; residuals</p>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <SectionHeader
          title="Live Narrative Contract JSON Preview"
          description="Actual output returned by GET /api/dashboard."
          action={
            <button
              type="button"
              onClick={() => setShowJson((prev) => !prev)}
              className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-3.5 py-1 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] cursor-pointer transition-colors"
            >
              {showJson ? 'Hide JSON' : 'Show JSON'}
            </button>
          }
        />
        {showJson ? (
          <pre className="overflow-x-auto rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3.5 text-[11px] text-[#1f1f1f] dark:text-zinc-200 leading-relaxed">
            {JSON.stringify(contractPreview, null, 2)}
          </pre>
        ) : null}
      </section>
    </div>
  );
}
