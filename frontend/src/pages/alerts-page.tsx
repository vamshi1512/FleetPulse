import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTrendChart } from '@/components/dashboard/charts'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { DeviceTimeline } from '@/components/device/device-timeline'
import { formatDateTime } from '@/lib/format'
import { api } from '@/services/api'

function severityVariant(severity: string) {
  if (severity === 'critical') return 'critical'
  if (severity === 'warning') return 'warning'
  return 'healthy'
}

export function AlertsPage() {
  const [severity, setSeverity] = useState('')
  const [status, setStatus] = useState('active')
  const alertsQuery = useQuery({
    queryKey: ['alerts', severity, status],
    queryFn: () => api.getAlerts({ severity, status, range: '7d' }),
  })
  const eventsQuery = useQuery({
    queryKey: ['events'],
    queryFn: () => api.getEvents({ range: '7d' }),
  })
  const analyticsQuery = useQuery({
    queryKey: ['analytics', '7d-alerts'],
    queryFn: () => api.getAnalytics('7d'),
  })

  if (alertsQuery.isLoading || eventsQuery.isLoading || analyticsQuery.isLoading) {
    return <Skeleton className="h-[520px] w-full rounded-[32px]" />
  }

  const alerts = alertsQuery.data!
  const events = eventsQuery.data!
  const analytics = analyticsQuery.data!

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Alert filters</CardTitle>
          <CardDescription>Focus the escalation queue by severity and status.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100"
            value={severity}
            onChange={(event) => setSeverity(event.target.value)}
          >
            <option value="">All severities</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="active">Active</option>
            <option value="">All statuses</option>
          </select>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <Card>
          <CardHeader>
            <CardTitle>Escalation queue</CardTitle>
            <CardDescription>{alerts.length} alerts are currently in the selected scope.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-50">{alert.title}</p>
                      <Badge variant={severityVariant(alert.severity)}>{alert.severity}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-400">{alert.device_name}</p>
                    <p className="mt-2 text-sm text-slate-300">{alert.description}</p>
                  </div>
                  <div className="text-right text-xs uppercase tracking-[0.22em] text-slate-500">
                    <p>{alert.rule_type.replace(/_/g, ' ')}</p>
                    <p className="mt-2">{formatDateTime(alert.triggered_at)}</p>
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-6">
          <AlertTrendChart data={analytics.fault_trend} />
          <DeviceTimeline items={events} />
        </div>
      </div>
    </div>
  )
}
