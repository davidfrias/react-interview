interface SpinnerProps {
  /** Tailwind size classes, e.g. "h-5 w-5". Defaults to a small spinner. */
  className?: string
  label?: string
}

/** Accessible loading spinner. */
export function Spinner({ className = 'h-5 w-5', label = 'Loading' }: SpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block animate-spin rounded-full border-2 border-brand-200 border-t-brand-600 ${className}`}
    />
  )
}
