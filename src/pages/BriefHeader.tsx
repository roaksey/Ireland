import React from "react";

type KV = { key: string; value: string };

/** Ensure the very first line is exactly "NICE Boardroom Brief". */
function enforceBriefHeaderFromLines(lines: string[]): string[] {
  const out = [...lines];
  const first = (out[0] || "").trim();
  if (first !== "NICE Boardroom Brief") {
    // If it's a near-miss like "ICE Boardroom Brief", fix it; otherwise insert it.
    if (/^ICE Boardroom Brief$/i.test(first) || /Boardroom Brief$/i.test(first)) {
      out[0] = "NICE Boardroom Brief";
    } else {
      out.unshift("NICE Boardroom Brief");
    }
  }
  return out;
}

function parseHeaderLines(lines: string[]): KV[] {
  // Accept lines like: "Contract: …", "Parties: …"
  return lines
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = l.match(/^([^:]+):\s*(.*)$/);
      return m ? { key: m[1].trim(), value: m[2].trim() } : { key: "", value: l };
    })
    .filter((kv) => kv.key || kv.value);
}

const BriefHeader: React.FC<{ lines: string[] }> = ({ lines }) => {
  const safeLines = enforceBriefHeaderFromLines(lines);

  const nonEmpty = safeLines.map((l) => l.trim()).filter(Boolean);
  const title = nonEmpty[0];
  const kvs = parseHeaderLines(nonEmpty.slice(1));

  return (
    <div className="brief-header">
      <h2 style={{ margin: "0 0 8px", fontSize: "1.1rem" }}>{title}</h2>
      <div style={{ display: "grid", gap: 8 }}>
        {kvs.map((kv, i) =>
          kv.key ? (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 8 }}>
              <div className="muted-alt" style={{ fontWeight: 600 }}>{kv.key}</div>
              <div>{kv.value}</div>
            </div>
          ) : (
            <div key={i}>{kv.value}</div>
          )
        )}
      </div>
    </div>
  );
};

export default BriefHeader;
