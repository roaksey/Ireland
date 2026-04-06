import { useSEO } from "../utils/seo";
export default function Features() {
  useSEO({
    title: "Features",
    description:
      "Discover SAI-CRS features: AI contract scanning, clause risk scoring, sacred rights detection, maturity parsing, facility value extraction, BSBY fallback context, and analytics dashboards.",
    siteName: "SAI-CRS",
  });
  return (
    <main className="container section padding-10">
      <header className="hero">
        <span className="badge">Features</span>
        <h1>Everything you need for contract risk & recovery</h1>
        <p className="muted small">
          CRI (SAI–CRI) continuously protects downside, recovers upside, and delivers insights.
        </p>
      </header>

      <section className="grid grid-3">
        <div className="card padding-10">
          <div className="title">Clause Intelligence</div>
          <p className="muted-alt small">
            Detect toxic and protective clauses across EPCs, concessions, MSAs, SOWs, and procurement agreements — mapped to legal precedents.
          </p>
        </div>

        <div className="card padding-10">
          <div className="title">Quantified Financial Impact</div>
          <p className="muted-alt small">
            See exposure in plain business language with failure rate %, ROI erosion ranges, and upside recovery estimates.
          </p>
        </div>

        <div className="card padding-10">
          <div className="title">Board-Ready Briefs</div>
          <p className="muted-alt small">
            Outputs explain what went wrong, what worked, and options to renegotiate, restructure, or re-scope — in 2–3 concise sentences.
          </p>
        </div>

        <div className="card padding-10">
          <div className="title">Always-On Monitoring</div>
          <p className="muted-alt small">
            Continuous re-checks when tax rules, regulations, or market indices shift — delivering fresh insights without re-uploading.
          </p>
        </div>

        <div className="card padding-10">
          <div className="title">LLM + RAG Engine</div>
          <p className="muted-alt small">
            Powered by AI with Retrieval-Augmented Generation; contracts are indexed in Amazon OpenSearch and synthesized by FastAPI pipelines.
          </p>
        </div>

        <div className="card padding-10">
          <div className="title">Schema-Validated JSON</div>
          <p className="muted-alt small">
            Outputs conform to strict JSON schemas with audit timestamps, source summaries, and safe integration into downstream systems.
          </p>
        </div>
      </section>
    </main>
  )
}
