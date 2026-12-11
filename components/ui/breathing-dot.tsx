import React from 'react';

type DotTone = 'emerald' | 'blue' | 'amber' | 'rose';

const HALO_COLOR: Record<DotTone, string> = {
  emerald: 'bg-[#5c8d76] dark:bg-[#7fb299]',
  blue: 'bg-[#5b7fa6] dark:bg-[#82a8d1]',
  amber: 'bg-[#b88b4a] dark:bg-[#cfa86e]',
  rose: 'bg-[#a8646e] dark:bg-[#c98790]',
};

const CORE_COLOR: Record<DotTone, string> = {
  emerald: 'bg-[#487560] dark:bg-[#8fc1a7]',
  blue: 'bg-[#47698f] dark:bg-[#98b8dc]',
  amber: 'bg-[#997238] dark:bg-[#d6b27c]',
  rose: 'bg-[#8d4c56] dark:bg-[#d49aa2]',
};

export function BreathingDot({
  tone = 'emerald',
  active = true,
}: {
  tone?: DotTone;
  active?: boolean;
}) {
  return (
    <span className="relative inline-flex h-2.5 w-2.5 items-center justify-center shrink-0">
      {active ? (
        <span
          className={`absolute inline-flex h-full w-full rounded-full animate-pulse-slow ${HALO_COLOR[tone]}`}
        />
      ) : null}
      <span
        className={`relative inline-flex h-1.5 w-1.5 rounded-full ${CORE_COLOR[tone]}`}
      />
    </span>
  );
}
