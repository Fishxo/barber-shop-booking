import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import cutImage from '../assets/barber-cut.jpg'
import toolsImage from '../assets/barber-tools.jpg'
import shopImage from '../assets/barbershop-hero.jpg'

const fallbackServices = [
  { id: '1', name: 'Classic Haircut', description: 'A tailored haircut with a clean finish.', price: 25, duration_minutes: 30 },
  { id: '2', name: 'Beard Trim', description: 'Detailed beard shaping and trimming.', price: 15, duration_minutes: 20 },
  { id: '3', name: 'Haircut & Beard', description: 'Complete haircut and beard grooming.', price: 35, duration_minutes: 45 },
]

export default function ServicesPage() {
  const { t } = useLanguage()
  const [services, setServices] = useState(fallbackServices)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/services').then(({ data }) => setServices(data)).catch(() => setError('Showing sample services until the API is available.'))
  }, [])

  const images = [toolsImage, cutImage, shopImage]

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7f42]">{t('The menu')}</p>
      <h1 className="mt-3 font-serif text-5xl">{t('Barber Services')}</h1>
      {error && <p className="mt-5 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{t(error)}</p>}
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {services.map((service, index) => (
          <article key={service.id} className="flex min-h-96 flex-col overflow-hidden border border-black/10 bg-white shadow-sm">
            <img src={images[index % images.length]} alt={`${service.name} barbershop service`} className="h-52 w-full object-cover" />
            <div className="flex grow flex-col p-7">
              <p className="text-xs font-bold uppercase tracking-widest text-neutral-500">{service.duration_minutes} {t('minutes')}</p>
              <h2 className="mt-4 font-serif text-3xl">{t(service.name)}</h2>
              <p className="mt-4 grow text-sm leading-6 text-neutral-600">{t(service.description || 'Professional barbering service.')}</p>
              <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-5"><strong className="text-xl">${Number(service.price).toFixed(2)}</strong><Link to={`/book?service=${service.id}`} className="bg-black px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#a88b4a]">{t('Select')}</Link></div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
