import type { GuardrailRule, UtilizationObservationRaw } from '@/types/pipeline';

export interface MockExportBundle {
  file_id: string;
  source_path: string;
  file_name: string;
  file_format: 'csv' | 'xlsx';
  file_size_bytes: number;
  content_hash: string;
  modified_by: string;
  csv_text: string;
}

function addDaysIso(startIsoDate: string, offsetDays: number): string {
  const base = new Date(`${startIsoDate}T00:00:00Z`).getTime();
  return new Date(base + offsetDays * 86_400_000).toISOString().slice(0, 10);
}

function buildRowsCsv(rows: UtilizationObservationRaw[]): string {
  const header = 'resource,metric,timestamp,value,threshold,prior_baseline,unit';
  const lines = rows.map((r) =>
    [
      r.resource,
      r.metric,
      r.timestamp.slice(0, 10),
      r.value.toFixed(2),
      r.threshold !== null ? r.threshold.toFixed(1) : '',
      r.prior_baseline !== null ? r.prior_baseline.toFixed(1) : '',
      r.unit ?? '%',
    ].join(',')
  );
  return [header, ...lines].join('\n');
}

function generateCoreEnterpriseStorageRows(): UtilizationObservationRaw[] {
  const rows: UtilizationObservationRaw[] = [];
  let rowNum = 2;

  // 1. sap-hana-prod-columbus-01 (NA Core ERP SAN — 33 pts, High confidence + 1 >2sigma backup spike)
  for (let i = 0; i < 33; i += 1) {
    const jitter = ((i % 3) - 1) * 0.25;
    let val = Number((64.0 + 0.31 * i + jitter).toFixed(2));
    if (i === 18) val = 92.8;
    rows.push({
      row_number: rowNum++,
      resource: 'sap-hana-prod-columbus-01',
      metric: 'san_capacity_pct',
      timestamp: addDaysIso('2026-11-08', i),
      value: val,
      threshold: 85,
      prior_baseline: 59.4,
      unit: '%',
    });
  }

  // 2. mes-plant-nas-daventry-uk (EMEA Plant MES NAS — 21 pts, Medium confidence + 1 >2sigma purge dip)
  for (let i = 0; i < 21; i += 1) {
    const wave = ((i % 4) - 1.5) * 0.85;
    let val = Number((71.0 + 0.24 * i + wave).toFixed(2));
    if (i === 9) val = 51.4;
    rows.push({
      row_number: rowNum++,
      resource: 'mes-plant-nas-daventry-uk',
      metric: 'nas_utilization_pct',
      timestamp: addDaysIso('2026-11-20', i),
      value: val,
      threshold: 90,
      prior_baseline: 64.5,
      unit: '%',
    });
  }

  // 3. eng-cae-scratch-pune-02 (APAC Engineering CAE Scratch — 20 pts, high variance -> Low / Unreliable)
  const volatileSwings = [
    -9.2, 8.8, -7.5, 9.4, -8.6, 7.9, -9.0, 8.5, -7.8, 9.1,
    -8.4, 8.2, -9.1, 8.9, -7.6, 8.7, -8.3, 9.0, -7.9, 8.1,
  ];
  for (let i = 0; i < 20; i += 1) {
    const val = Number((61.5 + 0.22 * i + volatileSwings[i]).toFixed(2));
    rows.push({
      row_number: rowNum++,
      resource: 'eng-cae-scratch-pune-02',
      metric: 'nvme_iops_utilization_pct',
      timestamp: addDaysIso('2026-11-21', i),
      value: val,
      threshold: 80,
      prior_baseline: 55.0,
      unit: '%',
    });
  }

  // 4. global-compliance-archive-s3 (Global Compliance S3 — 31 pts, High trend conf, NO threshold defined)
  for (let i = 0; i < 31; i += 1) {
    const jitter = ((i % 3) - 1) * 0.2;
    const val = Number((51.0 + 0.19 * i + jitter).toFixed(2));
    rows.push({
      row_number: rowNum++,
      resource: 'global-compliance-archive-s3',
      metric: 'object_bucket_pct',
      timestamp: addDaysIso('2026-11-10', i),
      value: val,
      threshold: null,
      prior_baseline: 44.0,
      unit: '%',
    });
  }

  // 5. latam-slp-edge-cache-03 (LATAM San Luis Potosi Edge — 10 pts -> Insufficient data <14)
  for (let i = 0; i < 10; i += 1) {
    const val = Number((62.0 + 0.55 * i).toFixed(2));
    rows.push({
      row_number: rowNum++,
      resource: 'latam-slp-edge-cache-03',
      metric: 'local_disk_pct',
      timestamp: addDaysIso('2026-12-01', i),
      value: val,
      threshold: 75,
      prior_baseline: null,
      unit: '%',
    });
  }

  // 6. corp-immutable-vault-01 (Global Cyber Recovery Vault — 31 pts, High conf, declining slope)
  for (let i = 0; i < 31; i += 1) {
    const jitter = ((i % 3) - 1) * 0.18;
    const val = Number((67.5 - 0.06 * i + jitter).toFixed(2));
    rows.push({
      row_number: rowNum++,
      resource: 'corp-immutable-vault-01',
      metric: 'backup_vault_pct',
      timestamp: addDaysIso('2026-11-10', i),
      value: val,
      threshold: 80,
      prior_baseline: 66.0,
      unit: '%',
    });
  }

  return rows;
}

