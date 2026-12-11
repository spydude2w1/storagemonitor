import type {
  ActivityEvent,
  AudienceRole,
  CsvImportPayload,
  DashboardContract,
  ExportSourceFile,
  GuardrailBreakdownItem,
  IngestionThroughputPoint,
  NarrativeContextUpdate,
  PipelineRun,
  ResourceTrendResult,
  UtilizationObservationRaw,
} from '@/types/pipeline';
import {
  DETERMINISTIC_GUARDRAILS,
  INITIAL_SHAREPOINT_EXPORT,
  STAGED_SHAREPOINT_EXPORTS,
  type MockExportBundle,
} from '@/data/mock-utilization-exports';
import { parseUtilizationCsv, type ParsedCsvExportResult } from '@/lib/pipeline/csv-parser';
import { analyzeResourceSeries } from '@/lib/pipeline/trend-math';
import { buildUtilizationNarrative } from '@/lib/pipeline/narrative-generator';
import type { UtilizationDataSource } from '@/lib/data-source/contract';

interface StoredExportEntry {
  file: ExportSourceFile;
}

interface MockUtilizationState {
  exports: StoredExportEntry[];
  stagedExports: MockExportBundle[];
  runs: PipelineRun[];
  activityFeed: ActivityEvent[];
  audience: AudienceRole;
  systemContext: string;
  periodLabel: string;
  lastSyncTimestamp: string;
  runCounter: number;
  rowsEvaluatedTotal: number;
  currentPhaseIndex: number;
}

const WORKER_HEARTBEAT_PHASES = [
  'Monitoring SharePoint library · Worker active',
  'Scanning new files and telemetry drops · No manual intervention required',
  'OLS regression & 2σ filter standing by · Waiting for next ingestion cycle',
];

declare global {
  var __utilizationTrendMockStore: MockUtilizationState | undefined;
}

function buildSourceFileFromCsv(params: {
  fileId: string;
  fileName: string;
  sourcePath: string;
  sourceSystem: ExportSourceFile['source_system'];
  modifiedBy: string;
  contentHash: string;
  csvText: string;
  timestamp: string;
  fileSizeBytes?: number;
}): { file: ExportSourceFile; parseResult: ParsedCsvExportResult } {
  const parseResult = parseUtilizationCsv(params.csvText);
  const resourcesDetected = Array.from(
    new Set(parseResult.observations.map((o) => `${o.resource} (${o.metric})`))
  );

  // Compute anomalies count for this file's resource series
  const grouped = groupObservations(parseResult.observations);
  let anomaliesCount = 0;
  for (const group of grouped.values()) {
    const analyzed = analyzeResourceSeries({
      resource: group[0].resource,
      metric: group[0].metric,
      sourceFile: params.fileName,
      observations: group,
    });
    anomaliesCount += analyzed.excluded_anomalies_count;
  }

  const file: ExportSourceFile = {
    file_id: params.fileId,
    source_system: params.sourceSystem,
    source_path: params.sourcePath,
    file_name: params.fileName,
    file_format: 'csv',
    file_size_bytes: params.fileSizeBytes ?? params.csvText.length,
    content_hash: params.contentHash,
    ingestion_timestamp: params.timestamp,
    modified_by: params.modifiedBy,
    processing_status:
      parseResult.validRows === 0
        ? 'error'
        : parseResult.malformedRows > 0 || parseResult.warnings.length > 0
          ? 'completed_with_warnings'
          : 'completed',
    resources_detected: resourcesDetected,
    total_rows: parseResult.totalLines,
    valid_rows: parseResult.validRows,
    malformed_rows: parseResult.malformedRows,
    anomalies_excluded: anomaliesCount,
    parse_warnings: parseResult.warnings,
    raw_rows: parseResult.observations,
  };

  return { file, parseResult };
}

function groupObservations(
  observations: UtilizationObservationRaw[]
): Map<string, UtilizationObservationRaw[]> {
  const map = new Map<string, UtilizationObservationRaw[]>();
  for (const obs of observations) {
    const key = `${obs.resource}:::${obs.metric}`;
    const bucket = map.get(key) ?? [];
    bucket.push(obs);
    map.set(key, bucket);
  }
  return map;
}

