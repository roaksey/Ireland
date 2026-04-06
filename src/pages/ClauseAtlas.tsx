import React from "react";
import { capitalizeWords } from "../utils/func.inc";

/* ===========================
   Types
   =========================== */
export type AtlasItem = {
  num?: string;
  title: string;

  raw?: string;            // Raw Clause Excerpt
  plain?: string;          // Plain Meaning
  matters?: string;        // Why It Matters
  roi?: string;            // Value Erosion / ROI Impact
  collapse?: string;       // Collapse Precedent (main line)
  fix?: string;            // Fix Precedent (main line)
  match?: string;          // Clause match (pattern)
  suggested?: string;      // Suggested Mitigation

  // Optional contextual sub-fields for collapse/fix
  collapseMeta?: {
    connection?: string;
    source?: string;
  };
  fixMeta?: {
    connection?: string;
    source?: string;
  };
};

/* ===========================
   Helpers
   =========================== */
function normalize(s: string): string {
  return s
    .replace(/\t/g, "  ")
    // normalize smart quotes/dashes to keep regex simple
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "—")
    .replace(/\s+/g, " ")
    .trim();
}

/* ===========================
   Parser
   =========================== */

// Accept ROI label variants:
// - "Value Erosion / ROI Impact"
// - "ROI Impact"
// - "Value Erosion Lens"
// - "Value Erosion Lens (ROI Impact)"
const ROI_LABEL_ALT =
  "(?:Value\\s+Erosion\\s*\\/\\s*ROI\\s*Impact|ROI\\s*Impact|Value\\s+Erosion\\s+Lens(?:\\s*\\(ROI\\s*Impact\\))?)";

