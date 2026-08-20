import React, { createContext, useContext, useState, useEffect } from 'react'
import { Environment } from '../types/common.types'

interface EnvironmentContextType {
  environment: Environment
  setEnvironment: (env: Environment) => void
}

const EnvironmentContext = createContext<EnvironmentContextType | undefined>(undefined)

export function EnvironmentProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvState] = useState<Environment>(() => {
    const saved = localStorage.getItem('apiguard_env') as Environment
    return saved || 'production'
  })

  useEffect(() => {
    localStorage.setItem('apiguard_env', environment)
  }, [environment])

  const setEnvironment = (env: Environment) => {
    setEnvState(env)
  }

  return (
    <EnvironmentContext.Provider value={{ environment, setEnvironment }}>
      {children}
    </EnvironmentContext.Provider>
  )
}

export function useEnvironment() {
  const context = useContext(EnvironmentContext)
  if (!context) {
    throw new Error('useEnvironment must be used within an EnvironmentProvider')
  }
  return context
}
