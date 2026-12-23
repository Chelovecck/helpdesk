import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api, { extractError } from '../api/client'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import { useAuth } from '../context/AuthContext'
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  formatDateTime,
  labelOf,
} from '../lib/options'

const PAGE_SIZE = 20
const FILTER_KEYS = ['status', 'priority', 'category', 'search', 'assigned_to']

export default function ApplicationsPage() {
  const { isStaff } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()

  const [data, setData] = useState({ count: 0, results: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchInput, setSearchInput] = useState(params.get('search') || '')

  const page = Math.max(1, Number(params.get('page') || 1))
  const totalPages = Math.max(1, Math.ceil(data.count / PAGE_SIZE))
  const hasFilters = FILTER_KEYS.some((key) => params.get(key))

  function setFilter(key, value) {
    const next = new URLSearchParams(params)
    if (value) {
      next.set(key, value)
    } else {
      next.delete(key)
    }
    if (key !== 'page') {
      next.delete('page')
    }
    setParams(next)
  }

  function resetFilters() {
    setSearchInput('')
    setParams({})
  }

  // Поиск с задержкой, чтобы не дёргать API на каждое нажатие
  useEffect(() => {
    const current = params.get('search') || ''
    if (searchInput === current) return undefined
    const timer = setTimeout(() => {
      setFilter('search', searchInput.trim())
    }, 350)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, params])

  useEffect(() => {
    const controller = new AbortController()
    const query = Object.fromEntries(params.entries())

    setLoading(true)
    setError('')

    api
      .get('/applications/', { params: query, signal: controller.signal })
      .then(({ data: payload }) => setData(payload))
      .catch((err) => {
        if (err.code !== 'ERR_CANCELED') {
          setError(extractError(err, 'Не удалось загрузить список заявок.'))
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [params])

  const pages = []
  const start = Math.max(1, Math.min(page - 2, totalPages - 4))
  for (let i = start; i <= Math.min(totalPages, start + 4); i += 1) {
    pages.push(i)
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>{isStaff ? 'Все заявки' : 'Мои заявки'}</h1>
          <p className="page-head__subtitle">
            {loading ? 'Загружаем…' : `Всего найдено: ${data.count}`}
          </p>
        </div>
        <Link to="/applications/new" className="btn btn--primary">
          + Создать заявку
        </Link>
      </div>

      <div className="card filters">
        <div className="filters__row">
          <label className="field field--grow">
            <span>Поиск</span>
            <input
              className="input"
              placeholder="Тема, описание или автор…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Статус</span>
            <select className="input" value={params.get('status') || ''} onChange={(e) => setFilter('status', e.target.value)}>
              <option value="">Все</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Приоритет</span>
            <select className="input" value={params.get('priority') || ''} onChange={(e) => setFilter('priority', e.target.value)}>
              <option value="">Все</option>
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Категория</span>
            <select className="input" value={params.get('category') || ''} onChange={(e) => setFilter('category', e.target.value)}>
              <option value="">Все</option>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="filters__row filters__row--end">
          {isStaff && (
            <label className="checkbox">
              <input
                type="checkbox"
                checked={params.get('assigned_to') === 'me'}
                onChange={(e) => setFilter('assigned_to', e.target.checked ? 'me' : '')}
              />
              <span>Только мои в работе</span>
            </label>
          )}
          {hasFilters && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>
              Сбросить фильтры
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card card--table">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>№</th>
                <th>Тема</th>
                <th>Приоритет</th>
                <th>Статус</th>
                <th className="col-author">Автор</th>
                <th className="col-assignee">Исполнитель</th>
                <th>Создана</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 4 }).map((_, index) => (
                  <tr key={`skeleton-${index}`} className="table__skeleton-row">
                    <td colSpan={7}>
                      <span className="skeleton-line" />
                    </td>
                  </tr>
                ))}

              {!loading &&
                data.results.map((item) => (
                  <tr key={item.id} onClick={() => navigate(`/applications/${item.id}`)}>
                    <td className="table__id">#{item.id}</td>
                    <td>
                      <Link to={`/applications/${item.id}`} className="table__title">
                        {item.title}
                      </Link>
                      <span className="table__hint">{labelOf(CATEGORY_OPTIONS, item.category)}</span>
                    </td>
                    <td>
                      <PriorityBadge value={item.priority} label={item.priority_display} />
                    </td>
                    <td>
                      <StatusBadge value={item.status} label={item.status_display} />
                    </td>
                    <td className="col-author">{item.created_by?.full_name}</td>
                    <td className="col-assignee">{item.assigned_to?.full_name || '—'}</td>
                    <td className="table__date">{formatDateTime(item.created_at)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {!loading && data.results.length === 0 && (
          <div className="empty-state">
            <h3>Заявок не найдено</h3>
            <p>Измените фильтры или создайте новую заявку.</p>
            <Link to="/applications/new" className="btn btn--primary btn--sm">
              Создать заявку
            </Link>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={page <= 1}
            onClick={() => setFilter('page', String(page - 1))}
          >
            ← Назад
          </button>

          <div className="pagination__pages">
            {pages.map((number) => (
              <button
                key={number}
                type="button"
                className={`page-chip ${number === page ? 'page-chip--active' : ''}`}
                onClick={() => setFilter('page', String(number))}
              >
                {number}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={page >= totalPages}
            onClick={() => setFilter('page', String(page + 1))}
          >
            Вперёд →
          </button>
        </div>
      )}
    </div>
  )
}
