import React, { useCallback, useEffect, useState } from "react";
import { ENV } from "../env";
import { useParams, Link } from "react-router-dom";
import { authHeaders, formatIsoUS, logOutToken } from "../utils/func.inc";
import { AnalyzingBanner } from "../components/AnalyzingBanner";
import ClauseAtlas from "./ClauseAtlas";
import Recommendations from "./Recommendations";
import DominoTimeline from "./DominoTimeline";
import FlatSectionBody from "./FlatSectionBody";
import Precedents from "./Precedents";

type Status = "idle" | "connecting" | "open" | "closed" | "error";

type LatestAnalysisPayload = {
  output_text?: string;
  brief_text?: string;
  result?: {
    text?: string;
    partial_text?: string;
    updated_at?: string;
    generated_at?: string;
  };
  updatedAt?: string; // if your API decorates this
};

const TITLE_MAP: Record<string, { id: string; label: string }> = {
  Disclaimer: { id: "card-disclaimer", label: "📜 Disclaimer" },
  Overview: { id: "card-overview", label: "📡 Overview" },
  "Clause Atlas": { id: "card-atlas", label: "📚 Clause Atlas" },
  "Precedents (Expanded)": { id: "card-precedents", label: "🗂️ Precedents (Expanded)" },
  "Value Erosion Lens (ROI Impact)": { id: "card-value-erosion", label: "📉 Value Erosion Lens (ROI Impact)" },
  "Tax & Compliance Overlay": { id: "card-tax", label: "🏛️ Tax & Compliance Overlay" },
  "Domino Timeline (0–12 months)": { id: "card-timeline", label: "🧩 Domino Timeline (0–12 months)" },
  "Ripple Effects (1–5 years)": { id: "card-ripples", label: "🌊 Ripple Effects (1–5 years)" },
  Recommendations: { id: "card-recos", label: "🧠 Recommendations" },
  "Disclaimer (End)": { id: "card-disclaimer-end", label: "📜 Disclaimer (End)" },
};

const PREFERRED_ORDER = [
  "Disclaimer",
  "Overview",
  "Clause Atlas",
  "Precedents (Expanded)",
  "Value Erosion Lens (ROI Impact)",
  "Tax & Compliance Overlay",
  "Domino Timeline (0–12 months)",
  "Ripple Effects (1–5 years)",
  "Recommendations",
  "Disclaimer (End)",
] as const;
type OrderedTitle = (typeof PREFERRED_ORDER)[number];

type Section = { title: string; lines: string[] };

/** Normalize all unicode dashes to '-', collapse spaces, lowercase. */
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

/** Strip leading numbering like '1) ', '2. ', '3 - ' from headings. */
function stripLeadingNumbering(title: string): string {
  return title.replace(/^\s*\d+\s*[\.\)\-–—]?\s*/i, "").trim();
}

/** Normalize a title for comparison */
function normTitle(title: string): string {
  return normText(stripLeadingNumbering(title));
}

/** Known aliases → canonical preferred titles */
const TITLE_ALIASES: Record<string, OrderedTitle> = {
  // normalize left side with normTitle when comparing
  "legal disclaimer": "Disclaimer (End)",
  "disclaimer (end)": "Disclaimer (End)",
  "disclaimer": "Disclaimer",
  "overview": "Overview",
  "clause atlas": "Clause Atlas",
  "precedents (expanded)": "Precedents (Expanded)",
  "value erosion lens (roi impact)": "Value Erosion Lens (ROI Impact)",
  "tax & compliance overlay": "Tax & Compliance Overlay",
  "domino timeline (0-12 months)": "Domino Timeline (0–12 months)",   // hyphen version
  "domino timeline (0–12 months)": "Domino Timeline (0–12 months)",   // en-dash version
  "ripple effects (1-5 years)": "Ripple Effects (1–5 years)",
  "ripple effects (1–5 years)": "Ripple Effects (1–5 years)",
  "recommendations": "Recommendations",
};

/** Map normalized preferred titles → canonical display titles */
const CANON_BY_NORM = new Map(
  (Array.from(PREFERRED_ORDER) as string[]).map((t) => [normTitle(t), t as OrderedTitle])
);

