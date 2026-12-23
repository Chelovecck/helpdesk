export const STATUS_OPTIONS = [
  { value: 'new', label: 'Новая' },
  { value: 'in_progress', label: 'В обработке' },
  { value: 'resolved', label: 'Решена' },
  { value: 'closed', label: 'Закрыта' },
  { value: 'rejected', label: 'Отклонена' },
]

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Низкий' },
  { value: 'medium', label: 'Средний' },
  { value: 'high', label: 'Высокий' },
  { value: 'critical', label: 'Критический' },
]

export const CATEGORY_OPTIONS = [
  { value: 'hardware', label: 'Железо / Оборудование' },
  { value: 'software', label: 'Программное обеспечение' },
  { value: 'network', label: 'Сеть и интернет' },
  { value: 'access', label: 'Доступы и учётные записи' },
  { value: 'other', label: 'Другое' },
]

const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const shortDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: 'short',
})

export function formatDateTime(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return dateTimeFormatter.format(date)
}

/** Короткая дата для таблиц: «13 дек.». */
export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return shortDateFormatter.format(date)
}

export function labelOf(options, value) {
  return options.find((option) => option.value === value)?.label || value || '—'
}
