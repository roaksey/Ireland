import '../../lib/chart'
import { Doughnut } from 'react-chartjs-2'

export default function RecoveryDoughnut({ valueEUR }: { valueEUR: number }) {
  const recovered = Math.min(1, valueEUR / 3_000_000) // playful fill
  return (
    <div className="card">
      <div className="title">Potential recoveries</div>
      <div className="chart-wrapper">
      <Doughnut
        data={{ labels: ['Potential', 'Remaining'], datasets: [{ data: [recovered, 1 - recovered] }] }}
        options={{ plugins:{ legend:{ display:true }}, cutout:'65%' }}
      />
      </div>
      <div className="muted small" style={{textAlign:'center', marginTop:8}}>~€{(valueEUR/1_000_000).toFixed(1)}M potential</div>
    </div>
  )
}
