'use client'

import { useUser } from './UserProvider'
import { ROLE_CONFIG } from '@/lib/constants'
import NotificationBell from './NotificationBell'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

const NAV_LINKS = [
  { href: '/dashboard', label: 'Manuales' },
]

const ADMIN_NAV_LINKS = [
  { href: '/admin/users', label: 'Usuarios' },
]

export default function Header() {
  const { user, logout } = useUser()
  const pathname = usePathname()
  const [isReadOnly, setIsReadOnly] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const isAdmin = user?.role === 'direction' || user?.role === 'ops_manager'

  useEffect(() => {
    setIsReadOnly(localStorage.getItem('agricole_readonly') === 'true')
  }, [])

  if (!user) return null

  const roleConfig = ROLE_CONFIG[user.role]
  const navItems = [...NAV_LINKS, ...(isAdmin ? ADMIN_NAV_LINKS : [])]

  return (
    <header className="bg-agri-paper border-b border-agri-line sticky top-0 z-40 font-agri-sans">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">

        {/* Left: logo + nav */}
        <div className="flex items-center gap-5 min-w-0">
          <Link href="/dashboard" className="flex items-center shrink-0">
            <Image
              src="/logo-agricole.png"
              alt="Agricole"
              width={180}
              height={52}
              priority
              className="h-9 sm:h-[52px] w-auto"
            />
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            {navItems.map(({ href, label }) => {
              const active = pathname?.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  className={`text-[13px] px-3 py-1.5 rounded-sm transition-colors ${
                    active
                      ? 'text-agri-ink-1 font-semibold border-b-2 border-agri-olive -mb-0.5'
                      : 'text-agri-ink-2 hover:text-agri-ink-1 font-medium'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Right: user + actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span className="hidden md:block text-[13px] text-agri-ink-2 font-medium">{user.title}</span>

          {isReadOnly ? (
            <span className="text-[10px] px-2 py-0.5 rounded-sm border border-agri-line text-agri-ink-3 font-medium tracking-wide uppercase">
              Lectura
            </span>
          ) : (
            <span
              className="hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded-sm border font-semibold tracking-wide"
              style={{ borderColor: roleConfig.color, color: roleConfig.color }}
            >
              N{roleConfig.level}
            </span>
          )}

          {!isReadOnly && <NotificationBell />}

          <button
            onClick={logout}
            className="hidden sm:inline text-[12px] text-agri-ink-3 hover:text-agri-ink-1 transition-colors font-medium"
          >
            Salir
          </button>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(o => !o)}
            className="sm:hidden text-agri-ink-2 p-2 -mr-2"
            aria-label="Menú"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? <path d="M6 6l12 12M6 18L18 6" /> : <><path d="M3 6h18" /><path d="M3 12h18" /><path d="M3 18h18" /></>}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="sm:hidden border-t border-agri-line bg-agri-paper">
          <nav className="flex flex-col px-4 py-3 gap-1">
            {navItems.map(({ href, label }) => {
              const active = pathname?.startsWith(href)
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={`text-[14px] px-3 py-2.5 rounded-sm min-h-[44px] flex items-center ${
                    active
                      ? 'bg-agri-paper-alt text-agri-ink-1 font-semibold'
                      : 'text-agri-ink-2 font-medium'
                  }`}
                >
                  {label}
                </Link>
              )
            })}
            <button
              onClick={logout}
              className="text-left text-[13px] text-agri-ink-3 px-3 py-2.5 mt-1 border-t border-agri-line pt-3"
            >
              Salir
            </button>
          </nav>
        </div>
      )}
    </header>
  )
}