function computeAllResourceTrends(state: MockUtilizationState): ResourceTrendResult[] {
  const combined = new Map<
    string,
    { sourceFile: string; observations: UtilizationObservationRaw[] }
  >();

  for (const entry of state.exports) {
    for (const obs of entry.file.raw_rows) {
      const key = `${obs.resource}:::${obs.metric}`;
      const existing = combined.get(key);
      if (existing) {
        existing.observations.push(obs);
        existing.sourceFile = entry.file.file_name;
      } else {
        combined.set(key, {
          sourceFile: entry.file.file_name,
          observations: [obs],
        });
      }
    }
  }

  const trends: ResourceTrendResult[] = [];
  for (const group of combined.values()) {
    trends.push(
      analyzeResourceSeries({
        resource: group.observations[0].resource,
        metric: group.observations[0].metric,
        sourceFile: group.sourceFile,
        observations: group.observations,
      })
    );
  }

  // Sort deterministic priority: nearest projected breach first, then insufficient/no threshold, then stable
  const rankStatus = (t: ResourceTrendResult): number => {
    if (t.breach_projection.status === 'already_breached') return 0;
    if (t.breach_projection.status === 'projected') return 1;
    if (t.breach_projection.status === 'no_threshold') return 2;
    if (t.breach_projection.status === 'insufficient_data') return 3;
    return 4;
  };

  return trends.sort((a, b) => {
    const rDiff = rankStatus(a) - rankStatus(b);
    if (rDiff !== 0) return rDiff;
    if (
      a.breach_projection.days_remaining !== null &&
      b.breach_projection.days_remaining !== null
    ) {
      return a.breach_projection.days_remaining - b.breach_projection.days_remaining;
    }
    return a.resource.localeCompare(b.resource);
  });
}

function buildThroughputSeries(
  trends: ResourceTrendResult[]
): IngestionThroughputPoint[] {
  const byDate = new Map<string, { obs: number; anom: number }>();

  for (const trend of trends) {
    for (const pt of trend.points) {
      const day = pt.timestamp.slice(0, 10);
      const entry = byDate.get(day) ?? { obs: 0, anom: 0 };
      entry.obs += 1;
      if (pt.is_anomaly) entry.anom += 1;
      byDate.set(day, entry);
    }
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, counts]) => ({
      date,
      observations_count: counts.obs,
      anomalies_count: counts.anom,
    }));
}

function buildGuardrailBreakdown(
  trends: ResourceTrendResult[]
): GuardrailBreakdownItem[] {
  const cleanPassing = trends.filter(
    (t) =>
      t.sufficient_data &&
      !t.is_unreliable &&
      t.breach_projection.status !== 'projected' &&
      t.breach_projection.status !== 'already_breached' &&
      t.threshold !== null
  ).length;

  const breachProjected = trends.filter(
    (t) =>
      (t.breach_projection.status === 'projected' ||
        t.breach_projection.status === 'already_breached') &&
      !t.is_unreliable
  ).length;

  const unreliable = trends.filter(
    (t) => t.sufficient_data && t.is_unreliable
  ).length;

  const noThreshold = trends.filter(
    (t) => t.sufficient_data && t.threshold === null
  ).length;

  const insufficient = trends.filter((t) => !t.sufficient_data).length;

  return [
    {
      id: 'on-track',
      label: 'On-Track / Non-Increasing',
      count: cleanPassing,
      tone: 'emerald',
      detail: 'Sufficient data, defined threshold, stable or declining trend',
    },
    {
      id: 'breach-projected',
      label: 'Linear Breach Projected',
      count: breachProjected,
      tone: 'amber',
      detail: 'High/Medium confidence upward trajectory toward threshold',
    },
    {
      id: 'no-threshold',
      label: 'No Threshold Defined',
      count: noThreshold,
      tone: 'blue',
      detail: 'Trend fitted; breach forecast withheld per threshold guardrail',
    },
    {
      id: 'unreliable',
      label: 'High Variance (Low Conf.)',
      count: unreliable,
      tone: 'rose',
      detail: 'Residual σ > 6.5; flagged unreliable explicitly',
    },
    {
      id: 'insufficient',
      label: 'Insufficient Data (<14 pts)',
      count: insufficient,
      tone: 'slate',
      detail: 'Below 14-point / 14-day minimum; slope withheld',
    },
  ];
}

