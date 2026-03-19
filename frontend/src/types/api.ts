export type TrendPoint = {
  label: string
  value: number
  secondary_value?: number | null
}

export type BreakdownItem = {
  label: string
  value: number
  color: string
}

export type MetricCard = {
  label: string
  value: string
  change: string
  trend: 'positive' | 'warning' | 'negative' | 'neutral' | string
}

export type Fleet = {
  id: string
  name: string
  owner_name: string
  region: string
  industry: string
  status: string
  created_at: string
}

export type DeviceCard = {
  id: string
  fleet_id: string
  fleet_name: string
  name: string
  external_id: string
  device_kind: string
  asset_type: string
  owner_name: string
  status: string
  location_name: string
  latitude: number
  longitude: number
  firmware_version: string
  serial_number: string
  vin?: string | null
  last_seen_at?: string | null
  odometer_km: number
  runtime_hours: number
  health_score: number
  active_alerts: number
}

export type TelemetryPoint = {
  id: number
  device_id: string
  recorded_at: string
  speed_kph: number
  battery_pct?: number | null
  fuel_pct?: number | null
  engine_temp_c: number
  ambient_temp_c: number
  motor_temp_c?: number | null
  engine_rpm?: number | null
  vibration_mm_s?: number | null
  tire_pressure_psi?: number | null
  voltage_v?: number | null
  current_a?: number | null
  charge_rate_kw?: number | null
  latitude: number
  longitude: number
  odometer_km: number
  runtime_hours: number
  signal_strength_dbm?: number | null
  source: string
}

export type AlertItem = {
  id: string
  device_id: string
  device_name: string
  rule_type: string
  severity: string
  status: string
  title: string
  description: string
  metric_name?: string | null
  metric_value?: number | null
  threshold_value?: number | null
  triggered_at: string
  resolved_at?: string | null
}

export type EventItem = {
  id: string
  device_id: string
  device_name: string
  event_type: string
  category: string
  severity: string
  occurred_at: string
  summary: string
  details: string
  payload?: Record<string, unknown> | null
}

export type MaintenanceInsight = {
  id: string
  device_id: string
  device_name: string
  created_at: string
  health_score: number
  service_due_in_km?: number | null
  service_due_in_hours?: number | null
  next_service_in_days?: number | null
  predicted_fault?: string | null
  recommendation: string
  uptime_ratio_7d: number
  avg_daily_usage_km: number
}

export type MapPoint = {
  id: string
  name: string
  latitude: number
  longitude: number
  status: string
  health_score: number
  location_name: string
  fleet_name: string
  asset_type: string
}

export type DashboardOverview = {
  generated_at: string
  range_label: string
  metrics: MetricCard[]
  status_breakdown: BreakdownItem[]
  severity_breakdown: BreakdownItem[]
  fleet_health: TrendPoint[]
  usage_trend: TrendPoint[]
  alert_trend: TrendPoint[]
  live_map: MapPoint[]
  active_alerts: AlertItem[]
  spotlight_devices: DeviceCard[]
  maintenance_queue: MaintenanceInsight[]
}

export type DeviceDetail = {
  device: DeviceCard
  telemetry: TelemetryPoint[]
  route: MapPoint[]
  alerts: AlertItem[]
  timeline: EventItem[]
  maintenance?: MaintenanceInsight | null
}

export type DeviceListResponse = {
  items: DeviceCard[]
  fleets: Fleet[]
  total: number
}

export type AnalyticsResponse = {
  generated_at: string
  uptime_pct: number
  avg_daily_usage_km: number
  avg_health_score: number
  active_alerts: number
  fault_trend: TrendPoint[]
  fleet_scores: TrendPoint[]
}

export type CreateDeviceInput = {
  fleet_id: string
  name: string
  external_id: string
  device_kind: string
  asset_type: string
  owner_name: string
  location_name: string
  latitude: number
  longitude: number
  firmware_version: string
  serial_number: string
  vin?: string
  service_interval_km: number
  service_interval_hours: number
}
