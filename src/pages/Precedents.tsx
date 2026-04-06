import React from "react";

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

const Precedents: React.FC<{ lines: string[] }> = ({ lines }) => {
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

export default Precedents;
