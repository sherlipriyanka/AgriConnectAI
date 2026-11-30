import { useEffect, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getUser, logoutUser, subscribe } from '../data/store'

export default function Navbar() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [user, setUser] = useState(getUser())

  useEffect(() => subscribe(() => setUser(getUser())), [])

  const handleLogout = () => {
    logoutUser()
    navigate('/login')
  }

  const linkClass = ({ isActive }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive ? 'bg-white text-green-800 shadow-sm' : 'text-green-50 hover:bg-green-600'
    }`

  return (
    <nav className="bg-green-700 px-4 py-3 text-white shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <NavLink to="/" className="mr-2 text-lg font-bold tracking-tight text-white">
            🌾 AgriConnect AI
          </NavLink>
          <NavLink to="/" end className={linkClass}>{t('nav.home')}</NavLink>
          <NavLink to="/market" className={linkClass}>{t('nav.marketplace')}</NavLink>
          <NavLink to="/bidding" className={linkClass}>{t('nav.bidding')}</NavLink>
          <NavLink to="/insights" className={linkClass}>{t('nav.insights')}</NavLink>
          {user?.role === 'farmer' && (
            <NavLink to="/farmer" className={linkClass}>{t('nav.farmer')}</NavLink>
          )}
          {user?.role === 'buyer' && (
            <NavLink to="/buyer" className={linkClass}>{t('nav.buyer')}</NavLink>
          )}
          {user && <NavLink to="/wallet" className={linkClass}>{t('nav.wallet')}</NavLink>}
          <NavLink to="/store" className={linkClass}>{t('nav.store')}</NavLink>
          <NavLink to="/admin" className={linkClass}>{t('nav.admin')}</NavLink>
        </div>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                {user.role === 'farmer' ? '🌾' : '🛒'} {user.name} ({user.role})
              </span>
              <button
                onClick={handleLogout}
                className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold hover:bg-white/30"
              >
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-green-800 hover:bg-green-50"
            >
              {t('nav.login')}
            </NavLink>
          )}
        </div>
      </div>
    </nav>
  )
}
