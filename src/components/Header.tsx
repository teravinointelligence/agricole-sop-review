'use client'

import { useUser } from './UserProvider'
import { ROLE_CONFIG } from '@/lib/constants'
import NotificationBell from './NotificationBell'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const NAV_LINKS = [
  { href: '/dashboard', label: 'SOPs' },
  { href: '/checklists', label: 'Checklists' },
]

const ADMIN_NAV_LINKS = [
  { href: '/admin/users', label: 'Usuarios' },
]

export default function Header() {
  const { user, logout } = useUser()
  const pathname = usePathname()
  const [isReadOnly, setIsReadOnly] = useState(false)

  const isAdmin = user?.role === 'direction' || user?.role === 'ops_manager'

  useEffect(() => {
    setIsReadOnly(localStorage.getItem('agricole_readonly') === 'true')
  }, [])

  if (!user) return null

  const roleConfig = ROLE_CONFIG[user.role]

  return (
    <header className="bg-ds-card border-b border-ds-line sticky top-0 z-40 font-ds-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">

        {/* Left: wordmark + nav */}
        <div className="flex items-center gap-5">
          <Link href="/dashboard" className="text-ds-15 font-medium text-ds-text-1 tracking-tight">
            Agricole
          </Link>
          <nav className="hidden sm:flex items-center gap-0.5">
            {NAV_LINKS.map(({ href, label }) => {
              const active = pathname?.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={`text-ds-13 px-3 py-1.5 rounded-ds-md transition-colors ${
                    active
                      ? 'bg-ds-secondary text-ds-text-1 font-medium'
                      : 'text-ds-text-2 hover:text-ds-text-1 hover:bg-ds-secondary font-normal'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
            {isAdmin && (
              <>
                <span className="w-px h-4 bg-ds-line mx-1" />
                {ADMIN_NAV_LINKS.map(({ href, label }) => {
                  const active = pathname?.startsWith(href)
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`text-ds-13 px-3 py-1.5 rounded-ds-md transition-colors ${
                        active
                          ? 'bg-ds-secondary text-ds-text-1 font-medium'
                          : 'text-ds-text-2 hover:text-ds-text-1 hover:bg-ds-secondary font-normal'
                      }`}
                    >
                      {label}
                    </Link>
                  )
                })}
              </>
            )}
          </nav>
        </div>

        {/* Right: user + actions */}
        <div className="flex items-center gap-3">
          {/* Mobile nav */}
          <nav className="flex sm:hidden items-center gap-0.5">
            {NAV_LINKS.map(({ href, label }) => {
              const active = pathname?.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={`text-ds-11 px-2.5 py-1 rounded-ds-md transition-colors ${
                    active
                      ? 'bg-ds-secondary text-ds-text-1 font-medium'
                      : 'text-ds-text-3 hover:text-ds-text-1 font-normal'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
            {isAdmin && ADMIN_NAV_LINKS.map(({ href, label }) => {
              const active = pathname?.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={`text-ds-11 px-2.5 py-1 rounded-ds-md transition-colors ${
                    active
                      ? 'bg-ds-secondary text-ds-text-1 font-medium'
                      : 'text-ds-text-3 hover:text-ds-text-1 font-normal'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
          </nav>

          {/* User name — desktop only */}
          <span className="hidden sm:block text-ds-13 text-ds-text-2 font-normal">{user.title}</span>

          {/* Role / read-only pill */}
          {isReadOnly ? (
            <span className="text-ds-10 px-2 py-0.5 rounded-ds-pill border border-ds-line text-ds-text-3 font-normal">
              Lectura
            </span>
          ) : (
            <span
              className="hidden sm:inline-flex text-ds-10 px-2 py-0.5 rounded-ds-pill border font-medium"
              style={{ borderColor: roleConfig.color, color: roleConfig.color }}
            >
              N{roleConfig.level}
            </span>
          )}

          {!isReadOnly && <NotificationBell />}

          <button
            onClick={logout}
            className="text-ds-12 text-ds-text-3 hover:text-ds-text-1 transition-colors font-normal"
          >
            Salir
          </button>
        </div>
      </div>
    </header>
  )
}
