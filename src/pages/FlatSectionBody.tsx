import React from "react";

const FlatSectionBody: React.FC<{ lines: string[] }> = ({ lines }) => {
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
    if ((cleaned.slice(0, idx).trim()).length > 75) return { text: cleaned.trim() };
    if (idx !== -1) return { left: cleaned.slice(0, idx).trim(), right: cleaned.slice(idx + 1).trim() };
    return { text: cleaned.trim() };
  };
  return (
    <>
      {paras.map((p, i) => (
        <p key={`p-${i}`} className="small muted-alt padding-10" style={{ whiteSpace: "pre-wrap" }}>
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
                  <p>{text}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};

export default FlatSectionBody;