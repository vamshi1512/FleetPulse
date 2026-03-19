import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { MapPoint } from '@/types/api'

function statusVariant(status: string) {
  if (status === 'healthy') return 'healthy'
  if (status === 'warning') return 'warning'
  if (status === 'critical') return 'critical'
  if (status === 'offline') return 'offline'
  return 'default'
}

export function LiveMap({ title, description, points }: { title: string; description: string; points: MapPoint[] }) {
  const latitudes = points.map((point) => point.latitude)
  const longitudes = points.map((point) => point.longitude)
  const minLat = Math.min(...latitudes)
  const maxLat = Math.max(...latitudes)
  const minLng = Math.min(...longitudes)
  const maxLng = Math.max(...longitudes)

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="relative h-[320px] overflow-hidden rounded-[28px] border border-white/8 bg-slate-950/70">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(34,211,238,0.14),transparent_35%),linear-gradient(180deg,rgba(15,23,42,0.84),rgba(2,6,23,1))]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(148,163,184,0.08)_1px,transparent_1px)] bg-[size:68px_68px]" />
          {points.map((point) => {
            const x = ((point.longitude - minLng) / Math.max(maxLng - minLng, 0.001)) * 86 + 6
            const y = (1 - (point.latitude - minLat) / Math.max(maxLat - minLat, 0.001)) * 80 + 8
            const color =
              point.status === 'critical' ? 'bg-rose-400' : point.status === 'warning' ? 'bg-amber-400' : point.status === 'offline' ? 'bg-slate-400' : 'bg-cyan-300'
            return (
              <div key={point.id} className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
                <div className={`size-3 rounded-full shadow-[0_0_0_8px_rgba(255,255,255,0.04)] ${color}`} />
              </div>
            )
          })}
        </div>
        <div className="space-y-3">
          {points.map((point) => (
            <div key={point.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-50">{point.name}</p>
                  <p className="text-sm text-slate-400">
                    {point.asset_type} • {point.location_name}
                  </p>
                </div>
                <Badge variant={statusVariant(point.status)}>{point.status}</Badge>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs uppercase tracking-[0.22em] text-slate-500">
                <span>{point.fleet_name}</span>
                <span>Health {point.health_score.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
