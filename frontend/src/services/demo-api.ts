import type {
  AlertItem,
  AnalyticsResponse,
  CreateDeviceInput,
  DashboardOverview,
  DeviceCard,
  DeviceDetail,
  DeviceListResponse,
  EventItem,
  Fleet,
  MaintenanceInsight,
  MapPoint,
  TelemetryPoint,
  TrendPoint,
} from '@/types/api'

const startedAt = new Date('2026-03-19T08:00:00Z')

const fleets: Fleet[] = [
  {
    id: 'fleet-arctic',
    name: 'Arctic Linehaul',
    owner_name: 'Arcturus Mobility',
    region: 'Nordics',
    industry: 'Logistics',
    status: 'active',
    created_at: startedAt.toISOString(),
  },
  {
    id: 'fleet-gridforge',
    name: 'GridForge Field Ops',
    owner_name: 'GridForge Energy',
    region: 'DACH',
    industry: 'Industrial',
    status: 'active',
    created_at: startedAt.toISOString(),
  },
  {
    id: 'fleet-polar',
    name: 'Polar Cold Chain',
    owner_name: 'Northstar Foods',
    region: 'Benelux',
    industry: 'Refrigerated transport',
    status: 'active',
    created_at: startedAt.toISOString(),
  },
]

const devices: DeviceCard[] = [
  {
    id: 'dev-alh-204',
    fleet_id: 'fleet-arctic',
    fleet_name: 'Arctic Linehaul',
    name: 'ALH-204',
    external_id: 'veh-alh-204',
    device_kind: 'vehicle',
    asset_type: 'EV tractor',
    owner_name: 'Arcturus Mobility',
    status: 'healthy',
    location_name: 'Stockholm',
    latitude: 59.362,
    longitude: 18.101,
    firmware_version: '2026.3.1',
    serial_number: 'FP-ALH-204',
    vin: 'YS2R4X20005399411',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 24812,
    runtime_hours: 342,
    health_score: 94.2,
    active_alerts: 0,
  },
  {
    id: 'dev-alh-311',
    fleet_id: 'fleet-arctic',
    fleet_name: 'Arctic Linehaul',
    name: 'ALH-311',
    external_id: 'veh-alh-311',
    device_kind: 'vehicle',
    asset_type: 'Diesel truck',
    owner_name: 'Arcturus Mobility',
    status: 'critical',
    location_name: 'Gothenburg',
    latitude: 57.721,
    longitude: 12.006,
    firmware_version: '2026.3.0',
    serial_number: 'FP-ALH-311',
    vin: 'YS2R6X20005399427',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 38229,
    runtime_hours: 402,
    health_score: 52.8,
    active_alerts: 2,
  },
  {
    id: 'dev-gf-7',
    fleet_id: 'fleet-gridforge',
    fleet_name: 'GridForge Field Ops',
    name: 'GF-Plant-7',
    external_id: 'ind-gf-7',
    device_kind: 'device',
    asset_type: 'Generator',
    owner_name: 'GridForge Energy',
    status: 'warning',
    location_name: 'Hamburg',
    latitude: 53.558,
    longitude: 10.011,
    firmware_version: '2026.2.9',
    serial_number: 'FP-GFO-007',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 940,
    runtime_hours: 516,
    health_score: 74.6,
    active_alerts: 1,
  },
  {
    id: 'dev-gf-9',
    fleet_id: 'fleet-gridforge',
    fleet_name: 'GridForge Field Ops',
    name: 'GF-Plant-9',
    external_id: 'ind-gf-9',
    device_kind: 'device',
    asset_type: 'Compressor',
    owner_name: 'GridForge Energy',
    status: 'warning',
    location_name: 'Berlin',
    latitude: 52.512,
    longitude: 13.422,
    firmware_version: '2026.2.7',
    serial_number: 'FP-GFO-009',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 1020,
    runtime_hours: 484,
    health_score: 68.9,
    active_alerts: 1,
  },
  {
    id: 'dev-pcc-88',
    fleet_id: 'fleet-polar',
    fleet_name: 'Polar Cold Chain',
    name: 'PCC-88',
    external_id: 'veh-pcc-88',
    device_kind: 'vehicle',
    asset_type: 'Reefer truck',
    owner_name: 'Northstar Foods',
    status: 'healthy',
    location_name: 'Amsterdam',
    latitude: 52.351,
    longitude: 4.927,
    firmware_version: '2026.3.1',
    serial_number: 'FP-PCC-088',
    vin: 'VF64A20005399101',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 21389,
    runtime_hours: 318,
    health_score: 91.4,
    active_alerts: 0,
  },
  {
    id: 'dev-pcc-34',
    fleet_id: 'fleet-polar',
    fleet_name: 'Polar Cold Chain',
    name: 'PCC-34',
    external_id: 'veh-pcc-34',
    device_kind: 'vehicle',
    asset_type: 'Reefer van',
    owner_name: 'Northstar Foods',
    status: 'warning',
    location_name: 'Rotterdam',
    latitude: 51.919,
    longitude: 4.491,
    firmware_version: '2026.3.0',
    serial_number: 'FP-PCC-034',
    vin: 'VF64A20005399117',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 19220,
    runtime_hours: 289,
    health_score: 72.7,
    active_alerts: 1,
  },
  {
    id: 'dev-pcc-41',
    fleet_id: 'fleet-polar',
    fleet_name: 'Polar Cold Chain',
    name: 'PCC-41',
    external_id: 'veh-pcc-41',
    device_kind: 'vehicle',
    asset_type: 'Electric van',
    owner_name: 'Northstar Foods',
    status: 'critical',
    location_name: 'Utrecht',
    latitude: 52.095,
    longitude: 5.142,
    firmware_version: '2026.3.0',
    serial_number: 'FP-PCC-041',
    vin: 'VF64A20005399122',
    last_seen_at: startedAt.toISOString(),
    odometer_km: 16710,
    runtime_hours: 261,
    health_score: 49.1,
    active_alerts: 2,
  },
  {
    id: 'dev-pcc-hub-1',
    fleet_id: 'fleet-polar',
    fleet_name: 'Polar Cold Chain',
    name: 'PCC-Hub-1',
    external_id: 'ind-pcc-hub-1',
    device_kind: 'device',
    asset_type: 'Cold store sensor',
    owner_name: 'Northstar Foods',
    status: 'offline',
    location_name: 'Antwerp',
    latitude: 51.223,
    longitude: 4.425,
    firmware_version: '2026.2.5',
    serial_number: 'FP-PCC-HUB1',
    last_seen_at: '2026-03-19T06:55:00Z',
    odometer_km: 180,
    runtime_hours: 540,
    health_score: 61.3,
    active_alerts: 1,
  },
]

