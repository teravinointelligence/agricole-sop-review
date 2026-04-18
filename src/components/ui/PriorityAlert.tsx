interface ActionProps {
  label: string
  onClick: () => void
}

interface PriorityAlertProps {
  variant: 'warning' | 'danger'
  title: string
  description?: string
  action?: ActionProps
  onDismiss?: () => void
}

const STYLES = {
  warning: {
    wrapper: 'bg-ds-warning-bg border-ds-warning-mid',
    icon:    '⚠️',
    title:   'text-ds-warning',
    desc:    'text-ds-text-2',
    action:  'text-ds-warning',
  },
  danger: {
    wrapper: 'bg-ds-danger-bg border-ds-danger-mid',
    icon:    '🚨',
    title:   'text-ds-danger',
    desc:    'text-ds-text-2',
    action:  'text-ds-danger',
  },
} as const

export function PriorityAlert({
  variant,
  title,
  description,
  action,
  onDismiss,
}: PriorityAlertProps) {
  const s = STYLES[variant]

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 rounded-ds-md border font-ds-sans ${s.wrapper}`}
      role="alert"
    >
      <span className="text-ds-15 shrink-0 mt-px" aria-hidden="true">{s.icon}</span>

      <div className="flex-1 min-w-0">
        <p className={`text-ds-13 font-medium ${s.title}`}>{title}</p>

        {description && (
          <p className={`text-ds-12 font-normal ${s.desc} mt-0.5`}>{description}</p>
        )}

        {action && (
          <button
            onClick={action.onClick}
            className={`text-ds-12 font-medium ${s.action} underline mt-1.5`}
          >
            {action.label}
          </button>
        )}
      </div>

      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Cerrar"
          className="text-ds-text-3 hover:text-ds-text-2 shrink-0 text-ds-15 leading-none"
        >
          ✕
        </button>
      )}
    </div>
  )
}
