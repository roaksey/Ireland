import "../../lib/chart"
import { Radar } from "react-chartjs-2"
import { brandPalette } from "../../lib/chart"

type VulnerabilityValue = boolean | string
type Props = {
  // Ensure the calling site passes: { [key: string]: boolean | string }
  items: Record<string, VulnerabilityValue>
}

export default function RadarVulnerabilities({ items }: Props) {
  const c = brandPalette()
  const labels = (Object.keys(items)).map(label => label.replace(/([a-z])([A-Z])/g, "$1 $2"));
  const values = labels.map(k => {
    const v = items[k]
    if (typeof v === "boolean") return v ? 100 : 0
    return 60
  })
  return (
    <div className="card">
      <div className="title">Vulnerabilities</div>
      <Radar
        data={{
          labels,
          datasets: [{
            label: "Intensity",
            data: values,
            backgroundColor: c.dangerSoft,
            borderColor: c.danger,
            pointBackgroundColor: c.danger,
            pointBorderColor: c.danger,
          }]
        }}
        // options={{ plugins:{ legend:{ display: false }}, scales:{ r:{ beginAtZero:true, max:100, angleLines:{ color: c.grid }, grid:{ color: c.grid }, pointLabels:{ color: c.ink }}}}}
      />
    </div>
  )
}
