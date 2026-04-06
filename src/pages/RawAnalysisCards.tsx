import React, { useEffect, useState } from "react";
import BriefHeader from "./BriefHeader";
import ClauseAtlas from "./ClauseAtlas";
import Precedents from "./Precedents";
import DominoTimeline from "./DominoTimeline";
import Recommendations from "./Recommendations";
import FlatSectionBody from "./FlatSectionBody";
import { specialCharacterRemove } from "../utils/func.inc";

const TIMELINE_CANON: OrderedTitle = "Domino Timeline (0–12 Months)";

const TITLE_ALIASES: Record<string, OrderedTitle> = {
  // normalize left side with normTitle when comparing
  "brief header": "Brief Header",
  "legal disclaimer": "Disclaimer (End)",
  "disclaimer (end)": "Disclaimer (End)",
  "disclaimer (start)": "Disclaimer (Start)",
  "overview": "Overview",
  "clause atlas": "Clause Atlas",
  "precedents (expanded)": "Precedents (Expanded)",
  "value erosion lens (roi impact)": "Value Erosion Lens (ROI Impact)",
  "tax & compliance overlay": "Tax & Compliance Overlay",
  "domino timeline (0-12 months)": TIMELINE_CANON,
  "ripple effects (1-5 years)": "Ripple Effects (1–5 years)",
  "ripple effects (1–5 years)": "Ripple Effects (1–5 years)",
  "recommendations": "Recommendations",
};

const TITLE_MAP: Record<string, { id: string; label: string }> = {
  "Brief Header": { id: "card-brief-header", label: "Brief Header" },
  Disclaimer: { id: "card-disclaimer-start", label: "Disclaimer (Start)" },
  Overview: { id: "card-overview", label: "Overview" },
  "Clause Atlas": { id: "card-atlas", label: "Clause Atlas" },
  "Precedents (Expanded)": { id: "card-precedents", label: "Precedents (Expanded)" },
  "Value Erosion Lens (ROI Impact)": { id: "card-value-erosion", label: "Value Erosion Lens (ROI Impact)" },
  "Tax & Compliance Overlay": { id: "card-tax", label: "Tax & Compliance Overlay" },
  "Domino Timeline (0–12 Months)": { id: "card-timeline", label: "Domino Timeline (0–12 Months)" },
  "Ripple Effects (1–5 years)": { id: "card-ripples", label: "Ripple Effects (1–5 years)" },
  Recommendations: { id: "card-recos", label: "Recommendations" },
  "Disclaimer (End)": { id: "card-disclaimer-end", label: "Disclaimer (End)" },
};

const PREFERRED_ORDER = [
  "Brief Header",
  "Disclaimer (Start)",
  "Overview",
  "Clause Atlas",
  "Precedents (Expanded)",
  "Value Erosion Lens (ROI Impact)",
  "Tax & Compliance Overlay",
  "Domino Timeline (0–12 Months)",
  "Ripple Effects (1–5 years)",
  "Recommendations",
  "Disclaimer (End)",
] as const;

type OrderedTitle = (typeof PREFERRED_ORDER)[number];
type Section = { title: string; lines: string[] };

const CANON_BY_NORM = new Map(
  (Array.from(PREFERRED_ORDER) as string[]).map((t) => [normTitle(t), t as OrderedTitle])
);

function normTitle(title: string): string {
  return normText(
    (title));
}

function canonicalizeTitle(rawTitle: string): OrderedTitle | string {
  const n = normTitle(rawTitle);
  if (TITLE_ALIASES[n]) return TITLE_ALIASES[n];

  // Exact preferred match after normalization?
  const canon = CANON_BY_NORM.get(n);
  if (canon) return canon;

  // Fallback: keep original (after stripping numbering)
  return stripLeadingNumbering(rawTitle);
}

