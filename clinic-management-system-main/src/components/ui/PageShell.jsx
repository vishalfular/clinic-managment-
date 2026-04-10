import React, { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Hash,
  LayoutDashboard,
  Menu,
  Search,
  Stethoscope,
  User,
  WalletCards
} from 'lucide-react'

export default function PageShell({ title, subtitle, icon, actions, children, containerClassName = '' }) {
  const { currentUser, userRole } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const navItems = useMemo(() => {
    if (userRole === 'doctor') {
      return [
        { to: '/doctor', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
        { to: '/doctor/appointments', label: 'Appointments', icon: <CalendarDays className="w-5 h-5" /> },
        { to: '/doctor/tokens', label: 'Tokens', icon: <Hash className="w-5 h-5" /> },
        { to: '/doctor/prescriptions', label: 'Prescriptions', icon: <FileText className="w-5 h-5" /> },
      ]
    }
    if (userRole === 'receptionist') {
      return [
        { to: '/receptionist', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
        { to: '/receptionist/appointments', label: 'Appointments', icon: <CalendarDays className="w-5 h-5" /> },
        { to: '/receptionist/tokens', label: 'Tokens', icon: <Hash className="w-5 h-5" /> },
        { to: '/receptionist/prescriptions', label: 'Prescriptions', icon: <FileText className="w-5 h-5" /> },
        { to: '/receptionist/billing', label: 'Billing', icon: <WalletCards className="w-5 h-5" /> },
      ]
    }
    return []
  }, [userRole])

  const initials = useMemo(() => {
    const name = currentUser?.displayName || currentUser?.email || ''
    const parts = name.split(' ').filter(Boolean)
    const a = parts[0]?.[0] || 'U'
    const b = parts[1]?.[0] || ''
    return (a + b).toUpperCase()
  }, [currentUser])

  const showShell = userRole === 'doctor' || userRole === 'receptionist'

  return (
    <div className="app-bg">
      <div className="min-h-screen flex">
        {showShell ? (
          <>
            {/* Mobile overlay */}
            <div
              className={`fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm transition-opacity lg:hidden ${
                mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />

            {/* Sidebar */}
            <aside
              className={`fixed z-50 inset-y-0 left-0 lg:sticky lg:top-0 lg:z-auto bg-white border-r border-slate-200/70 h-screen transition-transform lg:translate-x-0 ${
                mobileOpen ? 'translate-x-0' : '-translate-x-full'
              } ${collapsed ? 'w-[84px]' : 'w-[280px]'}`}
              aria-label="Sidebar navigation"
            >
              <div className="h-full flex flex-col">
                <div className="px-4 py-4 border-b border-slate-200/70 flex items-center justify-between gap-3">
                  <Link to={userRole === 'doctor' ? '/doctor' : '/receptionist'} className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 grid place-items-center shadow-sm shadow-blue-600/10 shrink-0">
                      <Stethoscope className="w-5 h-5 text-white" />
                    </div>
                    {!collapsed ? (
                      <div className="min-w-0">
                        <p className="text-sm font-bold tracking-tight truncate">Life Clinic</p>
                        <p className="text-xs text-slate-600 truncate capitalize">{userRole} portal</p>
                      </div>
                    ) : null}
                  </Link>

                  <button
                    type="button"
                    className="hidden lg:inline-flex w-9 h-9 items-center justify-center rounded-xl hover:bg-slate-50 text-slate-700 transition-colors"
                    onClick={() => setCollapsed((v) => !v)}
                    aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                  >
                    {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-xl hover:bg-slate-50 text-slate-700 transition-colors"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close sidebar"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>

                <nav className="px-3 py-3 flex-1 overflow-y-auto">
                  <p className={`px-3 pb-2 text-[11px] font-semibold tracking-wider text-slate-500 ${collapsed ? 'sr-only' : ''}`}>
                    NAVIGATION
                  </p>
                  <div className="space-y-1">
                    {navItems.map((item) => {
                      const active = location.pathname === item.to || location.pathname.startsWith(item.to + '/')
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                            active
                              ? 'bg-blue-50 text-blue-800 border border-blue-100'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className={`${active ? 'text-blue-700' : 'text-slate-500 group-hover:text-slate-700'}`}>
                            {item.icon}
                          </span>
                          {!collapsed ? <span className="truncate">{item.label}</span> : <span className="sr-only">{item.label}</span>}
                        </Link>
                      )
                    })}
                  </div>
                </nav>

                <div className="p-4 border-t border-slate-200/70">
                  <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
                    <div className="w-10 h-10 rounded-2xl bg-slate-900 text-white grid place-items-center font-bold text-sm shrink-0">
                      {initials}
                    </div>
                    {!collapsed ? (
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{currentUser?.displayName || 'User'}</p>
                        <p className="text-xs text-slate-600 truncate">{currentUser?.email || ''}</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </aside>
          </>
        ) : null}

        {/* Main column */}
        <div className="flex-1 min-w-0">
          {/* Decorative background */}
          <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
            <div className="absolute -top-24 -right-24 w-[26rem] h-[26rem] bg-blue-500/10 rounded-full blur-3xl" />
            <div className="absolute top-40 -left-24 w-[28rem] h-[28rem] bg-cyan-500/10 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-1/3 w-[30rem] h-[30rem] bg-emerald-500/10 rounded-full blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.04)_1px,transparent_1px)] bg-[size:48px_48px] opacity-60" />
          </div>

          {/* Top navbar */}
          <header className="app-header sticky top-0 z-30">
            <div className={`app-container py-4 ${containerClassName}`}>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {showShell ? (
                    <button
                      type="button"
                      className="lg:hidden w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 grid place-items-center"
                      onClick={() => setMobileOpen(true)}
                      aria-label="Open sidebar"
                    >
                      <Menu className="w-5 h-5 text-slate-700" />
                    </button>
                  ) : null}

                  {icon ? (
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 grid place-items-center shrink-0">
                      {icon}
                    </div>
                  ) : null}
                  <div className="min-w-0">
                    {title ? <h1 className="text-xl font-bold truncate">{title}</h1> : null}
                    {subtitle ? <p className="text-sm text-slate-600 truncate">{subtitle}</p> : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Search (UI-only) */}
                  <div className="hidden md:block">
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        placeholder="Search patients, invoices, tokens…"
                        className="h-10 w-[320px] rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none transition-all focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 grid place-items-center transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5 text-slate-700" />
                  </button>

                  <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 h-10">
                    <User className="w-4 h-4 text-slate-500" />
                    <span className="text-sm font-semibold text-slate-700 truncate max-w-[180px]">
                      {currentUser?.displayName || currentUser?.email || 'Profile'}
                    </span>
                  </div>

                  {actions ? <div className="shrink-0">{actions}</div> : null}
                </div>
              </div>
            </div>
          </header>

          <main className="app-container py-6 animate-enter">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

