import type {
  AudienceRole,
  ExcludedAnomaly,
  NarrativeReport,
  ResourceTrendResult,
} from '@/types/pipeline';
import { METHOD_USED_STATEMENT } from '@/lib/pipeline/trend-math';

function formatSlopeCell(trend: ResourceTrendResult): string {
  if (!trend.sufficient_data || trend.slope_per_week === null) {
    return 'Insufficient data';
  }
  const sign = trend.slope_per_week >= 0 ? '+' : '';
  return `${sign}${trend.slope_per_week.toFixed(2)} ${trend.unit}/wk`;
}

function formatBreachCell(trend: ResourceTrendResult): string {
  const bp = trend.breach_projection;
  if (bp.status === 'projected' && bp.projected_date) {
    return `${bp.projected_date} (assuming linear rate continues)`;
  }
  if (bp.status === 'already_breached') {
    return `Already breached (${trend.current_value.toFixed(1)} >= ${trend.threshold})`;
  }
  if (bp.status === 'non_increasing') {
    return 'No breach projected (non-increasing)';
  }
  if (bp.status === 'no_threshold') {
    return 'Unavailable (no threshold defined)';
  }
  return 'Insufficient data';
}

export function buildUtilizationNarrative(params: {
  trends: ResourceTrendResult[];
  audience: AudienceRole;
  systemContext: string;
  periodLabel: string;
  generatedAt: string;
}): NarrativeReport {
  const { trends, audience, systemContext, periodLabel, generatedAt } = params;

  const excludedAnomalies: ExcludedAnomaly[] = trends.flatMap(
    (t) => t.excluded_anomalies
  );

  const dataCaveats: string[] = [];
  for (const t of trends) {
    dataCaveats.push(...t.caveats);
  }
  if (dataCaveats.length === 0) {
    dataCaveats.push(
      'All monitored resources satisfied the 14-point/14-day requirement with defined thresholds.'
    );
  }

  const projectedTrends = trends.filter(
    (t) => t.breach_projection.status === 'projected'
  );
  const insufficientCount = trends.filter((t) => !t.sufficient_data).length;
  const missingThresholdCount = trends.filter((t) => t.threshold === null).length;

  const reliableBreaches = [...projectedTrends]
    .filter((t) => !t.is_unreliable)
    .sort(
      (a, b) =>
        (a.breach_projection.days_remaining ?? Number.MAX_SAFE_INTEGER) -
        (b.breach_projection.days_remaining ?? Number.MAX_SAFE_INTEGER)
    );

  const unreliableBreaches = projectedTrends.filter((t) => t.is_unreliable);

  const executiveSummaryParts: string[] = [
    `Prepared for ${audience} covering ${systemContext} over ${periodLabel}.`,
    `Evaluated ${trends.length} resource series using deterministic OLS regression with 2σ outlier exclusion (${excludedAnomalies.length} anomaly point(s) excluded and reported separately).`,
  ];

  if (reliableBreaches.length > 0) {
    const nearest = reliableBreaches[0];
    executiveSummaryParts.push(
      `Nearest reliable threshold breach: ${nearest.resource} (${nearest.metric}) projected on ${nearest.breach_projection.projected_date} at slope ${formatSlopeCell(nearest)} from current value ${nearest.current_value.toFixed(1)}${nearest.unit} toward threshold ${nearest.threshold}${nearest.unit} (${nearest.confidence} confidence, assuming the current linear rate continues unchanged).`
    );
  } else {
    executiveSummaryParts.push(
      'No High/Medium-confidence upward linear threshold breaches are currently projected among resources with defined thresholds and sufficient data.'
    );
  }

  if (unreliableBreaches.length > 0) {
    const uList = unreliableBreaches
      .map(
        (u) =>
          `${u.resource} (${u.breach_projection.projected_date}, slope ${formatSlopeCell(u)}, current ${u.current_value.toFixed(1)}${u.unit})`
      )
      .join('; ');
    executiveSummaryParts.push(
      `Low-confidence unreliable projections (high variance around trend line): ${uList} — flagged as unreliable rather than treated as actionable runway.`
    );
  }

  if (insufficientCount > 0 || missingThresholdCount > 0) {
    executiveSummaryParts.push(
      `Guardrails withheld forecasts on ${insufficientCount} insufficient-data series (< 14 points or < 14 days) and ${missingThresholdCount} series missing a defined threshold.`
    );
  }

  const markdownLines: string[] = [
    `# Utilization Trend Narrative`,
    ``,
    `**Audience:** ${audience} | **Scope:** ${systemContext} | **Period:** ${periodLabel}`,
    ``,
    `- **Method Used:** ${METHOD_USED_STATEMENT}`,
    ``,
    `## Executive Summary`,
    ``,
    executiveSummaryParts.join(' '),
    ``,
    `## Per-Resource Trend`,
    ``,
    `| Resource | Current Utilization | Slope (rate/period) | Trend Direction | Projected Threshold Breach | Confidence | Data Points Used |`,
    `| --- | ---: | ---: | --- | --- | --- | ---: |`,
    ...trends.map(
      (t) =>
        `| ${t.resource} (${t.metric}) | ${t.current_value.toFixed(1)}${t.unit} | ${formatSlopeCell(t)} | ${t.trend_direction} | ${formatBreachCell(t)} | ${t.confidence}${t.is_unreliable ? ' (Unreliable)' : ''} | ${t.clean_points_count}/${t.raw_points_count} (${t.span_days}d) |`
    ),
    ``,
    `## Anomalies Excluded from Trend Calculation`,
    ``,
  ];

  if (excludedAnomalies.length === 0) {
    markdownLines.push(`No data points deviated more than 2σ from the initial fitted trend line.`);
  } else {
    markdownLines.push(
      `| Resource | Timestamp | Value | Deviation from trend |`,
      `| --- | --- | ---: | ---: |`,
      ...excludedAnomalies.map(
        (a) =>
          `| ${a.resource} | ${a.timestamp.slice(0, 10)} | ${a.value.toFixed(2)} | ${a.deviation_value >= 0 ? '+' : ''}${a.deviation_value.toFixed(2)} (${a.deviation_sigma.toFixed(2)}σ) |`
      )
    );
  }

  markdownLines.push(``, `## Data Caveats`, ``);
  for (const caveat of dataCaveats) {
    markdownLines.push(`- ${caveat}`);
  }

  return {
    method_used: METHOD_USED_STATEMENT,
    audience,
    system_context: systemContext,
    period_label: periodLabel,
    generated_at: generatedAt,
    executive_summary: executiveSummaryParts.join(' '),
    resource_trends: trends,
    excluded_anomalies: excludedAnomalies,
    data_caveats: dataCaveats,
    markdown_report: markdownLines.join('\n'),
  };
}
