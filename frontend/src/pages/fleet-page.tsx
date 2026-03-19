import { useDeferredValue, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, formatNumber } from '@/lib/format'
import { api } from '@/services/api'

function statusVariant(status: string) {
  if (status === 'healthy') return 'healthy'
  if (status === 'warning') return 'warning'
  if (status === 'critical') return 'critical'
  if (status === 'offline') return 'offline'
  return 'default'
}

export function FleetPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [fleetId, setFleetId] = useState('')
  const deferredSearch = useDeferredValue(search)
  const devicesQuery = useQuery({
    queryKey: ['devices', deferredSearch, status, fleetId],
    queryFn: () => api.getDevices({ search: deferredSearch, status, fleetId }),
  })

  if (devicesQuery.isLoading) {
    return <Skeleton className="h-[520px] w-full rounded-[32px]" />
  }

  const data = devicesQuery.data!

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Asset search + filtering</CardTitle>
          <CardDescription>Filter by fleet, health state, or text search across connected assets.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-[1.2fr_0.4fr_0.4fr]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-3.5 size-4 text-slate-500" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search asset name, external id, or type" className="pl-11" />
          </label>
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="healthy">Healthy</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
            <option value="offline">Offline</option>
          </select>
          <select
            className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100"
            value={fleetId}
            onChange={(event) => setFleetId(event.target.value)}
          >
            <option value="">All fleets</option>
            {data.fleets.map((fleet) => (
              <option key={fleet.id} value={fleet.id}>
                {fleet.name}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Connected assets</CardTitle>
          <CardDescription>{data.total} assets in the current filtered view.</CardDescription>
        </CardHeader>
        <CardContent>
          {data.items.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Asset</TableHead>
                  <TableHead>Fleet</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Health</TableHead>
                  <TableHead>Last seen</TableHead>
                  <TableHead>Usage</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((device) => (
                  <TableRow key={device.id}>
                    <TableCell>
                      <Link to={`/devices/${device.id}`} className="block">
                        <p className="font-semibold text-slate-50">{device.name}</p>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-500">
                          {device.asset_type} • {device.external_id}
                        </p>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-slate-200">{device.fleet_name}</p>
                      <p className="text-xs text-slate-500">{device.location_name}</p>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(device.status)}>{device.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <p className="font-semibold text-slate-50">{device.health_score.toFixed(1)}</p>
                      <p className="text-xs text-slate-500">{device.active_alerts} active alerts</p>
                    </TableCell>
                    <TableCell>{device.last_seen_at ? formatDateTime(device.last_seen_at) : 'Awaiting data'}</TableCell>
                    <TableCell>
                      <p>{formatNumber(device.odometer_km)} km</p>
                      <p className="text-xs text-slate-500">{formatNumber(device.runtime_hours)} h runtime</p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="rounded-3xl border border-dashed border-white/10 px-6 py-16 text-center">
              <p className="text-lg font-semibold text-slate-100">No assets match the current filters.</p>
              <p className="mt-2 text-sm text-slate-500">Adjust the fleet, status, or text query and try again.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
