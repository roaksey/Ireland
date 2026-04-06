// src/analytics/mixtralCharts.tsx
import React, { useMemo } from "react";
import GaugeDoughnut from "../components/charts/GaugeDoughnut";
import BarHorizontal from "../components/charts/BarHorizontal";
import RadarVulnerabilities from "../components/charts/RadarVulnerabilities";
import LineTrend from "../components/charts/LineTrend";
import RiskBreakdownBar from "../components/charts/RiskBreakdownBar";

/** ------------ Minimal types you use ------------ */
type MixtralAudit = {
  timestamps?: { started_utc?: string; ended_utc?: string };
  source_summary?: { input_files?: number; input_pages?: number; extraction_notes?: string };
};

type MixtralContract = {
  price_and_payments?: {
    milestone_allocation_guidance?: string;
    advance_payment_pct_range?: string; // "5%-15%"
    retention_pct_range?: string;       // "5%-10%"
    currency?: string;
  };
  performance_security?: {
    performance_bond_pct_range?: string; // "10%-20%"
    warranty_security_range?: string;    // "5%-10%"
  };
  ld_terms?: {
    delay_LDs?: {
      rate_per_day_pct_of_contract_price_range?: string; // "0.05%-0.15%"
      cap_pct_of_contract_price_range?: string;          // "10%-20%"
    };
    performance_LDs?: {
      aggregate_cap_pct_of_contract_price_range?: string; // "5%-10%"
    };
    overall_LD_cap_pct_of_contract_price_range?: string;  // "15%-30%"
  };
  performance_guarantees?: {
    availability_range?: string; // "85%-90%"
  };
  schedule?: {
    substantial_completion_target?: string; // "NTP + 36-48 months ..."
    final_completion_target?: string;       // "Within 60-120 days ..."
  };
};

export type MixtralResult = {
  taxonomy_version?: string;
  model?: string;
  audit?: MixtralAudit;
  contract?: MixtralContract;
};

type Range = [number, number];

/** ------------ Parsers ------------ */
const pctRange = (s?: string): Range | null => {
  if (!s) return null;
  const m = s.match(/([\d.]+)\s*%\s*-\s*([\d.]+)\s*%/);
  if (!m) return null;
  return [parseFloat(m[1]), parseFloat(m[2])];
};

const monthRange = (s?: string): Range | null => {
  if (!s) return null;
  // e.g. "NTP + 36-48 months ..." or just "36-48 months"
  const m = s.match(/(\d+)\s*-\s*(\d+)\s*months?/i);
  if (!m) return null;
  return [parseFloat(m[1]), parseFloat(m[2])];
};

const dayRangeToMonths = (s?: string): Range | null => {
  if (!s) return null;
  // e.g. "Within 60-120 days ..."
  const m = s.match(/(\d+)\s*-\s*(\d+)\s*days?/i);
  if (!m) return null;
  const a = parseFloat(m[1]) / 30.0;
  const b = parseFloat(m[2]) / 30.0;
  return [a, b];
};

const midpoint = (r?: Range | null): number | null =>
  r ? (r[0] + r[1]) / 2 : null;

/** Milestone extraction from guidance sentence:
 * "Typical allocation ranges are 10%-20% for engineering, 35%-50% for equipment and materials,
 *  20%-30% for construction/erection, and 5%-10% for commissioning and final acceptance ..."
 */
const extractMilestoneAllocations = (s?: string) => {
  const order = [
    "Engineering",
    "Equipment & Materials",
    "Construction / Erection",
    "Commissioning & Acceptance",
  ];
  const all = Array.from(s?.matchAll(/([\d.]+)\s*%\s*-\s*([\d.]+)\s*%/g) || []);
  // Map ranges by known order if present
  const ranges: Array<Range | null> = order.map((_, i) =>
    all[i] ? [parseFloat(all[i][1]), parseFloat(all[i][2])] : null
  );
  return { labels: order, ranges, values: ranges.map(midpoint).filter((v): v is number => v != null) };
};