function parseClauseAtlas(lines: string[]): AtlasItem[] {
  const items: AtlasItem[] = [];
  let current: AtlasItem | null = null;

  // Route "Connection:" / "Source:" lines under the last major section we saw.
  let lastMajor: "collapse" | "fix" | undefined;

  // Parent can be "19.3 Title", "- 19.3 Title", "Title", etc.
  // Allow dotted numbers: 19, 19.3, 19.3.1, etc.
  const parentRe = new RegExp(
    String.raw`^\s*(?:-\s*)?(?:(?<num>\d+(?:\.\d+)*)(?:\.)?\s+)?(?<title>(?!Raw Clause Excerpt:|Plain meaning:|Why it matters:|${ROI_LABEL_ALT}:|Collapse precedent:|Fix precedent:|Clause match:|Suggested Mitigation:).+?)\s*$`,
    "i"
  );

  // Child labels; allow optional "Pattern:" after "Clause match:"
  const childRe = new RegExp(
    String.raw`^\s*-\s*(?<label>Raw Clause Excerpt|Plain meaning|Why it matters|${ROI_LABEL_ALT}|Collapse precedent|Fix precedent|Clause match|Suggested Mitigation)\s*:\s*(?:(?:Pattern\s*:\s*)?(?<val>.*))\s*$`,
    "i"
  );

  // Sub-bullets after collapse/fix
  const subChildRe = /^\s*-\s*(?<sublabel>Connection|Source)\s*:\s*(?<subval>.*)\s*$/i;

  // Continuation lines (indented, not beginning with another sub-bullet dash)
  const continuationRe = /^\s{2,}(?<cont>[^-].*)$/;

  // NEW: Bullet-style continuation (e.g., "  - ≈ $70,000 (14.0%...)")
  const bulletContinuationRe = /^\s{2,}-\s*(?<bcont>.+)\s*$/;

  // NEW: Ignore lone line-number / pager rows like "5 :" or "12:"
  const numberOnlyLineRe = /^\s*\d+\s*:?\s*$/;

  // Track last field key for continuations
  let lastFieldKey:
    | "raw"
    | "plain"
    | "matters"
    | "roi"
    | "collapse"
    | "fix"
    | "match"
    | "suggested"
    | "collapseMeta.connection"
    | "collapseMeta.source"
    | "fixMeta.connection"
    | "fixMeta.source"
    | undefined;

  const append = (obj: any, key: string, val: string) => {
    if (!val) return;
    if (obj[key]) obj[key] = `${obj[key]} ${val}`.trim();
    else obj[key] = val;
  };

  for (const rawLine of lines) {
    // Skip pure number-only noise lines like "5 :" (observed in your sample)
    if (numberOnlyLineRe.test(rawLine)) continue;

    const line = rawLine.replace(/\t/g, "  ");
    const trimmed = line.trim();
    if (!trimmed) continue;

    // 1) Sub-bullets for connection/source
    const subm = line.match(subChildRe);
    if (subm?.groups && current) {
      const sublabel = subm.groups.sublabel.toLowerCase();
      const subval = normalize(subm.groups.subval || "");
      if (lastMajor === "collapse") {
        current.collapseMeta ||= {};
        if (sublabel.startsWith("connection")) {
          append(current.collapseMeta, "connection", subval);
          lastFieldKey = "collapseMeta.connection";
        } else if (sublabel.startsWith("source")) {
          append(current.collapseMeta, "source", subval);
          lastFieldKey = "collapseMeta.source";
        }
      } else if (lastMajor === "fix") {
        current.fixMeta ||= {};
        if (sublabel.startsWith("connection")) {
          append(current.fixMeta, "connection", subval);
          lastFieldKey = "fixMeta.connection";
        } else if (sublabel.startsWith("source")) {
          append(current.fixMeta, "source", subval);
          lastFieldKey = "fixMeta.source";
        }
      }
      continue;
    }

    // 2) Child lines
    const cm = line.match(childRe);
    if (cm?.groups && current) {
      const labelOriginal = cm.groups.label;
      const label = labelOriginal.toLowerCase();
      const val = normalize(cm.groups.val || "");

      // helper boolean for ROI variants
      const isROI =
        /^roi impact$/i.test(labelOriginal) ||
        /^value erosion\s*\/\s*roi impact$/i.test(labelOriginal) ||
        /^value erosion lens(?:\s*\(roi impact\))?$/i.test(labelOriginal);

      if (label.startsWith("raw clause excerpt")) {
        append(current, "raw", val);
        lastMajor = undefined;
        lastFieldKey = "raw";
      } else if (label.startsWith("plain")) {
        append(current, "plain", val);
        lastMajor = undefined;
        lastFieldKey = "plain";
      } else if (label.startsWith("why it matters")) {
        append(current, "matters", val);
        lastMajor = undefined;
        lastFieldKey = "matters";
      } else if (isROI) {
        // Accept inline value if present, OR allow the next indented bullet(s) to populate it
        append(current, "roi", val);
        lastMajor = undefined;
        lastFieldKey = "roi";
      } else if (label.startsWith("collapse")) {
        append(current, "collapse", val);
        lastMajor = "collapse";
        lastFieldKey = "collapse";
      } else if (label.startsWith("fix")) {
        append(current, "fix", val);
        lastMajor = "fix";
        lastFieldKey = "fix";
      } else if (label.startsWith("clause match")) {
        append(current, "match", val);
        lastMajor = undefined;
        lastFieldKey = "match";
      } else if (label.startsWith("suggested")) {
        append(current, "suggested", val);
        lastMajor = undefined;
        lastFieldKey = "suggested";
      }
      continue;
    }

    // 3) Parent (new item)
    const pm = line.match(parentRe);
    if (pm?.groups && !childRe.test(line) && !subChildRe.test(line)) {
      const nextTitle = normalize(pm.groups.title || "");
      if (current) items.push(current);
      current = {
        title: nextTitle.replace(/^\-\s*/, ""),
        ...(pm.groups.num ? { num: pm.groups.num } : {}),
      };
      lastMajor = undefined;
      lastFieldKey = undefined;
      continue;
    }

    // 4a) Continuations that are indented non-bullets
    const contm = line.match(continuationRe);
    if (contm?.groups && current && lastFieldKey) {
      const cont = normalize(contm.groups.cont || "");
      if (lastFieldKey === "raw") append(current, "raw", cont);
      else if (lastFieldKey === "plain") append(current, "plain", cont);
      else if (lastFieldKey === "matters") append(current, "matters", cont);
      else if (lastFieldKey === "roi") append(current, "roi", cont);
      else if (lastFieldKey === "collapse") append(current, "collapse", cont);
      else if (lastFieldKey === "fix") append(current, "fix", cont);
      else if (lastFieldKey === "match") append(current, "match", cont);
      else if (lastFieldKey === "suggested") append(current, "suggested", cont);
      else if (lastFieldKey === "collapseMeta.connection") {
        current.collapseMeta ||= {};
        append(current.collapseMeta, "connection", cont);
      } else if (lastFieldKey === "collapseMeta.source") {
        current.collapseMeta ||= {};
        append(current.collapseMeta, "source", cont);
      } else if (lastFieldKey === "fixMeta.connection") {
        current.fixMeta ||= {};
        append(current.fixMeta, "connection", cont);
      } else if (lastFieldKey === "fixMeta.source") {
        current.fixMeta ||= {};
        append(current.fixMeta, "source", cont);
      }
      continue;
    }

    // 4b) NEW: Continuations that are indented bullets (e.g. for ROI list bullets)
    const bcontm = line.match(bulletContinuationRe);
    if (bcontm?.groups && current && lastFieldKey) {
      const bcont = normalize(bcontm.groups.bcont || "");
      if (lastFieldKey === "raw") append(current, "raw", bcont);
      else if (lastFieldKey === "plain") append(current, "plain", bcont);
      else if (lastFieldKey === "matters") append(current, "matters", bcont);
      else if (lastFieldKey === "roi") append(current, "roi", bcont); // ← key path for your sample
      else if (lastFieldKey === "collapse") append(current, "collapse", bcont);
      else if (lastFieldKey === "fix") append(current, "fix", bcont);
      else if (lastFieldKey === "match") append(current, "match", bcont);
      else if (lastFieldKey === "suggested") append(current, "suggested", bcont);
      else if (lastFieldKey === "collapseMeta.connection") {
        current.collapseMeta ||= {};
        append(current.collapseMeta, "connection", bcont);
      } else if (lastFieldKey === "collapseMeta.source") {
        current.collapseMeta ||= {};
        append(current.collapseMeta, "source", bcont);
      } else if (lastFieldKey === "fixMeta.connection") {
        current.fixMeta ||= {};
        append(current.fixMeta, "connection", bcont);
      } else if (lastFieldKey === "fixMeta.source") {
        current.fixMeta ||= {};
        append(current.fixMeta, "source", bcont);
      }
      continue;
    }
  }

  if (current) items.push(current);
  return items;
}

