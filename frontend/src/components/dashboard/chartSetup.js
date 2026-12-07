import {
  Chart as ChartJS,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'

ChartJS.register(BarElement, LineElement, PointElement, ArcElement, CategoryScale, LinearScale, Tooltip, Legend, Filler)

ChartJS.defaults.font.family = "'Plus Jakarta Sans Variable', ui-sans-serif, system-ui, sans-serif"
ChartJS.defaults.font.size = 12
ChartJS.defaults.color = '#6a6584'
ChartJS.defaults.plugins.tooltip.backgroundColor = '#1c1638'
ChartJS.defaults.plugins.tooltip.padding = 10
ChartJS.defaults.plugins.tooltip.cornerRadius = 8
ChartJS.defaults.plugins.tooltip.titleFont = { weight: '700' }

export const WARNA_GRID = '#eeebf6'
export const WARNA_MEREK = '#301d6e'
export const WARNA_EMAS = '#ffc412'
