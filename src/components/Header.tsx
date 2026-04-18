'use client'

import { useUser } from './UserProvider'
import { ROLE_CONFIG } from '@/lib/constants'
import NotificationBell from './NotificationBell'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function Header() {
  const { user, logout } = useUser()
  const pathname = usePathname()
  const [isReadOnly, setIsReadOnly] = useState(false)

  useEffect(() => {
    setIsReadOnly(localStorage.getItem('agricole_readonly') === 'true')
  }, [])

  if (!user) return null

  const roleConfig = ROLE_CONFIG[user.role]

  const navLinks = [
    { href: '/', label: 'SOPs' },
    { href: '/checklists', label: 'Checklists' },
  ]

  return (
    <header className="bg-white border-b border-agricole-beige sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2 sm:py-0 sm:h-16 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-0">
        {/* Top row on mobile: logo + actions */}
        <div className="flex items-center justify-between w-full sm:w-auto">
          <div className="flex items-center gap-3">
            <span className="text-lg sm:text-2xl">🌾</span>
            <h1 className="text-sm sm:text-lg font-serif text-agricole-brown">Agricole</h1>
            {/* Nav links — desktop inline, mobile hidden (shown in row below) */}
            <nav className="hidden sm:flex items-center gap-1 ml-2">
              {navLinks.map((link) => {
                const active = pathname === link.href || (link.href !== '/' && pathname?.startsWith(link.href))
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`text-sm px-3 py-1 rounded-lg transition-colors ${
                      active
                        ? 'bg-agricole-beige text-agricole-brown font-medium'
                        : 'text-agricole-gray-warm hover:text-agricole-brown hover:bg-agricole-beige/50'
                    }`}
                  >
                    {link.label}
                  </Link>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:hidden">
            {isReadOnly ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-gray-300 text-gray-500 bg-gray-50">
                Lectura
              </span>
            ) : (
              <span
                className="text-[10px] px-1.5 py-0.5 rounded-full border font-medium"
                style={{ borderColor: roleConfig.color, color: roleConfig.color }}
              >
                N{roleConfig.level}
              </span>
            )}
            {!isReadOnly && <NotificationBell />}
            <button
              onClick={logout}
              className="text-[10px] text-agricole-gray-warm hover:text-agricole-brown px-1.5 py-0.5 border border-agricole-beige rounded"
            >
              Salir
            </button>
          </div>
        </div>

        {/* Mobile nav + user info row */}
        <div className="flex items-center justify-between sm:hidden">
          <nav className="flex items-center gap-1">
            {navLinks.map((link) => {
              const active = pathname === link.href || (link.href !== '/' && pathname?.startsWith(link.href))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs px-2.5 py-1 rounded-lg transition-colors ${
                    active
                      ? 'bg-agricole-beige text-agricole-brown font-medium'
                      : 'text-agricole-gray-warm hover:text-agricole-brown'
                  }`}
                >
                  {link.label}
                </Link>
              )
            })}
          </nav>
          <div className="text-[11px] text-agricole-gray-warm truncate max-w-[160px]">
            {user.department || 'Todos los departamentos'}
          </div>
        </div>

        {/* Desktop right side */}
        <div className="hidden sm:flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-medium text-agricole-brown">{user.title}</div>
            <div className="text-xs text-agricole-gray-warm">{user.department || 'Todos los departamentos'}</div>
          </div>
          {isReadOnly ? (
            <span className="text-xs px-2 py-1 rounded-full border border-gray-300 text-gray-500 font-medium bg-gray-50">
              Solo Lectura
            </span>
          ) : (
            <span
              className="text-xs px-2 py-1 rounded-full border font-medium"
              style={{ borderColor: roleConfig.color, color: roleConfig.color }}
            >
              N{roleConfig.level}
            </span>
          )}
          {!isReadOnly && <NotificationBell />}
          <span className="text-xl">{user.avatar}</span>
          <button
            onClick={logout}
            className="text-xs text-agricole-gray-warm hover:text-agricole-brown transition-colors"
          >
            Salir
          </button>
        </div>
      </div>
    </header>
  )
}
