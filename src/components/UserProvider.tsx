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

    // Always register onAuthStateChange first so session refreshes are caught
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchProfile(session.user.id)
      } else if (_event === 'SIGNED_OUT') {
        setUserState(null)
        localStorage.removeItem('agricole_user')
        localStorage.removeItem('agricole_readonly')
      }
    })

    // SSO: tokens passed via URL from AGRO hub (agricole-trainer)
    const params = new URLSearchParams(window.location.search)
    const accessToken = params.get('access_token')
    const refreshToken = params.get('refresh_token')

    if (accessToken && refreshToken) {
      // Remove tokens from URL immediately (security — don't expose in history)
      window.history.replaceState({}, '', window.location.pathname)

      // setSession establishes the session; onAuthStateChange above fires automatically
      supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
        .then(({ data: { session }, error }) => {
          if (!session && !error) {
            // setSession didn't fire onAuthStateChange — call fetchProfile directly
            supabase.auth.getSession().then(({ data: { session: s } }) => {
              if (s?.user) fetchProfile(s.user.id)
              else setLoading(false)
            })
          } else if (error) {
            // SSO failed — fall back to normal session check
            supabase.auth.getSession().then(({ data: { session: s } }) => {
              if (s?.user) fetchProfile(s.user.id)
              else setLoading(false)
            })
          }
          // If session is valid, onAuthStateChange already fired fetchProfile
        })
    } else {
      // Normal path: check for existing Supabase Auth session
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          fetchProfile(session.user.id)
        } else {
          // Fallback: legacy localStorage session (read-only mode)
          const stored = localStorage.getItem('agricole_user')
          if (stored) {
            try { setUserState(JSON.parse(stored)) } catch {}
          }
          setLoading(false)
        }
      })
    }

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
      // Fallback: find profile by email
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
