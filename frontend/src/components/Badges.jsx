import { labelOf, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../lib/options'

export function StatusBadge({ value, label }) {
  return (
    <span className={`status status--${value}`}>
      {label || labelOf(STATUS_OPTIONS, value)}
    </span>
  )
}

export function PriorityBadge({ value, label }) {
  return (
    <span className={`priority priority--${value}`}>
      {label || labelOf(PRIORITY_OPTIONS, value)}
    </span>
  )
}