function generateEmeaColdVaultExport(): string {
  const rows: UtilizationObservationRaw[] = [];
  let rowNum = 2;

  // emea-coldvault-frankfurt-01 (26 pts, Medium conf, 1 >2sigma spike)
  for (let i = 0; i < 26; i += 1) {
    const jitter = ((i % 3) - 1) * 0.35;
    let val = Number((68.2 + 0.28 * i + jitter).toFixed(2));
    if (i === 15) val = 95.2;
    rows.push({
      row_number: rowNum++,
      resource: 'emea-coldvault-frankfurt-01',
      metric: 'tier2_storage_pct',
      timestamp: addDaysIso('2026-11-15', i),
      value: val,
      threshold: 88,
      prior_baseline: 62.0,
      unit: '%',
    });
  }

  // emea-parts-dc-antwerp-04 (16 pts, Medium conf, steady climb)
  for (let i = 0; i < 16; i += 1) {
    const jitter = ((i % 2) - 0.5) * 0.3;
    rows.push({
      row_number: rowNum++,
      resource: 'emea-parts-dc-antwerp-04',
      metric: 'warehouse_san_pct',
      timestamp: addDaysIso('2026-11-25', i),
      value: Number((65.4 + 0.34 * i + jitter).toFixed(2)),
      threshold: 82,
      prior_baseline: 59.0,
      unit: '%',
    });
  }

  return buildRowsCsv(rows);
}

function generateApacTelemetryExport(): string {
  const rows: UtilizationObservationRaw[] = [];
  let rowNum = 2;

  // apac-rnd-sim-cluster-01 (31 pts, High conf, steady climb)
  for (let i = 0; i < 31; i += 1) {
    const jitter = ((i % 3) - 1) * 0.22;
    rows.push({
      row_number: rowNum++,
      resource: 'apac-rnd-sim-cluster-01',
      metric: 'hpc_lustre_pct',
      timestamp: addDaysIso('2026-11-10', i),
      value: Number((66.0 + 0.26 * i + jitter).toFixed(2)),
      threshold: 85,
      prior_baseline: 60.5,
      unit: '%',
    });
  }

  // apac-sg-log-forwarder-02 (11 pts -> Insufficient data <14)
  for (let i = 0; i < 11; i += 1) {
    rows.push({
      row_number: rowNum++,
      resource: 'apac-sg-log-forwarder-02',
      metric: 'buffer_disk_pct',
      timestamp: addDaysIso('2026-11-30', i),
      value: Number((54.0 + 0.48 * i).toFixed(2)),
      threshold: 80,
      prior_baseline: null,
      unit: '%',
    });
  }

  return buildRowsCsv(rows);
}

