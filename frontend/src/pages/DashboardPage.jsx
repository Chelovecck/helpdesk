import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { extractError } from '../api/client'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import { formatDateTime } from '../lib/options'

const STAT_CARDS = [
  { key: 'total', label: 'Всего заявок', tone: 'tone--neutral', status: '' },
  { key: 'new', label: 'Новые', tone: 'tone--blue', status: 'new' },
  { key: 'in_progress', label: 'В обработке', tone: 'tone--amber', status: 'in_progress' },
  { key: 'resolved', label: 'Решённые', tone: 'tone--green', status: 'resolved' },
  { key: 'closed', label: 'Закрытые', tone: 'tone--gray', status: 'closed' },
  { key: 'rejected', label: 'Отклонённые', tone: 'tone--red', status: 'rejected' },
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
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Дашборд администратора</h1>
          <p className="page-head__subtitle">Оперативная картина по обращениям</p>
        </div>
        <Link to="/applications" className="btn btn--ghost">
          Открыть реестр
        </Link>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="stats-grid">
        {STAT_CARDS.map((card) => (
          <Link
            key={card.key}
            to={card.status ? `/applications?status=${card.status}` : '/applications'}
            className={`stat-card ${card.tone}`}
          >
            <span className="stat-card__value">{loading || !stats ? '—' : stats[card.key]}</span>
            <span className="stat-card__label">{card.label}</span>
          </Link>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card__head">
            <h2 className="card__title">Последние заявки</h2>
            <Link to="/applications" className="link-muted">
              Все →
            </Link>
          </div>

          {loading ? (
            <div className="skeleton-block" />
          ) : latest.length === 0 ? (
            <p className="muted">Заявок пока нет.</p>
          ) : (
            <ul className="mini-list">
              {latest.map((item) => (
                <li key={item.id}>
                  <Link to={`/applications/${item.id}`} className="mini-list__row">
                    <span className="mini-list__id">#{item.id}</span>
                    <span className="mini-list__title">{item.title}</span>
                    <StatusBadge value={item.status} label={item.status_display} />
                    <span className="mini-list__date">{formatDateTime(item.created_at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card__head">
            <h2 className="card__title">У меня в работе</h2>
            <Link to="/applications?assigned_to=me&status=in_progress" className="link-muted">
              Все →
            </Link>
          </div>

          {loading ? (
            <div className="skeleton-block" />
          ) : myWork.length === 0 ? (
            <p className="muted">Нет назначенных заявок в работе.</p>
          ) : (
            <ul className="mini-list">
              {myWork.map((item) => (
                <li key={item.id}>
                  <Link to={`/applications/${item.id}`} className="mini-list__row">
                    <span className="mini-list__id">#{item.id}</span>
                    <span className="mini-list__title">{item.title}</span>
                    <PriorityBadge value={item.priority} label={item.priority_display} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
