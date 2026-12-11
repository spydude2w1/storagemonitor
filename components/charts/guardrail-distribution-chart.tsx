import React from 'react';
import type { GuardrailBreakdownItem } from '@/types/pipeline';

const BAR_COLORS: Record<GuardrailBreakdownItem['tone'], string> = {
  emerald: 'bg-[#5c8d76] dark:bg-[#7fb299]',
  amber: 'bg-[#b88b4a] dark:bg-[#cfa86e]',
  blue: 'bg-[#5b7fa6] dark:bg-[#82a8d1]',
  rose: 'bg-[#a8646e] dark:bg-[#c98790]',
  slate: 'bg-[#80868b] dark:bg-[#8e918f]',
};

const DOT_COLORS: Record<GuardrailBreakdownItem['tone'], string> = {
  emerald: 'bg-[#5c8d76] dark:bg-[#7fb299]',
  amber: 'bg-[#b88b4a] dark:bg-[#cfa86e]',
  blue: 'bg-[#5b7fa6] dark:bg-[#82a8d1]',
  rose: 'bg-[#a8646e] dark:bg-[#c98790]',
  slate: 'bg-[#80868b] dark:bg-[#8e918f]',
};

export function GuardrailDistributionChart({
  items,
  parseSuccessRate,
}: {
  items: GuardrailBreakdownItem[];
  parseSuccessRate: number;
}) {
  const total = Math.max(
    1,
    items.reduce((sum, item) => sum + item.count, 0)
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs tabular-nums">
        <span className="font-medium text-[#444746] dark:text-zinc-300">
          Rule &amp; Guardrail Outcomes ({total} active series)
        </span>
        <span className="font-semibold text-[#2d5a45] dark:text-[#8ec4ab]">
          {parseSuccessRate}% parse rate
        </span>
      </div>

      <div className="h-3 w-full rounded-full bg-[#f1f3f4] dark:bg-[#18181b] overflow-hidden flex p-0.5">
        {items
          .filter((item) => item.count > 0)
          .map((item) => (
            <div
              key={item.id}
              className={`h-full ${BAR_COLORS[item.tone]} border-r border-white dark:border-[#111113] last:border-r-0 first:rounded-l-full last:rounded-r-full transition-[width] duration-300`}
              style={{ width: `${(item.count / total) * 100}%` }}
              title={`${item.label}: ${item.count}`}
            />
          ))}
      </div>

      <div className="space-y-1.5 text-xs">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 py-0.5"
            title={item.detail}
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${DOT_COLORS[item.tone]}`}
              />
              <span className="text-[#444746] dark:text-zinc-300">
                {item.label}
              </span>
            </span>
            <span className="font-semibold text-[#1f1f1f] dark:text-zinc-100 tabular-nums shrink-0">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
