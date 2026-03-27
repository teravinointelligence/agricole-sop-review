'use client'

import { useUser } from './UserProvider'
import { ROLE_CONFIG } from '@/lib/constants'
import NotificationBell from './NotificationBell'
import { useEffect, useState } from 'react'

export default function Header() {
  const { user, logout } = useUser()
  const [isReadOnly, setIsReadOnly] = useState(false)

  useEffect(() => {
    setIsReadOnly(localStorage.getItem('agricole_readonly') === 'true')
  }, [])

  if (!user) return null

  const roleConfig = ROLE_CONFIG[user.role]

  return (
    <header className="bg-white border-b border-agricole-beige sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xl sm:text-2xl">🌾</span>
          <div className="h-6 sm:h-8 w-px bg-agricole-beige hidden sm:block" />
          <h1 className="text-sm sm:text-lg font-serif text-agricole-brown">Manuales SOP</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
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
