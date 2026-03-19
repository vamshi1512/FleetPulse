import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva('inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]', {
  variants: {
    variant: {
      default: 'bg-white/8 text-slate-200',
      healthy: 'bg-cyan-400/12 text-cyan-200',
      warning: 'bg-amber-400/14 text-amber-200',
      critical: 'bg-rose-400/14 text-rose-200',
      offline: 'bg-slate-400/14 text-slate-200',
      success: 'bg-emerald-400/14 text-emerald-200',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
})

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />
}
