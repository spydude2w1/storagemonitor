import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtitle: string;
  tone?: 'default' | 'warning' | 'success' | 'danger';
}

const ACCENT_TOP: Record<NonNullable<MetricCardProps['tone']>, string> = {
  default: 'border-t-[#d2d5da] dark:border-t-zinc-700',
  success: 'border-t-[#5c8d76] dark:border-t-[#6da087]',
  warning: 'border-t-[#b88b4a] dark:border-t-[#cfa86e]',
  danger: 'border-t-[#a8646e] dark:border-t-[#c98790]',
};

export function MetricCard({
  label,
  value,
  subtitle,
  tone = 'default',
}: MetricCardProps) {
  return (
    <div
      className={`bg-white dark:bg-[#111113] border border-[#e3e5e8] dark:border-[#242429] border-t-2 ${ACCENT_TOP[tone]} rounded-xl px-4 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-[#cdd0d5] dark:hover:border-[#323238] transition-all duration-200`}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-[#5f6368] dark:text-zinc-400">
        {label}
      </p>
      <p className="mt-1.5 text-[22px] leading-tight font-semibold text-[#1f1f1f] dark:text-zinc-100 tabular-nums whitespace-nowrap">
        {value}
      </p>
      <p className="mt-1 text-xs text-[#5f6368] dark:text-zinc-400 leading-relaxed">
        {subtitle}
      </p>
    </div>
  );
}
