import { Activity, BellDot, Boxes, CarFront, Cpu, Gauge, Settings2 } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const navigation = [
  { to: '/', label: 'Command Center', icon: Gauge, hint: 'Fleet pulse + uptime' },
  { to: '/fleet', label: 'Fleet Registry', icon: CarFront, hint: 'Assets + filters' },
  { to: '/alerts', label: 'Alert Grid', icon: BellDot, hint: 'Incidents + timeline' },
  { to: '/admin', label: 'Admin Console', icon: Settings2, hint: 'Provision + export' },
]

const pageCopy: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Fleet telemetry command center', subtitle: 'Streaming health posture, operating tempo, and maintenance risk.' },
  '/fleet': { title: 'Fleet registry', subtitle: 'Search, filter, and inspect connected vehicles and industrial devices.' },
  '/alerts': { title: 'Alert grid', subtitle: 'Escalations, fault trends, and device event chronology.' },
  '/admin': { title: 'Admin console', subtitle: 'Provision devices, trigger simulation, and export operating reports.' },
}

function NavItems({ mobile = false }: { mobile?: boolean }) {
  return (
    <nav className={cn('flex gap-2', mobile ? 'overflow-x-auto pb-1' : 'flex-col')}>
      {navigation.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-2xl border border-transparent px-4 py-3 transition-all',
              mobile ? 'min-w-max bg-white/5' : 'bg-transparent',
              isActive ? 'border-cyan-400/30 bg-cyan-400/12 text-white shadow-glow' : 'text-slate-400 hover:border-white/10 hover:bg-white/5 hover:text-white',
            )
          }
        >
          <item.icon className="size-4" />
          <div className={cn('flex flex-col', mobile && 'hidden sm:flex')}>
            <span className="text-sm font-medium">{item.label}</span>
            {!mobile ? <span className="text-xs text-slate-500">{item.hint}</span> : null}
          </div>
        </NavLink>
      ))}
    </nav>
  )
}

export function AppShell() {
  const location = useLocation()
  const meta = pageCopy[location.pathname] ?? { title: 'FleetPulse', subtitle: 'Connected mobility analytics platform.' }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="hidden border-r border-white/8 bg-slate-950/55 px-6 py-7 backdrop-blur-xl lg:block">
        <div className="space-y-10">
          <div className="space-y-4">
            <div className="eyebrow">Industrial Intelligence</div>
            <div>
              <h1 className="text-3xl text-slate-50">FleetPulse</h1>
              <p className="mt-2 max-w-xs text-sm text-slate-400">
                Telemetry ingestion, health monitoring, and operational analytics for connected fleets.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="healthy">Timeseries</Badge>
              <Badge variant="warning">MQTT</Badge>
              <Badge variant="critical">Alerts</Badge>
            </div>
          </div>
          <NavItems />
          <div className="panel-surface p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-cyan-400/12 p-3 text-cyan-200">
                <Cpu className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-100">Streaming stack</p>
                <p className="text-xs text-slate-500">FastAPI, Redis jobs, MQTT simulation, time-series schema</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-20 border-b border-white/8 bg-slate-950/55 px-4 py-4 backdrop-blur-xl md:px-6 lg:px-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <div className="eyebrow">Operations Surface</div>
                <h2 className="mt-2 text-2xl text-slate-50 md:text-3xl">{meta.title}</h2>
                <p className="mt-1 text-sm text-slate-400">{meta.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success">
                  <Activity className="mr-1 size-3.5" />
                  API live
                </Badge>
                <Badge variant="healthy">
                  <Boxes className="mr-1 size-3.5" />
                  8 assets tracked
                </Badge>
                <Badge variant="default">19 Mar 2026</Badge>
              </div>
            </div>
            <div className="lg:hidden">
              <NavItems mobile />
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 py-5 md:px-6 md:py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
