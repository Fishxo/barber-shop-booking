import { Navigate } from 'react-router-dom'
import { useAdmin } from '../context/AdminContext'

export default function ProtectedRoute({ children }) {
  const { token } = useAdmin()
  return token ? children : <Navigate to="/admin/login" replace />
}
