// src/components/charts/BarHorizontal.tsx
import "../../lib/chart"
import { Bar } from "react-chartjs-2"
import { brandPalette } from "../../lib/chart"

export default function BarHorizontal({ labels, values, title }: {
  labels: string[]
  values: number[]
  title: string
}) {
  const c = brandPalette()
  const fills = values.map((_, i) => i % 2 === 0 ? c.brandSoft : c.accentSoft)
  const borders = values.map((_, i) => i % 2 === 0 ? c.brand : c.accent)

  return (
    <div className="card">
      <div className="title">{title}</div>
      <Bar
        data={{
          labels,
          datasets: [{
            label: "% of risk mix",
            data: values,
            backgroundColor: fills,
            borderColor: borders,
            borderWidth: 2
          }]
        }}
        // options={{
        //   plugins:{
        //     legend:{
        //       display: true,
        //       labels: { color: 'var(--card-label)', }
        //     },
        //     tooltip: {
        //       titleColor: 'var(--card-title)',
        //       bodyColor: 'var(--card-body)',
        //       backgroundColor: 'var(--card-bg)',
        //       borderColor: 'var(--card-border-color)',
        //       borderWidth: 1,
        //     },
        //   },
        // }}
        // options={{
        //   indexAxis: "x",
        //   responsive: true,
        //   plugins: {
        //     legend: { display: true, labels: { color: 'var(--ink-card)' } },
        //     datalabels: {
        //       color: c.ink,
        //       anchor: "end",
        //       align: "right",
        //       formatter: (v: any) => `${v}%`, // show value with %
        //       font: { weight: "bold" }
        //     }
        //   },
        //   scales: {
        //     y: { beginAtZero: true, max: 100 }
        //   }
        // }}
      />
    </div>
  )
}
