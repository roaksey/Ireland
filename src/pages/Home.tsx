import { useSEO } from "../utils/seo";
export default function Home() {
  useSEO({
    title: "Socially Active Intelligence powered by Capital Retrieval Systems",
    description: "This infrastructure establishes institutional legitimacy when Fortune 500, sovereign funds, and insurance carriers run vendor due diligence on six-figure contracts.",
    siteName: "SAI-CRS",
  });

  return (
    <div className="container whitebg padding-10">
      <header className="container hero">
        <span className="badge">Capital Recovery & Risk Intelligence</span>
        <h1>Turn contracts into living financial assets — protect downside and recover upside.</h1>
        <p className="muted">
          SAI–CRI continuously detects toxic clauses and systemic risks, re-checks when rules change,
          and surfaces board-ready fixes that protect value and find hidden money.
        </p>
        <div style={{marginTop:12, display:'flex', gap:10, flexWrap:'wrap'}}>
          <a className="btn primary" href="/dashboard">Start Analysis</a>
          <a className="btn" href="/how-it-works">See how it works</a>
        </div>
      </header>

      <main className="container">

        {/* What it does */}
        <section className="section">
          <h2 className="white-text">What SAI–CRI actually does</h2>
          <div className="grid grid-3">
            <div className="card padding-10">
              <div className="title">Clause Intelligence</div>
              <p className="small muted-alt">
                Scans EPC, concessions, MSAs, SOWs and more to classify terms, flag toxic clauses, and map to protective precedents.
              </p>
            </div>
            <div className="card padding-10">
              <div className="title">Financial Impact</div>
              <p className="small muted-alt">
                Quantifies exposure, failure rates, value erosion ranges (%/$), and ROI of remediation options in plain business language.
              </p>
            </div>
            <div className="card padding-10">
              <div className="title">Continuous Monitoring</div>
              <p className="small muted-alt">
                Always-on re-checks when regulations, market indices, or internal playbooks change—then notifies owners with board-ready briefs.
              </p>
            </div>
          </div>
        </section>

        {/* At a glance (kept from your original) */}
        <section className="section">
          <h2 className="white-text">How SAI–CRI works — at a glance</h2>
          <div className="grid grid-3">
            <div className="card padding-10">
              <div className="title">Detection</div>
              <p className="small muted-alt">Identify toxic &amp; protective clauses, mapped to precedents.</p>
            </div>
            <div className="card padding-10">
              <div className="title">Decision</div>
              <p className="small muted-alt">Briefs with exposure, ROI, and options.</p>
            </div>
            <div className="card padding-10">
              <div className="title">Monitoring</div>
              <p className="small muted-alt">Always-on re-checks when rules or markets shift.</p>
            </div>
          </div>
        </section>

        <br/>
        <br/>
        {/* CTA */}
        <section className="section">
          <div className="card padding-10" style={{display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, flexWrap:'wrap'}}>
            <div>
              <div className="title">Ready to see your own contracts?</div>
              <p className="small muted-alt">Upload a PDF and get a quantified risk &amp; ROI brief in minutes.</p>
            </div>
            <div style={{display:'flex', gap:10}}>
              <a className="btn primary" href="/dashboard">Start free scan</a>
              <a className="btn ghost-alt" href="/contact">Talk to us</a>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}

