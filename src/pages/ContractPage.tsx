import React, { useEffect, useState } from "react";
import { ENV } from "../env";
import { useParams } from "react-router-dom";
import { authHeaders, formatIsoUS, logOutToken } from "../utils/func.inc";
import { AnalyzingBanner } from "../components/AnalyzingBanner";
import ClauseAtlas from "./ClauseAtlas";
import Recommendations from "./Recommendations";
import DominoTimeline from "./DominoTimeline";
import FlatSectionBody from "./FlatSectionBody";
import Precedents from "./Precedents";
import BriefHeader from "./BriefHeader";
import ResponsiveSidebar from "./ResponsiveSidebar";
import { specialCharacterRemove } from "../utils/func.inc";
import { useSEO } from "../utils/seo";

type Status = "idle" | "connecting" | "open" | "closed" | "error";

/* ---------- UI Labels ---------- */
const TITLE_MAP: Record<string, { id: string; label: string }> = {
  "Brief Header": { id: "card-brief-header", label: "Brief Header" },
  "Disclaimer (Start)": { id: "card-disclaimer-start", label: "Disclaimer (Start)" },
  "Overview": { id: "card-overview", label: "Overview" },
  "Clause Atlas": { id: "card-atlas", label: "Clause Atlas" },
  "Precedents (Expanded)": { id: "card-precedents", label: "Precedents (Expanded)" },
  "Value Erosion Lens (ROI Impact)": { id: "card-value-erosion", label: "Value Erosion Lens (ROI Impact)" },
  "Tax & Compliance Overlay": { id: "card-tax", label: "Tax & Compliance Overlay" },
  "Domino Timeline (0–12 months)": { id: "card-timeline", label: "Domino Timeline (0–12 months)" },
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
  "Domino Timeline (0–12 months)",
  "Ripple Effects (1–5 years)",
  "Recommendations",
  "Disclaimer (End)",
] as const;

type OrderedTitle = (typeof PREFERRED_ORDER)[number];
type Section = { title: string; lines: string[] };

/* ---------- Normalizers ---------- */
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

function stripLeadingNumbering(title: string): string {
  return title.replace(/^\s*\d+\s*[\.\)\-–—]?\s*/i, "").trim();
}

function normTitle(title: string): string {
  return normText(stripLeadingNumbering(title));
}

const TITLE_ALIASES: Record<string, OrderedTitle> = {
  "brief header": "Brief Header",
  "legal disclaimer": "Disclaimer (End)",
  "disclaimer (end)": "Disclaimer (End)",

  "disclaimer": "Disclaimer (Start)",
  "disclaimer (start)": "Disclaimer (Start)",

  "overview": "Overview",
  "clause atlas": "Clause Atlas",
  "precedents (expanded)": "Precedents (Expanded)",
  "value erosion lens (roi impact)": "Value Erosion Lens (ROI Impact)",
  "tax & compliance overlay": "Tax & Compliance Overlay",
  "domino timeline (0-12 months)": "Domino Timeline (0–12 months)",
  "domino timeline (0–12 months)": "Domino Timeline (0–12 months)",
  "ripple effects (1-5 years)": "Ripple Effects (1–5 years)",
  "ripple effects (1–5 years)": "Ripple Effects (1–5 years)",
  recommendations: "Recommendations",
};

const CANON_BY_NORM = new Map(
  (Array.from(PREFERRED_ORDER) as string[]).map((t) => [normTitle(t), t as OrderedTitle])
);

/* ---------- Section parsing ---------- */
function canonicalizeTitle(rawTitle: string): OrderedTitle | string {
  const n = normTitle(rawTitle);
  if (TITLE_ALIASES[n]) return TITLE_ALIASES[n];
  const canon = CANON_BY_NORM.get(n);
  if (canon) return canon;
  return stripLeadingNumbering(rawTitle);
}

function parseRawSections(raw: string): Section[] {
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
      if (line.trim().length) preface.push(line);
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) sections.push(current);

  if (preface.length) {
    sections.unshift({ title: "Brief Header", lines: preface });
  }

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

/* ---------- Small UI helpers ---------- */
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
    case "Brief Header":
      return <BriefHeader lines={lines} />;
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

