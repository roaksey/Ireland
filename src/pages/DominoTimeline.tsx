import React from "react";

// function parseDominoTimeline(lines: string[]): any[] {
//   const items: any[] = [];
//   let cur: any | null = null;
//   let readingActions = false;

//   // Parent bullet (column 0): "- Title: optional summary"
//   const parentRe = /^-\s+(?<head>[^:\n]+?)(?:\s*:\s*(?<tail>.*))?\s*$/;

//   // Children (exactly two spaces): "  - Actions:" or "  - Clause match: <text>"
//   const childHeaderRe = /^\s{2}-\s*(?<label>Actions|Clause match)\s*:\s*(?<val>.*)\s*$/i;

//   // Nested action bullets under "Actions:" (four or more spaces)
//   const nestedActionRe = /^\s{4,}-\s+(?<val>.+?)\s*$/;

//   for (const raw of lines) {
//     const line = raw.replace(/\t/g, "  ");
//     const trimmed = line.trim();

//     if (!trimmed) {
//       readingActions = false;
//       continue;
//     }

//     // While reading Actions, capture nested bullets first
//     if (readingActions && cur) {
//       const am = line.match(nestedActionRe);
//       if (am?.groups?.val) {
//         cur.actions.push(am.groups.val.trim());
//         continue;
//       }
//       // end Actions block on any non-nested-bullet
//       readingActions = false;
//     }

//     // Parent
//     const pm = line.match(parentRe);
//     if (pm?.groups) {
//       if (cur) items.push(cur);
//       cur = {
//         title: pm.groups.head.trim(),
//         summary: (pm.groups.tail || "").trim() || undefined,
//         actions: [],
//       };
//       readingActions = false;
//       continue;
//     }

//     // Children
//     const ch = line.match(childHeaderRe);
//     if (ch?.groups && cur) {
//       const label = ch.groups.label.toLowerCase();
//       const val = ch.groups.val?.trim();
//       if (label.startsWith("actions")) {
//         readingActions = true;
//         if (val) cur.actions.push(val); // capture inline first action if provided
//       } else if (label.startsWith("clause match")) {
//         cur.clauseMatch = val || "";
//       }
//       continue;
//     }
//   }

//   if (cur) items.push(cur);
//   return items;
// }

function parseDominoTimeline(lines: string[]): any[] {
  const items: any[] = [];
  let cur: any | null = null;
  let readingActions = false;

  // Parent bullet (column 0): "- Title: optional summary"
  const parentRe = /^-\s+(?<head>[^:\n]+?)(?:\s*:\s*(?<tail>.*))?\s*$/;

  // Children (exactly two spaces) with labels
  const childHeaderRe = /^\s{2}-\s*(?<label>Actions|Clause match)\s*:\s*(?<val>.*)\s*$/i;

  // Unlabeled two-space child (detail/description)
  const childUnlabeledRe = /^\s{2}-\s+(?<val>.+?)\s*$/;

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
        details: [] as string[],
      };
      readingActions = false;
      continue;
    }

    if (!cur) continue;

    // Labeled children (Actions / Clause match)
    const ch = line.match(childHeaderRe);
    if (ch?.groups) {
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

    // Unlabeled two-space child → treat as "detail"
    const un = line.match(childUnlabeledRe);
    if (un?.groups?.val) {
      const val = un.groups.val.trim();
      if (!cur.summary) {
        cur.summary = val; // promote the first detail to summary if missing
      } else {
        cur.details.push(val);
      }
      continue;
    }
  }

  if (cur) items.push(cur);
  return items;
}


const DominoTimeline: React.FC<{ lines: string[] }> = ({ lines }) => {
  const items = parseDominoTimeline(lines);
  // console.log("DominoTimeline", items);
  if (!items.length) return <div className="smaller muted-alt" style={{ whiteSpace: "pre-wrap" }}>{lines.join("\n").trim()}</div>;

  const summarySplit = (text: string) => {
  const textSplit = text.split(":");
  const firstPart = textSplit[0].trim();

  if (textSplit.length > 1) {
    const secondPart = textSplit[1].trim();
    const capitalized = secondPart.charAt(0).toUpperCase() + secondPart.slice(1);
    return (
      <>
        <strong>{firstPart}:</strong> {capitalized}
      </>
    );
  }

  return <strong>{firstPart}</strong>;
};

  return (
    <ul className="small muted-alt" style={{ margin: 0, paddingLeft: 16, listStyle: "none", }}>
      {items.map((d, i) => (
        <li key={i} style={{ marginBottom: 14, textDecoration: "none" }}>
          <div style={{ fontWeight: 700 }}>{d.title}</div>
          <div style={{ marginLeft: 20 }}>
            {d.summary && <div className="small muted-alt" style={{ marginTop: 2 }}>{summarySplit(d.summary)}</div>}
            {d.details && d.details.length > 0 && <div className="smaller muted-alt" style={{ marginTop: 2 }}>{d.details[0]}</div>}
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
          </div>
        </li>
      ))}
    </ul>
  );
};

export default DominoTimeline;