const activeAlerts: AlertItem[] = [
  {
    id: 'alert-overheat-alh-311',
    device_id: 'dev-alh-311',
    device_name: 'ALH-311',
    rule_type: 'overheat',
    severity: 'critical',
    status: 'active',
    title: 'Thermal ceiling breached',
    description: 'Peak system temperature reached 101.8C on the last route segment.',
    metric_name: 'temperature_c',
    metric_value: 101.8,
    threshold_value: 92,
    triggered_at: '2026-03-19T07:52:00Z',
  },
  {
    id: 'alert-vibration-alh-311',
    device_id: 'dev-alh-311',
    device_name: 'ALH-311',
    rule_type: 'abnormal_reading',
    severity: 'warning',
    status: 'active',
    title: 'Sensor anomaly detected',
    description: 'Chassis vibration remains above expected linehaul baseline.',
    metric_name: 'vibration_mm_s',
    metric_value: 8.4,
    threshold_value: 7.5,
    triggered_at: '2026-03-19T07:58:00Z',
  },
  {
    id: 'alert-low-signal-gf-9',
    device_id: 'dev-gf-9',
    device_name: 'GF-Plant-9',
    rule_type: 'abnormal_reading',
    severity: 'warning',
    status: 'active',
    title: 'Sensor anomaly detected',
    description: 'Compressor telemetry link quality degraded across the last five samples.',
    metric_name: 'signal_strength_dbm',
    metric_value: -119,
    threshold_value: -115,
    triggered_at: '2026-03-19T07:35:00Z',
  },
  {
    id: 'alert-service-gf-7',
    device_id: 'dev-gf-7',
    device_name: 'GF-Plant-7',
    rule_type: 'low_energy',
    severity: 'warning',
    status: 'active',
    title: 'Energy reserve is low',
    description: 'Generator reserve fuel dipped below the operating margin.',
    metric_name: 'fuel_pct',
    metric_value: 14.2,
    threshold_value: 15,
    triggered_at: '2026-03-19T07:41:00Z',
  },
  {
    id: 'alert-low-battery-pcc-41',
    device_id: 'dev-pcc-41',
    device_name: 'PCC-41',
    rule_type: 'low_energy',
    severity: 'critical',
    status: 'active',
    title: 'Energy reserve is low',
    description: 'Battery reserve is inside the final dispatch band.',
    metric_name: 'battery_pct',
    metric_value: 9.4,
    threshold_value: 22,
    triggered_at: '2026-03-19T07:49:00Z',
  },
  {
    id: 'alert-reefer-pcc-34',
    device_id: 'dev-pcc-34',
    device_name: 'PCC-34',
    rule_type: 'abnormal_reading',
    severity: 'warning',
    status: 'active',
    title: 'Sensor anomaly detected',
    description: 'Reefer compartment is drifting above target temperature.',
    metric_name: 'temperature_c',
    metric_value: 8.8,
    threshold_value: 6.0,
    triggered_at: '2026-03-19T07:29:00Z',
  },
  {
    id: 'alert-offline-pcc-hub',
    device_id: 'dev-pcc-hub-1',
    device_name: 'PCC-Hub-1',
    rule_type: 'offline_device',
    severity: 'critical',
    status: 'active',
    title: 'Device heartbeat lost',
    description: 'No telemetry heartbeat has landed inside the 15 minute SLA.',
    metric_name: 'minutes_since_last_seen',
    metric_value: 65,
    threshold_value: 15,
    triggered_at: '2026-03-19T07:10:00Z',
  },
]

