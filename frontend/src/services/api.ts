import type {
  AlertItem,
  AnalyticsResponse,
  CreateDeviceInput,
  DashboardOverview,
  DeviceDetail,
  DeviceListResponse,
  EventItem,
} from '@/types/api'
import {
  createDevice as createDemoDevice,
  exportCsv as exportDemoCsv,
  getAlerts as getDemoAlerts,
  getAnalytics as getDemoAnalytics,
  getDeviceDetail as getDemoDeviceDetail,
  getDevices as getDemoDevices,
  getEvents as getDemoEvents,
  getOverview as getDemoOverview,
  runSimulation as runDemoSimulation,
} from '@/services/demo-api'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8000'
const API_FALLBACK_ENABLED = (import.meta.env.VITE_API_FALLBACK as string | undefined) !== 'false'

type RequestOptions = RequestInit & {
  fallback?: () => Promise<any>
}

async function requestJson<T>(path: string, options?: RequestOptions): Promise<T> {
  const fallback = options?.fallback
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
    })
    if (!response.ok) {
      const message = await response.text()
      throw new Error(message || `Request failed for ${path}`)
    }
    return (await response.json()) as T
  } catch (error) {
    if (API_FALLBACK_ENABLED && fallback) {
      return fallback()
    }
    throw error
  }
}

async function requestText(path: string, options?: RequestOptions): Promise<string> {
  const fallback = options?.fallback
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, options)
    if (!response.ok) {
      throw new Error(await response.text())
    }
    return await response.text()
  } catch (error) {
    if (API_FALLBACK_ENABLED && fallback) {
      return fallback()
    }
    throw error
  }
}

export const api = {
  getOverview(range = '24h') {
    return requestJson<DashboardOverview>(`/api/v1/dashboard/overview?range=${range}`, {
      fallback: () => getDemoOverview(),
    })
  },
  getAnalytics(range = '7d') {
    return requestJson<AnalyticsResponse>(`/api/v1/dashboard/analytics?range=${range}`, {
      fallback: () => getDemoAnalytics(),
    })
  },
  getDevices(filters?: { search?: string; status?: string; fleetId?: string }) {
    const params = new URLSearchParams()
    if (filters?.search) params.set('search', filters.search)
    if (filters?.status) params.set('status', filters.status)
    if (filters?.fleetId) params.set('fleet_id', filters.fleetId)
    const query = params.toString()
    return requestJson<DeviceListResponse>(`/api/v1/devices${query ? `?${query}` : ''}`, {
      fallback: () => getDemoDevices(filters),
    })
  },
  getDeviceDetail(deviceId: string, range = '24h') {
    return requestJson<DeviceDetail>(`/api/v1/devices/${deviceId}?range=${range}`, {
      fallback: () => getDemoDeviceDetail(deviceId),
    })
  },
  getAlerts(filters?: { range?: string; severity?: string; status?: string; deviceId?: string }) {
    const params = new URLSearchParams()
    if (filters?.range) params.set('range', filters.range)
    if (filters?.severity) params.set('severity', filters.severity)
    if (filters?.status) params.set('status', filters.status)
    if (filters?.deviceId) params.set('device_id', filters.deviceId)
    const query = params.toString()
    return requestJson<AlertItem[]>(`/api/v1/dashboard/alerts${query ? `?${query}` : ''}`, {
      fallback: () => getDemoAlerts(filters),
    })
  },
  getEvents(filters?: { range?: string; deviceId?: string }) {
    const params = new URLSearchParams()
    if (filters?.range) params.set('range', filters.range)
    if (filters?.deviceId) params.set('device_id', filters.deviceId)
    const query = params.toString()
    return requestJson<EventItem[]>(`/api/v1/dashboard/events${query ? `?${query}` : ''}`, {
      fallback: () => getDemoEvents(filters),
    })
  },
  createDevice(payload: CreateDeviceInput) {
    return requestJson(`/api/v1/devices`, {
      method: 'POST',
      body: JSON.stringify(payload),
      fallback: () => createDemoDevice(payload),
    })
  },
  runSimulation(iterations: number) {
    return requestJson<{ records: number; alerts: number }>(`/api/v1/demo/simulate`, {
      method: 'POST',
      body: JSON.stringify({ iterations, interval_seconds: 0, via: 'direct' }),
      fallback: () => runDemoSimulation(iterations),
    })
  },
  exportReport(range = '7d') {
    return requestText(`/api/v1/dashboard/reports/export?range=${range}`, {
      fallback: () => exportDemoCsv(),
    })
  },
}
