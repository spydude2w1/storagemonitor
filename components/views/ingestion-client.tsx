'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { SectionHeader } from '@/components/ui/section-header';
import { StatusPill } from '@/components/ui/status-badge';
import { SAMPLE_PASTE_CSV } from '@/data/mock-utilization-exports';
import { formatBytes, formatCompactUtc, formatUtcTimestamp } from '@/lib/format';

export function IngestionClient() {
  const { dashboard, isSyncing, triggerSyncCycle, importCsvExport, resetBaseline } =
    usePipeline();
  const { source_status, recent_runs, overview } = dashboard;

  const [fileName, setFileName] = useState('custom_utilization_export.csv');
  const [csvText, setCsvText] = useState(SAMPLE_PASTE_CSV);
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [sourceMode, setSourceMode] = useState<'csv_paste' | 'csv_upload'>(
    'csv_paste'
  );
  const [importFeedback, setImportFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setFileName(file.name);
    setCsvText(text);
    setSourceMode('csv_upload');
    setImportFeedback(null);
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await importCsvExport({
      fileName,
      csvText,
      sourceMode,
      replaceExisting,
    });
    setImportFeedback(res);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
            Utilization Data Export &amp; SharePoint Ingestion
          </h1>
          <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
            Paste or upload a CSV utilization export directly, or monitor staged exports arriving from SharePoint.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void resetBaseline()}
            disabled={isSyncing}
            className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3.5 py-1.5 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] disabled:opacity-50 cursor-pointer transition-colors"
          >
            Reset Baseline
          </button>
          <button
            type="button"
            onClick={() => void triggerSyncCycle('manual_sync')}
            disabled={isSyncing}
            className="rounded-full bg-[#3a5a80] hover:bg-[#314e70] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white px-4 py-1.5 text-xs font-medium text-white disabled:opacity-60 cursor-pointer transition-colors shadow-xs"
          >
            {isSyncing
              ? 'Syncing...'
              : overview.staged_files_pending > 0
                ? `Ingest Queued SharePoint Export (${overview.staged_files_pending})`
                : 'Poll SharePoint Library'}
          </button>
        </div>
      </div>

      {/* Paste or Attach Utilization CSV Export */}
      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-4 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <SectionHeader
          title="Paste or Attach Utilization Data Export (CSV / TSV)"
          description="Required columns: resource, metric, timestamp, value. Optional: threshold, prior_baseline, unit."
          action={
            <button
              type="button"
              onClick={() => {
                setFileName('sample_erp_and_short_window.csv');
                setCsvText(SAMPLE_PASTE_CSV);
                setSourceMode('csv_paste');
                setImportFeedback(null);
              }}
              className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-3 py-1 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] cursor-pointer transition-colors"
            >
              Load Sample Export
            </button>
          }
        />

        <form onSubmit={handleImportSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
            <label className="block">
              <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
                Export Filename
              </span>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1.5 text-[#1f1f1f] dark:text-zinc-100"
              />
            </label>

            <label className="block">
              <span className="text-[#5f6368] dark:text-zinc-400 font-medium">
                Attach CSV / TSV File
              </span>
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="mt-1 block w-full text-xs text-[#5f6368] dark:text-zinc-400 file:mr-2.5 file:rounded-full file:border file:border-[#dadce0] dark:file:border-[#323238] file:bg-[#f8f9fa] dark:file:bg-[#18181b] file:px-3 file:py-1 file:text-xs file:font-medium file:text-[#444746] dark:file:text-zinc-200 hover:file:bg-[#f1f3f4] cursor-pointer"
              />
            </label>

            <label className="flex items-center gap-2 rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] px-3 py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={replaceExisting}
                onChange={(e) => setReplaceExisting(e.target.checked)}
                className="rounded border-[#dadce0] dark:border-[#323238]"
              />
              <span className="text-[#444746] dark:text-zinc-300 font-medium">
                Replace active telemetry dataset
              </span>
            </label>
          </div>

          <textarea
            rows={8}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setSourceMode('csv_paste');
            }}
            placeholder="resource,metric,timestamp,value,threshold,prior_baseline"
            className="w-full rounded-xl border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3.5 text-xs text-[#1f1f1f] dark:text-zinc-100 tabular-nums focus:border-[#5b7fa6] dark:focus:border-[#82a8d1] focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={isSyncing || !csvText.trim()}
                className="rounded-full bg-[#3a5a80] hover:bg-[#314e70] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white px-4 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer transition-colors"
              >
                Parse &amp; Recalculate Trends
              </button>
              <Link
                href="/"
                className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3.5 py-2 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] transition-colors"
              >
                Dashboard &rarr;
              </Link>
            </div>

            {importFeedback ? (
              <span
                className={`text-xs font-medium ${
                  importFeedback.ok
                    ? 'text-[#2d5a45] dark:text-[#8ec4ab]'
                    : 'text-[#7c3942] dark:text-[#d4969e]'
                }`}
              >
                {importFeedback.message}
              </span>
            ) : null}
          </div>
        </form>
      </section>

      {/* SharePoint Connector & Staged Drops */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <SectionHeader
            title="SharePoint Export Connector"
            description="Configured SharePoint library ingestion adapter."
            action={<StatusPill label="Connected" tone="emerald" />}
          />
          <dl className="grid grid-cols-1 gap-2.5 text-xs pt-1 sm:grid-cols-2">
            <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3">
              <dt className="text-[#5f6368] dark:text-zinc-400">SharePoint Site</dt>
              <dd className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100 [overflow-wrap:anywhere]">
                {source_status.site_url}
              </dd>
            </div>
            <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3">
              <dt className="text-[#5f6368] dark:text-zinc-400">
                Monitored Library
              </dt>
              <dd className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100 [overflow-wrap:anywhere]">
                {source_status.monitored_library}
              </dd>
            </div>
            <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3">
              <dt className="text-[#5f6368] dark:text-zinc-400">Deduplication</dt>
              <dd className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100">
                SHA-256 content hash
              </dd>
            </div>
            <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3 tabular-nums">
              <dt className="text-[#5f6368] dark:text-zinc-400">
                Next Scheduled Poll
              </dt>
              <dd className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100">
                {formatUtcTimestamp(source_status.next_poll_at)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <SectionHeader
            title="Queued SharePoint Incoming Exports"
            description="Pending regional exports waiting for ingestion cycles."
            action={
              <StatusPill
                label={`${source_status.staged_files_available.length} Queued`}
                tone={
                  source_status.staged_files_available.length > 0
                    ? 'blue'
                    : 'slate'
                }
              />
            }
          />
          {source_status.staged_files_available.length === 0 ? (
            <div className="rounded-lg border border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] p-3.5 text-xs text-[#5f6368] dark:text-zinc-400">
              All queued SharePoint exports have been ingested into the active telemetry dataset. Scheduled polls continue verifying SHA-256 hashes automatically.
            </div>
          ) : (
            <div className="divide-y divide-[#e3e5e8] dark:divide-[#242429] rounded-lg border border-[#e3e5e8] dark:border-[#242429] overflow-hidden">
              {source_status.staged_files_available.map((staged) => (
                <div
                  key={staged.file_id}
                  className="p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#1f1f1f] dark:text-zinc-100 truncate">
                      {staged.file_name}
                    </p>
                    <p className="text-[11px] text-[#5f6368] dark:text-zinc-400 truncate">
                      {staged.source_path}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums text-[11px] text-[#5f6368] dark:text-zinc-400">
                    <p className="font-medium text-[#1f1f1f] dark:text-zinc-200">
                      {formatBytes(staged.file_size_bytes)}
                    </p>
                    <p>{formatCompactUtc(staged.last_modified_timestamp)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Pipeline Run History */}
      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-5 border-b border-[#e3e5e8] dark:border-[#242429]">
          <SectionHeader
            title="Pipeline Execution History"
            description="Deterministic runs triggered by scheduled polling, manual sync, or CSV import."
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                <th className="py-2.5 px-3">Run ID &amp; Summary</th>
                <th className="py-2.5 px-3">Trigger</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Rows</th>
                <th className="py-2.5 px-3 text-right">Series</th>
                <th className="py-2.5 px-3 text-right">Outliers</th>
                <th className="py-2.5 px-3">Completed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
              {recent_runs.map((run) => (
                <tr
                  key={run.run_id}
                  className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors"
                >
                  <td className="py-3 px-3 font-medium text-[#1f1f1f] dark:text-zinc-100 max-w-[300px]">
                    <p>{run.run_id}</p>
                    <p className="text-[11px] font-normal text-[#5f6368] dark:text-zinc-400">
                      {run.summary}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 whitespace-nowrap">
                    {run.trigger}
                  </td>
                  <td className="py-3 px-3">
                    <StatusPill
                      label={
                        run.status === 'completed'
                          ? 'Completed'
                          : run.status === 'completed_with_warnings'
                            ? 'With Warnings'
                            : 'Failed'
                      }
                      tone={
                        run.status === 'completed'
                          ? 'emerald'
                          : run.status === 'completed_with_warnings'
                            ? 'amber'
                            : 'rose'
                      }
                    />
                  </td>
                  <td className="py-3 px-3 text-right text-[#1f1f1f] dark:text-zinc-100">{run.rows_parsed}</td>
                  <td className="py-3 px-3 text-right text-[#1f1f1f] dark:text-zinc-100">
                    {run.resources_analyzed}
                  </td>
                  <td className="py-3 px-3 text-right font-medium text-[#785320] dark:text-[#d6b17a]">
                    {run.anomalies_excluded}
                  </td>
                  <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 whitespace-nowrap">
                    {formatCompactUtc(run.completed_at)}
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
