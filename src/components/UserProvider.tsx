'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { User } from '@/lib/constants'

interface UserContextType {
  user: User | null
  setUser: (user: User | null) => void
  logout: () => void
}

const UserContext = createContext<UserContextType>({
  user: null,
  setUser: () => {},
  logout: () => {},
})

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem('agricole_user')
    if (stored) {
      try {
        setUserState(JSON.parse(stored))
      } catch {}
    }
    setLoaded(true)
  }, [])

  const setUser = (u: User | null) => {
    setUserState(u)
    if (u) {
      localStorage.setItem('agricole_user', JSON.stringify(u))
    } else {
      localStorage.removeItem('agricole_user')
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('agricole_readonly')
    window.location.href = '/login'
  }

  if (!loaded) return null

  return (
    <UserContext.Provider value={{ user, setUser, logout }}>
      {children}
    </UserContext.Provider>
  )
}

export function useUser() {
  return useContext(UserContext)
}
