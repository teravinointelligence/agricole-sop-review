'use client'

import { useUser } from '@/components/UserProvider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { User } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

const DEPT_ICONS: Record<string, string> = {
  'Administración': '🏢', 'Almacén': '📦', 'Atención al Cliente': '🤝',
  'Calidad': '🔬', 'Cocina del Campo': '👨‍🍳', 'Compras': '🛒',
  'Finanzas y Contabilidad': '💰', 'Legal': '⚖️', 'Logística y Almacén': '🚛',
  'Mantenimiento': '🔧', 'Marketing': '📢', 'Operaciones': '⚙️',
  'Producción': '🏭', 'Recursos Humanos': '👥', 'Seguridad e Higiene': '🛡️',
  'Tecnología - TI': '💻', 'Tienda': '🏪', 'Ventas y Comercial': '📊',
  'Bar y Cafetería': '☕',
}

function LeafIcon() {
  return (
    <svg width="40" height="46" viewBox="0 0 56 64" fill="none">
      <path d="M28 60V32" stroke="#3B6D11" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M28 44C28 44 16 40 10 28C10 28 22 20 28 36Z" fill="#3B6D11"/>
      <path d="M28 36C28 36 40 32 46 20C46 20 34 12 28 28Z" fill="#63991C"/>
      <path d="M28 30C28 30 18 24 18 12C18 12 30 14 28 28Z" fill="#3B6D11"/>
      <path d="M28 22C28 22 36 16 38 6C38 6 28 6 26 18Z" fill="#63991C"/>
    </svg>
  )
}

export default function LoginPage() {
  const { user, setUser } = useUser()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [showDepts, setShowDepts] = useState(false)
  const [users, setUsers] = useState<User[]>([])
  const [loadingDepts, setLoadingDepts] = useState(false)

  useEffect(() => {
    if (user) { router.push('/dashboard'); return }
  }, [user])

  async function handleCredentialLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setAuthLoading(true)

    const supabase = createClient()
    const input = email.toLowerCase().trim()

    let loginEmail = input
    if (!input.includes('@')) {
      const { data: userData } = await supabase
        .from('users')
        .select('email')
        .eq('username', input)
        .single()
      if (userData?.email) {
        loginEmail = userData.email
      } else {
        setError('Usuario no encontrado')
        setAuthLoading(false)
        return
      }
    }

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password,
    })

    if (authError) {
      setError(authError.message.includes('Invalid login credentials') ? 'Contraseña incorrecta' : authError.message)
      setAuthLoading(false)
      return
    }

    if (authData.user) {
      const { data: profile } = await supabase.from('users').select('*').eq('id', authData.user.id).single()
      if (!profile) {
        const { data: profileByEmail } = await supabase.from('users').select('*').eq('email', loginEmail).single()
        if (profileByEmail) setUser(profileByEmail)
      } else {
        setUser(profile)
      }
    }

    router.push('/dashboard')
  }

  async function openDepts() {
    setShowDepts(true)
    if (users.length === 0) {
      setLoadingDepts(true)
      const supabase = createClient()
      const { data } = await supabase.from('users').select('*').order('role')
      setUsers(data || [])
      setLoadingDepts(false)
    }
  }

  function handleDeptSelect(dept: string) {
    const mgr = users.find(u => u.role === 'area_manager' && u.department === dept)
    const baseUser: User = mgr
      ? { ...mgr, title: `Empleado — ${dept}` }
      : { id: 'readonly', title: `Consulta — ${dept}`, email: null,
          role: 'area_manager', department: dept, departments: null, avatar: DEPT_ICONS[dept] || '📁',
          created_at: new Date().toISOString() }
    localStorage.setItem('agricole_readonly', 'true')
    setUser(baseUser)
    router.push('/dashboard')
  }

  const departments = Array.from(new Set(users.filter(u => u.department).map(u => u.department!)))

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-ds-page px-4 py-12 font-ds-sans">

      {/* Logo */}
      <div className="text-center mb-8">
        <div className="flex justify-center mb-3">
          <LeafIcon />
        </div>
        <h1 className="text-ds-26 font-medium text-ds-text-1 tracking-tight">Agricole</h1>
        <p className="text-ds-13 text-ds-text-3 font-normal mt-1">Manuales de Operación</p>
      </div>

      {!showDepts ? (
        /* Login card */
        <div className="w-full max-w-sm bg-ds-card rounded-ds-lg border border-ds-line px-7 py-8">
          <form onSubmit={handleCredentialLogin} className="space-y-4">
            <div>
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-1.5">
                Correo o usuario
              </label>
              <input
                type="text"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                placeholder="tu@agricole.com"
                className="w-full px-3.5 py-2.5 rounded-ds-md border border-ds-line bg-ds-card text-ds-13 text-ds-text-1 focus:outline-none focus:border-ds-line-hover transition-colors"
                required
                autoComplete="email"
              />
            </div>

            <div>
              <label className="block text-ds-12 font-medium text-ds-text-2 mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-ds-md border border-ds-line bg-ds-card text-ds-13 text-ds-text-1 focus:outline-none focus:border-ds-line-hover transition-colors"
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="bg-ds-danger-bg border border-ds-danger-mid/40 rounded-ds-md px-3.5 py-2.5 text-ds-12 text-ds-danger">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-2.5 rounded-ds-md bg-ds-brand text-white text-ds-13 font-medium hover:opacity-90 transition-opacity disabled:opacity-50 mt-1"
            >
              {authLoading ? 'Verificando...' : 'Iniciar Sesión'}
            </button>
          </form>
        </div>
      ) : (
        /* Department selector */
        <div className="w-full max-w-2xl bg-ds-card rounded-ds-lg border border-ds-line px-6 py-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-ds-15 font-medium text-ds-text-1">Consultar por Área</h2>
              <p className="text-ds-12 text-ds-text-3 font-normal mt-0.5">Acceso de solo lectura</p>
            </div>
            <button
              onClick={() => setShowDepts(false)}
              className="text-ds-12 text-ds-text-3 hover:text-ds-text-1 transition-colors"
            >
              Volver
            </button>
          </div>

          {loadingDepts ? (
            <div className="text-center py-8 text-ds-text-3 text-ds-13">Cargando áreas...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
              {departments.sort().map(dept => (
                <button
                  key={dept}
                  onClick={() => handleDeptSelect(dept)}
                  className="flex flex-col items-center gap-2 p-3 sm:p-4 rounded-ds-md border border-ds-line hover:border-ds-line-hover hover:bg-ds-secondary transition-colors text-center min-h-[80px]"
                >
                  <span className="text-xl">{DEPT_ICONS[dept] || '📁'}</span>
                  <span className="text-ds-11 font-medium text-ds-text-2 leading-tight">{dept}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Secondary link */}
      {!showDepts && (
        <button
          onClick={openDepts}
          className="mt-5 text-ds-12 text-ds-text-3 hover:text-ds-text-1 transition-colors"
        >
          Consultar manuales por área
        </button>
      )}

      <p className="mt-10 text-ds-11 text-ds-text-3">Agricole · Los Cabos, México</p>
    </div>
  )
}
