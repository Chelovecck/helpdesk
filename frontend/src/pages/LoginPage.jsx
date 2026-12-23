import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { extractError } from '../api/client'
import { useAuth } from '../context/AuthContext'

const DEMO_ACCOUNTS = [
  { username: 'admin', password: 'admin12345', role: 'Суперадминистратор' },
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
      <main className="auth-box">
        <Link to="/login" className="auth-brand">
          HelpDesk
        </Link>

        <h1>Вход в систему</h1>
        <p className="auth-box__lead">Заявки системному администратору</p>

        {error && <div className="alert alert--error">{error}</div>}

        <form className="form" onSubmit={handleSubmit}>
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

          <button type="submit" className="btn btn--primary btn--block auth-submit" disabled={submitting}>
            {submitting ? 'Входим…' : 'Войти'}
          </button>
        </form>

        <p className="auth-footer">
          Нет учётной записи? <Link to="/register">Зарегистрироваться</Link>
        </p>

        <div className="auth-divider">
          Демо-доступ
          <div className="demo-row">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.username}
                type="button"
                className="demo-chip"
                title={account.role}
                onClick={() => setForm({ username: account.username, password: account.password })}
              >
                {account.username}
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
