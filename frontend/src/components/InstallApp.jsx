import { useEffect, useState } from 'react'
import { useLanguage } from '../i18n/LanguageContext'

// The browser offers installation once, often before the page has drawn, so keep the offer here.
let offer = null
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  offer = event
  window.dispatchEvent(new Event('install-offer'))
})
window.addEventListener('appinstalled', () => {
  offer = null
  window.dispatchEvent(new Event('install-offer'))
})

// iPhones and iPads never make that offer; the customer adds the app by hand.
const isApple = /iphone|ipad|ipod/i.test(navigator.userAgent)
const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

export default function InstallApp({ className = '' }) {
  const { t } = useLanguage()
  const [canPrompt, setCanPrompt] = useState(() => Boolean(offer))
  const [showSteps, setShowSteps] = useState(false)

  useEffect(() => {
    const update = () => setCanPrompt(Boolean(offer))
    update()
    window.addEventListener('install-offer', update)
    return () => window.removeEventListener('install-offer', update)
  }, [])

  if (isInstalled() || (!canPrompt && !isApple)) return null

  const install = async (event) => {
    // Keeps the phone menu open so the iPhone steps can be read.
    event.stopPropagation()
    if (!offer) {
      setShowSteps(true)
      return
    }
    const current = offer
    offer = null
    await current.prompt()
    window.dispatchEvent(new Event('install-offer'))
  }

  return (
    <div className={className}>
      <button type="button" onClick={install} className="border border-[#c1a45b] px-4 py-2 text-[#d1b56d] hover:bg-[#c1a45b] hover:text-black"><span className="text-xs font-bold uppercase tracking-widest">{t('Install app')}</span></button>
      {showSteps && <p className="mt-2 text-sm leading-6 text-neutral-300">{t('On iPhone or iPad: tap the Share button, then "Add to Home Screen".')}</p>}
    </div>
  )
}