/* ---------- Cards wrapper ---------- */
const RawAnalysisCards: React.FC<{ raw: string; updatedAt?: string }> = ({ raw, updatedAt }) => {
  const sections = parseRawSections(raw);
  return (
    <div className="content">
      <div className="whitebg full-bleed">
        <main className="container section">
          <div
            className="toolbar"
            style={{ justifyContent: "space-between", display: "flex", alignItems: "center", gap: 12 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <h2 style={{ margin: 0, padding: "10px" }}>Contract Analysis</h2>
            </div>
            <div className="muted-alt small">{updatedAt ? `Updated: ${formatIsoUS(updatedAt)}` : null}</div>
          </div>

          {sections.map((sec, idx) => {
            const meta = TITLE_MAP[sec.title] || {
              id: `card-${sec.title.toLowerCase().replace(/\s+/g, "-").replace(/[()]/g, "")}`,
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

  // 🔓 Password/unlock disabled
  const [unlocked] = useState<boolean>(true);

  useSEO({
    title: `Contract View ${externalId ? `– ${externalId}` : ""}`,
    description: "Review contract analysis results, facility value, maturity, and clause-level insights in the SAI-CRS dashboard.",
    siteName: "SAI-CRS",
  });

  // 🔒 PASSWORD UNLOCK FLOW DISABLED (kept for future)
  /*
  const unlockContract = async (password: string): Promise<void> => {
    if (!password) throw new Error("password_required");
    const base = authHeaders?.() || {};
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(base.Authorization ? { Authorization: base.Authorization } : {}),
    };
    try {
      const url = new URL(`${ENV.API_BASE}/api/v2/analyze/contract/unlock`);
      const ures = await fetch(url, {
        method: "POST",
        headers,
        credentials: "include",
        body: JSON.stringify({ externalId, password }),
      });
      if (ures.status === 401) logOutToken();
      const resp: any = await ures.json();
      if (resp?.password_set) {
        setUnlocked(true);
      } else {
        setUnlocked(false);
        setErrMsg(resp.error || "Failed to unlock contract");
      }
    } catch (e: any) {
      const msg = e instanceof Error ? e.message : String(e);
      setUnlocked(false);
      setErrMsg(msg || "Failed to unlock contract");
    }
  };
  */

  async function findLatestAnalysis() {
    if (!externalId) return;
    setStatus("connecting");
    setErrMsg(null);

    try {
      const headers = authHeaders();
      const url = `${ENV.API_BASE}/api/v2/contracts/${encodeURIComponent(String(externalId))}/analysis/latest`;
      const r = await fetch(url, { headers, credentials: "include" });

      let payload: any = null;
      try {
        payload = await r.json();
      } catch {
        payload = null;
      }

      if (r.status === 401 || r.status === 403) {
        logOutToken();
        throw new Error(`Auth failed (${r.status})`);
      }

      if (r.status === 204) {
        setStreamText("");
        setUpdatedAt(undefined);
        setStatus("closed");
        return;
      }

      if (!r.ok) {
        setStatus("error");
        setErrMsg(specialCharacterRemove(payload?.message || payload?.error || `Request failed (${r.status})`));
        return;
      }

      setStreamText(payload?.result || "");
      setUpdatedAt(payload?.updatedAt);
      setStatus("closed");
    } catch (e: any) {
      setErrMsg(e?.message || "Network error");
      setStatus("error");
    }
  }

  // ✅ Always fetch when externalId changes
  useEffect(() => {
    if (externalId) findLatestAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalId]);

  const sections = streamText ? parseRawSections(streamText) : [];
  const hasCards = sections.length > 0;

  // const sidebarLinks: Array<{ id: string; label: string }> = [
  //   { id: "card-brief-header", label: "Brief Header" },
  //   { id: "card-disclaimer-start", label: "Disclaimer (Start)" },
  //   { id: "card-overview", label: "Overview" },
  //   { id: "card-atlas", label: "Clause Atlas" },
  //   { id: "card-value-erosion", label: "Value Erosion Lens (ROI Impact)" },
  //   { id: "card-tax", label: "Tax & Compliance Overlay" },
  //   { id: "card-timeline", label: "Domino Timeline (0–12 months)" },
  //   { id: "card-ripples", label: "Ripple Effects (1–5 years)" },
  //   { id: "card-recos", label: "Recommendations" },
  //   { id: "card-disclaimer-end", label: "Disclaimer (End)" },
  // ];

  return (
    <div className={streamText ? "app" : "app-no-data"}>
      {/* Sidebar */}
      {streamText && (
        <ResponsiveSidebar status={status} /* sidebarLinks={sidebarLinks} */ externalId={externalId} errMsg={errMsg} />
      )}

      {/* Content */}
      {hasCards && unlocked && <RawAnalysisCards raw={streamText} updatedAt={updatedAt || undefined} />}

      {!hasCards && unlocked && (
        <div className="content">
          <div className="whitebg full-bleed">
            <main className="container section whitespace-pre-wrap padding-10">
              {status === "connecting" ? (
                <AnalyzingBanner streamStatus={"Detected"} progress={80} />
              ) : (
                <span className={`muted-alt ${status === "error" ? "error-text" : ""} card bold`}>
                  {status.toLocaleUpperCase()}: {errMsg}
                </span>
              )}
            </main>
          </div>
        </div>
      )}

      {/* 🔒 PASSWORD PROMPT UI DISABLED (kept for future) */}
      {/*
      {!unlocked && (
        <div className="content">
          <div className="whitebg full-bleed">
            <main className="container section whitespace-pre-wrap">
              <UnLocked unlockContract={unlockContract} errMsg={errMsg} />
            </main>
          </div>
        </div>
      )}
      */}
    </div>
  );
}
