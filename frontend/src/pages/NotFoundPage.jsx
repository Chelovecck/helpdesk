import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="page-loader">
      <h1>404</h1>
      <p>Такой страницы нет.</p>
      <Link to="/applications" className="btn btn--primary btn--sm">
        На главную
      </Link>
    </div>
  )
}