/** Try to canonicalize any incoming heading to one of the preferred titles */
function canonicalizeTitle(rawTitle: string): OrderedTitle | string {
  const n = normTitle(rawTitle);
  if (TITLE_ALIASES[n]) return TITLE_ALIASES[n];

  // Exact preferred match after normalization?
  const canon = CANON_BY_NORM.get(n);
  if (canon) return canon;

  // Fallback: keep original (after stripping numbering)
  return stripLeadingNumbering(rawTitle);
}

function parseRawSections(raw: string, options?: { prefaceAsOverview?: boolean }): Section[] {
  // Normalize line endings; also collapse repeated blank lines to keep things tidy
  const normalized = raw.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");

  const sections: Section[] = [];
  let current: Section | null = null;

  let preface: string[] = [];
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
      // collect preface text before first '##'
      if (line.trim().length) preface.push(line);
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  // Optionally map preface to Overview if present and not already there
  if (options?.prefaceAsOverview && preface.length) {
    const hasOverview = sections.some((s) => normTitle(s.title) === normTitle("Overview"));
    if (!hasOverview) {
      sections.unshift({ title: "Overview", lines: preface });
    }
  }

  // Build a lookup by normalized title (last one wins if duplicates)
  const byNorm = new Map<string, Section>();
  for (const s of sections) byNorm.set(normTitle(s.title), s);

  // Order by preferred, then the rest in original discovery order (stable)
  const ordered: Section[] = [];
  const used = new Set<Section>();

  for (const pref of PREFERRED_ORDER) {
    const match = byNorm.get(normTitle(pref));
    if (match) {
      ordered.push(match);
      used.add(match);
    } else {
      // try alias key mapping in reverse (e.g., “Legal Disclaimer” → “Disclaimer (End)”)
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

  // Append any sections that weren’t in preferred order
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

const SectionBody: React.FC<{ title: string; lines: string[] }> = ({ title, lines }) => {
  switch (title as OrderedTitle) {
    case "Clause Atlas":
      return <ClauseAtlas lines={lines} />;
    case "Precedents (Expanded)":
      return <Precedents lines={lines} />;
    case "Domino Timeline (0–12 months)":
      return <DominoTimeline lines={lines} />;
    case "Recommendations":
      return <Recommendations lines={lines} />;
    default:
      return <FlatSectionBody lines={lines} />;
  }
};

const RawAnalysisCards: React.FC<{ raw: string; updatedAt?: string }> = ({ raw, updatedAt }) => {
  const sections = parseRawSections(raw);
  return (
    <div className="content">
      <div className="whitebg full-bleed">
        <main className="container section">
          <div className="toolbar" style={{ justifyContent: "space-between", display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <h2 style={{ margin: 0 }}>📑 Contract Analysis</h2>
            </div>
            <div className="muted-alt small">{updatedAt ? `Updated: ${formatIsoUS(updatedAt)}` : null}</div>
          </div>

          {sections.map((sec, idx) => {
            const meta = TITLE_MAP[sec.title] || {
              id: `card-${sec.title.toLowerCase().replace(/\s+/g, "-")}`,
              label: sec.title,
            };
            return (
              <Grid key={`${sec.title}-${idx}`} cols={1}>
                <Card id={meta.id} title={meta.label}>
                  <SectionBody title={sec.title} lines={sec.lines} />
                </Card>
              </Grid>
            );
          })}
        </main>
      </div>
    </div>
  );
};

/* =========================
   PAGE
   ========================= */
export default function ContractPage() {
  const { externalId } = useParams<{ externalId: string }>();
  const [status, setStatus] = useState<Status>("idle");
  const [streamText, setStreamText] = useState<string>("");
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | undefined>(undefined);

  const fmtNow = () => new Date().toLocaleString(undefined, { hour12: false });

  const resolveTextFromPayload = (payload: LatestAnalysisPayload): string | undefined => {
    // Prefer the structured result first, then legacy fields
    return (
      payload?.result?.text ??
      payload?.output_text ??
      payload?.brief_text ??
      payload?.result?.partial_text // fallback to partial if no final text yet
    );
  };

  const fetchLatest = useCallback(async () => {
    if (!externalId) return;
    setStatus("connecting");
    setErrMsg(null);

    try {
      const headers = authHeaders();
      const url = `${ENV.API_BASE}/api/v2/contracts/${encodeURIComponent(String(externalId))}/analysis/latest`;
      const r = await fetch(url, { headers, credentials: "include" });

      if (r.status === 401 || r.status === 403) {
        logOutToken();
        throw new Error(`Auth failed (${r.status})`);
      }
      if (r.status === 204) {
        // No content yet
        setStreamText("");
        setUpdatedAt(undefined);
        setStatus("closed");
        return;
      }
      if (!r.ok) {
        throw new Error(`HTTP ${r.status} ${r.statusText}`);
      }

      const ctype = r.headers.get("content-type") || "";
      if (ctype.includes("application/json")) {
        const data = (await r.json()) as LatestAnalysisPayload;
        const text = resolveTextFromPayload(data);
        if (!text || !text.trim()) {
          setStreamText("");
          setUpdatedAt(data?.updatedAt || data?.result?.updated_at || data?.result?.generated_at || undefined);
          setStatus("closed");
          return;
        }
        setStreamText(text);
        setUpdatedAt(data?.updatedAt || data?.result?.generated_at || data?.result?.updated_at || fmtNow());
        setStatus("closed");
      } else {
        // Treat as plain text body
        const text = await r.text();
        setStreamText(text);
        setUpdatedAt(fmtNow());
        setStatus("closed");
      }
    } catch (e: any) {
      setErrMsg(e?.message || "Network error");
      setStatus("error");
    }
  }, [externalId]);

  useEffect(() => {
    fetchLatest();
  }, [fetchLatest]);

  const hasCards = /(^|\n)##\s+/.test(streamText);

  const sidebarLinks: any[] = [
  { id: "card-brief-header", label: "🧾 Brief Header" }, // NEW
  { id: "card-disclaimer", label: "📜 Disclaimer" },
  { id: "card-overview", label: "📡 Overview" },
  { id: "card-atlas", label: "📚 Clause Atlas" },
  { id: "card-precedents", label: "🗂️ Precedents" },
  { id: "card-value-erosion", label: "📉 Value Erosion Lens" },
  { id: "card-tax", label: "🏛️ Tax & Compliance Overlay" },
  { id: "card-timeline", label: "🧩 Domino Timeline" },
  { id: "card-ripples", label: "🌊 Ripple Effects" },
  { id: "card-recos", label: "🧠 Recommendations" },
  { id: "card-disclaimer-end", label: "📜 Disclaimer (End)" },
];

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand" style={{ marginBottom: 10 }}>
          <span className="dot" />
          <span>SAI-CRS</span>
        </div>
        <div className="side-card" style={{ marginBottom: 12 }}>
          <div className="small">Contract</div>
          <div style={{ fontWeight: 800, marginTop: 4, lineHeight: 1.3 }}>Latest Analysis</div>
          <div className="small" style={{ marginTop: 8 }}>Status: {status}</div>
        </div>
        <nav className="nav">
          {sidebarLinks.map((l) => (
            <a key={l.id} href={`#${l.id}`}>{l.label}</a>
          ))}
        </nav>
        <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
          <Link to="/dashboard" className="btn ghost">← Back to dashboard</Link>
          <a className="btn small primary" href={`../live/${externalId}`} title={"Re-run analysis"}>Re-analyze</a>
        </div>
        {errMsg && <div className="small text-red-600" style={{ marginTop: 8 }}>⚠ {errMsg}</div>}
      </aside>

      {/* Content */}
      {hasCards ? (
        <RawAnalysisCards raw={streamText} updatedAt={updatedAt || undefined} />
      ) : (
        <div className="content">
          <div className="whitebg full-bleed">
            <main className="container section whitespace-pre-wrap">
              {status === "connecting" ? (
                <AnalyzingBanner />
              ) : (
                <span className="muted-alt">{status.toLocaleUpperCase()}</span>
              )}
            </main>
          </div>
        </div>
      )}
    </div>
  );
}
