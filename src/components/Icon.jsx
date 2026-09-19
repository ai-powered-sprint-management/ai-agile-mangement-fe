import { BatteryMedium, BrainCircuit, ChartNoAxesCombined, Check, CircleCheck, CloudCog, Eye, EyeOff, Gauge, Layers, LayoutDashboard, ListFilter, MoreHorizontal, Plus, Search, Server, Settings2, Sparkles, Users } from 'lucide-react'

const icons = { 'battery-medium': BatteryMedium, 'brain-circuit': BrainCircuit, 'chart-no-axes-combined': ChartNoAxesCombined, check: Check, 'circle-check': CircleCheck, 'cloud-cog': CloudCog, eye: Eye, 'eye-off': EyeOff, gauge: Gauge, layers: Layers, 'layout-dashboard': LayoutDashboard, 'list-filter': ListFilter, 'more-horizontal': MoreHorizontal, plus: Plus, search: Search, server: Server, 'settings-2': Settings2, sparkles: Sparkles, users: Users }

function Icon({ name, size = 18, strokeWidth = 1.8, ...props }) {
  const Component = icons[name] || CircleCheck
  return <Component size={size} strokeWidth={strokeWidth} aria-hidden="true" {...props} />
}

export default Icon