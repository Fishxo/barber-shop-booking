import { useLanguage } from '../i18n/LanguageContext'
import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import OpeningHours from './OpeningHours'
import InstallApp from './InstallApp'

export default function Layout() {
  const { t } = useLanguage()
  const { language, toggleLanguage } = useLanguage()
  const [menuOpen, setMenuOpen] = useState(false)
  const linkClass = ({ isActive }) => `text-sm font-semibold uppercase tracking-wider ${isActive ? 'text-[#d1b56d]' : 'text-neutral-300 hover:text-white'}`

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#171717]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#111]/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <NavLink to="/" className="font-serif text-base font-bold tracking-[0.1em] sm:text-xl sm:tracking-[0.15em]">SOL<span className="hidden sm:inline">&nbsp;BARBERSHOP</span></NavLink>
          <nav className="hidden items-center gap-7 md:flex">
            <NavLink to="/" end className={linkClass}>{t('Home')}</NavLink>
            <NavLink to="/services" className={linkClass}>{t('Services')}</NavLink>
            <NavLink to="/my-appointments" className={linkClass}>{t('My appointments')}</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <button type="button" onClick={toggleLanguage} lang={language === 'en' ? 'am' : 'en'} className="border border-white/25 px-2 py-2 text-white hover:border-white"><span className="text-xs font-bold">{language === 'en' ? 'አማርኛ' : 'English'}</span></button>
            <NavLink to="/book" className="bg-[#c1a45b] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-black hover:bg-white">{t('Book Now')}</NavLink>
            <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label={t('Menu')} className="px-2 py-1 text-2xl md:hidden">☰</button>
          </div>
        </div>
        {menuOpen && (
          <nav onClick={() => setMenuOpen(false)} className="flex flex-col gap-4 border-t border-white/10 px-5 py-4 md:hidden">
            <NavLink to="/" end className={linkClass}>{t('Home')}</NavLink>
            <NavLink to="/services" className={linkClass}>{t('Services')}</NavLink>
            <NavLink to="/my-appointments" className={linkClass}>{t('My appointments')}</NavLink>
            <InstallApp />
          </nav>
        )}
      </header>
      <main><Outlet /></main>
      <footer className="mt-20 border-t border-white/10 bg-[#111] text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3 lg:px-8">
          <div><p className="font-serif text-xl font-bold tracking-[0.15em]">SOL BARBERSHOP</p><p className="mt-4 max-w-xs text-sm leading-6 text-neutral-400">{t('Precision cuts, thoughtful grooming, and a professional experience.')}</p><InstallApp className="mt-4" /></div>
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b59a5b]">{t('Visit')}</p><p className="mt-4 text-sm leading-6 text-neutral-300">{t('18 Barber Street')}<br /><OpeningHours /></p></div>
          <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#b59a5b]">{t('Contact')}</p><p className="mt-4 text-sm leading-6 text-neutral-300">(555) 240-0180<br />appointments@solbarbershop.example</p><Link to="/admin/login" className="mt-4 inline-block text-sm text-neutral-500 underline hover:text-white">{t('Barber login')}</Link></div>
        </div>
      </footer>
    </div>
  )
}
