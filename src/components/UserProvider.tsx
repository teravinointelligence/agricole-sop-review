'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User } from '@/lib/constants'
import { createClient } from '@/lib/supabase/client'

interface UserContextType {
  user: User | null
  setUser: (user: User | null) => void
  logout: () => void
  loading: boolean
}

const UserContext = createContext<UserContextType>({
  user: null,
  setUser: () => {},
  logout: () => {},
  loading: true,
})

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    // SSO: check for tokens passed via URL from AGRO hub
    const params = new URLSearchParams(window.location.search)
    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')

    if (accessToken && refreshToken) {
      // Clean tokens from URL immediately (security)
      const cleanUrl = window.location.pathname
      window.history.replaceState({}, '', cleanUrl)

      // Restore session from tokens
      supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ data: { session } }) => {
          if (session?.user) {
            fetchProfile(session.user.id)
          } else {
            setLoading(false)
          }
        })
      return // skip normal session check — setSession will trigger onAuthStateChange
    }

    // Check for existing Supabase Auth session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        // Fallback: check localStorage for legacy or read-only sessions
        const stored = localStorage.getItem('agricole_user')
        if (stored) {
          try { setUserState(JSON.parse(stored)) } catch {}
        }
        setLoading(false)
      }
    })

    // Listen for auth state changes (login/logout from any tab)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchProfile(session.user.id)
      } else if (_event === 'SIGNED_OUT') {
        setUserState(null)
        localStorage.removeItem('agricole_user')
        localStorage.removeItem('agricole_readonly')
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function fetchProfile(userId: string) {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('users')
      .select('id, title, email, role, department, departments, avatar, created_at')
      .eq('id', userId)
      .single()

    if (data && !error) {
      setUserState(data as User)
      localStorage.setItem('agricole_user', JSON.stringify(data))
    } else {
      // Fallback: use auth user email to find profile
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (authUser?.email) {
        const { data: profileByEmail } = await supabase
          .from('users')
          .select('id, title, email, role, department, departments, avatar, created_at')
          .eq('email', authUser.email)
          .single()
        if (profileByEmail) {
          setUserState(profileByEmail as User)
          localStorage.setItem('agricole_user', JSON.stringify(profileByEmail))
        }
      }
    }
    setLoading(false)
  }

  const setUser = (u: User | null) => {
    setUserState(u)
    if (u) {
      localStorage.setItem('agricole_user', JSON.stringify(u))
    } else {
      localStorage.removeItem('agricole_user')
    }
  }

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setUser(null)
    localStorage.removeItem('agricole_readonly')
    window.location.href = '/login'
  }

  if (loading && !user) return null

  return (
    <UserContext.Provider value={{ user, setUser, logout, loading }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  return useContext(UserContext)
}