function stripLeadingNumbering(title: string): string {
  return title.replace(/^\s*\d+\s*[\.\)\-–—]?\s*/i, "").trim();
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function parseRawSections(raw: string, _options?: { prefaceAsOverview?: boolean }): Section[] {
  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");

  const sections: Section[] = [];
  let current: Section | null = null;

  const preface: string[] = [];
  let seenFirstHeading = false;

  for (const line of lines) {
    const m = line.match(/^##\s+(.*)$/);
    if (m) {
      seenFirstHeading = true;
      const rawTitle = m[1].trim();
      const canonTitle = canonicalizeTitle(rawTitle);

      if (current) sections.push(current);
      current = { title: typeof canonTitle === "string" ? canonTitle : (canonTitle as string), lines: [] };
      continue;
    }
    if (!seenFirstHeading) {
      if (line.trim().length) preface.push(line);   // collect lines before first heading
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  // NEW: if there is a preface (your “Brief Header” block), emit it as its own section
  if (preface.length) {
    sections.unshift({ title: "Brief Header", lines: preface });
  }

  // (rest of your ordering logic unchanged)
  const byNorm = new Map<string, Section>();
  for (const s of sections) byNorm.set(normTitle(s.title), s);

  const ordered: Section[] = [];
  const used = new Set<Section>();

  for (const pref of PREFERRED_ORDER) {
    const match = byNorm.get(normTitle(pref));
    if (match) {
      ordered.push(match);
      used.add(match);
    } else {
      for (const [aliasNorm, target] of Object.entries(TITLE_ALIASES)) {
        if (target === pref) {
          const aliasHit = byNorm.get(aliasNorm);
          if (aliasHit && !used.has(aliasHit)) {
            ordered.push(aliasHit);
            used.add(aliasHit);
            break;
          }
        }
      }
    }
  }

  for (const s of sections) if (!used.has(s)) ordered.push(s);
  return ordered;
}


const Card: React.FC<{ id: string; title: string; children: React.ReactNode }> = ({ id, title, children }) => (
  <div id={id} className="card">
    <div className="title">{title}</div>
    {children}
  </div>
);

const Grid: React.FC<{ cols?: 1 | 2 | 3; children: React.ReactNode }> = ({ cols = 1, children }) => (
  <section className={`grid grid-${cols}`} style={{ marginTop: 12 }}>
    {children}
  </section>
);

function normText(s: string): string {
  return s
    .replace(/\t/g, " ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/* ----- Section Switcher ----- */
const SectionBody: React.FC<{ title: string; lines: string[] }> = ({ title, lines }) => {
  // console.log("Title", title);
  switch (title as OrderedTitle) {
    case "Brief Header":
      return <BriefHeader lines={lines} />;
    case "Clause Atlas":
      return <ClauseAtlas lines={lines} />;
    case "Precedents (Expanded)":
      return <Precedents lines={lines} />;
    case "Domino Timeline (0–12 Months)":
    // case "Domino Timeline (0–12 months)":
      return <DominoTimeline lines={lines} />;
    case "Recommendations":
      return <Recommendations lines={lines} />;
    default:
      return <FlatSectionBody lines={lines} />;
  }
};

const RawAnalysisCards: React.FC<{ raw: string; updatedAt?: string, streamStatus?: string, busy?: boolean, status?: string }> = ({ raw, updatedAt, streamStatus, busy, status }) => {
  const [dots, setDots] = useState(0);
  const sections = parseRawSections(raw);
  useEffect(() => {
    // console.log("Status:", streamStatus);
      const id = setInterval(() => setDots((d) => (d + 1) % 4), 500);
      return () => clearInterval(id);
    }, []);
  return (
    <div className="content">
      <div className="whitebg full-bleed">
        <main className="container section">
          <div
            className="toolbar"
            style={{ justifyContent: "space-between", display: "flex", alignItems: "center", gap: 12 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 10 }}>
              <h2 style={{ margin: 0 }}>Contract Analysis</h2> {busy && (`${specialCharacterRemove(streamStatus)} ${'.'.repeat(dots)}`)}{status === "closed" && "Analysis Completed"}{status === "error" && "Analysis Failed"}
            </div>
            <div className="muted-alt small">{updatedAt ? `Updated: ${updatedAt}` : null}</div>
          </div>

          {sections.map((sec, idx) => {
            const meta = TITLE_MAP[sec.title] || {
              id: `card-${sec.title.toLowerCase().replace(/[()]/g, "").replace(/\s+/g, "-")}`,
              label: sec.title,
            };
            return (
              <Grid key={`${sec.title}-${idx}`} cols={1}>
                <Card id={meta.id} title={meta.label}>
                  <SectionBody title={sec.title as string} lines={sec.lines} />
                </Card>
              </Grid>
            );
          })}
        </main>
      </div>
    </div>
  );
};

export default RawAnalysisCards;