function buildDashboard(state: MockUtilizationState): DashboardContract {
  const trends = computeAllResourceTrends(state);
  const narrative = buildUtilizationNarrative({
    trends,
    audience: state.audience,
    systemContext: state.systemContext,
    periodLabel: state.periodLabel,
    generatedAt: state.lastSyncTimestamp,
  });

  const files = state.exports.map((e) => e.file);
  const totalObservations = files.reduce((sum, f) => sum + f.valid_rows, 0);
  const totalRawLines = files.reduce((sum, f) => sum + Math.max(f.total_rows, f.valid_rows), 0);
  const parseSuccessRate =
    totalRawLines > 0
      ? Number(((totalObservations / totalRawLines) * 100).toFixed(1))
      : 100;

  const hasParseWarnings = files.some((f) => f.parse_warnings.length > 0);
  const insufficientCount = trends.filter((t) => !t.sufficient_data).length;
  const missingThresholdCount = trends.filter((t) => t.threshold === null).length;
  const breachProjectedCount = trends.filter(
    (t) =>
      t.breach_projection.status === 'projected' ||
      t.breach_projection.status === 'already_breached'
  ).length;

  const nextPollAt = new Date(
    new Date(state.lastSyncTimestamp).getTime() + 15 * 1000
  ).toISOString();

  return {
    overview: {
      total_resources_monitored: trends.length,
      sufficient_trend_count: trends.length - insufficientCount,
      insufficient_data_count: insufficientCount,
      breach_projected_count: breachProjectedCount,
      missing_threshold_count: missingThresholdCount,
      anomalies_excluded_count: narrative.excluded_anomalies.length,
      total_observations_parsed: totalObservations,
      exports_ingested_count: files.length,
      staged_files_pending: state.stagedExports.length,
      last_sync_timestamp: state.lastSyncTimestamp,
      pipeline_health: hasParseWarnings ? 'warning' : 'healthy',
    },
    worker_state: {
      status: 'active',
      phase_label:
        WORKER_HEARTBEAT_PHASES[
          state.currentPhaseIndex % WORKER_HEARTBEAT_PHASES.length
        ],
      substatus_label: `OLS + 2σ engine verified ${totalObservations.toLocaleString()} observations across ${trends.length} series`,
      rows_evaluated_total: state.rowsEvaluatedTotal,
      parse_success_rate_pct: parseSuccessRate,
      poll_count: state.runCounter,
    },
    throughput_series: buildThroughputSeries(trends),
    guardrail_breakdown: buildGuardrailBreakdown(trends),
    activity_feed: [...state.activityFeed],
    source_status: {
      connector_name: 'SharePoint Storage Utilization Connector',
      mode: 'mock_sharepoint_export',
      site_url: 'https://corp.sharepoint.com/sites/GlobalOps-Storage',
      monitored_library: '/Shared Documents/{Utilization-Exports,Incoming}',
      poll_interval_seconds: 15,
      next_poll_at: nextPollAt,
      auth_scope: 'Site.Read.Selected (Least-Privilege Scope)',
      staged_files_available: state.stagedExports.map((s) => ({
        file_id: s.file_id,
        file_name: s.file_name,
        source_path: s.source_path,
        file_size_bytes: s.file_size_bytes,
        last_modified_timestamp: '2026-12-10T08:25:00Z',
      })),
    },
    narrative,
    files: [...files].sort((a, b) =>
      b.ingestion_timestamp.localeCompare(a.ingestion_timestamp)
    ),
    recent_runs: [...state.runs],
    guardrails: DETERMINISTIC_GUARDRAILS,
  };
}

function pushActivity(
  state: MockUtilizationState,
  event: Omit<ActivityEvent, 'event_id'>
) {
  state.activityFeed.unshift({
    ...event,
    event_id: `evt-${Date.now()}-${state.runCounter}-${state.activityFeed.length}`,
  });
  if (state.activityFeed.length > 14) {
    state.activityFeed.length = 14;
  }
}

