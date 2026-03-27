'use client'

import { useUser } from '@/components/UserProvider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { User, ROLE_CONFIG } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const { user, setUser } = useUser()
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      router.push('/dashboard')
      return
    }
    loadUsers()
  }, [user])

  async function loadUsers() {
    const supabase = createClient()
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('role')
    setUsers(data || [])
    setLoading(false)
  }

  function handleSelect(u: User) {
    setUser(u)
    router.push('/dashboard')
  }

  const grouped = {
    area_manager: users.filter(u => u.role === 'area_manager'),
    ops_manager: users.filter(u => u.role === 'ops_manager'),
    direction: users.filter(u => u.role === 'direction'),
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-agricole-cream px-4">
      <div className="mb-8 text-center">
        <div className="text-5xl mb-2">🌾</div>
        <h1 className="text-3xl font-serif text-agricole-brown">Agricole</h1>
        <p className="text-agricole-gray-warm text-sm">Tienda de Campo — Manuales SOP</p>
      </div>

      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-lg p-8 animate-fade-up">
        <h2 className="text-xl font-serif text-agricole-brown mb-1">Selecciona tu perfil</h2>
        <p className="text-sm text-agricole-gray-warm mb-6">Haz clic en tu puesto para ingresar al sistema</p>

        {loading ? (
          <div className="text-center py-8 text-agricole-gray-warm">Cargando perfiles...</div>
        ) : (
          <div className="space-y-6">
            {/* Direction + Ops */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-agricole-gray-warm mb-3">
                Dirección y Operaciones
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[...grouped.direction, ...grouped.ops_manager].map(u => (
                  <UserCard key={u.id} user={u} onClick={() => handleSelect(u)} />
                ))}
              </div>
            </div>

            {/* Area Managers */}
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-agricole-gray-warm mb-3">
                Gerentes de Área
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {grouped.area_manager.map(u => (
                  <UserCard key={u.id} user={u} onClick={() => handleSelect(u)} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function UserCard({ user, onClick }: { user: User; onClick: () => void }) {
  const roleConfig = ROLE_CONFIG[user.role]
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 p-3 rounded-xl border border-agricole-beige hover:border-agricole-olive hover:shadow-md transition-all text-left w-full group"
    >
      <span className="text-2xl">{user.avatar}</span>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-agricole-brown text-sm truncate">{user.title}</div>
        <div className="flex items-center gap-2 mt-0.5">
          <span
            className="text-xs px-2 py-0.5 rounded-full border"
            style={{ borderColor: roleConfig.color, color: roleConfig.color }}
          >
            Nivel {roleConfig.level}
          </span>
          {user.department && (
            <span className="text-xs text-agricole-gray-warm truncate">{user.department}</span>
          )}
        </div>
      </div>
    </button>
  )
}
