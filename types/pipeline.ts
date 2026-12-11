export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export type TrendDirection =
  | 'Increasing'
  | 'Decreasing'
  | 'Stable'
  | 'Insufficient Data';

export type BreachProjectionStatus =
  | 'projected'
  | 'already_breached'
  | 'non_increasing'
  | 'no_threshold'
  | 'insufficient_data';

export type AudienceRole =
  | 'Infrastructure Leadership'
  | 'Service Owners'
  | 'Capacity Review Board';

export interface UtilizationObservationRaw {
  row_number: number;
  resource: string;
  metric: string;
  timestamp: string;
  value: number;
  threshold: number | null;
  prior_baseline: number | null;
  unit?: string;
}

export interface AnalyzedPoint {
  row_number: number;
  timestamp: string;
  timestamp_ms: number;
  x_days: number;
  value: number;
  fitted_initial: number | null;
  fitted_final: number | null;
  residual_initial: number | null;
  deviation_sigma: number | null;
  is_anomaly: boolean;
}

export interface ExcludedAnomaly {
  anomaly_id: string;
  resource: string;
  metric: string;
  timestamp: string;
  value: number;
  expected_trend_value: number;
  deviation_value: number;
  deviation_sigma: number;
  reason: string;
}

export interface BreachProjection {
  status: BreachProjectionStatus;
  projected_date: string | null;
  days_remaining: number | null;
  ci_earliest_date: string | null;
  ci_latest_date: string | null;
  ci_label: string | null;
  formula_used: string | null;
  assumption_label: string;
  summary_text: string;
}

export interface ResourceTrendResult {
  resource_id: string;
  resource: string;
  metric: string;
  unit: string;
  source_file: string;
  sufficient_data: boolean;
  current_value: number;
  current_timestamp: string;
  raw_latest_value: number;
  raw_latest_timestamp: string;
  latest_was_anomaly: boolean;
  prior_baseline: number | null;
  delta_vs_baseline: number | null;
  threshold: number | null;
  slope_per_day: number | null;
  slope_per_week: number | null;
  intercept: number | null;
  r_squared: number | null;
  residual_std_dev: number | null;
  slope_std_error: number | null;
  trend_direction: TrendDirection;
  breach_projection: BreachProjection;
  confidence: ConfidenceLevel;
  confidence_reason: string;
  is_unreliable: boolean;
  raw_points_count: number;
  clean_points_count: number;
  excluded_anomalies_count: number;
  span_days: number;
  points: AnalyzedPoint[];
  excluded_anomalies: ExcludedAnomaly[];
  caveats: string[];
}

export interface ExportSourceFile {
  file_id: string;
  source_system: 'sharepoint_mock' | 'csv_upload' | 'csv_paste' | 'microsoft_graph';
  source_path: string;
  file_name: string;
  file_format: 'csv' | 'xlsx';
  file_size_bytes: number;
  content_hash: string;
  ingestion_timestamp: string;
  modified_by: string;
  processing_status: 'completed' | 'completed_with_warnings' | 'error';
  resources_detected: string[];
  total_rows: number;
  valid_rows: number;
  malformed_rows: number;
  anomalies_excluded: number;
  parse_warnings: string[];
  raw_rows: UtilizationObservationRaw[];
}

export interface PipelineRun {
  run_id: string;
  trigger: 'initial_seed' | 'manual_sync' | 'csv_upload' | 'csv_paste' | 'scheduled_poll';
  started_at: string;
  completed_at: string;
  duration_ms: number;
  status: 'completed' | 'completed_with_warnings' | 'failed';
  files_scanned: number;
  rows_parsed: number;
  resources_analyzed: number;
  anomalies_excluded: number;
  summary: string;
  warnings: string[];
}

export interface GuardrailRule {
  rule_id: string;
  name: string;
  category: 'data_sufficiency' | 'anomaly_exclusion' | 'threshold_guardrail' | 'confidence_rubric' | 'header_normalization';
  specification: string;
  enforcement: string;
  status: 'active';
}

export interface NarrativeReport {
  method_used: string;
  audience: AudienceRole;
  system_context: string;
  period_label: string;
  generated_at: string;
  executive_summary: string;
  resource_trends: ResourceTrendResult[];
  excluded_anomalies: ExcludedAnomaly[];
  data_caveats: string[];
  markdown_report: string;
}

export interface IngestionSourceStatus {
  connector_name: string;
  mode: 'mock_sharepoint_export' | 'csv_direct_input' | 'microsoft_graph_api';
  site_url: string;
  monitored_library: string;
  poll_interval_seconds: number;
  next_poll_at: string;
  auth_scope: string;
  staged_files_available: Array<{
    file_id: string;
    file_name: string;
    source_path: string;
    file_size_bytes: number;
    last_modified_timestamp: string;
  }>;
}

export interface IngestionThroughputPoint {
  date: string;
  observations_count: number;
  anomalies_count: number;
}

export interface GuardrailBreakdownItem {
  id: string;
  label: string;
  count: number;
  tone: 'emerald' | 'blue' | 'amber' | 'rose' | 'slate';
  detail: string;
}

export interface WorkerTelemetryState {
  status: 'active' | 'syncing';
  phase_label: string;
  substatus_label: string;
  rows_evaluated_total: number;
  parse_success_rate_pct: number;
  poll_count: number;
}

export interface ActivityEvent {
  event_id: string;
  timestamp: string;
  stage: 'discovery' | 'ingestion' | 'regression' | 'anomaly' | 'health';
  message: string;
  tone: 'emerald' | 'blue' | 'amber' | 'slate';
}

export interface DashboardOverview {
  total_resources_monitored: number;
  sufficient_trend_count: number;
  insufficient_data_count: number;
  breach_projected_count: number;
  missing_threshold_count: number;
  anomalies_excluded_count: number;
  total_observations_parsed: number;
  exports_ingested_count: number;
  staged_files_pending: number;
  last_sync_timestamp: string;
  pipeline_health: 'healthy' | 'warning';
}

export interface DashboardContract {
  overview: DashboardOverview;
  worker_state: WorkerTelemetryState;
  throughput_series: IngestionThroughputPoint[];
  guardrail_breakdown: GuardrailBreakdownItem[];
  activity_feed: ActivityEvent[];
  source_status: IngestionSourceStatus;
  narrative: NarrativeReport;
  files: ExportSourceFile[];
  recent_runs: PipelineRun[];
  guardrails: GuardrailRule[];
}

export interface CsvImportPayload {
  fileName: string;
  csvText: string;
  sourceMode: 'csv_paste' | 'csv_upload';
  replaceExisting?: boolean;
}

export interface NarrativeContextUpdate {
  audience: AudienceRole;
  systemContext: string;
  periodLabel: string;
}
