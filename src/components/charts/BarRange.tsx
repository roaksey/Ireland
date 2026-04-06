import "../../lib/chart"
import { Bar } from "react-chartjs-2"
import { brandPalette } from "../../lib/chart"

export default function BarRange({ low, high, title }:{ low:number; high:number; title:string }) {
  const c = brandPalette()
  return (
    <div className="card">
      <div className="title">{title}</div>
      <Bar
        data={{
          labels: ["Lower", "Upper"],
          datasets: [{
            label: "%",
            data: [low, high],
            backgroundColor: [c.accentSoft, c.brandSoft],
            borderColor: [c.accent, c.brand],
            borderWidth: 2,
          }],
        }}
        options={{
          responsive: true,
          plugins: { legend: { display: false }, datalabels: { formatter: (v: number) => `${v}%`, font: { weight: "bold" } } },
          scales: { x: { beginAtZero: true, max: 100 } }
        }}
      />
    </div>
  )
}
