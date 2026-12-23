import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { extractError } from '../api/client'
import { useAuth } from '../context/AuthContext'

const DEMO_ACCOUNTS = [
  { username: 'admin', password: 'admin12345', role: 'Суперпользователь' },
  { username: 'sysadmin', password: 'sysadmin12345', role: 'Системный администратор' },
  { username: 'user', password: 'user12345', role: 'Пользователь' },
]

export default function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    return <Navigate to="/applications" replace />
  }

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(form.username.trim(), form.password)
      navigate(location.state?.from || '/applications', { replace: true })
    } catch (err) {
      setError(extractError(err, 'Не удалось войти. Проверьте логин и пароль.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="auth-hero__brand">
          <span className="brand__mark">HD</span>
          <strong>HelpDesk</strong>
        </div>
        <h1>Заявки системному администратору — в одном окне</h1>
        <p>
          Регистрируйте обращения, отслеживайте статусы и получайте решения. Прозрачный процесс для
          сотрудников и удобная очередь для администраторов.
        </p>
        <ul className="auth-hero__list">
          <li>Единый реестр заявок с приоритетами и категориями</li>
          <li>Назначение исполнителя и контроль сроков</li>
          <li>Дашборд с оперативной статистикой</li>
        </ul>
      </section>

      <section className="auth-card">
        <h2>Вход в систему</h2>
        <p className="auth-card__subtitle">Используйте корпоративную учётную запись</p>

        {error && <div className="alert alert--error">{error}</div>}

        <form onSubmit={handleSubmit} className="form">
          <label className="field">
            <span>Имя пользователя</span>
            <input
              className="input"
              value={form.username}
              onChange={(e) => update('username', e.target.value)}
              autoComplete="username"
              required
              autoFocus
            />
          </label>

          <label className="field">
            <span>Пароль</span>
            <input
              className="input"
              type="password"
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? 'Входим…' : 'Войти'}
          </button>
        </form>

        <p className="auth-card__footer">
          Нет учётной записи? <Link to="/register">Зарегистрироваться</Link>
        </p>

        <div className="demo-box">
          <span className="demo-box__title">Демо-доступы (нажмите, чтобы подставить)</span>
          <div className="demo-box__list">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.username}
                type="button"
                className="demo-chip"
                onClick={() => setForm({ username: account.username, password: account.password })}
              >
                <strong>{account.username}</strong>
                <span>{account.role}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
