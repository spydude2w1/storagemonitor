'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ExportSourceFile } from '@/types/pipeline';
import { FileStatusBadge } from '@/components/ui/status-badge';
import { formatBytes, formatUtcTimestamp } from '@/lib/format';

export function FileDetailClient({ file }: { file: ExportSourceFile }) {
  const [selectedResource, setSelectedResource] = useState<string>('all');

  const filteredRows = useMemo(() => {
    if (selectedResource === 'all') return file.raw_rows;
    return file.raw_rows.filter(
      (r) => `${r.resource} (${r.metric})` === selectedResource
    );
  }, [file.raw_rows, selectedResource]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs text-[#5f6368] dark:text-zinc-400 flex items-center gap-1.5">
            <Link
              href="/files"
              className="hover:text-[#1f1f1f] dark:hover:text-zinc-100 hover:underline"
            >
              Export Files
            </Link>
            <span>/</span>
            <span className="text-[#1f1f1f] dark:text-zinc-200 font-medium">
              {file.file_name}
            </span>
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
            {file.file_name}
          </h1>
        </div>
        <FileStatusBadge status={file.processing_status} />
      </div>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl p-5 space-y-3 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs tabular-nums">
          <div>
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Source Path
            </span>
            <span className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100 [overflow-wrap:anywhere] block">
              {file.source_path}
            </span>
          </div>
          <div>
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Hash &amp; Size
            </span>
            <span className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100 block">
              {file.content_hash} ({formatBytes(file.file_size_bytes)})
            </span>
          </div>
          <div>
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Ingested By / Time
            </span>
            <span className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100 block">
              {file.modified_by}
            </span>
            <span className="text-[11px] text-[#5f6368] dark:text-zinc-400">
              {formatUtcTimestamp(file.ingestion_timestamp)}
            </span>
          </div>
          <div>
            <span className="text-[#5f6368] dark:text-zinc-400 block">
              Parsed Summary
            </span>
            <span className="mt-0.5 font-medium text-[#1f1f1f] dark:text-zinc-100 block">
              {file.valid_rows}/{file.total_rows} valid ·{' '}
              {file.resources_detected.length} series
            </span>
          </div>
        </div>

        {file.parse_warnings.length > 0 ? (
          <div className="rounded-xl border-l-[3px] border-l-[#b88b4a] border border-[#ead8bc] dark:border-[#382c1c] bg-[#fbf5eb]/70 dark:bg-[#1c160e]/70 px-3.5 py-2.5 text-xs text-[#785320] dark:text-[#d6b17a] space-y-1">
            <p className="font-semibold">Parser Warnings:</p>
            {file.parse_warnings.map((w, idx) => (
              <p key={idx}>• {w}</p>
            ))}
          </div>
        ) : null}
      </section>

      <section className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="p-5 border-b border-[#e3e5e8] dark:border-[#242429] flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[15px] font-semibold text-[#1f1f1f] dark:text-zinc-100">
              Normalized Timestamped Observations ({filteredRows.length})
            </h2>
            <p className="text-xs text-[#5f6368] dark:text-zinc-400">
              Parsed rows feeding the OLS linear trend calculator.
            </p>
          </div>
          <select
            value={selectedResource}
            onChange={(e) => setSelectedResource(e.target.value)}
            className="rounded-full border border-[#dadce0] dark:border-[#323238] bg-white dark:bg-[#18181b] px-3 py-1.5 text-xs text-[#444746] dark:text-zinc-200 cursor-pointer"
          >
            <option value="all">All Resource Series</option>
            {file.resources_detected.map((res) => (
              <option key={res} value={res}>
                {res}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                <th className="py-2.5 px-3">Row</th>
                <th className="py-2.5 px-3">Resource</th>
                <th className="py-2.5 px-3">Metric</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3 text-right">Value</th>
                <th className="py-2.5 px-3 text-right">Threshold</th>
                <th className="py-2.5 px-3 text-right">Prior Baseline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
              {filteredRows.slice(0, 120).map((row) => (
                <tr key={`${row.row_number}-${row.resource}-${row.timestamp}`} className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors">
                  <td className="py-2 px-3 text-[#5f6368] dark:text-zinc-400">
                    #{row.row_number}
                  </td>
                  <td className="py-2 px-3 font-medium text-[#1f1f1f] dark:text-zinc-100">
                    {row.resource}
                  </td>
                  <td className="py-2 px-3 text-[#5f6368] dark:text-zinc-400">
                    {row.metric}
                  </td>
                  <td className="py-2 px-3 text-[#5f6368] dark:text-zinc-400">
                    {row.timestamp.slice(0, 10)}
                  </td>
                  <td className="py-2 px-3 text-right font-semibold text-[#1f1f1f] dark:text-zinc-100">
                    {row.value.toFixed(2)}
                    {row.unit ?? ''}
                  </td>
                  <td className="py-2 px-3 text-right text-[#5f6368] dark:text-zinc-400">
                    {row.threshold !== null
                      ? `${row.threshold}${row.unit ?? ''}`
                      : '—'}
                  </td>
                  <td className="py-2 px-3 text-right text-[#5f6368] dark:text-zinc-400">
                    {row.prior_baseline !== null
                      ? `${row.prior_baseline}${row.unit ?? ''}`
                      : '—'}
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
