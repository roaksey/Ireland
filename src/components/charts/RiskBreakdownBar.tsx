import '../../lib/chart'
import { Bar } from 'react-chartjs-2'

type RiskDatum = { label: string } & ({ pct: number } | { value: number })
type Props = { items: RiskDatum[] }

export default function RiskBreakdownBar({ items }: Props) {
  const labels = items.map(i => i.label)
  const values = items.map(i => ('pct' in i ? i.pct : i.value)) as number[]

  const data = {
    labels,
    datasets: [
      {
        label: '% of exposure',
        data: values,
      },
    ],
  }

  const options = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, max: 100 } },
  }

  return (
    <div className="card">
      <div className="title">Risk by vertical</div>
      <div className="chart-wrapper">
        <Bar data={data} options={options} />
      </div>
    </div>
  )
}
