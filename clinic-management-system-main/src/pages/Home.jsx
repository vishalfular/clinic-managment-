import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { FaHospital } from 'react-icons/fa6'

export default function Home() {
  const navigate = useNavigate()
  const appName = import.meta.env.VITE_APP_NAME || 'Life Clinic Management System'
  const redirectDelay = Number(import.meta.env.VITE_REDIRECT_DELAY_MS || 5000)

  useEffect(() => {
    const id = setTimeout(() => navigate('/login'), redirectDelay)
    return () => clearTimeout(id)
  }, [navigate, redirectDelay])

  useEffect(() => {
    document.title = `${appName} — Welcome`
  }, [appName])

  return (
    <div className="app-bg relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-blue-500/15 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl animate-pulse animation-delay-1000"></div>
        <div className="absolute bottom-16 left-1/3 w-80 h-80 bg-sky-500/15 rounded-full blur-3xl animate-pulse animation-delay-2000"></div>
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        <div className="absolute inset-0 bg-radial-gradient from-transparent via-slate-900/40 to-slate-950"></div>
      </div>

      <main className="relative z-10 min-h-screen flex items-center justify-center p-4" role="main" aria-label="Welcome screen">
        <div className="w-full max-w-lg text-center">
          <div className="card p-10">
            <div className="mx-auto mb-6 grid place-items-center w-20 h-20 rounded-2xl bg-gradient-to-r from-blue-400 to-cyan-400 shadow-2xl shadow-blue-500/25">
              <FaHospital className="w-10 h-10 text-slate-900" />
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight bg-gradient-to-r from-blue-300 via-cyan-300 to-sky-300 bg-clip-text text-transparent">
              Welcome to {appName}
            </h1>
            <p className="mt-3 text-slate-300 leading-relaxed">
              Getting things ready for you. Redirecting to login shortly…
            </p>

            <div className="mt-8 flex items-center justify-center gap-3 text-slate-300">
              <div className="w-5 h-5 border-2 border-white/25 border-t-cyan-300 rounded-full animate-spin" aria-hidden="true"></div>
              <span className="text-sm">Preparing your workspace</span>
            </div>

            <p className="mt-4 text-xs text-slate-400" aria-hidden="true">
              You will be redirected in about {Math.round(redirectDelay / 1000)} seconds.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}