const maintenanceInsights: MaintenanceInsight[] = devices.map((device, index) => ({
  id: `insight-${device.id}`,
  device_id: device.id,
  device_name: device.name,
  created_at: startedAt.toISOString(),
  health_score: device.health_score,
  service_due_in_km: Math.max(220, 2500 - index * 250),
  service_due_in_hours: Math.max(8, 70 - index * 6),
  next_service_in_days: Math.max(2, 18 - index * 2),
  predicted_fault:
    device.status === 'critical' ? 'Cooling circuit drift' : device.status === 'warning' ? 'Service window approaching' : 'Nominal',
  recommendation:
    device.status === 'critical'
      ? 'Route to maintenance after the current assignment and inspect thermal management.'
      : 'Monitor trend and schedule preventive service before the due threshold.',
  uptime_ratio_7d: device.status === 'offline' ? 0.82 : 0.97,
  avg_daily_usage_km: 182 - index * 11,
}))

const events: EventItem[] = [
  {
    id: 'evt-1',
    device_id: 'dev-alh-311',
    device_name: 'ALH-311',
    event_type: 'alert_triggered',
    category: 'overheat',
    severity: 'critical',
    occurred_at: '2026-03-19T07:52:00Z',
    summary: 'Thermal ceiling breached',
    details: 'Cooling loop drifted above the acceptable envelope.',
  },
  {
    id: 'evt-2',
    device_id: 'dev-pcc-41',
    device_name: 'PCC-41',
    event_type: 'alert_triggered',
    category: 'low_energy',
    severity: 'critical',
    occurred_at: '2026-03-19T07:49:00Z',
    summary: 'Battery reserve entered critical band',
    details: 'Recommend dispatching the vehicle to the nearest charging point.',
  },
  {
    id: 'evt-3',
    device_id: 'dev-pcc-hub-1',
    device_name: 'PCC-Hub-1',
    event_type: 'alert_triggered',
    category: 'offline_device',
    severity: 'critical',
    occurred_at: '2026-03-19T07:10:00Z',
    summary: 'Cold-store sensor marked offline',
    details: 'Heartbeats stopped after the overnight maintenance window.',
  },
  {
    id: 'evt-4',
    device_id: 'dev-gf-7',
    device_name: 'GF-Plant-7',
    event_type: 'service_due',
    category: 'maintenance',
    severity: 'warning',
    occurred_at: '2026-03-19T06:30:00Z',
    summary: 'Generator service window approaching',
    details: 'Plan a service visit within the next 4 operating days.',
  },
]