/** ------------ Build chart-ready data from Mixtral result ------------ */
export function buildCharts(result?: MixtralResult) {
  const contract = result?.contract;
  const pp = contract?.price_and_payments;
  const ld = contract?.ld_terms;
  const ps = contract?.performance_security;
  const perf = contract?.performance_guarantees;
  const sched = contract?.schedule;
  const audit = result?.audit;

  // 1) Milestones (midpoints)
  const ms = extractMilestoneAllocations(pp?.milestone_allocation_guidance);

  // 2) Payment structure (midpoints)
  const advance = midpoint(pctRange(pp?.advance_payment_pct_range));
  const retention = midpoint(pctRange(pp?.retention_pct_range));
  const payment = {
    labels: ["Advance Payment", "Retention"],
    values: [advance, retention].filter((v): v is number => v != null),
    present: [advance != null, retention != null],
  };

  // 3) Performance security (midpoints)
  const perfBond = midpoint(pctRange(ps?.performance_bond_pct_range));
  const warrantySec = midpoint(pctRange(ps?.warranty_security_range));
  const perfSecurity = {
    labels: ["Performance Bond", "Warranty Security"],
    values: [perfBond, warrantySec].filter((v): v is number => v != null),
    present: [perfBond != null, warrantySec != null],
  };

  // 4) LD caps (midpoints)
  const delayCap = midpoint(pctRange(ld?.delay_LDs?.cap_pct_of_contract_price_range));
  const perfCap = midpoint(pctRange(ld?.performance_LDs?.aggregate_cap_pct_of_contract_price_range));
  const overallCap = midpoint(pctRange(ld?.overall_LD_cap_pct_of_contract_price_range));
  const ldCaps = {
    labels: ["Delay LD Cap", "Performance LD Cap (Agg.)", "Overall LD Cap"],
    values: [delayCap, perfCap, overallCap].filter((v): v is number => v != null),
    present: [delayCap != null, perfCap != null, overallCap != null],
  };

  // 5) Delay LD rate/day (midpoint)
  const delayRate = midpoint(pctRange(ld?.delay_LDs?.rate_per_day_pct_of_contract_price_range));

  // 6) Availability (midpoint)
  const availability = midpoint(pctRange(perf?.availability_range));

  // 7) Schedule (months midpoints)
  const substantialMonths = midpoint(monthRange(sched?.substantial_completion_target));
  const finalMonths = midpoint(dayRangeToMonths(sched?.final_completion_target)); // convert days → months
  const schedule = {
    labels: ["Substantial Completion from NTP", "Final Completion after Substantial"],
    values: [substantialMonths, finalMonths].filter((v): v is number => v != null),
    present: [substantialMonths != null, finalMonths != null],
  };

  // 8) Progress gauge (from top-level pipeline — pass separately if you have it)
  // If you don't have a "confidence", you can show run "Progress" as a gauge.
  const progressGauge = (percent?: number) => ({
    valuePct: Math.max(0, Math.min(100, percent ?? 0)),
    label: "Pipeline progress",
  });

  // 9) Trend (Started → Completed)
  const trend = (() => {
    const labs: string[] = [];
    const vals: number[] = [];
    if (audit?.timestamps?.started_utc) {
      labs.push("Started");
      vals.push(50);
    }
    if (audit?.timestamps?.ended_utc) {
      labs.push("Completed");
      vals.push(100);
    }
    if (!labs.length) {
      labs.push("No steps");
      vals.push(1);
    }
    return { labels: labs, values: vals, subtitle: "Cumulative progression across audit timestamps" };
  })();

  // 10) Radar & Risk breakdown — if you have explicit key_risks elsewhere.
  // For now, provide a friendly fallback.
  const radarItems = [{ label: "No reported risks", value: 1 }];
  const riskBreakdown = [] as Array<{ label: string; pct: number }>;

  return {
    milestones: ms,                 // { labels, ranges, values }
    payment,                        // { labels, values }
    perfSecurity,                   // { labels, values }
    ldCaps,                         // { labels, values }
    delayRate,                      // number | null
    availability,                   // number | null
    schedule,                       // { labels, values }
    progressGauge,                  // function(percent?) -> {valuePct,label}
    trend,                          // { labels, values, subtitle }
    radarItems,                     // fallback items
    riskBreakdown,                  // []
  };
}

/** ------------ Demo component: plug straight into your page ------------ */
export function EpcCharts({ result, progress = 100 }: { result?: MixtralResult; progress?: number }) {
  const data = useMemo(() => buildCharts(result), [result]);

  return (
    <div className="grid grid-2" style={{ gap: 12 }}>
      {/* Progress (uses GaugeDoughnut) */}
      <div>
        <GaugeDoughnut valuePct={data.progressGauge(progress).valuePct} label={data.progressGauge(progress).label} />
      </div>

      {/* Milestone Allocation (BarHorizontal with midpoints) */}
      {data.milestones.values.length > 0 && (
        <div>
          <BarHorizontal
            labels={data.milestones.labels}
            values={data.milestones.values}
            title="Milestone Allocation (midpoint of stated ranges)"
          />
        </div>
      )}

      {/* Payment Structure */}
      {data.payment.values.length > 0 && (
        <div>
          <BarHorizontal
            labels={data.payment.labels.filter((_, i) => data.payment.present[i])}
            values={data.payment.values}
            title="Payment Structure (% of Contract Price)"
          />
        </div>
      )}

      {/* Performance Security */}
      {data.perfSecurity.values.length > 0 && (
        <div>
          <BarHorizontal
            labels={data.perfSecurity.labels.filter((_, i) => data.perfSecurity.present[i])}
            values={data.perfSecurity.values}
            title="Performance Security (% of Contract Price)"
          />
        </div>
      )}

      {/* LD Caps */}
      {data.ldCaps.values.length > 0 && (
        <div>
          <BarHorizontal
            labels={data.ldCaps.labels.filter((_, i) => data.ldCaps.present[i])}
            values={data.ldCaps.values}
            title="Liquidated Damages Caps (% of Contract Price)"
          />
        </div>
      )}

      {/* Delay LD Rate per day (as single-bar chart) */}
      {typeof data.delayRate === "number" && (
        <div>
          <BarHorizontal
            labels={["Delay LD Rate / day"]}
            values={[data.delayRate]}
            title="Delay LD Rate per Day (% of Contract Price per day)"
          />
        </div>
      )}

      {/* Availability (can be a gauge or a bar; here a gauge makes sense too) */}
      {typeof data.availability === "number" && (
        <div>
          <GaugeDoughnut valuePct={data.availability} label="Availability Guarantee (midpoint)" />
        </div>
      )}

      {/* Schedule targets (months) */}
      {data.schedule.values.length > 0 && (
        <div>
          <BarHorizontal
            labels={data.schedule.labels.filter((_, i) => data.schedule.present[i])}
            values={data.schedule.values}
            title="Schedule Targets (Months)"
          />
        </div>
      )}

      {/* Trend from audit timestamps */}
      <div className="grid grid-1" style={{ gridColumn: "1 / -1" }}>
        <LineTrend labels={data.trend.labels} values={data.trend.values} subtitle={data.trend.subtitle} />
      </div>

      {/* Radar & Risk breakdown (fallback if you don't have key risks) */}
      <div>
        <RadarVulnerabilities items={data.radarItems} />
      </div>
      <div>
        <RiskBreakdownBar items={data.riskBreakdown} />
      </div>
    </div>
  );
}