function generateNaMemphisWmsWithParseWarningCsv(): string {
  const rows: UtilizationObservationRaw[] = [];
  let rowNum = 2;

  for (let i = 0; i < 24; i += 1) {
    const jitter = ((i % 3) - 1) * 0.3;
    rows.push({
      row_number: rowNum++,
      resource: 'na-memphis-wms-db-01',
      metric: 'flasharray_capacity_pct',
      timestamp: addDaysIso('2026-11-17', i),
      value: Number((69.5 + 0.25 * i + jitter).toFixed(2)),
      threshold: 90,
      prior_baseline: 63.0,
      unit: '%',
    });
  }

  const baseCsv = buildRowsCsv(rows);
  // Inject 1 realistic corrupt telemetry row to verify row-level parser isolation
  return `${baseCsv}\nna-memphis-wms-db-01,flasharray_capacity_pct,2026-12-10,CORRUPT_CELL,90,63.0,%`;
}

function generateGlobalIncrementalDeltaCsv(): string {
  const deltaRows: UtilizationObservationRaw[] = [
    {
      row_number: 2,
      resource: 'sap-hana-prod-columbus-01',
      metric: 'san_capacity_pct',
      timestamp: '2026-12-11',
      value: 74.55,
      threshold: 85,
      prior_baseline: 59.4,
      unit: '%',
    },
    {
      row_number: 3,
      resource: 'mes-plant-nas-daventry-uk',
      metric: 'nas_utilization_pct',
      timestamp: '2026-12-11',
      value: 75.8,
      threshold: 90,
      prior_baseline: 64.5,
      unit: '%',
    },
    {
      row_number: 4,
      resource: 'corp-immutable-vault-01',
      metric: 'backup_vault_pct',
      timestamp: '2026-12-11',
      value: 65.45,
      threshold: 80,
      prior_baseline: 66.0,
      unit: '%',
    },
  ];
  return buildRowsCsv(deltaRows);
}

export const INITIAL_SHAREPOINT_EXPORT: MockExportBundle = {
  file_id: 'sp-exp-20261210-01',
  source_path:
    '/sites/GlobalOps-Storage/Shared Documents/Regional-Capacity/GlobalOps_NA_EMEA_Core_Storage_NovDec2026.csv',
  file_name: 'GlobalOps_NA_EMEA_Core_Storage_NovDec2026.csv',
  file_format: 'csv',
  file_size_bytes: 11240,
  content_hash: 'sha256:4a92d011e87f3c91',
  modified_by: 'svc-storage-telemetry@corp-global.internal',
  csv_text: buildRowsCsv(generateCoreEnterpriseStorageRows()),
};

export const STAGED_SHAREPOINT_EXPORTS: MockExportBundle[] = [
  {
    file_id: 'sp-exp-20261210-02',
    source_path:
      '/sites/GlobalOps-Storage/Shared Documents/Regional-Capacity/EMEA/EMEA_Daventry_ColdVault_Audit_20261210.csv',
    file_name: 'EMEA_Daventry_ColdVault_Audit_20261210.csv',
    file_format: 'csv',
    file_size_bytes: 3420,
    content_hash: 'sha256:9c18b4e2f031a0d7',
    modified_by: 'm.lindqvist@corp-global.internal',
    csv_text: generateEmeaColdVaultExport(),
  },
  {
    file_id: 'sp-exp-20261210-03',
    source_path:
      '/sites/GlobalOps-Storage/Shared Documents/Regional-Capacity/APAC/APAC_Pune_RND_Storage_Telemetry_20261210.csv',
    file_name: 'APAC_Pune_RND_Storage_Telemetry_20261210.csv',
    file_format: 'csv',
    file_size_bytes: 3390,
    content_hash: 'sha256:7d31e590bc4418fa',
    modified_by: 'a.deshmukh@corp-global.internal',
    csv_text: generateApacTelemetryExport(),
  },
  {
    file_id: 'sp-exp-20261210-04',
    source_path:
      '/sites/GlobalOps-Storage/Shared Documents/Regional-Capacity/NA/NA_Memphis_Logistics_WMS_Export_20261210.csv',
    file_name: 'NA_Memphis_Logistics_WMS_Export_20261210.csv',
    file_format: 'csv',
    file_size_bytes: 2150,
    content_hash: 'sha256:5b88fa1093c21e04',
    modified_by: 'r.henderson@corp-global.internal',
    csv_text: generateNaMemphisWmsWithParseWarningCsv(),
  },
  {
    file_id: 'sp-exp-20261211-05',
    source_path:
      '/sites/GlobalOps-Storage/Shared Documents/Incoming/Global_Cloud_Tiering_Incremental_Delta.csv',
    file_name: 'Global_Cloud_Tiering_Incremental_Delta.csv',
    file_format: 'csv',
    file_size_bytes: 620,
    content_hash: 'sha256:2f71cc884a10de52',
    modified_by: 'svc-storage-telemetry@corp-global.internal',
    csv_text: generateGlobalIncrementalDeltaCsv(),
  },
];

