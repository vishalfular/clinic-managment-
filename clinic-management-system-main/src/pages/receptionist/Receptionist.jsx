import { useMemo, useState, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { Link, useSearchParams } from 'react-router-dom'
import LogoutButton from '../../components/LogoutButton'
import EmailVerificationStatus from '../../components/EmailVerificationStatus'
import { Bell, UserPlus, CalendarCheck, Users, Calendar, FileText, FileDown, Hash, DollarSign } from 'lucide-react'
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore'
import { db } from '../../firebase/config'
import PageShell from '../../components/ui/PageShell'

export default function Receptionist() {
  const { currentUser, userRole } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [searchParams, setSearchParams] = useSearchParams()
  const [appointments, setAppointments] = useState([])
  const [todayAppointments, setTodayAppointments] = useState(0)
  const [todayPrescriptions, setTodayPrescriptions] = useState(0)
  const [totalAppointments, setTotalAppointments] = useState(0)

  // Fetch real appointment data
  useEffect(() => {
    const appointmentsRef = collection(db, 'appointments')
    const q = query(appointmentsRef, orderBy('createdAt', 'desc'))
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const appointmentsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      setAppointments(appointmentsData)
      
      // Calculate today's appointments
      const today = new Date().toISOString().split('T')[0]
      const todayCount = appointmentsData.filter(apt => apt.appointmentDate === today).length
      setTodayAppointments(todayCount)
      setTotalAppointments(appointmentsData.length)
    }, (error) => {
      console.error('Error fetching appointments:', error)
    })

    return () => unsubscribe()
  }, [])

  // Fetch prescription data
  useEffect(() => {
    const prescriptionsRef = collection(db, 'prescriptions')
    const q = query(prescriptionsRef, orderBy('createdAt', 'desc'))
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prescriptionsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      
      // Calculate today's prescriptions
      const today = new Date().toISOString().split('T')[0]
      const todayCount = prescriptionsData.filter(pres => pres.prescriptionDate === today).length
      setTodayPrescriptions(todayCount)
    }, (error) => {
      console.error('Error fetching prescriptions:', error)
    })

    return () => unsubscribe()
  }, [])

  const tabs = useMemo(() => ([
    { id: 'overview', label: 'Overview' },
    { id: 'actions', label: 'Quick actions' },
    { id: 'account', label: 'Account' },
  ]), [])

  // Sync tab with URL (?tab=overview)
  useEffect(() => {
    const tabFromUrl = searchParams.get('tab')
    if (tabFromUrl && tabs.some(t => t.id === tabFromUrl) && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, tabs])

  const handleTabChange = (tabId) => {
    setActiveTab(tabId)
    const next = new URLSearchParams(searchParams)
    next.set('tab', tabId)
    setSearchParams(next, { replace: true })
  }

  return (
    <PageShell
      title="Receptionist Dashboard"
      subtitle={`Welcome, ${currentUser?.displayName || 'Receptionist'}`}
      icon={<Bell className="w-6 h-6 text-slate-800" />}
      actions={<LogoutButton />}
    >
      {/* Tabs */}
      <div className="card p-2 inline-flex gap-1 rounded-2xl">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleTabChange(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === t.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Link to="/receptionist/billing" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center space-x-3 mb-4">
              <DollarSign className="w-6 h-6 text-slate-700" />
              <h3 className="text-lg font-semibold">Billing & Payments</h3>
            </div>
            <p className="text-3xl font-bold text-slate-900">{totalAppointments}</p>
            <p className="text-sm text-slate-600 mt-2">Total invoices</p>
            <p className="text-xs text-emerald-700 mt-2">Click to manage billing →</p>
          </Link>

          <Link to="/receptionist/appointments" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <CalendarCheck className="w-6 h-6 text-slate-700" />
                <h3 className="text-lg font-semibold">Today's Appointments</h3>
              </div>
              <Calendar className="w-4 h-4 text-slate-500" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{todayAppointments}</p>
            <p className="text-sm text-slate-600 mt-2">Scheduled today</p>
            <p className="text-xs text-emerald-700 mt-2">Click to manage appointments →</p>
          </Link>

          <Link to="/receptionist/prescriptions" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <FileText className="w-6 h-6 text-slate-700" />
                <h3 className="text-lg font-semibold">Today's Prescriptions</h3>
              </div>
              <FileDown className="w-4 h-4 text-slate-500" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{todayPrescriptions}</p>
            <p className="text-sm text-slate-600 mt-2">Issued today</p>
            <p className="text-xs text-emerald-700 mt-2">Click to manage prescriptions →</p>
          </Link>

          <Link to="/receptionist/tokens" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <Hash className="w-6 h-6 text-slate-700" />
                <h3 className="text-lg font-semibold">Token Management</h3>
              </div>
              <Hash className="w-4 h-4 text-slate-500" />
            </div>
            <p className="text-3xl font-bold text-slate-900">{appointments.filter(apt => apt.tokenNumber).length}</p>
            <p className="text-sm text-slate-600 mt-2">Tokens generated today</p>
            <p className="text-xs text-emerald-700 mt-2">Click to manage tokens →</p>
          </Link>
        </div>
      )}

      {activeTab === 'actions' && (
        <div className="mt-6">
          <h2 className="section-title mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link to="/receptionist/appointments" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <Calendar className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Manage Appointments</h3>
                  <p className="text-sm text-slate-600">View and manage appointments</p>
                </div>
              </div>
            </Link>

            <Link to="/receptionist/appointments" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <UserPlus className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Create Appointment</h3>
                  <p className="text-sm text-slate-600">Schedule new appointment</p>
                </div>
              </div>
            </Link>

            <Link to="/receptionist/tokens" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <Hash className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Token Management</h3>
                  <p className="text-sm text-slate-600">Manage patient tokens</p>
                </div>
              </div>
            </Link>

            <Link to="/receptionist/billing" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <DollarSign className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Billing & Payments</h3>
                  <p className="text-sm text-slate-600">Manage invoices and payments</p>
                </div>
              </div>
            </Link>

            <Link to="/receptionist/billing/create" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <DollarSign className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Create Invoice</h3>
                  <p className="text-sm text-slate-600">Generate new invoice</p>
                </div>
              </div>
            </Link>

            <Link to="/receptionist/prescriptions" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <FileText className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Prescriptions</h3>
                  <p className="text-sm text-slate-600">View and download prescriptions</p>
                </div>
              </div>
            </Link>
          </div>
        </div>
      )}

      {activeTab === 'account' && (
        <div className="mt-6 card p-6">
          <h2 className="section-title mb-4">Account</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-slate-500 text-sm">Email</p>
              <p className="text-slate-900 font-medium">{currentUser?.email}</p>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Role</p>
              <p className="text-slate-900 font-medium capitalize">{userRole}</p>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Full Name</p>
              <p className="text-slate-900 font-medium">{currentUser?.displayName}</p>
            </div>
            <div>
              <p className="text-slate-500 text-sm">Email Verified</p>
              <EmailVerificationStatus />
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}


