import "../../lib/chart"
import { Doughnut } from "react-chartjs-2"
import { brandPalette } from "../../lib/chart"

export default function GaugeDoughnut({ valuePct, label }: { valuePct:number; label:string }) {
  const v = Math.max(0, Math.min(100, valuePct))
  const c = brandPalette()
  return (
    <div className="card">
      <div className="title">{label}</div>
      <div style={{ position:'relative' }}>
        <Doughnut
          data={{
            labels: ["Score", "Remainder"],
            datasets: [{
              data: [v, 100 - v],
              backgroundColor: [c.danger, c.dangerSoft], // danger = toxicity
              borderColor: [c.danger, c.dangerSoft],
              borderWidth: 1,
            }],
          }}
          // options={{
          //   plugins:{
          //     legend:{
          //       display: true,
          //       labels: { color: 'var(--card-label)', }
          //     },
          //     tooltip: {
                // titleColor: 'var(--card-title)',
              //   bodyColor: 'var(--card-body)',
              //   backgroundColor: 'var(--card-bg)',
              //   borderColor: 'var(--card-border-color)',
          //       borderWidth: 1,
          //     },
          //   },
          //     cutout:"70%"
          // }}
          // options={{ plugins:{ legend:{ display: true, labels: { color: 'var(--ink-card)', } }}, cutout:"70%" }}
        />
        <div style={{ position:"absolute", inset:0, display:"grid", placeItems:"center", pointerEvents:"none" }}>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontSize:22, fontWeight:800 }}>{v.toFixed(0)}%</div>
            <div className="muted text-xs">of 100%</div>
          </div>
        </div>
      </div>
    </div>
  )
}