/* ===========================
   Renderer
   =========================== */
const ClauseAtlas: React.FC<{ lines: string[] }> = ({ lines }) => {
  const items = parseClauseAtlas(lines);
  if (!items.length) {
    return (
      <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>
        {lines.join("\n").trim()}
      </div>
    );
  }

  return (
    <div className="small muted-alt" style={{ margin: 0 }}>
      {items.map((it, i) => (
        <section key={i} style={{ marginBottom: 16, marginLeft: 10 }}>
          <h3 style={{ fontWeight: 700, fontSize: "1rem", margin: "12px 0 6px" }}>
            {it.num ? `${it.num}. ` : ""}
            {capitalizeWords(it.title)}
          </h3>
          <ul style={{ listStyle: "none", padding: 0, marginLeft: 25 }}>
            {it.raw && (
              <li style={{ marginBottom: 2 }}>
                <strong>Raw Clause Excerpt</strong>: {it.raw}
              </li>
            )}
            {it.plain && (
              <li style={{ marginBottom: 2 }}>
                <strong>Plain Meaning</strong>: {it.plain}
              </li>
            )}
            {it.matters && (
              <li style={{ marginBottom: 2 }}>
                <strong>Why It Matters</strong>: {it.matters}
              </li>
            )}
            {it.roi && (
              <li style={{ marginBottom: 2 }}>
                <strong>ROI Impact</strong>: {it.roi}
              </li>
            )}

            {it.collapse && (
              <li style={{ marginBottom: 2 }}>
                <strong>Collapse Precedent</strong>: {it.collapse}
                {(it.collapseMeta?.connection || it.collapseMeta?.source) && (
                  <ul style={{ listStyle: "none", paddingLeft: 12, margin: "4px 15px 10px" }}>
                    {it.collapseMeta?.connection && (
                      <li>
                        <strong>Connection</strong>: {it.collapseMeta.connection}
                      </li>
                    )}
                    {it.collapseMeta?.source && (
                      <li>
                        <strong>Source</strong>: {it.collapseMeta.source}
                      </li>
                    )}
                  </ul>
                )}
              </li>
            )}

            {it.fix && (
              <li style={{ marginBottom: 2 }}>
                <strong>Fix Precedent</strong>: {it.fix}
                {(it.fixMeta?.connection || it.fixMeta?.source) && (
                  <ul style={{ listStyle: "none", paddingLeft: 12, margin: "4px 15px 10px" }}>
                    {it.fixMeta?.connection && (
                      <li>
                        <strong>Connection</strong>: {it.fixMeta.connection}
                      </li>
                    )}
                    {it.fixMeta?.source && (
                      <li>
                        <strong>Source</strong>: {it.fixMeta.source}
                      </li>
                    )}
                  </ul>
                )}
              </li>
            )}

            {it.match && (
              <li style={{ marginBottom: 2 }}>
                <strong>Clause Match</strong>: {it.match}
              </li>
            )}

            {it.suggested && (
              <li style={{ marginBottom: 2 }}>
                <strong>Suggested Mitigation</strong>: {it.suggested}
              </li>
            )}
          </ul>
        </section>
      ))}
    </div>
  );
};

export default ClauseAtlas;
