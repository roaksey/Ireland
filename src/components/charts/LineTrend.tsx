import "../../lib/chart"
import { Line } from "react-chartjs-2"
import ChartDataLabels from "chartjs-plugin-datalabels"
import { Chart as ChartJS } from "chart.js"
import { brandPalette } from "../../lib/chart"

export default function LineTrend({ labels, values, subtitle }:{
  labels:string[]; values:number[]; subtitle?:string
}) {
  const c = brandPalette()
  ChartJS.register(ChartDataLabels);
  return (
    <div className="card">
      <div className="title">Intervention risk trend</div>
      <Line
        data={{
          labels,
          datasets: [{
            label: "Risk units",
            data: values,
            borderColor: c.accent,
            backgroundColor: c.accentSoft,
            fill: true,
            tension: 0.35,
            pointBackgroundColor: c.accent,
            pointBorderColor: c.accent,
          }]
        }}
        options={{
          responsive: true,
          plugins: {
            legend: { display: true },
            datalabels: {
              align: 'top',
              anchor: 'end',
              color: 'var(--card-title)',
              font: { weight: 'bold' },
              formatter: (value) => value // show the number itself
            }
          }
        }}
      />

      {subtitle && <div className="muted small" style={{marginTop:8}}>{subtitle}</div>}
    </div>
  )
}
