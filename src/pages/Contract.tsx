import { useParams, Link } from "react-router-dom"
import { contractAnalysisData } from "../assets/dummy"
import { pctToNum, rangeToNums } from "../utils/num"
import GaugeDoughnut from "../components/charts/GaugeDoughnut"
import BarRange from "../components/charts/BarRange"
import BarHorizontal from "../components/charts/BarHorizontal"
import RadarVulnerabilities from "../components/charts/RadarVulnerabilities"
import LineTrend from "../components/charts/LineTrend"

export default function ContractPage() {
  const { id = "unknown" } = useParams()
  const data = contractAnalysisData

  // Derived
  const toxicityPct = Math.round((data.CoreRiskSignals.ToxicityScore ?? 0) * 100)
  // console.log("data.CoreRiskSignals", data.CoreRiskSignals);
  const [roiLow, roiHigh] = rangeToNums(data.CoreRiskSignals.ROIHaircutRange)
  const pie = data.GraphOutputs.PieChart
  const clauseLabels = Object.keys(pie).map(label => label.replace(/([a-z])([A-Z])/g, "$1 $2"));
  const clauseValues = Object.values(pie).map(pctToNum)
  const lineLabels = ["2023", "2024", "2025"]
  const lineValues = [30, 45, 60]
  // const [activeCat, setActiveCat] = useState<"mix" | "trend" | "vuln">("mix")

  return (
    <div className="app">
      {/* LEFT SIDEBAR */}
      <aside className="sidebar">
        <div className="brand" style={{ marginBottom: 10 }}>
          <span className="dot" />
          <span>SAI-CRS</span>
        </div>

        <div className="side-card" style={{ marginBottom: 12 }}>
          <div className="small">Contract</div>
          <div style={{ fontWeight: 800, marginTop: 4, lineHeight: 1.3 }}>
            LPA — Growth Fund I
          </div>
          <div className="small" style={{ marginTop: 8 }}>ID: {id}</div>
          {/* <hr /> */}
          <div className="small">
            Verdict: <strong>{data.CoreRiskSignals.Verdict}</strong>
          </div>
          <div className="small">
            Risk: <strong>{data.CoreRiskSignals.RiskLevel}</strong>
          </div>
        </div>

        {/* Section nav */}
        <nav className="nav">
          <a href="#overview">📡 Overview</a>
          <a href="#riskmix">📊 Risk Mix & Trend</a>
          <a href="#fundamentals">🧩 Fundamentals</a>
          <a href="#atlas">🗺️ Clause Atlas</a>
          <a href="#decisions">✅ Decisions</a>
        </nav>

        {/* Actions */}
        <div style={{ marginTop: 16, display: "grid", gap: 8 }}>
          <Link to="/dashboard" className="btn ghost-alt">← Back to dashboard</Link>
          {/* <button className="btn">Export PDF</button> */}
        </div>
      </aside>

      {/* RIGHT CONTENT */}
      <div className="content">
        <div className="whitebg full-bleed">
          <main className="container section">
            {/* Header */}
            <div className="toolbar" style={{ justifyContent: "space-between", display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {/* <Link className="btn-white ghost small" to="/dashboard">← Back</Link> */}
                <h2 style={{ margin: 0 }}>Contract Analysis</h2>
              </div>
              <div className="muted small">ID: {id}</div>
            </div>

            {/* 1) OVERVIEW */}
            <section id="overview" className="grid grid-2" style={{ marginTop: 12 }}>
              <div className="card">
                <div className="title">📡 Core risk signals</div>
                <ul className="small muted">
                  <li><strong>Risk Level:</strong> {data.CoreRiskSignals.RiskLevel}</li>
                  <li><strong>Comparable Failure Rate:</strong> {data.CoreRiskSignals.ComparableFailureRate}</li>
                  <li><strong>ROI haircut:</strong> {data.CoreRiskSignals.ROIHaircutRange}</li>
                  <li><strong>Verdict:</strong> {data.CoreRiskSignals.Verdict}</li>
                </ul>
              </div>
              <GaugeDoughnut valuePct={toxicityPct} label="☣️ Toxicity score" />
              <BarRange low={roiLow} high={roiHigh} title="💸 ROI haircut range" />
            {/* </section> */}

            {/* 2) RISK MIX & VULNERABILITIES */}
            {/* <section id="riskmix" className="grid grid-2" style={{ marginTop: 16 }}> */}
              <BarHorizontal labels={clauseLabels} values={clauseValues} title="📊 Clause share (risk mix)" />
              <LineTrend labels={lineLabels} values={lineValues} subtitle={data.GraphOutputs.LineChart} />
              <RadarVulnerabilities items={data.Vulnerabilities} />
            </section>

            {/* 3) FUNDAMENTALS */}
            <section id="fundamentals" className="grid grid-2" style={{ marginTop: 16 }}>
              <div className="card">
                <div className="title">⏱️ Timeline metrics</div>
                <ul className="small muted">
                  <li>Months to first crisis: {data.TimelineMetrics.MonthsToFirstCrisis}</li>
                  <li>Years to strategic constraint: {data.TimelineMetrics.YearsToStrategicConstraint}</li>
                  <li>Warranty/coverage: {data.TimelineMetrics.WarrantyCoveragePeriod}</li>
                  <li>Time clause concerns: {data.TimelineMetrics.TimeClauseConcerns}</li>
                </ul>
              </div>
              <div className="card">
                <div className="title">🧾 Tax & portfolio</div>
                <ul className="small muted">
                  <li>Risk of change: {data.TaxExposure.RiskOfChange}</li>
                  <li>Exposure type: {data.TaxExposure.ExposureType.join(", ")}</li>
                  <li>Precedent: {data.TaxExposure.Precedent}</li>
                  <li>High/Critical risk %: {data.PortfolioContext.HighCriticalRiskPercentage}</li>
                  <li>Frequent toxic clauses: {data.PortfolioContext.FrequentToxicClauses.join(", ")}</li>
                  <li>Sector exposure: {data.PortfolioContext.SectorExposure}</li>
                </ul>
              </div>
              <div className="card">
                <div className="title">🛑 Concerns & redundancies</div>
                <ul className="small muted">
                  <li>Conflicts: {data.ConcernsRedundancies.Conflicts}</li>
                  <li>Redundancies: {data.ConcernsRedundancies.Redundancies}</li>
                  <li>Capital strain: {data.ConcernsRedundancies.CapitalStrain}</li>
                  <li>Liquidity triggers: {data.ConcernsRedundancies.LiquidityTriggers}</li>
                </ul>
              </div>
            </section>

            {/* 4) CLAUSE ATLAS */}
            <section id="atlas" className="section" style={{ marginTop: 8 }}>
              <h3 className="text-h3" style={{ marginBottom: 10 }}>🗺️ Clause Atlas</h3>
              <div className="grid grid-2">
                {data.ClauseAtlas.map((c) => (
                  <div className="card" key={c.ClauseName}>
                    <div className="title">📄 {c.ClauseName}</div>
                    <p className="small"><strong>Plain meaning:</strong> <span className="muted">{c.PlainMeaning}</span></p>
                    <p className="small"><strong>Why it matters:</strong> <span className="muted">{c.WhyItMatters}</span></p>
                    <p className="small"><strong>ROI impact:</strong> <span className="muted">{c.ROIImpact}</span></p>
                    <p className="small"><strong>Collapse precedent:</strong> <span className="muted">{c.CollapsePrecedent}</span></p>
                    <p className="small"><strong>Fix precedent:</strong> <span className="muted">{c.FixPrecedent}</span></p>
                  </div>
                ))}
              </div>
            </section>

            {/* 5) DECISIONS */}
            <section id="decisions" className="section" style={{ marginTop: 8 }}>
              <h3 className="text-h3" style={{ marginBottom: 10 }}>✅ Recommendations</h3>
              <div className="grid grid-2">
                <div className="card">
                  <div className="title">🚀 Immediate actions</div>
                  <ul className="small muted">
                    {data.Recommendations.ImmediateActions.map(x => <li key={x}>{x}</li>)}
                  </ul>
                </div>
                <div className="card">
                  <div className="title">🤝 Negotiation levers</div>
                  <ul className="small muted">
                    {data.Recommendations.NegotiationLevers.map(x => <li key={x}>{x}</li>)}
                  </ul>
                </div>
                <div className="card">
                  <div className="title">🧑‍💼 Board decision points</div>
                  <ul className="small muted">
                    {data.Recommendations.BoardDecisionPoints.map(x => <li key={x}>{x}</li>)}
                  </ul>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  )
}
