import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { extractError } from '../api/client'
import { PriorityBadge, StatusBadge } from '../components/Badges'

const STAT_CELLS = [
  { key: 'total', label: 'Всего', status: '' },
  { key: 'new', label: 'Новые', status: 'new' },
  { key: 'in_progress', label: 'В обработке', status: 'in_progress' },
  { key: 'resolved', label: 'Решённые', status: 'resolved' },
  { key: 'closed', label: 'Закрытые', status: 'closed' },
  { key: 'rejected', label: 'Отклонённые', status: 'rejected' },
]

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [latest, setLatest] = useState([])
  const [myWork, setMyWork] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    async function load() {
      setLoading(true)
      setError('')
      try {
        const [statsResponse, latestResponse, myResponse] = await Promise.all([
          api.get('/applications/stats/', { signal: controller.signal }),
          api.get('/applications/', { params: { ordering: '-created_at' }, signal: controller.signal }),
          api.get('/applications/', {
            params: { assigned_to: 'me', status: 'in_progress' },
            signal: controller.signal,
          }),
        ])
        if (cancelled) return
        setStats(statsResponse.data)
        setLatest(latestResponse.data.results.slice(0, 5))
        setMyWork(myResponse.data.results)
      } catch (err) {
        if (!cancelled && err.code !== 'ERR_CANCELED') {
          setError(extractError(err, 'Не удалось загрузить дашборд.'))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Дашборд</h1>
          <div className="page-head__subtitle">Оперативная картина по обращениям</div>
        </div>
        <Link to="/applications" className="link-muted">
          Открыть реестр
        </Link>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="stats-strip">
        {STAT_CELLS.map((cell) => (
          <Link
            key={cell.key}
            to={cell.status ? `/applications?status=${cell.status}` : '/applications'}
            className="stat-cell"
          >
            <div className="stat-cell__value">{loading || !stats ? '—' : stats[cell.key]}</div>
            <div className="stat-cell__label">{cell.label}</div>
          </Link>
        ))}
      </div>

      <h2 className="section-title">Последние заявки</h2>

      {loading ? (
        <div className="skeleton-block list-block" />
      ) : latest.length === 0 ? (
        <p className="muted list-block">Заявок пока нет.</p>
      ) : (
        <div className="list">
          {latest.map((item) => (
            <Link key={item.id} to={`/applications/${item.id}`} className="list-row">
              <span className="list-row__id">{item.id}</span>
              <span className="list-row__title">{item.title}</span>
              <StatusBadge value={item.status} label={item.status_display} />
            </Link>
          ))}
        </div>
      )}

      <h2 className="section-title">У меня в работе</h2>

      {loading ? (
        <div className="skeleton-block list-block" />
      ) : myWork.length === 0 ? (
        <p className="muted list-block">Нет назначенных заявок в работе.</p>
      ) : (
        <div className="list">
          {myWork.map((item) => (
            <Link key={item.id} to={`/applications/${item.id}`} className="list-row">
              <span className="list-row__id">{item.id}</span>
              <span className="list-row__title">{item.title}</span>
              <PriorityBadge value={item.priority} label={item.priority_display} />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