function createSeededState(): MockUtilizationState {
  const seedTs = new Date().toISOString();
  const { file } = buildSourceFileFromCsv({
    fileId: INITIAL_SHAREPOINT_EXPORT.file_id,
    fileName: INITIAL_SHAREPOINT_EXPORT.file_name,
    sourcePath: INITIAL_SHAREPOINT_EXPORT.source_path,
    sourceSystem: 'sharepoint_mock',
    modifiedBy: INITIAL_SHAREPOINT_EXPORT.modified_by,
    contentHash: INITIAL_SHAREPOINT_EXPORT.content_hash,
    csvText: INITIAL_SHAREPOINT_EXPORT.csv_text,
    timestamp: seedTs,
    fileSizeBytes: INITIAL_SHAREPOINT_EXPORT.file_size_bytes,
  });

  const initialRun: PipelineRun = {
    run_id: 'RUN-20261210-001',
    trigger: 'initial_seed',
    started_at: seedTs,
    completed_at: seedTs,
    duration_ms: 42,
    status: 'completed',
    files_scanned: 1,
    rows_parsed: file.valid_rows,
    resources_analyzed: file.resources_detected.length,
    anomalies_excluded: file.anomalies_excluded,
    summary: `Ingested ${file.file_name} (${file.valid_rows} observations across ${file.resources_detected.length} resources; ${file.anomalies_excluded} >2σ anomalies isolated).`,
    warnings: [],
  };

  const activityFeed: ActivityEvent[] = [
    {
      event_id: 'evt-seed-4',
      timestamp: seedTs,
      stage: 'health',
      message: 'Worker active · Waiting for next SharePoint sync cycle',
      tone: 'emerald',
    },
    {
      event_id: 'evt-seed-3',
      timestamp: seedTs,
      stage: 'anomaly',
      message: `2σ filter isolated ${file.anomalies_excluded} outlier observations from linear slope fits`,
      tone: 'amber',
    },
    {
      event_id: 'evt-seed-2',
      timestamp: seedTs,
      stage: 'regression',
      message: `OLS engine evaluated ${file.valid_rows} normalized telemetry rows across ${file.resources_detected.length} series`,
      tone: 'blue',
    },
    {
      event_id: 'evt-seed-1',
      timestamp: seedTs,
      stage: 'ingestion',
      message: `Discovered and parsed ${file.file_name} from /GlobalOps-Storage`,
      tone: 'emerald',
    },
  ];

  return {
    exports: [{ file }],
    stagedExports: STAGED_SHAREPOINT_EXPORTS.map((s) => ({ ...s })),
    runs: [initialRun],
    activityFeed,
    audience: 'Infrastructure Leadership',
    systemContext: 'Global Enterprise IT & Manufacturing Storage Volumes',
    periodLabel: 'Nov 8 – Dec 11, 2026',
    lastSyncTimestamp: seedTs,
    runCounter: 1,
    rowsEvaluatedTotal: file.valid_rows,
    currentPhaseIndex: 0,
  };
}

function getStore(): MockUtilizationState {
  if (!globalThis.__utilizationTrendMockStore) {
    globalThis.__utilizationTrendMockStore = createSeededState();
  }
  return globalThis.__utilizationTrendMockStore;
}

export class MockUtilizationDataSource implements UtilizationDataSource {
  async getDashboard(): Promise<DashboardContract> {
    return buildDashboard(getStore());
  }

  async getResourceDetail(resourceId: string): Promise<ResourceTrendResult | null> {
    const trends = computeAllResourceTrends(getStore());
    return trends.find((t) => t.resource_id === resourceId) ?? null;
  }

  async getFileDetail(fileId: string): Promise<ExportSourceFile | null> {
    const found = getStore().exports.find((e) => e.file.file_id === fileId);
    return found ? found.file : null;
  }

  async runSyncCycle(trigger: 'manual_sync' | 'scheduled_poll' = 'manual_sync'): Promise<{
    run: PipelineRun;
    ingestedFileName: string | null;
    dashboard: DashboardContract;
  }> {
    const state = getStore();
    const startedAt = new Date().toISOString();
    state.runCounter += 1;
    state.currentPhaseIndex += 1;
    const runId = `RUN-20261210-${String(state.runCounter).padStart(3, '0')}`;

    const nextStaged = state.stagedExports.shift();
    if (!nextStaged) {
      const completedAt = new Date().toISOString();
      const currentTrends = computeAllResourceTrends(state);
      const totalVerified = state.exports.reduce((sum, e) => sum + e.file.valid_rows, 0);
      state.rowsEvaluatedTotal += totalVerified;

      const run: PipelineRun = {
        run_id: runId,
        trigger,
        started_at: startedAt,
        completed_at: completedAt,
        duration_ms: 16,
        status: 'completed',
        files_scanned: state.exports.length,
        rows_parsed: totalVerified,
        resources_analyzed: currentTrends.length,
        anomalies_excluded: 0,
        summary: `SharePoint delta poll complete · ${totalVerified} observations hash-verified across ${currentTrends.length} series (pipeline healthy).`,
        warnings: [],
      };
      state.runs.unshift(run);
      if (state.runs.length > 20) state.runs.length = 20;
      state.lastSyncTimestamp = completedAt;

      pushActivity(state, {
        timestamp: completedAt,
        stage: 'discovery',
        message: `Scanned SharePoint /GlobalOps-Storage · ${totalVerified} observations verified, no hash changes`,
        tone: 'slate',
      });

      return {
        run,
        ingestedFileName: null,
        dashboard: buildDashboard(state),
      };
    }

    const completedAt = new Date().toISOString();
    const { file } = buildSourceFileFromCsv({
      fileId: nextStaged.file_id,
      fileName: nextStaged.file_name,
      sourcePath: nextStaged.source_path,
      sourceSystem: 'sharepoint_mock',
      modifiedBy: nextStaged.modified_by,
      contentHash: nextStaged.content_hash,
      csvText: nextStaged.csv_text,
      timestamp: completedAt,
      fileSizeBytes: nextStaged.file_size_bytes,
    });

    state.exports.unshift({ file });
    state.lastSyncTimestamp = completedAt;
    state.rowsEvaluatedTotal += file.valid_rows;

    const run: PipelineRun = {
      run_id: runId,
      trigger,
      started_at: startedAt,
      completed_at: completedAt,
      duration_ms: 28,
      status: file.parse_warnings.length > 0 ? 'completed_with_warnings' : 'completed',
      files_scanned: state.exports.length,
      rows_parsed: file.valid_rows,
      resources_analyzed: file.resources_detected.length,
      anomalies_excluded: file.anomalies_excluded,
      summary: `Ingested ${file.file_name} (${file.valid_rows} observations across ${file.resources_detected.length} resources; ${file.anomalies_excluded} >2σ anomalies excluded).`,
      warnings: file.parse_warnings,
    };

    state.runs.unshift(run);
    if (state.runs.length > 20) state.runs.length = 20;

    pushActivity(state, {
      timestamp: completedAt,
      stage: 'ingestion',
      message: `Ingested ${file.file_name} (+${file.valid_rows} rows, ${file.anomalies_excluded} outlier excluded)`,
      tone: 'blue',
    });

    return {
      run,
      ingestedFileName: file.file_name,
      dashboard: buildDashboard(state),
    };
  }