function buildTelemetry(device: DeviceCard, batteryPowered: boolean, seed: number): TelemetryPoint[] {
  const points: TelemetryPoint[] = []
  for (let index = 0; index < 30; index += 1) {
    const minutesAgo = (29 - index) * 45
    const timestamp = new Date(startedAt.getTime() - minutesAgo * 60_000)
    const wave = Math.sin((index + seed) / 3)
    const speedBase = device.device_kind === 'vehicle' ? 48 : 12
    const speed = Math.max(0, speedBase + wave * 14)
    const battery = batteryPowered ? Math.max(8, 78 - index * 1.8 + wave * 6) : null
    const fuel = !batteryPowered && device.device_kind === 'vehicle' ? Math.max(10, 70 - index * 1.3 + wave * 5) : null
    const engineTemp = 68 + Math.abs(wave) * 16 + (device.status === 'critical' ? 16 : 0)
    points.push({
      id: seed * 100 + index,
      device_id: device.id,
      recorded_at: timestamp.toISOString(),
      speed_kph: Number(speed.toFixed(1)),
      battery_pct: battery ? Number(battery.toFixed(1)) : null,
      fuel_pct: fuel ? Number(fuel.toFixed(1)) : null,
      engine_temp_c: Number(engineTemp.toFixed(1)),
      ambient_temp_c: Number((9 + wave * 4).toFixed(1)),
      motor_temp_c: batteryPowered ? Number((engineTemp - 3).toFixed(1)) : null,
      engine_rpm: Number((850 + speed * 26).toFixed(1)),
      vibration_mm_s: Number((3 + Math.abs(wave) * 2.4 + (device.status === 'critical' ? 2.2 : 0)).toFixed(1)),
      tire_pressure_psi: device.device_kind === 'vehicle' ? Number((35 + wave).toFixed(1)) : null,
      voltage_v: batteryPowered ? Number((396 + wave * 6).toFixed(1)) : 24.1,
      current_a: Number((28 + speed * 0.9).toFixed(1)),
      charge_rate_kw: batteryPowered && speed < 12 ? 28 : 0,
      latitude: Number((device.latitude + wave * 0.02).toFixed(5)),
      longitude: Number((device.longitude + Math.cos((index + seed) / 3) * 0.02).toFixed(5)),
      odometer_km: Number((device.odometer_km - (29 - index) * (speed / 4)).toFixed(1)),
      runtime_hours: Number((device.runtime_hours - (29 - index) * 0.18).toFixed(1)),
      signal_strength_dbm: Number((-88 - Math.abs(wave) * 12).toFixed(1)),
      source: 'demo',
    })
  }
  return points
}

const telemetryByDevice: Record<string, TelemetryPoint[]> = Object.fromEntries(
  devices.map((device, index) => [device.id, buildTelemetry(device, device.asset_type.includes('Electric') || device.asset_type.includes('EV'), index + 1)]),
)

function getFleetScores(): TrendPoint[] {
  return fleets.map((fleet) => {
    const fleetDevices = devices.filter((device) => device.fleet_id === fleet.id)
    const score = fleetDevices.reduce((total, device) => total + device.health_score, 0) / fleetDevices.length
    return { label: fleet.name, value: Number(score.toFixed(1)) }
  })
}

function usageSeries(): TrendPoint[] {
  return Array.from({ length: 8 }, (_, index) => ({
    label: `${index * 3}:00`,
    value: Number((42 + Math.sin(index / 2) * 10).toFixed(1)),
    secondary_value: Number((61 - index * 2.4).toFixed(1)),
  }))
}

