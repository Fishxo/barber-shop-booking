import { useLanguage } from '../i18n/LanguageContext'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import heroImage from '../assets/barbershop-hero.jpg'
import cutImage from '../assets/barber-cut.jpg'
import toolsImage from '../assets/barber-tools.jpg'

const fallbackServices = [
  { id: '1', name: 'Classic Haircut', description: 'A tailored haircut with a clean finish.', price: 25, duration_minutes: 30 },
  { id: '2', name: 'Beard Trim', description: 'Detailed beard shaping and trimming.', price: 15, duration_minutes: 20 },
  { id: '3', name: 'Haircut & Beard', description: 'Complete haircut and beard grooming.', price: 35, duration_minutes: 45 },
]

export default function HomePage() {
  const { t } = useLanguage()
  const [services, setServices] = useState(fallbackServices)

  useEffect(() => {
    api.get('/services').then(({ data }) => setServices(data)).catch(() => {})
  }, [])

  const serviceImages = [toolsImage, cutImage, heroImage]

  return (
    <>
      <section className="relative min-h-[520px] overflow-hidden bg-[#151515] text-white">
        <img src={heroImage} alt="Modern barbershop interior with barber chairs" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(12,12,12,.98)_5%,rgba(12,12,12,.78)_48%,rgba(12,12,12,.15)_100%)]" />
        <div className="relative mx-auto grid min-h-[520px] max-w-7xl items-center px-5 lg:px-8">
          <div className="max-w-xl py-20">
            <p className="mb-5 text-xs font-bold uppercase tracking-[0.28em] text-[#d1b56d]">{t('Premium grooming studio')}</p>
            <h1 className="font-serif text-5xl leading-[1.05] sm:text-6xl">{t('Sharp looks.')}<br />{t('Made with precision.')}</h1>
            <p className="mt-6 max-w-lg text-base leading-7 text-neutral-200">{t('Classic technique and modern style, delivered in a calm and professional setting.')}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/book" className="bg-[#c1a45b] px-6 py-3.5 text-sm font-bold uppercase tracking-widest text-black hover:bg-white">{t('Book Appointment')}</Link>
              <Link to="/services" className="border border-white/50 px-6 py-3.5 text-sm font-bold uppercase tracking-widest hover:border-white">{t('View Services')}</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <div className="mb-10 flex items-end justify-between">
          <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7f42]">{t('What we offer')}</p><h2 className="mt-3 font-serif text-4xl">{t('Our Services')}</h2></div>
          <Link to="/services" className="hidden text-sm font-bold underline underline-offset-4 md:block">{t('Explore all')}</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {services.slice(0, 3).map((service, index) => (
            <article key={service.id} className="overflow-hidden border border-black/10 bg-white shadow-sm">
              <img src={serviceImages[index % serviceImages.length]} alt={`${service.name} at the barbershop`} className="h-48 w-full object-cover" />
              <div className="p-7">
                <p className="text-xs font-bold uppercase tracking-wider text-[#9b7f42]">{service.duration_minutes} {t('min')}</p>
                <h3 className="mt-3 font-serif text-2xl">{t(service.name)}</h3>
                <p className="mt-3 min-h-12 text-sm leading-6 text-neutral-600">{t(service.description)}</p>
                <div className="mt-7 flex items-center justify-between border-t border-black/10 pt-5">
                  <span className="text-xl font-bold">${Number(service.price).toFixed(2)}</span>
                  <Link to={`/book?service=${service.id}`} className="text-sm font-bold underline underline-offset-4">{t('Book')}</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-[#171717] text-white">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#d1b56d]">{t('How it works')}</p>
          <h2 className="mt-3 font-serif text-4xl">{t('No more waiting around')}</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {[['Send a request', 'Pick a service and time, then leave your name and phone.'], ['The barber accepts', 'Your barber reviews each request and confirms it.'], ['Watch your turn', 'See your number and how many people are before you.']].map(([title, text], index) => (
              <li key={title} className="border border-white/15 p-7"><span className="font-serif text-4xl text-[#d1b56d]">{index + 1}</span><h3 className="mt-4 font-serif text-2xl">{t(title)}</h3><p className="mt-3 text-sm leading-6 text-neutral-400">{t(text)}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9b7f42]">{t('Inside the shop')}</p>
        <h2 className="mt-3 font-serif text-4xl">{t('Gallery')}</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <img src={heroImage} alt="Three barber chairs against a brick wall" className="h-64 w-full object-cover md:col-span-2 md:h-[420px]" />
          <img src={cutImage} alt="Clippers, scissors and grooming products" className="h-72 w-full object-cover" />
          <img src={toolsImage} alt="Barber trimming a customer's beard" className="h-72 w-full object-cover" />
        </div>
      </section>

      <section className="bg-[#b59a5b]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-between lg:px-8"><div><p className="text-xs font-bold uppercase tracking-[0.22em]">{t('Ready when you are')}</p><h2 className="mt-2 font-serif text-3xl">{t('Look your best this week.')}</h2></div><Link to="/book" className="w-fit bg-black px-6 py-3.5 text-sm font-bold uppercase tracking-widest text-white">{t('Find a Time')}</Link></div>
      </section>
    </>
  )
}