export const SAMPLE_PASTE_CSV = `resource,metric,timestamp,value,threshold,prior_baseline,unit
erp-sap-hana-ind-01,san_utilization_pct,2026-11-20,66.2,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-21,66.5,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-22,66.8,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-23,67.3,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-24,67.4,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-25,67.9,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-26,68.2,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-27,68.7,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-28,68.9,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-29,91.4,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-11-30,69.6,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-01,70.0,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-02,70.2,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-03,70.7,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-04,71.1,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-05,71.4,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-06,71.8,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-07,72.2,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-08,72.5,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-09,72.8,85,59.0,%
erp-sap-hana-ind-01,san_utilization_pct,2026-12-10,73.2,85,59.0,%
plant-mes-edge-07,local_disk_pct,2026-12-04,48.0,80,,%
plant-mes-edge-07,local_disk_pct,2026-12-05,50.5,80,,%
plant-mes-edge-07,local_disk_pct,2026-12-06,52.0,80,,%
plant-mes-edge-07,local_disk_pct,2026-12-07,54.1,80,,%
plant-mes-edge-07,local_disk_pct,2026-12-08,56.3,80,,%
plant-mes-edge-07,local_disk_pct,2026-12-09,58.0,80,,%`;

export const DETERMINISTIC_GUARDRAILS: GuardrailRule[] = [
  {
    rule_id: 'GRD-MIN-14',
    name: 'Minimum 14-Point / 14-Day Gate',
    category: 'data_sufficiency',
    specification: 'cleanPoints >= 14 AND spanDays >= 14',
    enforcement:
      'Series below 14 observations or spanning fewer than 14 days return "Insufficient data for trend" with Low confidence and no fitted slope or breach projection.',
    status: 'active',
  },
  {
    rule_id: 'GRD-ANOM-2S',
    name: '2-Sigma Outlier Exclusion & Separate Reporting',
    category: 'anomaly_exclusion',
    specification: '|y_i - y_hat(x_i)| > 2 * sigma_initial',
    enforcement:
      'Points deviating more than 2 residual standard deviations from the initial OLS fit are excluded from final slope estimation and always reported in the Anomalies Excluded table.',
    status: 'active',
  },
  {
    rule_id: 'GRD-THR-REQ',
    name: 'No Invented Threshold Guardrail',
    category: 'threshold_guardrail',
    specification: 'threshold !== null required for breach date calculation',
    enforcement:
      'If a resource has no defined capacity threshold, breach date calculation is refused explicitly rather than substituting an arbitrary 80%/85%/90% default.',
    status: 'active',
  },
  {
    rule_id: 'GRD-BRCH-LIN',
    name: 'Explicit Linear Breach Formula & 95% Slope CI',
    category: 'threshold_guardrail',
    specification: 'current_date + (threshold - current_value) / slope_per_day',
    enforcement:
      'Every breach projection displays exact current value, slope, formula arithmetic, 95% slope confidence interval, and the explicit linear continuation assumption.',
    status: 'active',
  },
  {
    rule_id: 'GRD-CONF-RUBRIC',
    name: 'Volume & Variance Confidence Classification',
    category: 'confidence_rubric',
    specification:
      'High: >=30 pts & sigma<=3.5 | Medium: 14-29 pts or moderate sigma<=6.5 | Low: <14 pts or sigma>6.5',
    enforcement:
      'High-variance or insufficient series always carry Low confidence with an explicit statement that the projection is unreliable.',
    status: 'active',
  },
  {
    rule_id: 'GRD-CSV-NORM',
    name: 'CSV / SharePoint Header Canonicalization',
    category: 'header_normalization',
    specification:
      'Maps resource/system/host/cluster, timestamp/date, value/utilization, threshold/limit, prior_baseline',
    enforcement:
      'Rejects malformed timestamps or non-numeric values row-by-row with visible parse warnings without dropping valid sibling observations.',
    status: 'active',
  },
];
