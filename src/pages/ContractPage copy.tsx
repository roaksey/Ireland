import React, { useCallback, useEffect, useState } from "react";
import { ENV } from "../env";
import { useParams, Link } from "react-router-dom";
import { authHeaders, formatIsoUS, logOutToken } from "../utils/func.inc";
import { AnalyzingBanner } from "../components/AnalyzingBanner";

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

const splitLeftRight = (s: string): { left?: string; right: string } => {
  const idx = s.indexOf(":");
  if (idx === -1) return { right: s };
  return { left: s.slice(0, idx).trim(), right: s.slice(idx + 1).trim() };
};


function parsePrecedents(lines: string[]): any[] {
  // Structure:
  // - <Name>                 (column 0)
  //   - Jurisdiction: ...    (exactly 2 spaces)
  //   - Years: ...           (exactly 2 spaces)
  //   - Sources: ...?        (exactly 2 spaces; optional inline)
  //     - <nested source>    (4+ spaces)
  const items: any[] = [];
  let cur: any | null = null;
  let readingSources = false;

  const parentRe = /^-\s+(?<name>[^-].+?)\s*$/; // column 0
  const childRe = /^\s{2}-\s*(?<label>Jurisdiction|Years|Sources)\s*:\s*(?<val>.*)\s*$/i; // 2 spaces
  const nestedSourceRe = /^\s{4,}-\s+(?<val>.+?)\s*$/; // 4+ spaces

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    const trimmed = line.trim();

    if (!trimmed) {
      readingSources = false;
      continue;
    }

    // If inside Sources, absorb nested bullets first
    if (readingSources && cur) {
      const sm = line.match(nestedSourceRe);
      if (sm?.groups?.val) {
        (cur.sourcesList || (cur.sourcesList = [])).push(sm.groups.val.trim());
        continue;
      }
      readingSources = false;
    }

    // Parent
    const pm = line.match(parentRe);
    if (pm?.groups) {
      if (cur) items.push(cur);
      cur = { name: pm.groups.name.trim() };
      readingSources = false;
      continue;
    }

    // Children
    const cm = line.match(childRe);
    if (cm?.groups && cur) {
      const label = cm.groups.label.toLowerCase();
      const val = cm.groups.val.trim();
      if (label.startsWith("jurisdiction")) cur.jurisdiction = val;
      else if (label.startsWith("years")) cur.years = val;
      else if (label.startsWith("sources")) {
        readingSources = true;
        if (val) cur.sources = val; // optional inline
        if (!cur.sourcesList) cur.sourcesList = [];
      }
      continue;
    }
  }

  if (cur) items.push(cur);
  return items;
}

function parseDominoTimeline(lines: string[]): any[] {
  const items: any[] = [];
  let cur: any | null = null;
  let readingActions = false;

  // Parent bullet (column 0): "- Title: optional summary"
  const parentRe = /^-\s+(?<head>[^:\n]+?)(?:\s*:\s*(?<tail>.*))?\s*$/;

  // Children (exactly two spaces): "  - Actions:" or "  - Clause match: <text>"
  const childHeaderRe = /^\s{2}-\s*(?<label>Actions|Clause match)\s*:\s*(?<val>.*)\s*$/i;

  // Nested action bullets under "Actions:" (four or more spaces)
  const nestedActionRe = /^\s{4,}-\s+(?<val>.+?)\s*$/;

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    const trimmed = line.trim();

    if (!trimmed) {
      readingActions = false;
      continue;
    }

    // While reading Actions, capture nested bullets first
    if (readingActions && cur) {
      const am = line.match(nestedActionRe);
      if (am?.groups?.val) {
        cur.actions.push(am.groups.val.trim());
        continue;
      }
      // end Actions block on any non-nested-bullet
      readingActions = false;
    }

    // Parent
    const pm = line.match(parentRe);
    if (pm?.groups) {
      if (cur) items.push(cur);
      cur = {
        title: pm.groups.head.trim(),
        summary: (pm.groups.tail || "").trim() || undefined,
        actions: [],
      };
      readingActions = false;
      continue;
    }

    // Children
    const ch = line.match(childHeaderRe);
    if (ch?.groups && cur) {
      const label = ch.groups.label.toLowerCase();
      const val = ch.groups.val?.trim();
      if (label.startsWith("actions")) {
        readingActions = true;
        if (val) cur.actions.push(val); // capture inline first action if provided
      } else if (label.startsWith("clause match")) {
        cur.clauseMatch = val || "";
      }
      continue;
    }
  }

  if (cur) items.push(cur);
  return items;
}

