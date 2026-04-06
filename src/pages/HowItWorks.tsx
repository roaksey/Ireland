import { useSEO } from "../utils/seo";
export default function HowItWorks(){
  useSEO({
    title: "Socially Active Intelligence powered by Capital Retrieval Systems",
    description:
      "This infrastructure establishes institutional legitimacy when Fortune 500, sovereign funds, and insurance carriers run vendor due diligence on six-figure contracts.",
    siteName: "SAI-CRS",
  });
  return (
    <main className="container section padding-10">
  <header className="hero">
    <span className="badge">Capital Recovery & Risk Intelligence</span>
    <h1>Turn contracts into living financial assets</h1>
    <p className="muted small">
      SAI–CRI detects toxic clauses, quantifies financial impact, and continuously re-checks when rules or markets shift.
    </p>
  </header>

  {/* Core pillars */}
  <section>
    <div className="grid grid-3">
      <div className="card padding-10">
        <div className="title text-h3">Protect downside</div>
        <p className="muted-alt small">
          Identify systemic risks and toxic clauses across EPCs, concessions, MSAs, and procurement agreements.
          Quantify failure rate % and potential ROI erosion before value collapses.
        </p>
      </div>
      <div className="card padding-10">
        <div className="title text-h3">Recover upside</div>
        <p className="muted-alt small">
          Always-on monitoring re-analyzes contracts when regulations or market indices change—
          surfacing hidden credits, rebates, and recovery opportunities.
        </p>
      </div>
      <div className="card padding-10">
        <div className="title text-h3">Guide fixes</div>
        <p className="muted-alt small">
          Generate board-ready briefs that show what to renegotiate, restructure, or re-scope—
          with quantified $/% ranges and plain business language options.
        </p>
      </div>
    </div>
  </section>

  {/* Workflow */}
  <section style={{marginTop: 40}}>
    <h2 className="white-text">How it works — step by step</h2>
    <div className="grid grid-3">
      <div className="card padding-10">
        <div className="title">1. Ingest</div>
        <p className="muted-alt small">
          Upload PDFs from S3 or directly through the dashboard. Contracts are chunked and indexed in Amazon OpenSearch.
        </p>
      </div>
      <div className="card padding-10">
        <div className="title">2. Detect</div>
        <p className="muted-alt small">
          AI with RAG classifies clauses, flags risks, and matches to precedent protections.
        </p>
      </div>
      <div className="card padding-10">
        <div className="title">3. Decide</div>
        <p className="muted-alt small">
          Exposure reports quantify downside, failure probability, and ROI ranges in 2–3 clear sentences.
        </p>
      </div>
      <div className="card padding-10">
        <div className="title">4. Monitor</div>
        <p className="muted-alt small">
          Continuous re-checks when laws, rules, or markets shift—so you’re always ahead of risk and recovery opportunities.
        </p>
      </div>
    </div>
  </section>

  {/* Supported docs */}
  <section style={{marginTop: 40}}>
    <h2 className="section-h2">Documents we cover</h2>
    <div className="grid grid-4">
      <div className="card padding-10"><div className="title">EPC / Turnkey</div><p className="muted-alt small">Performance guarantees, LDs, warranties.</p></div>
      <div className="card padding-10"><div className="title">Concessions</div><p className="muted-alt small">Telecom, energy, transport, and utilities concessions.</p></div>
      <div className="card padding-10"><div className="title">MSAs &amp; SOWs</div><p className="muted-alt small">Services, acceptance, and change controls.</p></div>
      <div className="card padding-10"><div className="title">Procurement</div><p className="muted-alt small">SLAs, credits, penalties, termination rights.</p></div>
    </div>
  </section>
</main>

  )
}