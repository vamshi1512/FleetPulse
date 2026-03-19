import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { BreakdownItem, TrendPoint } from '@/types/api'

const axisStyle = {
  stroke: 'rgba(148, 163, 184, 0.55)',
  fontSize: 12,
}

const gridStyle = {
  stroke: 'rgba(148, 163, 184, 0.08)',
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-2xl border border-white/10 bg-slate-950/95 px-3 py-2 shadow-glow">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="mt-1 text-sm text-slate-200">
          {entry.name}: {entry.value}
        </div>
      ))}
    </div>
  )
}

export function FleetHealthChart({ data }: { data: TrendPoint[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Fleet health score</CardTitle>
        <CardDescription>Average health score by fleet operating group.</CardDescription>
      </CardHeader>
      <CardContent className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} {...gridStyle} />
            <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="value" radius={[12, 12, 0, 0]} fill="rgba(34, 211, 238, 0.85)" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function UsageTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Usage tempo</CardTitle>
        <CardDescription>Average speed over time with battery reserve overlay.</CardDescription>
      </CardHeader>
      <CardContent className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="usage" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.05} />
              </linearGradient>
              <linearGradient id="battery" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} {...gridStyle} />
            <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Area type="monotone" dataKey="value" name="Speed (kph)" stroke="#22d3ee" fill="url(#usage)" strokeWidth={2.2} />
            <Area type="monotone" dataKey="secondary_value" name="Battery (%)" stroke="#34d399" fill="url(#battery)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function AlertTrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Alert trend</CardTitle>
        <CardDescription>Triggered alert volume across the trailing observation window.</CardDescription>
      </CardHeader>
      <CardContent className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid vertical={false} {...gridStyle} />
            <XAxis dataKey="label" tick={axisStyle} axisLine={false} tickLine={false} />
            <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip />} />
            <Bar dataKey="value" radius={[12, 12, 0, 0]}>
              {data.map((entry) => (
                <Cell key={entry.label} fill={entry.value >= 7 ? '#fb7185' : '#f59e0b'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function BreakdownChart({
  data,
  title,
  description,
}: {
  data: BreakdownItem[]
  title: string
  description: string
}) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[180px_1fr]">
        <div className="h-[180px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="label" innerRadius={54} outerRadius={80} paddingAngle={4}>
                {data.map((item) => (
                  <Cell key={item.label} fill={item.color} />
                ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-3">
          {data.map((item) => (
            <div key={item.label} className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="size-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-sm text-slate-200">{item.label}</span>
              </div>
              <span className="text-sm font-semibold text-slate-50">{item.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
