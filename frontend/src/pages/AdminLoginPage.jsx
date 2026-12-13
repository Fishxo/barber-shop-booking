import { useLanguage } from '../i18n/LanguageContext'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import api from '../services/api'
import { useAdmin } from '../context/AdminContext'

export default function AdminLoginPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { token, login } = useAdmin()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (token) return <Navigate to="/admin" replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const { data } = await api.post('/admin/login', { username, password })
      login(data.token, data.admin)
      navigate('/admin')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Login failed')
    }
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-5">
      <form onSubmit={submit} className="w-full border border-black/10 bg-white p-8 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7f42]">{t('Secure access')}</p>
        <h1 className="mt-3 font-serif text-4xl">{t('Barber Login')}</h1>
        {error && <p className="mt-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{t(error)}</p>}
        <label className="mt-6 block text-sm font-bold">{t('Username')}<input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label>
        <label className="mt-4 block text-sm font-bold">{t('Password')}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="mt-2 block w-full border border-black/15 px-4 py-3" required /></label>
        <button className="mt-6 w-full bg-black px-5 py-3 text-sm font-bold uppercase tracking-widest text-white">{t('Sign In')}</button>
      </form>
    </section>
  )
}
