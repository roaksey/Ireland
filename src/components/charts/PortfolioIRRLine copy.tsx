import '../../lib/chart'
import { Line } from 'react-chartjs-2'

export default function PortfolioIRRLine({ points }: { points: Array<{x:string;y:number}> }) {
  return (
    <div className="card">
      <div className="title">Portfolio IRR</div>
      <div className="chart-wrapper">
      <Line
        data={{
          datasets: [{ label: 'IRR %', data: points, parsing:false }]
        }}
        options={{
          responsive: true,
          plugins: { legend: { display: false } },
          scales: { x: { type: 'category' }, y: { beginAtZero: false } }
        }}
      />
      </div>
    </div>
  )
}
