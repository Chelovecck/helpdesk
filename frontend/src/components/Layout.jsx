import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children }) {
  const { user, logout, isStaff } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar__inner">
          <NavLink to="/applications" className="brand">
            <span className="brand__mark">HD</span>
            <span className="brand__text">
              <strong>HelpDesk</strong>
              <small>заявки системному администратору</small>
            </span>
          </NavLink>

          <nav className="main-nav">
            <NavLink to="/applications" end className="main-nav__link">
              Заявки
            </NavLink>
            <NavLink to="/applications/new" className="main-nav__link">
              Новая заявка
            </NavLink>
            {isStaff && (
              <NavLink to="/dashboard" className="main-nav__link">
                Дашборд
              </NavLink>
            )}
          </nav>

          <div className="user-box">
            <div className="user-box__info">
              <span className="user-box__name">{user?.full_name || user?.username}</span>
              <span className="user-box__role">{isStaff ? 'Системный администратор' : 'Пользователь'}</span>
            </div>
            <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
              Выйти
            </button>
          </div>
        </div>
      </header>

      <main className="page">{children}</main>

      <footer className="footer">
        <span>Информационная система регистрации и обработки заявок</span>
        <span>React · Django REST · PostgreSQL</span>
      </footer>
    </div>
  )
}
