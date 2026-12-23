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
      <aside className="sidebar">
        <NavLink to="/applications" className="sidebar__brand">
          HelpDesk
        </NavLink>

        <nav className="sidebar__nav">
          <NavLink to="/applications" end className="sidebar__link">
            Заявки
          </NavLink>
          <NavLink to="/applications/new" className="sidebar__link">
            Новая заявка
          </NavLink>
          {isStaff && (
            <NavLink to="/dashboard" className="sidebar__link">
              Дашборд
            </NavLink>
          )}
        </nav>

        <div className="sidebar__user">
          <strong>{user?.full_name || user?.username}</strong>
          <span className="sidebar__role">{isStaff ? 'Системный администратор' : 'Пользователь'}</span>
          <button type="button" className="sidebar__logout" onClick={handleLogout}>
            Выйти
          </button>
        </div>
      </aside>

      <main className="main">{children}</main>
    </div>
  )
}
