import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api, { extractError } from '../api/client'
import { PriorityBadge, StatusBadge } from '../components/Badges'
import { useAuth } from '../context/AuthContext'
import { CATEGORY_OPTIONS, STATUS_OPTIONS, formatDateTime, labelOf } from '../lib/options'

export default function ApplicationDetailPage() {
  const { id } = useParams()
  const { user, isStaff } = useAuth()

  const [application, setApplication] = useState(null)
  const [assignees, setAssignees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ status: 'new', assigned_to: '', resolution: '' })

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    setLoading(true)
    setError('')

    api
      .get(`/applications/${id}/`, { signal: controller.signal })
      .then(({ data }) => {
        if (cancelled) return
        setApplication(data)
        setForm({
          status: data.status,
          assigned_to: data.assigned_to?.id ? String(data.assigned_to.id) : '',
          resolution: data.resolution || '',
        })
      })
      .catch((err) => {
        if (!cancelled && err.code !== 'ERR_CANCELED') {
          setError(extractError(err, 'Не удалось загрузить заявку.'))
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [id])

  useEffect(() => {
    if (!isStaff) return undefined
    let cancelled = false
    api
      .get('/applications/assignees/')
      .then(({ data }) => {
        if (!cancelled) setAssignees(data)
      })
      .catch(() => {
        if (!cancelled) setAssignees([])
      })
    return () => {
      cancelled = true
    }
  }, [isStaff])

  function applyUpdate(data) {
    setApplication(data)
    setForm({
      status: data.status,
      assigned_to: data.assigned_to?.id ? String(data.assigned_to.id) : '',
      resolution: data.resolution || '',
    })
  }

  async function handleTake() {
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const { data } = await api.post(`/applications/${id}/take/`)
      applyUpdate(data)
      setNotice('Заявка взята в работу. Вы назначены исполнителем.')
    } catch (err) {
      setError(extractError(err, 'Не удалось взять заявку в работу.'))
    } finally {
      setSaving(false)
    }
  }

  async function handleSave(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const { data } = await api.patch(`/applications/${id}/`, {
        status: form.status,
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
        resolution: form.resolution,
      })
      applyUpdate(data)
      setNotice('Изменения сохранены.')
    } catch (err) {
      setError(extractError(err, 'Не удалось сохранить изменения.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" />
        <p>Загружаем заявку…</p>
      </div>
    )
  }

  if (!application) {
    return (
      <div className="stack stack--narrow">
        <div className="alert alert--error">{error || 'Заявка не найдена.'}</div>
        <Link to="/applications" className="btn btn--ghost">
          ← К списку заявок
        </Link>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <Link to="/applications" className="back-link">
            ← К списку заявок
          </Link>
          <div className="detail-title">
            <span className="detail-title__id">#{application.id}</span>
            <h1>{application.title}</h1>
          </div>
          <div className="detail-badges">
            <StatusBadge value={application.status} label={application.status_display} />
            <PriorityBadge value={application.priority} label={application.priority_display} />
            <span className="chip">{labelOf(CATEGORY_OPTIONS, application.category)}</span>
          </div>
        </div>

        {isStaff && application.assigned_to?.id !== user?.id && (
          <button type="button" className="btn btn--primary" onClick={handleTake} disabled={saving}>
            Взять в работу
          </button>
        )}
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {notice && <div className="alert alert--success">{notice}</div>}

      <div className="detail-grid">
        <div className="stack">
          <section className="card">
            <h2 className="card__title">Описание проблемы</h2>
            <p className="description-text">{application.description}</p>
          </section>

          <section className="card">
            <h2 className="card__title">Решение</h2>
            {application.resolution ? (
              <p className="description-text">{application.resolution}</p>
            ) : (
              <p className="muted">Пока нет комментария администратора.</p>
            )}
          </section>

          {isStaff && (
            <form className="card form" onSubmit={handleSave}>
              <h2 className="card__title">Обработка заявки</h2>

              <div className="form-grid">
                <label className="field">
                  <span>Статус</span>
                  <select
                    className="input"
                    value={form.status}
                    onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span>Исполнитель</span>
                  <select
                    className="input"
                    value={form.assigned_to}
                    onChange={(e) => setForm((prev) => ({ ...prev, assigned_to: e.target.value }))}
                  >
                    <option value="">Не назначен</option>
                    {assignees.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.full_name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="field">
                <span>Комментарий / решение</span>
                <textarea
                  className="input textarea"
                  rows={4}
                  placeholder="Опишите выполненные действия и результат"
                  value={form.resolution}
                  onChange={(e) => setForm((prev) => ({ ...prev, resolution: e.target.value }))}
                />
              </label>

              <div className="form-actions">
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Сохраняем…' : 'Сохранить изменения'}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="card detail-side">
          <h2 className="card__title">Информация</h2>
          <dl className="meta-list">
            <div>
              <dt>Автор</dt>
              <dd>{application.created_by?.full_name}</dd>
            </div>
            <div>
              <dt>Исполнитель</dt>
              <dd>{application.assigned_to?.full_name || 'Не назначен'}</dd>
            </div>
            <div>
              <dt>Категория</dt>
              <dd>{labelOf(CATEGORY_OPTIONS, application.category)}</dd>
            </div>
            <div>
              <dt>Приоритет</dt>
              <dd>{application.priority_display}</dd>
            </div>
            <div>
              <dt>Статус</dt>
              <dd>{application.status_display}</dd>
            </div>
            <div>
              <dt>Создана</dt>
              <dd>{formatDateTime(application.created_at)}</dd>
            </div>
            <div>
              <dt>Обновлена</dt>
              <dd>{formatDateTime(application.updated_at)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}
