import { motion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { MetricCard as MetricCardData } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const iconByTrend = {
  positive: ArrowUpRight,
  warning: Minus,
  negative: ArrowDownRight,
  neutral: Minus,
}

export function MetricCard({ metric, index }: { metric: MetricCardData; index: number }) {
  const TrendIcon = iconByTrend[metric.trend as keyof typeof iconByTrend] ?? Minus
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
    >
      <Card>
        <CardHeader className="pb-3">
          <div className="eyebrow">{metric.label}</div>
          <CardTitle className="metric-value">{metric.value}</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center gap-2 text-sm text-slate-400">
          <TrendIcon className="size-4 text-cyan-300" />
          <span>{metric.change}</span>
        </CardContent>
      </Card>
    </motion.div>
  )
}
