import type { UtilizationObservationRaw } from '@/types/pipeline';

export interface ParsedCsvExportResult {
  observations: UtilizationObservationRaw[];
  detectedHeaders: string[];
  normalizedHeaders: string[];
  totalLines: number;
  validRows: number;
  malformedRows: number;
  warnings: string[];
}

type CanonicalColumn =
  | 'resource'
  | 'metric'
  | 'timestamp'
  | 'value'
  | 'threshold'
  | 'prior_baseline'
  | 'unit';

const HEADER_ALIASES: Record<string, CanonicalColumn> = {
  resource: 'resource',
  resource_name: 'resource',
  system: 'resource',
  system_name: 'resource',
  host: 'resource',
  cluster: 'resource',
  site_code: 'resource',
  site: 'resource',

  metric: 'metric',
  metric_name: 'metric',
  kpi: 'metric',

  timestamp: 'timestamp',
  date: 'timestamp',
  time: 'timestamp',
  recorded_at: 'timestamp',
  report_date: 'timestamp',

  value: 'value',
  utilization: 'value',
  utilization_pct: 'value',
  pct: 'value',
  usage: 'value',

  threshold: 'threshold',
  capacity_threshold: 'threshold',
  defined_threshold: 'threshold',
  limit: 'threshold',
  max_threshold: 'threshold',

  prior_baseline: 'prior_baseline',
  baseline: 'prior_baseline',
  prior_period_baseline: 'prior_baseline',
  previous_baseline: 'prior_baseline',

  unit: 'unit',
  units: 'unit',
};

function canonicalizeHeader(header: string): string {
  const cleaned = header
    .trim()
    .toLowerCase()
    .replace(/[%()]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return HEADER_ALIASES[cleaned] ?? cleaned;
}

function splitDelimitedLine(line: string, delimiter: ',' | '\t'): string[] {
  if (delimiter === '\t') {
    return line.split('\t').map((cell) => cell.trim());
  }

  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseNumericCell(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[%,\s]/g, '');
  if (!cleaned || /^(null|na|n\/a|none|-)$/i.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseTimestampIso(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T00:00:00Z`;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function parseUtilizationCsv(csvText: string): ParsedCsvExportResult {
  const rawLines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (rawLines.length < 2) {
    return {
      observations: [],
      detectedHeaders: [],
      normalizedHeaders: [],
      totalLines: rawLines.length,
      validRows: 0,
      malformedRows: 0,
      warnings: ['CSV export must contain a header row and at least one data row.'],
    };
  }

  const delimiter: ',' | '\t' = rawLines[0].includes('\t') ? '\t' : ',';
  const detectedHeaders = splitDelimitedLine(rawLines[0], delimiter);
  const normalizedHeaders = detectedHeaders.map(canonicalizeHeader);

  const indexOf = (col: CanonicalColumn) => normalizedHeaders.indexOf(col);
  const idxResource = indexOf('resource');
  const idxMetric = indexOf('metric');
  const idxTimestamp = indexOf('timestamp');
  const idxValue = indexOf('value');
  const idxThreshold = indexOf('threshold');
  const idxBaseline = indexOf('prior_baseline');
  const idxUnit = indexOf('unit');

  const warnings: string[] = [];
  if (idxResource === -1 || idxTimestamp === -1 || idxValue === -1) {
    warnings.push(
      'Missing required columns: resource/system, timestamp/date, and value/utilization are required.'
    );
    return {
      observations: [],
      detectedHeaders,
      normalizedHeaders,
      totalLines: rawLines.length - 1,
      validRows: 0,
      malformedRows: rawLines.length - 1,
      warnings,
    };
  }

  const observations: UtilizationObservationRaw[] = [];
  let malformedRows = 0;

  for (let i = 1; i < rawLines.length; i += 1) {
    const cells = splitDelimitedLine(rawLines[i], delimiter);
    const rowNumber = i + 1;

    const resource = (cells[idxResource] ?? '').trim();
    const metric =
      idxMetric !== -1 && (cells[idxMetric] ?? '').trim()
        ? cells[idxMetric].trim()
        : 'utilization_pct';
    const timestamp = parseTimestampIso(cells[idxTimestamp]);
    const value = parseNumericCell(cells[idxValue]);
    const threshold =
      idxThreshold !== -1 ? parseNumericCell(cells[idxThreshold]) : null;
    const priorBaseline =
      idxBaseline !== -1 ? parseNumericCell(cells[idxBaseline]) : null;
    const unit =
      idxUnit !== -1 && (cells[idxUnit] ?? '').trim()
        ? cells[idxUnit].trim()
        : undefined;

    if (!resource || !timestamp || value === null) {
      malformedRows += 1;
      warnings.push(
        `Row ${rowNumber}: skipped due to invalid resource, timestamp, or numeric value.`
      );
      continue;
    }

    observations.push({
      row_number: rowNumber,
      resource,
      metric,
      timestamp,
      value,
      threshold,
      prior_baseline: priorBaseline,
      unit,
    });
  }

  return {
    observations,
    detectedHeaders,
    normalizedHeaders,
    totalLines: rawLines.length - 1,
    validRows: observations.length,
    malformedRows,
    warnings,
  };
}