function parseRecommendations(lines: string[]): any {
  const buckets: any = { immediate: [], levers: [], board: [] };
  let cur: "immediate" | "levers" | "board" | null = null;

  // Bullet header form: "- Immediate Actions:" etc.
  const headerBulletRe = /^\s*-\s*(Immediate Actions|Negotiation Levers|Board Decision Points)\s*:?\s*$/i;
  // Markdown header form: "### Immediate Actions"
  const headerMarkdownRe = /^\s{0,3}#{2,6}\s*(Immediate Actions|Negotiation Levers|Board Decision Points)\s*$/i;
  // Items (bullets under the current header)
  const itemRe = /^\s*-\s+(?<txt>.+?)\s*$/;

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    if (!line.trim()) continue;

    const hb = line.match(headerBulletRe);
    const hm = line.match(headerMarkdownRe);
    const h = hb || hm;
    if (h) {
      const which = (h[1] || "").toLowerCase();
      if (which.startsWith("immediate")) cur = "immediate";
      else if (which.startsWith("negotiation")) cur = "levers";
      else if (which.startsWith("board")) cur = "board";
      continue;
    }

    const im = line.match(itemRe);
    if (im?.groups && cur) {
      const txt = im.groups.txt.trim();
      if (txt) buckets[cur].push(txt);
      continue;
    }
  }
  return buckets;
}

