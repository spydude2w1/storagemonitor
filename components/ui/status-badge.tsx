import React from 'react';
import type {
  ConfidenceLevel,
  ExportSourceFile,
  TrendDirection,
} from '@/types/pipeline';

type Tone = 'emerald' | 'blue' | 'amber' | 'rose' | 'slate';

const TONE_CLASSES: Record<Tone, string> = {
  emerald:
    'bg-[#eef5f1] text-[#2d5a45] border-[#cfe0d7] dark:bg-[#101c17] dark:text-[#8ec4ab] dark:border-[#21382e]',
  blue: 'bg-[#eff4fa] text-[#2e557d] border-[#cfdeee] dark:bg-[#111924] dark:text-[#93b5dc] dark:border-[#233347]',
  amber:
    'bg-[#fbf5eb] text-[#785320] border-[#ead8bc] dark:bg-[#1c160e] dark:text-[#d6b17a] dark:border-[#382c1c]',
  rose: 'bg-[#faf0f1] text-[#7c3942] border-[#ebd0d3] dark:bg-[#1c1114] dark:text-[#d4969e] dark:border-[#382127]',
  slate:
    'bg-[#f1f3f4] text-[#444746] border-[#dadce0] dark:bg-[#18181b] dark:text-zinc-300 dark:border-[#2e2e34]',
};

export function StatusPill({
  label,
  tone = 'slate',
}: {
  label: string;
  tone?: Tone;
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium rounded-full border whitespace-nowrap transition-colors ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

const CONFIDENCE_TONE: Record<ConfidenceLevel, Tone> = {
  High: 'emerald',
  Medium: 'blue',
  Low: 'amber',
};

export function ConfidenceBadge({
  confidence,
  isUnreliable = false,
}: {
  confidence: ConfidenceLevel;
  isUnreliable?: boolean;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <StatusPill
        label={confidence}
        tone={isUnreliable ? 'rose' : CONFIDENCE_TONE[confidence]}
      />
      {isUnreliable ? (
        <span className="text-[10px] font-medium text-[#7c3942] dark:text-[#d4969e]">
          Unreliable
        </span>
      ) : null}
    </div>
  );
}

const TREND_TONE: Record<TrendDirection, Tone> = {
  Increasing: 'amber',
  Decreasing: 'emerald',
  Stable: 'slate',
  'Insufficient Data': 'rose',
};

export function TrendDirectionBadge({ direction }: { direction: TrendDirection }) {
  return <StatusPill label={direction} tone={TREND_TONE[direction]} />;
}

const FILE_STATUS_MAP: Record<
  ExportSourceFile['processing_status'],
  { label: string; tone: Tone }
> = {
  completed: { label: 'Parsed Clean', tone: 'emerald' },
  completed_with_warnings: { label: 'With Warnings', tone: 'amber' },
  error: { label: 'Parse Error', tone: 'rose' },
};

export function FileStatusBadge({
  status,
}: {
  status: ExportSourceFile['processing_status'];
}) {
  const meta = FILE_STATUS_MAP[status];
  return <StatusPill label={meta.label} tone={meta.tone} />;
}