  async importCsvExport(payload: CsvImportPayload): Promise<{
    parseResult: ParsedCsvExportResult;
    file: ExportSourceFile;
    run: PipelineRun;
    dashboard: DashboardContract;
  }> {
    const state = getStore();
    const startedAt = new Date().toISOString();
    state.runCounter += 1;
    const runId = `RUN-20261210-${String(state.runCounter).padStart(3, '0')}`;
    const fileId = `csv-imp-${Date.now()}`;

    const cleanName = payload.fileName.trim() || 'manual_utilization_export.csv';
    const { file, parseResult } = buildSourceFileFromCsv({
      fileId,
      fileName: cleanName,
      sourcePath: `/manual-import/${cleanName}`,
      sourceSystem: payload.sourceMode,
      modifiedBy: 'analyst@corp-global.internal',
      contentHash: `len:${payload.csvText.length}`,
      csvText: payload.csvText,
      timestamp: startedAt,
    });

    if (payload.replaceExisting) {
      state.exports = [{ file }];
      state.stagedExports = [];
    } else {
      state.exports.unshift({ file });
    }

    const completedAt = new Date().toISOString();
    state.lastSyncTimestamp = completedAt;

    const run: PipelineRun = {
      run_id: runId,
      trigger: payload.sourceMode,
      started_at: startedAt,
      completed_at: completedAt,
      duration_ms: 19,
      status:
        parseResult.validRows === 0
          ? 'failed'
          : parseResult.warnings.length > 0
            ? 'completed_with_warnings'
            : 'completed',
      files_scanned: state.exports.length,
      rows_parsed: parseResult.validRows,
      resources_analyzed: file.resources_detected.length,
      anomalies_excluded: file.anomalies_excluded,
      summary:
        parseResult.validRows === 0
          ? `Import ${cleanName} failed validation (${parseResult.warnings[0] ?? 'no valid rows'}).`
          : `${payload.replaceExisting ? 'Replaced dataset with' : 'Appended'} ${cleanName}: ${parseResult.validRows} valid rows across ${file.resources_detected.length} resources (${file.anomalies_excluded} anomalies excluded).`,
      warnings: parseResult.warnings.slice(0, 5),
    };

    state.runs.unshift(run);
    if (state.runs.length > 20) state.runs.length = 20;
    state.rowsEvaluatedTotal += parseResult.validRows;

    pushActivity(state, {
      timestamp: completedAt,
      stage: 'ingestion',
      message: `Imported ${cleanName} (${parseResult.validRows} rows parsed, ${file.anomalies_excluded} >2σ outliers isolated)`,
      tone: parseResult.validRows > 0 ? 'emerald' : 'amber',
    });

    return {
      parseResult,
      file,
      run,
      dashboard: buildDashboard(state),
    };
  }

  async updateNarrativeContext(
    input: NarrativeContextUpdate
  ): Promise<DashboardContract> {
    const state = getStore();
    state.audience = input.audience;
    state.systemContext = input.systemContext.trim() || state.systemContext;
    state.periodLabel = input.periodLabel.trim() || state.periodLabel;
    return buildDashboard(state);
  }

  async resetDemoState(): Promise<DashboardContract> {
    globalThis.__utilizationTrendMockStore = createSeededState();
    return buildDashboard(getStore());
  }
}
