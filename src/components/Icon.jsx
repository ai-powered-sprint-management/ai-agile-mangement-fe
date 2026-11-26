import { BatteryMedium, BrainCircuit, ChartNoAxesCombined, Check, ChevronRight, CircleCheck, CloudCog, Eye, EyeOff, Gauge, Info, Layers, LayoutDashboard, ListFilter, LogOut, Menu, MessageCircle, MoreHorizontal, OctagonAlert, Plus, Presentation, RotateCcw, Search, Server, Settings2, Sparkles, UserRound, Users, X } from 'lucide-react'

const icons = { 'battery-medium': BatteryMedium, 'brain-circuit': BrainCircuit, 'chart-no-axes-combined': ChartNoAxesCombined, check: Check, 'chevron-right': ChevronRight, 'circle-check': CircleCheck, 'cloud-cog': CloudCog, eye: Eye, 'eye-off': EyeOff, gauge: Gauge, info: Info, layers: Layers, 'layout-dashboard': LayoutDashboard, 'list-filter': ListFilter, 'log-out': LogOut, menu: Menu, 'message-circle': MessageCircle, 'more-horizontal': MoreHorizontal, 'octagon-alert': OctagonAlert, plus: Plus, presentation: Presentation, 'rotate-ccw': RotateCcw, search: Search, server: Server, 'settings-2': Settings2, sparkles: Sparkles, 'user-round': UserRound, users: Users, x: X }

function Icon({ name, size = 18, strokeWidth = 1.8, ...props }) {
  const Component = icons[name] || CircleCheck
  return <Component size={size} strokeWidth={strokeWidth} aria-hidden="true" {...props} />
}

export default Icon