const RenderRecommendations: React.FC<{ lines: string[] }> = ({ lines }) => {
  const r = parseRecommendations(lines);
  const nothing = !r.immediate.length && !r.levers.length && !r.board.length;
  if (nothing) return <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>{lines.join("\n").trim()}</div>;

  const SectionBlock: React.FC<{ title: string; items: string[] }> = ({ title, items }) => (
    <>
      <div style={{ fontWeight: 700, marginTop: 8 }}>{title}</div>
      <ul className="small muted-alt" style={{ marginTop: 4, paddingLeft: 16 }}>
        {items.map((x, i) => {
          const { left, right } = splitLeftRight(x);
          return (
            <li key={`${title}-${i}`} style={{ marginBottom: 6 }}>
              {left ? (
                <>
                  <strong>{left}:</strong> {right}
                </>
              ) : (
                <>{x}</>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );

  return (
    <div className="small muted-alt">
      {r.immediate.length > 0 && <SectionBlock title="Immediate Actions" items={r.immediate} />}
      {r.levers.length > 0 && <SectionBlock title="Negotiation Levers" items={r.levers} />}
      {r.board.length > 0 && <SectionBlock title="Board Decision Points" items={r.board} />}
    </div>
  );
};

const RenderDominoTimeline: React.FC<{ lines: string[] }> = ({ lines }) => {
  const items = parseDominoTimeline(lines);
  if (!items.length) return <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>{lines.join("\n").trim()}</div>;

  return (
    <ul className="small muted-alt" style={{ margin: 0, paddingLeft: 16 }}>
      {items.map((d, i) => (
        <li key={i} style={{ marginBottom: 14 }}>
          <div style={{ fontWeight: 700 }}>{d.title}</div>
          {d.summary && <div className="smaller muted-alt" style={{ marginTop: 2 }}>{d.summary}</div>}
          {d.actions && d.actions.length > 0 && (
            <div style={{ marginTop: 6 }}>
              <div style={{ fontWeight: 600 }}>Actions</div>
              <ul className="small muted-alt" style={{ marginTop: 4, paddingLeft: 16 }}>
                {d.actions.map((a: any, idx: any) => (
                  <li key={`act-${i}-${idx}`}>{a}</li>
                ))}
              </ul>
            </div>
          )}
          {d.clauseMatch && (
            <div className="smaller muted-alt" style={{ marginTop: 6 }}>
              <strong>Clause match:</strong> {d.clauseMatch}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};

const RenderClauseAtlas: React.FC<{ lines: string[] }> = ({ lines }) => {
  const items = parseClauseAtlas(lines);
  if (!items.length) return <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>{lines.join("\n").trim()}</div>;

  return (
    <ul className="small muted-alt" style={{ margin: 0, paddingLeft: 16 }}>
      {items.map((it, i) => (
        <li key={i} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {it.num ? `${it.num}. ` : ""}
            {it.title}
          </div>
          <ul className="small muted-alt" style={{ margin: 0, paddingLeft: 16 }}>
            {it.plain && (
              <li>
                <strong>Plain meaning:</strong> {it.plain}
              </li>
            )}
            {it.matters && (
              <li>
                <strong>Why it matters:</strong> {it.matters}
              </li>
            )}
            {it.roi && (
              <li>
                <strong>Value Erosion / ROI Impact:</strong> {it.roi}
              </li>
            )}
            {it.collapse && (
              <li>
                <strong>Collapse precedent:</strong> {it.collapse}
              </li>
            )}
            {it.fix && (
              <li>
                <strong>Fix precedent:</strong> {it.fix}
              </li>
            )}
            {it.match && (
              <li>
                <strong>Clause match:</strong> {it.match}
              </li>
            )}
          </ul>
        </li>
      ))}
    </ul>
  );
};

function parseClauseAtlas(lines: string[]): any[] {
  const items: any[] = [];
  let current: any | null = null;

  const parentRe = /^\s*(?:-\s*)?(?<num>\d+)\.\s+(?<title>.+)\s*$/;
  const childRe =
    /^\s*-\s*(?<label>Plain meaning|Why it matters|Value Erosion\s*\/\s*ROI Impact|Collapse precedent|Fix precedent|Clause match)\s*:\s*(?<val>.*)\s*$/i;

  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    if (!line.trim()) continue;

    const pm = line.match(parentRe);
    if (pm?.groups) {
      if (current) items.push(current);
      current = { num: pm.groups.num, title: pm.groups.title.trim() };
      continue;
    }

    const cm = line.match(childRe);
    if (cm?.groups && current) {
      const label = cm.groups.label.toLowerCase();
      const val = cm.groups.val.trim();
      if (label.startsWith("plain")) current.plain = (current.plain ? current.plain + " " : "") + val;
      else if (label.startsWith("why it matters")) current.matters = (current.matters ? current.matters + " " : "") + val;
      else if (label.startsWith("value erosion")) current.roi = (current.roi ? current.roi + " " : "") + val;
      else if (label.startsWith("collapse")) current.collapse = (current.collapse ? current.collapse + " " : "") + val;
      else if (label.startsWith("fix")) current.fix = (current.fix ? current.fix + " " : "") + val;
      else if (label.startsWith("clause match")) current.match = (current.match ? current.match + " " : "") + val;
      continue;
    }
  }
  if (current) items.push(current);
  return items;
}

const RenderPrecedents: React.FC<{ lines: string[] }> = ({ lines }) => {
  const items = parsePrecedents(lines);
  if (!items.length) return <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>{lines.join("\n").trim()}</div>;

  return (
    <ul className="small muted-alt" style={{ margin: 0, paddingLeft: 16 }}>
      {items.map((p, i) => (
        <li key={i} style={{ marginBottom: 12 }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{p.name}</div>
          <ul className="small muted-alt" style={{ margin: 0, paddingLeft: 16 }}>
            {p.jurisdiction && (
              <li>
                <strong>Jurisdiction:</strong> {p.jurisdiction}
              </li>
            )}
            {p.years && (
              <li>
                <strong>Years:</strong> {p.years}
              </li>
            )}
            {(p.sources || (p.sourcesList && p.sourcesList.length > 0)) && (
              <li>
                <strong>Sources:</strong>
                {p.sources && <span> {p.sources}</span>}
                {p.sourcesList && p.sourcesList.length > 0 && (
                  <ul className="small muted-alt" style={{ marginTop: 4, paddingLeft: 16 }}>
                    {p.sourcesList.map((s: any, idx: any) => (
                      <li key={`src-${i}-${idx}`}>{s}</li>
                    ))}
                  </ul>
                )}
              </li>
            )}
          </ul>
        </li>
      ))}
    </ul>
  );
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

function parseRawSections(raw: string): Section[] {
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  const sections: Section[] = [];
  let current: Section | null = null;

  for (const line of lines) {
    const m = line.match(/^##\s+(.*)$/);
    if (m) {
      if (current) sections.push(current);
      current = { title: m[1].trim(), lines: [] };
      continue;
    }
    if (!current) continue;
    current.lines.push(line);
  }
  if (current) sections.push(current);

  const byTitle = new Map(sections.map((s) => [s.title, s] as const));
  const ordered: Section[] = [];
  for (const t of PREFERRED_ORDER) {
    const s = byTitle.get(t);
    if (s) ordered.push(s);
  }
  for (const s of sections) if (!ordered.includes(s)) ordered.push(s);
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

/* ====== Your existing specialized renderers (unchanged) ====== */
// ... Clause Atlas / Precedents / Domino Timeline / Recommendations / RenderFlatSectionBody
// (keep all the helpers you already have above)

const RenderFlatSectionBody: React.FC<{ lines: string[] }> = ({ lines }) => {
  const bullets: string[] = [];
  const paras: string[] = [];
  let buf: string[] = [];
  const flush = () => {
    const p = buf.join(" ").trim();
    if (p) paras.push(p);
    buf = [];
  };
  for (const raw of lines) {
    const line = raw.replace(/\t/g, "  ");
    if (/^\s*-\s+/.test(line)) {
      flush();
      bullets.push(line);
    } else if (line.trim() === "") {
      flush();
    } else {
      buf.push(line.trim());
    }
  }
  flush();
  const splitBullet = (line: string) => {
    const cleaned = line.replace(/^\s*-\s*/, "");
    const idx = cleaned.indexOf(":");
    if (idx !== -1) return { left: cleaned.slice(0, idx).trim(), right: cleaned.slice(idx + 1).trim() };
    return { text: cleaned.trim() };
  };
  return (
    <>
      {paras.map((p, i) => (
        <p key={`p-${i}`} className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>
          {p}
        </p>
      ))}
      {bullets.length > 0 && (
        <ul className="small muted-alt">
          {bullets.map((b, i) => {
            const { left, right, text } = splitBullet(b);
            return (
              <li key={`li-${i}`} style={{ marginBottom: 8 }}>
                {left ? (
                  <>
                    <strong>{left}:</strong> {right}
                  </>
                ) : (
                  <>{text}</>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

const SectionBody: React.FC<{ title: string; lines: string[] }> = ({ title, lines }) => {
  switch (title as OrderedTitle) {
    case "Clause Atlas":
      return <RenderClauseAtlas lines={lines} />;
    case "Precedents (Expanded)":
      return <RenderPrecedents lines={lines} />;
    case "Domino Timeline (0–12 months)":
      return <RenderDominoTimeline lines={lines} />;
    case "Recommendations":
      return <RenderRecommendations lines={lines} />;
    default:
      return <RenderFlatSectionBody lines={lines} />;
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
        // console.log("Text", text);
        setStreamText(text);
        setUpdatedAt(data?.updatedAt || data?.result?.generated_at || data?.result?.updated_at || fmtNow());
        setStatus("closed");
      } else {
        // Treat as plain text body
        const text = await r.text();
        // console.log("Text", text);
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

  const sidebarLinks: Array<{ id: string; label: string }> = [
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
