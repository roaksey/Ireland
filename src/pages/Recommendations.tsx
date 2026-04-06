import * as React from "react";
import SectionBlock from "./SectionBlock";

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

const Recommendations: React.FC<{ lines: string[] }> = ({ lines }) => {
  const r = parseRecommendations(lines);
  const nothing = !r.immediate.length && !r.levers.length && !r.board.length;
  if (nothing) return <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>{lines.join("\n").trim()}</div>;

  return (
    <div className="small muted-alt">
      {r.immediate.length > 0 && <SectionBlock title="Immediate Actions" items={r.immediate} />}
      {r.levers.length > 0 && <SectionBlock title="Negotiation Levers" items={r.levers} />}
      {r.board.length > 0 && <SectionBlock title="Board Decision Points" items={r.board} />}
    </div>
  );
};

export default Recommendations; 