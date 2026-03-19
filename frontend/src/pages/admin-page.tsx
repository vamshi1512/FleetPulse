import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Play, PlusCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/services/api'
import type { CreateDeviceInput } from '@/types/api'

const defaultForm: CreateDeviceInput = {
  fleet_id: '',
  name: '',
  external_id: '',
  device_kind: 'vehicle',
  asset_type: 'Service van',
  owner_name: '',
  location_name: '',
  latitude: 59.3293,
  longitude: 18.0686,
  firmware_version: '2026.3.2',
  serial_number: '',
  vin: '',
  service_interval_km: 12000,
  service_interval_hours: 320,
}

export function AdminPage() {
  const queryClient = useQueryClient()
  const devicesQuery = useQuery({ queryKey: ['admin-devices'], queryFn: () => api.getDevices() })
  const [form, setForm] = useState<CreateDeviceInput>(defaultForm)

  const createDeviceMutation = useMutation({
    mutationFn: api.createDevice,
    onSuccess: () => {
      toast.success('Device registered')
      queryClient.invalidateQueries({ queryKey: ['devices'] })
      queryClient.invalidateQueries({ queryKey: ['admin-devices'] })
      setForm(defaultForm)
    },
    onError: () => toast.error('Unable to register device'),
  })

  const simulateMutation = useMutation({
    mutationFn: () => api.runSimulation(12),
    onSuccess: (result) => {
      toast.success(`Simulated ${result.records} telemetry records`)
      queryClient.invalidateQueries()
    },
    onError: () => toast.error('Simulation burst failed'),
  })

  async function handleExport() {
    const csv = await api.exportReport('7d')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'fleetpulse-report.csv'
    link.click()
    URL.revokeObjectURL(url)
    toast.success('Report exported')
  }

  if (devicesQuery.isLoading) {
    return <Skeleton className="h-[520px] w-full rounded-[32px]" />
  }

  const data = devicesQuery.data!
  const effectiveFleetId = form.fleet_id || data.fleets[0]?.id || ''
  const selectedFleet = data.fleets.find((item) => item.id === effectiveFleetId)

  return (
    <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Provision a new connected asset</CardTitle>
            <CardDescription>Register a vehicle or device in the fleet registry.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault()
                createDeviceMutation.mutate({
                  ...form,
                  fleet_id: effectiveFleetId,
                  owner_name: form.owner_name || selectedFleet?.owner_name || '',
                })
              }}
            >
              <select
                className="h-11 rounded-2xl border border-white/10 bg-white/5 px-4 text-sm text-slate-100"
                value={effectiveFleetId}
                onChange={(event) => {
                  const fleet = data.fleets.find((item) => item.id === event.target.value)
                  setForm((current) => ({ ...current, fleet_id: event.target.value, owner_name: fleet?.owner_name ?? current.owner_name }))
                }}
              >
                {data.fleets.map((fleet) => (
                  <option key={fleet.id} value={fleet.id}>
                    {fleet.name}
                  </option>
                ))}
              </select>
              <Input placeholder="Asset name" value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
              <Input placeholder="External ID" value={form.external_id} onChange={(event) => setForm((current) => ({ ...current, external_id: event.target.value }))} />
              <Input placeholder="Asset type" value={form.asset_type} onChange={(event) => setForm((current) => ({ ...current, asset_type: event.target.value }))} />
              <Input placeholder="Owner" value={form.owner_name} onChange={(event) => setForm((current) => ({ ...current, owner_name: event.target.value }))} />
              <Input placeholder="Location name" value={form.location_name} onChange={(event) => setForm((current) => ({ ...current, location_name: event.target.value }))} />
              <Input placeholder="Serial number" value={form.serial_number} onChange={(event) => setForm((current) => ({ ...current, serial_number: event.target.value }))} />
              <Input placeholder="VIN (optional)" value={form.vin} onChange={(event) => setForm((current) => ({ ...current, vin: event.target.value }))} />
              <Input type="number" placeholder="Latitude" value={form.latitude} onChange={(event) => setForm((current) => ({ ...current, latitude: Number(event.target.value) }))} />
              <Input type="number" placeholder="Longitude" value={form.longitude} onChange={(event) => setForm((current) => ({ ...current, longitude: Number(event.target.value) }))} />
              <div className="md:col-span-2 flex flex-wrap gap-3">
                <Button type="submit" disabled={createDeviceMutation.isPending}>
                  <PlusCircle className="size-4" />
                  Register asset
                </Button>
                <Button type="button" variant="secondary" onClick={() => setForm(defaultForm)}>
                  Reset form
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stack controls</CardTitle>
            <CardDescription>Run a direct simulator burst or export an operator-ready CSV snapshot.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button onClick={() => simulateMutation.mutate()} disabled={simulateMutation.isPending}>
              <Play className="size-4" />
              Run 12-record burst
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <Download className="size-4" />
              Export report
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recently tracked assets</CardTitle>
          <CardDescription>High-signal operational inventory for admin verification.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.items.slice(0, 8).map((device) => (
            <div key={device.id} className="rounded-2xl border border-white/8 bg-white/4 p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-50">{device.name}</p>
                  <p className="mt-1 text-sm text-slate-400">{device.fleet_name} • {device.asset_type}</p>
                </div>
                <span className="text-sm font-semibold text-cyan-200">{device.health_score.toFixed(1)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
