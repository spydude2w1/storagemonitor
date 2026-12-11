import type {
  AnalyzedPoint,
  BreachProjection,
  ConfidenceLevel,
  ExcludedAnomaly,
  ResourceTrendResult,
  TrendDirection,
  UtilizationObservationRaw,
} from '@/types/pipeline';

export const MS_PER_DAY = 86_400_000;
export const MIN_DATA_POINTS = 14;
export const MIN_SPAN_DAYS = 14;
export const ANOMALY_SIGMA_THRESHOLD = 2;
export const HIGH_CONFIDENCE_MIN_POINTS = 30;
export const LOW_VARIANCE_MAX_SIGMA = 3.5;
export const MODERATE_VARIANCE_MAX_SIGMA = 6.5;
export const STABLE_SLOPE_PER_WEEK_EPS = 0.05;

export const METHOD_USED_STATEMENT =
  'Ordinary least-squares (OLS) linear trend on timestamped values; minimum 14 data points spanning at least 14 days required; points deviating > 2 standard deviations from the initial fitted line are excluded from the final slope and reported separately; breach dates project linearly from current value using current_date + (threshold - current_value) / slope.';

interface OlsFit {
  slopePerDay: number;
  intercept: number;
  rSquared: number;
  residualStdDev: number;
  slopeStdError: number;
  fittedValues: number[];
  residuals: number[];
}

/**
 * Two-sided 95% Student-t critical value lookup for small sample sizes,
 * converging smoothly to 1.96 for large degrees of freedom.
 */
function getTCritical95(df: number): number {
  if (df <= 1) return 12.706;
  const table: Record<number, number> = {
    2: 4.303,
    3: 3.182,
    4: 2.776,
    5: 2.571,
    6: 2.447,
    7: 2.365,
    8: 2.306,
    9: 2.262,
    10: 2.228,
    11: 2.201,
    12: 2.179,
    13: 2.16,
    14: 2.145,
    15: 2.131,
    16: 2.12,
    17: 2.11,
    18: 2.101,
    19: 2.093,
    20: 2.086,
    22: 2.074,
    24: 2.064,
    26: 2.056,
    28: 2.048,
    30: 2.042,
    40: 2.021,
    60: 2.0,
  };
  if (table[df]) return table[df];
  if (df > 60) return 1.96;
  const keys = Object.keys(table)
    .map(Number)
    .sort((a, b) => a - b);
  for (const k of keys) {
    if (k >= df) return table[k];
  }
  return 1.96;
}

export function fitOrdinaryLeastSquares(
  points: Array<{ xDays: number; y: number }>
): OlsFit | null {
  const n = points.length;
  if (n < 3) return null;

  let sumX = 0;
  let sumY = 0;
  for (const p of points) {
    sumX += p.xDays;
    sumY += p.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const p of points) {
    const dx = p.xDays - meanX;
    const dy = p.y - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }

  if (sxx <= 1e-9) return null;

  const slopePerDay = sxy / sxx;
  const intercept = meanY - slopePerDay * meanX;

  const fittedValues: number[] = [];
  const residuals: number[] = [];
  let sse = 0;

  for (const p of points) {
    const yHat = intercept + slopePerDay * p.xDays;
    const r = p.y - yHat;
    fittedValues.push(yHat);
    residuals.push(r);
    sse += r * r;
  }

  const df = n - 2;
  const residualStdDev = Math.sqrt(sse / df);
  const rSquared = syy > 1e-9 ? Math.max(0, 1 - sse / syy) : 1;
  const slopeStdError = residualStdDev / Math.sqrt(sxx);

  return {
    slopePerDay,
    intercept,
    rSquared,
    residualStdDev,
    slopeStdError,
    fittedValues,
    residuals,
  };
}

