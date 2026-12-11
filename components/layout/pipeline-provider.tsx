'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type {
  CsvImportPayload,
  DashboardContract,
  NarrativeContextUpdate,
  PipelineRun,
} from '@/types/pipeline';

export type SyncIntervalSeconds = 15 | 30 | 60;

interface PipelineContextValue {
  dashboard: DashboardContract;
  isSyncing: boolean;
  autoSyncEnabled: boolean;
  setAutoSyncEnabled: (enabled: boolean) => void;
  syncIntervalSec: SyncIntervalSeconds;
  setSyncIntervalSec: (seconds: SyncIntervalSeconds) => void;
  secondsUntilSync: number;
  secondsSinceSync: number | null;
  lastRunNotice: string | null;
  refreshDashboard: () => Promise<void>;
  triggerSyncCycle: (trigger?: 'manual_sync' | 'scheduled_poll') => Promise<PipelineRun | null>;
  importCsvExport: (payload: CsvImportPayload) => Promise<{
    ok: boolean;
    message: string;
  }>;
  updateNarrativeContext: (input: NarrativeContextUpdate) => Promise<void>;
  resetBaseline: () => Promise<void>;
  clearNotice: () => void;
}

const PipelineContext = createContext<PipelineContextValue | null>(null);

export function PipelineProvider({
  initialDashboard,
  children,
}: {
  initialDashboard: DashboardContract;
  children: React.ReactNode;
}) {
  const [dashboard, setDashboard] = useState<DashboardContract>(initialDashboard);
  const [isSyncing, setIsSyncing] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [syncIntervalSec, setSyncIntervalSecState] =
    useState<SyncIntervalSeconds>(15);
  const [secondsUntilSync, setSecondsUntilSync] = useState<number>(15);
  const [secondsSinceSync, setSecondsSinceSync] = useState<number | null>(null);
  const [lastRunNotice, setLastRunNotice] = useState<string | null>(null);

  const isSyncingRef = useRef(false);
  const lastSyncIsoRef = useRef(initialDashboard.overview.last_sync_timestamp);

  useEffect(() => {
    lastSyncIsoRef.current = dashboard.overview.last_sync_timestamp;
  }, [dashboard.overview.last_sync_timestamp]);

  const refreshDashboard = useCallback(async () => {
    const res = await fetch('/api/dashboard', { cache: 'no-store' });
    if (res.ok) {
      const next = (await res.json()) as DashboardContract;
      setDashboard(next);
    }
  }, []);

  const triggerSyncCycle = useCallback(
    async (trigger: 'manual_sync' | 'scheduled_poll' = 'manual_sync') => {
      if (isSyncingRef.current) return null;
      isSyncingRef.current = true;
      setIsSyncing(true);
      try {
        const res = await fetch('/api/pipeline/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trigger }),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          run: PipelineRun;
          ingestedFileName: string | null;
          dashboard: DashboardContract;
        };
        setDashboard(data.dashboard);
        setSecondsUntilSync(syncIntervalSec);
        setSecondsSinceSync(0);
        if (trigger === 'manual_sync' || data.ingestedFileName) {
          setLastRunNotice(data.run.summary);
        }
        return data.run;
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [syncIntervalSec]
  );

  const setSyncIntervalSec = useCallback((seconds: SyncIntervalSeconds) => {
    setSyncIntervalSecState(seconds);
    setSecondsUntilSync(seconds);
  }, []);

  // Live 1-second ticker for relative "last sync" time and automatic polling countdown
  useEffect(() => {
    const updateElapsed = () => {
      const lastMs = new Date(lastSyncIsoRef.current).getTime();
      if (!Number.isNaN(lastMs)) {
        setSecondsSinceSync(Math.max(0, Math.floor((Date.now() - lastMs) / 1000)));
      }
    };

    const initTimer = setTimeout(updateElapsed, 0);

    const intervalId = setInterval(() => {
      updateElapsed();
      if (!autoSyncEnabled || isSyncingRef.current) return;

      setSecondsUntilSync((prev) => {
        if (prev <= 1) {
          void triggerSyncCycle('scheduled_poll');
          return syncIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(intervalId);
    };
  }, [autoSyncEnabled, syncIntervalSec, triggerSyncCycle]);

  const importCsvExport = useCallback(
    async (payload: CsvImportPayload) => {
      isSyncingRef.current = true;
      setIsSyncing(true);
      try {
        const res = await fetch('/api/ingest/csv', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          return { ok: false, message: 'Failed to parse CSV payload.' };
        }
        const data = (await res.json()) as {
          run: PipelineRun;
          dashboard: DashboardContract;
        };
        setDashboard(data.dashboard);
        setSecondsUntilSync(syncIntervalSec);
        setSecondsSinceSync(0);
        setLastRunNotice(data.run.summary);
        return { ok: data.run.status !== 'failed', message: data.run.summary };
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
      }
    },
    [syncIntervalSec]
  );

  const updateNarrativeContext = useCallback(
    async (input: NarrativeContextUpdate) => {
      setIsSyncing(true);
      try {
        const res = await fetch('/api/narrative/context', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard: DashboardContract };
          setDashboard(data.dashboard);
          setLastRunNotice(`Updated narrative framing for ${input.audience}.`);
        }
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const resetBaseline = useCallback(async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/pipeline/reset', { method: 'POST' });
      if (res.ok) {
        const data = (await res.json()) as { dashboard: DashboardContract };
        setDashboard(data.dashboard);
        setSecondsUntilSync(syncIntervalSec);
        setSecondsSinceSync(0);
        setLastRunNotice('Restored baseline SharePoint utilization dataset.');
      }
    } finally {
      setIsSyncing(false);
    }
  }, [syncIntervalSec]);

  const clearNotice = useCallback(() => {
    setLastRunNotice(null);
  }, []);

  return (
    <PipelineContext.Provider
      value={{
        dashboard,
        isSyncing,
        autoSyncEnabled,
        setAutoSyncEnabled,
        syncIntervalSec,
        setSyncIntervalSec,
        secondsUntilSync,
        secondsSinceSync,
        lastRunNotice,
        refreshDashboard,
        triggerSyncCycle,
        importCsvExport,
        updateNarrativeContext,
        resetBaseline,
        clearNotice,
      }}
    >
      {children}
    </PipelineContext.Provider>
  );
}

export function usePipeline(): PipelineContextValue {
  const ctx = useContext(PipelineContext);
  if (!ctx) {
    throw new Error('usePipeline must be used inside PipelineProvider');
  }
  return ctx;
}
