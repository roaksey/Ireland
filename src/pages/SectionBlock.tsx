const SectionBlock: React.FC<{ title: string; items: string[] }> = ({ title, items }) => (
    <>
      <div style={{ fontWeight: 700, marginTop: 8, marginLeft: 20 }}>{title}</div>
      <ul className="small muted-alt" style={{ marginTop: 4, paddingLeft: 16, marginLeft: 40 }}>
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

const splitLeftRight = (s: string): { left?: string; right: string } => {
  const idx = s.indexOf(":");
  if (idx === -1) return { right: s };
  return { left: s.slice(0, idx).trim(), right: s.slice(idx + 1).trim() };
};

export default SectionBlock;