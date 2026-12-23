import { labelOf, PRIORITY_OPTIONS, STATUS_OPTIONS } from '../lib/options'

const STATUS_CLASS = {
  new: 'badge--blue',
  in_progress: 'badge--amber',
  resolved: 'badge--green',
  closed: 'badge--gray',
  rejected: 'badge--red',
}

const PRIORITY_CLASS = {
  low: 'badge--gray',
  medium: 'badge--blue',
  high: 'badge--amber',
  critical: 'badge--red',
}

export function StatusBadge({ value, label }) {
  return (
    <span className={`badge ${STATUS_CLASS[value] || 'badge--gray'}`}>
      {label || labelOf(STATUS_OPTIONS, value)}
    </span>
  )
}

export function PriorityBadge({ value, label }) {
  return (
    <span className={`badge ${PRIORITY_CLASS[value] || 'badge--gray'}`}>
      {label || labelOf(PRIORITY_OPTIONS, value)}
    </span>
  )
}
