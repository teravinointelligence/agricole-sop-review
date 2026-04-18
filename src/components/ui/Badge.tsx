import { ReactNode } from 'react'

// ── Status variants ────────────────────────────────────────────────────────
export type StatusVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'info'

// ── Checklist type variants ────────────────────────────────────────────────
export type TypeVariant = 'apertura' | 'cierre' | 'diario' | 'semanal' | 'protocolo'

export type BadgeVariant = StatusVariant | TypeVariant

interface BadgeProps {
  variant: BadgeVariant
  children: ReactNode
  className?: string
}

const STYLES: Record<BadgeVariant, string> = {
  // Status
  success:  'bg-ds-success-bg  text-ds-success',
  warning:  'bg-ds-warning-bg  text-ds-warning',
  danger:   'bg-ds-danger-bg   text-ds-danger',
  neutral:  'bg-ds-neutral-bg  text-ds-neutral',
  info:     'bg-ds-success-bg  text-ds-brand',
  // Checklist types
  apertura: 'bg-ds-apertura-bg text-ds-apertura',
  cierre:   'bg-ds-cierre-bg   text-ds-cierre',
  diario:   'bg-ds-diario-bg   text-ds-diario',
  semanal:  'bg-ds-semanal-bg  text-ds-semanal',
  protocolo:'bg-ds-protocolo-bg text-ds-protocolo',
}

export function Badge({ variant, children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-ds-pill font-ds-sans text-ds-11 font-medium ${STYLES[variant]} ${className}`}
    >
      {children}
    </span>
  )
}
