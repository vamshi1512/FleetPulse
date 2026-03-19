import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { UsageTrendChart } from '@/components/dashboard/charts'
import { LiveMap } from '@/components/dashboard/live-map'
import { DeviceTimeline } from '@/components/device/device-timeline'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDateTime, formatNumber } from '@/lib/format'
import { api } from '@/services/api'

function statusVariant(status: string) {
  if (status === 'healthy') return 'healthy'
  if (status === 'warning') return 'warning'
  if (status === 'critical') return 'critical'
  if (status === 'offline') return 'offline'
  return 'default'
}

export function DeviceDetailPage() {
  const { deviceId = '' } = useParams()
  const [range] = useState('24h')
  const detailQuery = useQuery({
    queryKey: ['device-detail', deviceId, range],
    queryFn: () => api.getDeviceDetail(deviceId, range),
    enabled: Boolean(deviceId),
  })

  if (detailQuery.isLoading || !detailQuery.data) {
    return <Skeleton className="h-[520px] w-full rounded-[32px]" />
  }

  const { device, telemetry, route, alerts, timeline, maintenance } = detailQuery.data
  const chartSeries = telemetry.slice(-12).map((point) => ({
    label: new Date(point.recorded_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    value: point.speed_kph,
    secondary_value: point.battery_pct ?? point.fuel_pct ?? point.engine_temp_c,
  }))

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 text-sm text-slate-400">
        <Link to="/fleet" className="inline-flex items-center gap-2 text-slate-300 transition hover:text-white">
          <ArrowLeft className="size-4" />
          Back to fleet
        </Link>
      </div>

      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="eyebrow">{device.fleet_name}</div>
            <CardTitle className="mt-2 text-3xl">{device.name}</CardTitle>
            <CardDescription className="mt-2">{device.asset_type} • {device.location_name}</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusVariant(device.status)}>{device.status}</Badge>
            <Badge variant="default">Health {device.health_score.toFixed(1)}</Badge>
            <Badge variant="default">Last seen {device.last_seen_at ? formatDateTime(device.last_seen_at) : 'Awaiting telemetry'}</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Odometer</p>
            <p className="mt-2 text-2xl font-semibold text-slate-50">{formatNumber(device.odometer_km)} km</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Runtime</p>
            <p className="mt-2 text-2xl font-semibold text-slate-50">{formatNumber(device.runtime_hours)} h</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Active alerts</p>
            <p className="mt-2 text-2xl font-semibold text-slate-50">{device.active_alerts}</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Firmware</p>
            <p className="mt-2 text-2xl font-semibold text-slate-50">{device.firmware_version}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <UsageTrendChart data={chartSeries} />
        <LiveMap title="Recent route" description="Projected route and positional drift across recent telemetry samples." points={route} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Maintenance insight</CardTitle>
            <CardDescription>Predicted service timing and recommended action.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {maintenance ? (
              <>
                <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                  <p className="text-sm text-slate-400">{maintenance.recommendation}</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Predicted fault</p>
                    <p className="mt-2 font-semibold text-slate-50">{maintenance.predicted_fault}</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Service in</p>
                    <p className="mt-2 font-semibold text-slate-50">{maintenance.next_service_in_days} days</p>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/4 p-4">
                    <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Usage</p>
                    <p className="mt-2 font-semibold text-slate-50">{maintenance.avg_daily_usage_km.toFixed(1)} km/day</p>
                  </div>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
                No maintenance model snapshot available.
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Device alerts</CardTitle>
            <CardDescription>Open or recent alerts connected to this asset.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.length ? (
              alerts.map((alert) => (
                <div key={alert.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-slate-50">{alert.title}</p>
                      <p className="mt-1 text-sm text-slate-400">{alert.description}</p>
                    </div>
                    <Badge variant={statusVariant(alert.severity)}>{alert.severity}</Badge>
                  </div>
                  <p className="mt-3 text-xs uppercase tracking-[0.22em] text-slate-500">{formatDateTime(alert.triggered_at)}</p>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
                No alerts in the selected range.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <DeviceTimeline items={timeline} />
    </div>
  )
}