function slugifyResourceId(resource: string, metric: string): string {
  return `${resource}__${metric}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toIsoDateOnly(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function determineConfidence(
  cleanPointsCount: number,
  cleanSpanDays: number,
  residualStdDev: number
): { confidence: ConfidenceLevel; reason: string; isUnreliable: boolean } {
  if (cleanPointsCount < MIN_DATA_POINTS || cleanSpanDays < MIN_SPAN_DAYS) {
    return {
      confidence: 'Low',
      reason: `Only ${cleanPointsCount} clean points over ${cleanSpanDays.toFixed(1)} days (requires >= ${MIN_DATA_POINTS} points spanning >= ${MIN_SPAN_DAYS} days). Projection is unreliable.`,
      isUnreliable: true,
    };
  }

  if (residualStdDev > MODERATE_VARIANCE_MAX_SIGMA) {
    return {
      confidence: 'Low',
      reason: `High residual variance around fitted line (σ = ${residualStdDev.toFixed(2)} > ${MODERATE_VARIANCE_MAX_SIGMA}); projection is unreliable.`,
      isUnreliable: true,
    };
  }

  if (
    cleanPointsCount >= HIGH_CONFIDENCE_MIN_POINTS &&
    residualStdDev <= LOW_VARIANCE_MAX_SIGMA
  ) {
    return {
      confidence: 'High',
      reason: `${cleanPointsCount} clean observations with low residual variance (σ = ${residualStdDev.toFixed(2)} <= ${LOW_VARIANCE_MAX_SIGMA}).`,
      isUnreliable: false,
    };
  }

  if (cleanPointsCount >= HIGH_CONFIDENCE_MIN_POINTS) {
    return {
      confidence: 'Medium',
      reason: `${cleanPointsCount} clean observations with moderate residual variance (σ = ${residualStdDev.toFixed(2)}).`,
      isUnreliable: false,
    };
  }

  return {
    confidence: 'Medium',
    reason: `${cleanPointsCount} clean observations (14–29 point window) with σ = ${residualStdDev.toFixed(2)}.`,
    isUnreliable: false,
  };
}

function buildBreachProjection(params: {
  sufficientData: boolean;
  threshold: number | null;
  currentValue: number;
  currentTimestampMs: number;
  slopePerDay: number | null;
  slopeStdError: number | null;
  cleanPointsCount: number;
}): BreachProjection {
  const {
    sufficientData,
    threshold,
    currentValue,
    currentTimestampMs,
    slopePerDay,
    slopeStdError,
    cleanPointsCount,
  } = params;

  const assumptionLabel =
    'Projection assuming the current linear rate continues unchanged.';

  if (!sufficientData || slopePerDay === null) {
    return {
      status: 'insufficient_data',
      projected_date: null,
      days_remaining: null,
      ci_earliest_date: null,
      ci_latest_date: null,
      ci_label: null,
      formula_used: null,
      assumption_label: assumptionLabel,
      summary_text: 'Insufficient data for trend and breach projection.',
    };
  }

  if (threshold === null) {
    return {
      status: 'no_threshold',
      projected_date: null,
      days_remaining: null,
      ci_earliest_date: null,
      ci_latest_date: null,
      ci_label: null,
      formula_used: null,
      assumption_label: assumptionLabel,
      summary_text:
        'Forecast unavailable — no capacity threshold provided (refusing to invent a default threshold).',
    };
  }

  if (currentValue >= threshold) {
    return {
      status: 'already_breached',
      projected_date: toIsoDateOnly(currentTimestampMs),
      days_remaining: 0,
      ci_earliest_date: toIsoDateOnly(currentTimestampMs),
      ci_latest_date: toIsoDateOnly(currentTimestampMs),
      ci_label: 'Threshold already exceeded at current observation',
      formula_used: `current (${currentValue.toFixed(2)}) >= threshold (${threshold.toFixed(2)})`,
      assumption_label: assumptionLabel,
      summary_text: `Already breached (${currentValue.toFixed(1)} >= ${threshold.toFixed(1)}).`,
    };
  }

  const slopePerWeek = slopePerDay * 7;
  if (slopePerWeek <= STABLE_SLOPE_PER_WEEK_EPS) {
    return {
      status: 'non_increasing',
      projected_date: null,
      days_remaining: null,
      ci_earliest_date: null,
      ci_latest_date: null,
      ci_label: null,
      formula_used: `slope = ${slopePerWeek >= 0 ? '+' : ''}${slopePerWeek.toFixed(2)}/wk (<= +${STABLE_SLOPE_PER_WEEK_EPS}/wk)`,
      assumption_label: assumptionLabel,
      summary_text: 'No breach projected (stable or decreasing linear trend).',
    };
  }

  const gap = threshold - currentValue;
  const daysRemaining = gap / slopePerDay;
  const projectedMs = currentTimestampMs + daysRemaining * MS_PER_DAY;
  const projectedDate = toIsoDateOnly(projectedMs);

  const tCrit = getTCritical95(Math.max(1, cleanPointsCount - 2));
  const se = slopeStdError ?? 0;
  const upperSlope = slopePerDay + tCrit * se;
  const lowerSlope = slopePerDay - tCrit * se;

  const ciEarliestDate =
    upperSlope > 1e-6
      ? toIsoDateOnly(currentTimestampMs + (gap / upperSlope) * MS_PER_DAY)
      : projectedDate;
  const ciLatestDate =
    lowerSlope > 1e-6
      ? toIsoDateOnly(currentTimestampMs + (gap / lowerSlope) * MS_PER_DAY)
      : null;

  const ciLabel = ciLatestDate
    ? `95% slope CI: ${ciEarliestDate} to ${ciLatestDate}`
    : `95% slope CI: earliest ${ciEarliestDate}; upper bound unbounded (flat slope inside CI)`;

  const currentDateStr = toIsoDateOnly(currentTimestampMs);
  const formulaUsed = `${currentDateStr} + (${threshold.toFixed(1)} - ${currentValue.toFixed(2)}) / ${slopePerDay.toFixed(4)}/day = ${projectedDate} (${Math.round(daysRemaining)}d)`;

  return {
    status: 'projected',
    projected_date: projectedDate,
    days_remaining: Number(daysRemaining.toFixed(1)),
    ci_earliest_date: ciEarliestDate,
    ci_latest_date: ciLatestDate,
    ci_label: ciLabel,
    formula_used: formulaUsed,
    assumption_label: assumptionLabel,
    summary_text: `${projectedDate} (~${Math.round(daysRemaining)}d)`,
  };
}

export function analyzeResourceSeries(params: {
  resource: string;
  metric: string;
  sourceFile: string;
  observations: UtilizationObservationRaw[];
}): ResourceTrendResult {
  const { resource, metric, sourceFile, observations } = params;

  const sorted = [...observations].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const firstMs = new Date(sorted[0].timestamp).getTime();
  const lastObs = sorted[sorted.length - 1];
  const lastMs = new Date(lastObs.timestamp).getTime();
  const spanDays = (lastMs - firstMs) / MS_PER_DAY;

  // Use latest explicit non-null threshold / baseline / unit across observations
  const threshold =
    [...sorted].reverse().find((o) => o.threshold !== null)?.threshold ?? null;
  const priorBaseline =
    [...sorted].reverse().find((o) => o.prior_baseline !== null)?.prior_baseline ??
    null;
  const unit =
    sorted.find((o) => o.unit && o.unit.trim())?.unit ??
    (metric.toLowerCase().includes('pct') || metric.toLowerCase().includes('%')
      ? '%'
      : 'units');

  const basePoints: AnalyzedPoint[] = sorted.map((obs) => {
    const ms = new Date(obs.timestamp).getTime();
    return {
      row_number: obs.row_number,
      timestamp: obs.timestamp,
      timestamp_ms: ms,
      x_days: (ms - firstMs) / MS_PER_DAY,
      value: obs.value,
      fitted_initial: null,
      fitted_final: null,
      residual_initial: null,
      deviation_sigma: null,
      is_anomaly: false,
    };
  });

  const caveats: string[] = [];

  if (sorted.length < MIN_DATA_POINTS || spanDays < MIN_SPAN_DAYS) {
    caveats.push(
      `${resource} (${metric}): only ${sorted.length} data point(s) spanning ${spanDays.toFixed(1)} day(s); minimum ${MIN_DATA_POINTS} points over ${MIN_SPAN_DAYS} days required before fitting a trend.`
    );
    if (threshold === null) {
      caveats.push(
        `${resource} (${metric}): no capacity threshold provided.`
      );
    }

    const breach = buildBreachProjection({
      sufficientData: false,
      threshold,
      currentValue: lastObs.value,
      currentTimestampMs: lastMs,
      slopePerDay: null,
      slopeStdError: null,
      cleanPointsCount: sorted.length,
    });

    return {
      resource_id: slugifyResourceId(resource, metric),
      resource,
      metric,
      unit,
      source_file: sourceFile,
      sufficient_data: false,
      current_value: lastObs.value,
      current_timestamp: lastObs.timestamp,
      raw_latest_value: lastObs.value,
      raw_latest_timestamp: lastObs.timestamp,
      latest_was_anomaly: false,
      prior_baseline: priorBaseline,
      delta_vs_baseline:
        priorBaseline !== null
          ? Number((lastObs.value - priorBaseline).toFixed(2))
          : null,
      threshold,
      slope_per_day: null,
      slope_per_week: null,
      intercept: null,
      r_squared: null,
      residual_std_dev: null,
      slope_std_error: null,
      trend_direction: 'Insufficient Data',
      breach_projection: breach,
      confidence: 'Low',
      confidence_reason: `Insufficient data (${sorted.length} points, ${spanDays.toFixed(1)} days; minimum ${MIN_DATA_POINTS} points over ${MIN_SPAN_DAYS} days). Projection is unreliable.`,
      is_unreliable: true,
      raw_points_count: sorted.length,
      clean_points_count: sorted.length,
      excluded_anomalies_count: 0,
      span_days: Number(spanDays.toFixed(1)),
      points: basePoints,
      excluded_anomalies: [],
      caveats,
    };
  }

  // Pass 1 OLS: detect 2-sigma outliers
  const initialFit = fitOrdinaryLeastSquares(
    basePoints.map((p) => ({ xDays: p.x_days, y: p.value }))
  );

  const excludedAnomalies: ExcludedAnomaly[] = [];
  const cleanPoints: AnalyzedPoint[] = [];

  basePoints.forEach((point, idx) => {
    const fitted = initialFit ? initialFit.fittedValues[idx] : null;
    const residual = initialFit ? initialFit.residuals[idx] : null;
    const sigma =
      initialFit && initialFit.residualStdDev > 1e-6 && residual !== null
        ? Math.abs(residual) / initialFit.residualStdDev
        : 0;

    point.fitted_initial = fitted !== null ? Number(fitted.toFixed(3)) : null;
    point.residual_initial = residual !== null ? Number(residual.toFixed(3)) : null;
    point.deviation_sigma = Number(sigma.toFixed(2));

    if (
      initialFit &&
      initialFit.residualStdDev > 1e-6 &&
      sigma > ANOMALY_SIGMA_THRESHOLD
    ) {
      point.is_anomaly = true;
      excludedAnomalies.push({
        anomaly_id: `${slugifyResourceId(resource, metric)}-anom-${idx + 1}`,
        resource: `${resource} (${metric})`,
        metric,
        timestamp: point.timestamp,
        value: point.value,
        expected_trend_value: Number((fitted ?? point.value).toFixed(2)),
        deviation_value: Number((residual ?? 0).toFixed(2)),
        deviation_sigma: Number(sigma.toFixed(2)),
        reason: `Deviated ${sigma.toFixed(2)}σ (> 2.0σ) from initial linear trend; excluded from final slope calculation.`,
      });
    } else {
      cleanPoints.push(point);
    }
  });

  if (excludedAnomalies.length > 0) {
    caveats.push(
      `${resource} (${metric}): excluded ${excludedAnomalies.length} point(s) exceeding 2σ residual deviation from slope calculation (reported separately).`
    );
  }

  const cleanSpanDays =
    cleanPoints.length >= 2
      ? (cleanPoints[cleanPoints.length - 1].timestamp_ms -
          cleanPoints[0].timestamp_ms) /
        MS_PER_DAY
      : 0;

  if (cleanPoints.length < MIN_DATA_POINTS || cleanSpanDays < MIN_SPAN_DAYS) {
    caveats.push(
      `${resource} (${metric}): after excluding ${excludedAnomalies.length} anomaly point(s), only ${cleanPoints.length} clean point(s) remain (< ${MIN_DATA_POINTS} required).`
    );
    const breach = buildBreachProjection({
      sufficientData: false,
      threshold,
      currentValue: lastObs.value,
      currentTimestampMs: lastMs,
      slopePerDay: null,
      slopeStdError: null,
      cleanPointsCount: cleanPoints.length,
    });
    return {
      resource_id: slugifyResourceId(resource, metric),
      resource,
      metric,
      unit,
      source_file: sourceFile,
      sufficient_data: false,
      current_value: lastObs.value,
      current_timestamp: lastObs.timestamp,
      raw_latest_value: lastObs.value,
      raw_latest_timestamp: lastObs.timestamp,
      latest_was_anomaly: basePoints[basePoints.length - 1]?.is_anomaly ?? false,
      prior_baseline: priorBaseline,
      delta_vs_baseline:
        priorBaseline !== null
          ? Number((lastObs.value - priorBaseline).toFixed(2))
          : null,
      threshold,
      slope_per_day: null,
      slope_per_week: null,
      intercept: null,
      r_squared: null,
      residual_std_dev: null,
      slope_std_error: null,
      trend_direction: 'Insufficient Data',
      breach_projection: breach,
      confidence: 'Low',
      confidence_reason:
        'Insufficient remaining points after 2σ anomaly exclusion; projection is unreliable.',
      is_unreliable: true,
      raw_points_count: sorted.length,
      clean_points_count: cleanPoints.length,
      excluded_anomalies_count: excludedAnomalies.length,
      span_days: Number(cleanSpanDays.toFixed(1)),
      points: basePoints,
      excluded_anomalies: excludedAnomalies,
      caveats,
    };
  }

  // Pass 2 OLS on clean points only
  const finalFit = fitOrdinaryLeastSquares(
    cleanPoints.map((p) => ({ xDays: p.x_days, y: p.value }))
  );

  if (!finalFit) {
    throw new Error(`Unable to compute OLS fit for ${resource}`);
  }

  for (const p of basePoints) {
    p.fitted_final = Number(
      (finalFit.intercept + finalFit.slopePerDay * p.x_days).toFixed(3)
    );
  }

  const latestClean = cleanPoints[cleanPoints.length - 1];
  const latestWasAnomaly = basePoints[basePoints.length - 1].is_anomaly;

  if (latestWasAnomaly) {
    caveats.push(
      `${resource} (${metric}): latest raw observation (${lastObs.value}) was an excluded 2σ anomaly; projection uses latest clean value (${latestClean.value} on ${toIsoDateOnly(latestClean.timestamp_ms)}).`
    );
  }

  const slopePerDay = finalFit.slopePerDay;
  const slopePerWeek = slopePerDay * 7;

  let trendDirection: TrendDirection = 'Stable';
  if (slopePerWeek > STABLE_SLOPE_PER_WEEK_EPS) {
    trendDirection = 'Increasing';
  } else if (slopePerWeek < -STABLE_SLOPE_PER_WEEK_EPS) {
    trendDirection = 'Decreasing';
  }

  const { confidence, reason: confidenceReason, isUnreliable } =
    determineConfidence(
      cleanPoints.length,
      cleanSpanDays,
      finalFit.residualStdDev
    );

  if (isUnreliable) {
    caveats.push(
      `${resource} (${metric}): Low confidence due to high variance (σ = ${finalFit.residualStdDev.toFixed(2)}); projection is unreliable.`
    );
  }

  if (threshold === null) {
    caveats.push(
      `${resource} (${metric}): no capacity threshold provided — breach date forecast cannot be calculated.`
    );
  }

  if (cleanPoints.length < HIGH_CONFIDENCE_MIN_POINTS) {
    caveats.push(
      `${resource} (${metric}): short observation window (${cleanPoints.length} points / ${cleanSpanDays.toFixed(0)} days; 30+ needed for High confidence).`
    );
  }

  const breachProjection = buildBreachProjection({
    sufficientData: true,
    threshold,
    currentValue: latestClean.value,
    currentTimestampMs: latestClean.timestamp_ms,
    slopePerDay,
    slopeStdError: finalFit.slopeStdError,
    cleanPointsCount: cleanPoints.length,
  });

  return {
    resource_id: slugifyResourceId(resource, metric),
    resource,
    metric,
    unit,
    source_file: sourceFile,
    sufficient_data: true,
    current_value: latestClean.value,
    current_timestamp: latestClean.timestamp,
    raw_latest_value: lastObs.value,
    raw_latest_timestamp: lastObs.timestamp,
    latest_was_anomaly: latestWasAnomaly,
    prior_baseline: priorBaseline,
    delta_vs_baseline:
      priorBaseline !== null
        ? Number((latestClean.value - priorBaseline).toFixed(2))
        : null,
    threshold,
    slope_per_day: Number(slopePerDay.toFixed(4)),
    slope_per_week: Number(slopePerWeek.toFixed(2)),
    intercept: Number(finalFit.intercept.toFixed(3)),
    r_squared: Number(finalFit.rSquared.toFixed(3)),
    residual_std_dev: Number(finalFit.residualStdDev.toFixed(2)),
    slope_std_error: Number(finalFit.slopeStdError.toFixed(4)),
    trend_direction: trendDirection,
    breach_projection: breachProjection,
    confidence,
    confidence_reason: confidenceReason,
    is_unreliable: isUnreliable,
    raw_points_count: sorted.length,
    clean_points_count: cleanPoints.length,
    excluded_anomalies_count: excludedAnomalies.length,
    span_days: Number(cleanSpanDays.toFixed(1)),
    points: basePoints,
    excluded_anomalies: excludedAnomalies,
    caveats,
  };
}
