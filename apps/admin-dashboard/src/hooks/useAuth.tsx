import React, { createContext, useContext, useState } from 'react'

export interface UserProfile {
  id: string
  name: string
  email: string
  role: string
  avatarUrl?: string
}

interface AuthContextType {
  isAuthenticated: boolean
  user: UserProfile | null
  login: (email: string, token?: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const DEFAULT_USER: UserProfile = {
  id: 'usr_admin_001',
  name: 'Pushpendra Sharma',
  email: 'admin@apiguard.dev',
  role: 'System Administrator',
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const token = localStorage.getItem('apiguard_auth_token')
    if (token) {
      const savedUser = localStorage.getItem('apiguard_user')
      return savedUser ? JSON.parse(savedUser) : DEFAULT_USER
    }
    return DEFAULT_USER // Default logged in for smooth demo experience
  })

  const login = (email: string, token = 'mock_jwt_session_token_12345') => {
    const loggedUser: UserProfile = {
      ...DEFAULT_USER,
      email,
    }
    localStorage.setItem('apiguard_auth_token', token)
    localStorage.setItem('apiguard_user', JSON.stringify(loggedUser))
    setUser(loggedUser)
  }

  const logout = () => {
    localStorage.removeItem('apiguard_auth_token')
    localStorage.removeItem('apiguard_user')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ isAuthenticated: !!user, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
