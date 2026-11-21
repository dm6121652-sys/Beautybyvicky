import { useEffect, useState } from 'react'

export default function PwaInstall() {
  const [installEvent, setInstallEvent] = useState(null)
  const [showIosHelp, setShowIosHelp] = useState(false)
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('vicky-admin-install-dismissed') === 'true')

  useEffect(() => {
    const manifest = document.createElement('link')
    manifest.rel = 'manifest'
    manifest.href = '/admin.webmanifest'
    manifest.dataset.adminPwa = 'true'
    document.head.appendChild(manifest)

    const onBeforeInstall = event => {
      event.preventDefault()
      setInstallEvent(event)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      manifest.remove()
    }
  }, [])

  if (dismissed || window.matchMedia('(display-mode: standalone)').matches) return null

  const dismiss = () => {
    localStorage.setItem('vicky-admin-install-dismissed', 'true')
    setDismissed(true)
  }
  const install = async () => {
    if (!installEvent) return setShowIosHelp(true)
    await installEvent.prompt()
    setInstallEvent(null)
  }

  return <div className="fixed bottom-4 right-4 z-[200] w-[min(360px,calc(100vw-2rem))] rounded-2xl bg-[#382425] p-4 text-white shadow-2xl">
    <div className="flex items-start justify-between gap-3"><div><p className="text-sm font-bold">Install Vicky Admin</p><p className="mt-1 text-xs leading-5 text-white/75">Save this dashboard to your phone for quick access.</p></div><button onClick={dismiss} aria-label="Dismiss install prompt" className="text-lg leading-none text-white/70">×</button></div>
    {showIosHelp && <p className="mt-3 rounded-xl bg-white/10 p-3 text-xs leading-5">On iPhone: open this page in Safari, tap <b>Share</b>, then choose <b>Add to Home Screen</b>.</p>}
    <button onClick={install} className="mt-4 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#382425]">Add to phone</button>
  </div>
}
