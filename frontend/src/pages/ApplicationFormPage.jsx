import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { extractError } from '../api/client'
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS } from '../lib/options'

const EMPTY_FORM = {
  title: '',
  category: 'other',
  priority: 'medium',
  description: '',
}

export default function ApplicationFormPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { data } = await api.post('/applications/', {
        title: form.title.trim(),
        category: form.category,
        priority: form.priority,
        description: form.description.trim(),
      })
      navigate(`/applications/${data.id}`, { replace: true })
    } catch (err) {
      setError(extractError(err, 'Не удалось создать заявку.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="stack stack--narrow">
      <div className="page-head">
        <div>
          <Link to="/applications" className="back-link">
            ← К списку заявок
          </Link>
          <h1>Новая заявка</h1>
          <p className="page-head__subtitle">
            Опишите проблему подробно — так администратор решит её быстрее.
          </p>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <form className="form-card form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Тема заявки *</span>
          <input
            className="input"
            placeholder="Например: не включается компьютер в кабинете 204"
            value={form.title}
            onChange={(e) => update('title', e.target.value)}
            maxLength={200}
            required
            autoFocus
          />
        </label>

        <div className="form-grid">
          <label className="field">
            <span>Категория</span>
            <select className="input" value={form.category} onChange={(e) => update('category', e.target.value)}>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Приоритет</span>
            <select className="input" value={form.priority} onChange={(e) => update('priority', e.target.value)}>
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span>Описание проблемы *</span>
          <textarea
            className="input textarea"
            rows={7}
            placeholder="Что произошло, когда началось, какие действия уже предприняли, есть ли сообщения об ошибках…"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            required
          />
        </label>

        <div className="form-actions">
          <Link to="/applications" className="btn btn--ghost">
            Отмена
          </Link>
          <button type="submit" className="btn btn--primary" disabled={submitting}>
            {submitting ? 'Отправляем…' : 'Отправить заявку'}
          </button>
        </div>
      </form>
    </div>
  )
}
