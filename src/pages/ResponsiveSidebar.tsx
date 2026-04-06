import { useState } from "react";
import { Link } from "react-router-dom";

export default function ResponsiveSidebar({
    status,
    // sidebarLinks,
    externalId,
    errMsg,
    busy,
    start
}: {
    status: string;
    // sidebarLinks: Array<{ id: string; label: string }>;
    externalId: string | undefined;
    errMsg?: string | null;
    busy?: boolean | null;
    start?: () => void;
}) {
    const [open, setOpen] = useState(false);

    const toggleSidebar = () => {
        if (open) window.scrollTo({ top: 0, behavior: "smooth" });
        const y = window.scrollY || window.pageYOffset;
        if (y < 600 || !open) setOpen((prev) => !prev);
        if (!open) window.scrollTo({ top: 0, behavior: "smooth" });
    };

    return (
        <>
            <div className="sidebar-toggle" onClick={toggleSidebar}>☰ Navigation</div>
            <aside className={`sidebar ${open ? "" : "none"}`}>
                <div className="brand" style={{ marginBottom: 10 }}>
                    <span className="dot" />
                    <span>SAI-CRS</span>
                </div>
                <div className="side-card" style={{ marginBottom: 12 }}>
                    <div className="small">Contract</div>
                    <div style={{ fontWeight: 800, marginTop: 4, lineHeight: 1.3 }}>Latest Analysis</div>
                    <div className="small" style={{ marginTop: 8 }}>Status: {status}</div>
                </div>
                {/* <nav className="nav">
                    {sidebarLinks.map((l) => (
                        <a key={l.id} href={`#${l.id}`}>{l.label}</a>
                    ))}
                </nav> */}
                <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
                    <Link to="/dashboard" className="btn ghost">Back to dashboard</Link>
                    {busy ? <button className="btn btn-primary" onClick={start} disabled={busy}>
                        {busy ? "Streaming…" : "Re-run"}
                    </button> : <a className="btn small primary" href={`../live/${externalId}`} title={"Re-run analysis"}>Re-analyze</a>}
                </div>
                {errMsg && <div className="small text-red-600" style={{ marginTop: 8 }}>⚠ {errMsg}</div>}
            </aside>
        </>
    );
}
