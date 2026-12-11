'use client';

import React from 'react';
import Link from 'next/link';
import { usePipeline } from '@/components/layout/pipeline-provider';
import { FileStatusBadge } from '@/components/ui/status-badge';
import { formatBytes, formatCompactUtc } from '@/lib/format';

export function FilesClient() {
  const { dashboard } = usePipeline();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#1f1f1f] dark:text-zinc-100">
          Ingested Utilization Export Files
        </h1>
        <p className="mt-0.5 text-xs text-[#5f6368] dark:text-zinc-400">
          SharePoint CSV drops and uploaded utilization exports parsed into canonical timestamped records.
        </p>
      </div>

      <div className="bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e3e5e8] dark:border-[#242429] bg-[#f8f9fa] dark:bg-[#0d0d0f] text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
                <th className="py-2.5 px-3">Export File &amp; Source</th>
                <th className="py-2.5 px-3">Size</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Rows</th>
                <th className="py-2.5 px-3 text-right">Series</th>
                <th className="py-2.5 px-3 text-right">Outliers</th>
                <th className="py-2.5 px-3">Ingested</th>
                <th className="py-2.5 px-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e3e5e8] dark:divide-[#242429] text-xs tabular-nums">
              {dashboard.files.map((file) => (
                <tr
                  key={file.file_id}
                  className="hover:bg-[#f8f9fa] dark:hover:bg-[#18181b]/70 transition-colors"
                >
                  <td className="py-3 px-3 max-w-[235px]">
                    <Link
                      href={`/files/${file.file_id}`}
                      className="font-medium text-[#1f1f1f] dark:text-zinc-100 hover:text-[#2e557d] dark:hover:text-[#93b5dc] hover:underline block truncate"
                      title={file.file_name}
                    >
                      {file.file_name}
                    </Link>
                    <p
                      className="mt-0.5 text-[11px] text-[#5f6368] dark:text-zinc-400 truncate"
                      title={file.source_path}
                    >
                      {file.source_path}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 whitespace-nowrap">
                    .{file.file_format} · {formatBytes(file.file_size_bytes)}
                  </td>
                  <td className="py-3 px-3">
                    <FileStatusBadge status={file.processing_status} />
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <span className="font-medium text-[#1f1f1f] dark:text-zinc-100">
                      {file.valid_rows}
                    </span>{' '}
                    / {file.total_rows}
                  </td>
                  <td className="py-3 px-3 text-right text-[#444746] dark:text-zinc-300">
                    {file.resources_detected.length}
                  </td>
                  <td className="py-3 px-3 text-right font-medium text-[#785320] dark:text-[#d6b17a]">
                    {file.anomalies_excluded}
                  </td>
                  <td className="py-3 px-3 text-[#5f6368] dark:text-zinc-400 whitespace-nowrap">
                    {formatCompactUtc(file.ingestion_timestamp)}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <Link
                      href={`/files/${file.file_id}`}
                      className="inline-block rounded-full border border-[#dadce0] dark:border-[#323238] bg-[#f8f9fa] dark:bg-[#18181b] px-3 py-1 text-xs font-medium text-[#444746] dark:text-zinc-200 hover:bg-[#f1f3f4] dark:hover:bg-[#222226] transition-colors"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