function alertSeries(): TrendPoint[] {
  return [
    { label: '12 Mar', value: 3 },
    { label: '13 Mar', value: 4 },
    { label: '14 Mar', value: 6 },
    { label: '15 Mar', value: 4 },
    { label: '16 Mar', value: 7 },
    { label: '17 Mar', value: 5 },
    { label: '18 Mar', value: 8 },
    { label: '19 Mar', value: 6 },
  ]
}

function buildOverview(): DashboardOverview {
  const healthyCount = devices.filter((device) => device.status === 'healthy').length
  const uptime = ((devices.filter((device) => device.status !== 'offline').length / devices.length) * 100).toFixed(1)
  const meanHealth = (
    devices.reduce((total, device) => total + device.health_score, 0) / devices.length
  ).toFixed(1)
  const avgUsage = (
    maintenanceInsights.reduce((total, insight) => total + insight.avg_daily_usage_km, 0) / maintenanceInsights.length
  ).toFixed(1)

  return {
    generated_at: startedAt.toISOString(),
    range_label: '24h',
    metrics: [
      { label: 'Tracked assets', value: String(devices.length), change: `${healthyCount} healthy`, trend: 'positive' },
      { label: 'Fleet uptime', value: `${uptime}%`, change: '1 offline', trend: 'warning' },
      { label: 'Mean health score', value: meanHealth, change: '2 critical assets', trend: 'warning' },
      { label: 'Avg daily usage', value: `${avgUsage} km`, change: `${activeAlerts.length} active alerts`, trend: 'neutral' },
    ],
    status_breakdown: [
      { label: 'Healthy', value: healthyCount, color: '#22d3ee' },
      { label: 'Warning', value: devices.filter((device) => device.status === 'warning').length, color: '#f59e0b' },
      { label: 'Critical', value: devices.filter((device) => device.status === 'critical').length, color: '#fb7185' },
      { label: 'Offline', value: devices.filter((device) => device.status === 'offline').length, color: '#94a3b8' },
    ],
    severity_breakdown: [
      { label: 'Warning', value: activeAlerts.filter((alert) => alert.severity === 'warning').length, color: '#f59e0b' },
      { label: 'Critical', value: activeAlerts.filter((alert) => alert.severity === 'critical').length, color: '#fb7185' },
    ],
    fleet_health: getFleetScores(),
    usage_trend: usageSeries(),
    alert_trend: alertSeries(),
    live_map: devices.slice(0, 8).map((device) => ({
      id: device.id,
      name: device.name,
      latitude: device.latitude,
      longitude: device.longitude,
      status: device.status,
      health_score: device.health_score,
      location_name: device.location_name,
      fleet_name: device.fleet_name,
      asset_type: device.asset_type,
    })),
    active_alerts: activeAlerts,
    spotlight_devices: [...devices].sort((a, b) => a.health_score - b.health_score).slice(0, 5),
    maintenance_queue: [...maintenanceInsights].sort((a, b) => (a.next_service_in_days ?? 999) - (b.next_service_in_days ?? 999)).slice(0, 6),
  }
}

export async function getOverview(): Promise<DashboardOverview> {
  return structuredClone(buildOverview())
}

export async function getAnalytics(): Promise<AnalyticsResponse> {
  return {
    generated_at: startedAt.toISOString(),
    uptime_pct: 87.5,
    avg_daily_usage_km: 146.8,
    avg_health_score: 70.6,
    active_alerts: activeAlerts.length,
    fault_trend: alertSeries(),
    fleet_scores: getFleetScores(),
  }
}

export async function getDevices(filters?: { search?: string; status?: string; fleetId?: string }): Promise<DeviceListResponse> {
  let filtered = [...devices]
  if (filters?.search) {
    const term = filters.search.toLowerCase()
    filtered = filtered.filter(
      (device) =>
        device.name.toLowerCase().includes(term) ||
        device.external_id.toLowerCase().includes(term) ||
        device.asset_type.toLowerCase().includes(term),
    )
  }
  if (filters?.status) {
    filtered = filtered.filter((device) => device.status === filters.status)
  }
  if (filters?.fleetId) {
    filtered = filtered.filter((device) => device.fleet_id === filters.fleetId)
  }
  return {
    items: structuredClone(filtered),
    fleets: structuredClone(fleets),
    total: filtered.length,
  }
}

