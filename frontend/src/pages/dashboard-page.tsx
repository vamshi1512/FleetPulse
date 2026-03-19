import { startTransition, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ActivitySquare, ArrowRight, ScanSearch, ShieldAlert } from 'lucide-react'
import { BreakdownChart, FleetHealthChart, UsageTrendChart, AlertTrendChart } from '@/components/dashboard/charts'
import { LiveMap } from '@/components/dashboard/live-map'
import { MetricCard } from '@/components/dashboard/metric-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatNumber } from '@/lib/format'
import { api } from '@/services/api'

const ranges = ['24h', '7d', '30d']

function statusVariant(status: string) {
  if (status === 'healthy') return 'healthy'
  if (status === 'warning') return 'warning'
  if (status === 'critical') return 'critical'
  if (status === 'offline') return 'offline'
  return 'default'
}

export function DashboardPage() {
  const [range, setRange] = useState('24h')
  const overviewQuery = useQuery({
    queryKey: ['overview', range],
    queryFn: () => api.getOverview(range),
  })
  const analyticsQuery = useQuery({
    queryKey: ['analytics', range],
    queryFn: () => api.getAnalytics(range),
  })

  if (overviewQuery.isLoading || analyticsQuery.isLoading) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-52 w-full rounded-[32px]" />
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-40 w-full rounded-[28px]" />
          ))}
        </div>
      </div>
    )
  }

  const overview = overviewQuery.data!
  const analytics = analyticsQuery.data!

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="panel-surface overflow-hidden rounded-[34px] border border-cyan-400/10"
      >
        <div className="grid gap-6 px-6 py-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8 lg:py-8">
          <div className="space-y-5">
            <Badge variant="healthy">Connected mobility + industrial analytics</Badge>
            <div>
              <h3 className="max-w-2xl text-3xl text-slate-50 md:text-5xl">Operational trust for live fleets, field assets, and harsh environments.</h3>
              <p className="mt-3 max-w-2xl text-base leading-7 text-slate-400">
                FleetPulse ingests telemetry, scores asset health, flags drift before failure, and keeps teams ahead of outages with a premium control surface.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {ranges.map((item) => (
                <Button
                  key={item}
                  variant={range === item ? 'default' : 'secondary'}
                  size="sm"
                  onClick={() => startTransition(() => setRange(item))}
                >
                  {item}
                </Button>
              ))}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-3xl border border-white/8 bg-white/4 p-5">
              <div className="flex items-center gap-3 text-cyan-200">
                <ActivitySquare className="size-5" />
                <span className="text-sm font-semibold uppercase tracking-[0.22em]">Live telemetry</span>
              </div>
              <p className="mt-4 text-3xl font-semibold text-slate-50">{formatNumber(analytics.active_alerts)}</p>
              <p className="mt-2 text-sm text-slate-400">Signals currently demanding operator attention.</p>
            </div>
            <div className="rounded-3xl border border-white/8 bg-white/4 p-5">
              <div className="flex items-center gap-3 text-emerald-200">
                <ScanSearch className="size-5" />
                <span className="text-sm font-semibold uppercase tracking-[0.22em]">Mean health</span>
              </div>
              <p className="mt-4 text-3xl font-semibold text-slate-50">{analytics.avg_health_score.toFixed(1)}</p>
              <p className="mt-2 text-sm text-slate-400">Composite fleet health score across monitored assets.</p>
            </div>
            <div className="rounded-3xl border border-white/8 bg-white/4 p-5">
              <div className="flex items-center gap-3 text-amber-200">
                <ShieldAlert className="size-5" />
                <span className="text-sm font-semibold uppercase tracking-[0.22em]">Uptime posture</span>
              </div>
              <p className="mt-4 text-3xl font-semibold text-slate-50">{analytics.uptime_pct.toFixed(1)}%</p>
              <p className="mt-2 text-sm text-slate-400">Assets staying inside the expected heartbeat window.</p>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {overview.metrics.map((metric, index) => (
          <MetricCard key={metric.label} metric={metric} index={index} />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <LiveMap title="Live fleet constellation" description="Recent location and health posture across the active fleet." points={overview.live_map} />
        <Card>
          <CardHeader>
            <CardTitle>Active alerts</CardTitle>
            <CardDescription>Latest incidents requiring operational review.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.active_alerts.map((alert) => (
              <div key={alert.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-50">{alert.title}</p>
                    <p className="mt-1 text-sm text-slate-400">{alert.device_name} • {alert.description}</p>
                  </div>
                  <Badge variant={statusVariant(alert.severity)}>{alert.severity}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-[0.22em] text-slate-500">
                  <span>{alert.rule_type.replace(/_/g, ' ')}</span>
                  <span>{formatDateTime(alert.triggered_at)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <FleetHealthChart data={overview.fleet_health} />
        <UsageTrendChart data={overview.usage_trend} />
        <AlertTrendChart data={overview.alert_trend} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <BreakdownChart
          data={overview.status_breakdown}
          title="Asset status mix"
          description="Health and heartbeat posture across the monitored fleet."
        />
        <BreakdownChart
          data={overview.severity_breakdown}
          title="Alert severity mix"
          description="Current alert distribution by urgency."
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle>Maintenance queue</CardTitle>
            <CardDescription>Assets approaching service thresholds or predicted fault boundaries.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.maintenance_queue.map((item) => (
              <div key={item.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-semibold text-slate-50">{item.device_name}</p>
                    <p className="mt-1 text-sm text-slate-400">{item.recommendation}</p>
                  </div>
                  <Badge variant={item.health_score < 60 ? 'critical' : 'warning'}>{item.predicted_fault ?? 'Nominal'}</Badge>
                </div>
                <div className="mt-4 grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Service in</p>
                    <p className="mt-1 font-semibold">{item.next_service_in_days} days</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Distance due</p>
                    <p className="mt-1 font-semibold">{item.service_due_in_km?.toFixed(0)} km</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Daily usage</p>
                    <p className="mt-1 font-semibold">{item.avg_daily_usage_km.toFixed(1)} km</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Spotlight devices</CardTitle>
            <CardDescription>Fast path into the devices most likely to need action.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.spotlight_devices.map((device) => (
              <Link
                key={device.id}
                to={`/devices/${device.id}`}
                className="group flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 p-4 transition hover:border-cyan-400/30 hover:bg-cyan-400/6"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-slate-50">{device.name}</p>
                    <Badge variant={statusVariant(device.status)}>{device.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-400">
                    {device.asset_type} • {device.location_name}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Health</p>
                    <p className="font-semibold text-slate-50">{device.health_score.toFixed(1)}</p>
                  </div>
                  <ArrowRight className="size-4 text-slate-500 transition group-hover:text-cyan-300" />
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
