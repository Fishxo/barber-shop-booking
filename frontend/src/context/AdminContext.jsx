import { createContext, useContext, useState } from 'react'

const AdminContext = createContext(null)

export function AdminProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('admin_token'))
  const [admin, setAdmin] = useState(null)

  const login = (nextToken, nextAdmin) => {
    localStorage.setItem('admin_token', nextToken)
    setToken(nextToken)
    setAdmin(nextAdmin)
  }

  const logout = () => {
    localStorage.removeItem('admin_token')
    setToken(null)
    setAdmin(null)
  }

  return <AdminContext.Provider value={{ token, admin, login, logout }}>{children}</AdminContext.Provider>
}

export function useAdmin() { return useContext(AdminContext) }
