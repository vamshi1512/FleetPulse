import { AlertTriangle, CheckCircle2, Wrench } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/format'
import type { EventItem } from '@/types/api'

function eventIcon(eventType: string) {
  if (eventType.includes('resolved')) return CheckCircle2
  if (eventType.includes('service')) return Wrench
  return AlertTriangle
}

export function DeviceTimeline({ items }: { items: EventItem[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Event timeline</CardTitle>
        <CardDescription>Operational and alert events for the selected asset.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length ? (
          items.map((item) => {
            const Icon = eventIcon(item.event_type)
            return (
              <div key={item.id} className="flex gap-4 rounded-2xl border border-white/8 bg-white/4 p-4">
                <div className="rounded-2xl bg-white/6 p-3 text-cyan-200">
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium text-slate-50">{item.summary}</p>
                    <Badge variant={item.severity === 'critical' ? 'critical' : item.severity === 'warning' ? 'warning' : 'healthy'}>
                      {item.severity}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-400">{item.details}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.22em] text-slate-500">{formatDateTime(item.occurred_at)}</p>
                </div>
              </div>
            )
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">
            No timeline events landed for the selected period.
          </div>
        )}
      </CardContent>
    </Card>
  )
}