export async function getAlerts(filters?: { severity?: string; status?: string; deviceId?: string }): Promise<AlertItem[]> {
  return structuredClone(
    activeAlerts.filter((alert) => {
      if (filters?.severity && alert.severity !== filters.severity) return false
      if (filters?.status && alert.status !== filters.status) return false
      if (filters?.deviceId && alert.device_id !== filters.deviceId) return false
      return true
    }),
  )
}

export async function getEvents(filters?: { deviceId?: string }): Promise<EventItem[]> {
  return structuredClone(events.filter((event) => (filters?.deviceId ? event.device_id === filters.deviceId : true)))
}

export async function getDeviceDetail(deviceId: string): Promise<DeviceDetail> {
  const device = devices.find((item) => item.id === deviceId) ?? devices[0]
  const telemetry = telemetryByDevice[device.id]
  const route: MapPoint[] = telemetry.slice(-10).map((point, index) => ({
    id: `${device.id}-route-${index}`,
    name: device.name,
    latitude: point.latitude,
    longitude: point.longitude,
    status: device.status,
    health_score: device.health_score,
    location_name: device.location_name,
    fleet_name: device.fleet_name,
    asset_type: device.asset_type,
  }))
  return {
    device: structuredClone(device),
    telemetry: structuredClone(telemetry),
    route,
    alerts: structuredClone(activeAlerts.filter((alert) => alert.device_id === device.id)),
    timeline: structuredClone(events.filter((event) => event.device_id === device.id)),
    maintenance: structuredClone(maintenanceInsights.find((item) => item.device_id === device.id) ?? maintenanceInsights[0]),
  }
}

export async function createDevice(input: CreateDeviceInput): Promise<DeviceCard> {
  const fleet = fleets.find((item) => item.id === input.fleet_id) ?? fleets[0]
  const created: DeviceCard = {
    id: `demo-${crypto.randomUUID()}`,
    fleet_id: input.fleet_id,
    fleet_name: fleet.name,
    name: input.name,
    external_id: input.external_id,
    device_kind: input.device_kind,
    asset_type: input.asset_type,
    owner_name: input.owner_name,
    status: 'healthy',
    location_name: input.location_name,
    latitude: input.latitude,
    longitude: input.longitude,
    firmware_version: input.firmware_version,
    serial_number: input.serial_number,
    vin: input.vin,
    last_seen_at: startedAt.toISOString(),
    odometer_km: 0,
    runtime_hours: 0,
    health_score: 98,
    active_alerts: 0,
  }
  devices.unshift(created)
  telemetryByDevice[created.id] = buildTelemetry(created, input.asset_type.includes('Electric') || input.asset_type.includes('EV'), devices.length + 2)
  maintenanceInsights.unshift({
    id: `insight-${created.id}`,
    device_id: created.id,
    device_name: created.name,
    created_at: startedAt.toISOString(),
    health_score: 98,
    service_due_in_km: input.service_interval_km,
    service_due_in_hours: input.service_interval_hours,
    next_service_in_days: 24,
    predicted_fault: 'Nominal',
    recommendation: 'Baseline telemetry is normal. Continue monitoring.',
    uptime_ratio_7d: 1,
    avg_daily_usage_km: 0,
  })
  return structuredClone(created)
}

export async function runSimulation(iterations: number): Promise<{ records: number; alerts: number }> {
  return { records: iterations * devices.length, alerts: 2 }
}

export async function exportCsv(): Promise<string> {
  const rows = ['device_id,name,fleet,status,health_score,active_alerts']
  devices.forEach((device) => {
    rows.push([device.id, device.name, device.fleet_name, device.status, device.health_score, device.active_alerts].join(','))
  })
  return rows.join('\n')
}
