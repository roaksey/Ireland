// src/lib/chart.ts
import {
  Chart,
  LineElement, BarElement, ArcElement,
  RadarController, RadialLinearScale,
  CategoryScale, LinearScale, PointElement,
  Tooltip, Legend, Filler
} from "chart.js"

Chart.register(
  LineElement, BarElement, ArcElement,
  RadarController, RadialLinearScale,
  CategoryScale, LinearScale, PointElement,
  Tooltip, Legend, Filler
)

function applyDarkDefaults() {

  // global font
  Chart.defaults.font.family =
    `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI",
     Roboto, Ubuntu, "Helvetica Neue", Arial, sans-serif`;

  // ✅ Legend
  Chart.defaults.plugins.legend.display = true;
  Chart.defaults.plugins.legend.labels.color = 'var(--card-title)';

  // ✅ Tooltip (hover box)
  Chart.defaults.plugins.tooltip.enabled = true;
  Chart.defaults.plugins.tooltip.backgroundColor = 'var(--card-bg)';
  Chart.defaults.plugins.tooltip.borderColor     = 'var(--card-border-color)';
  // Chart.defaults.plugins.tooltip.borderWidth     = 1;
  // Chart.defaults.plugins.tooltip.titleColor     = 'var(--card-hover-title)';
  // Chart.defaults.plugins.tooltip.bodyColor       = 'var(--card-body)';

}


applyDarkDefaults()

// re-export palette helper so components can use it easily
export { brandPalette } from "./colors"
