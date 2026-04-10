import { useMemo, useState, useEffect } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { Link, useSearchParams } from 'react-router-dom'
import LogoutButton from '../../components/LogoutButton'
import EmailVerificationStatus from '../../components/EmailVerificationStatus'
import { FaUserDoctor, FaCalendar, FaUserInjured, FaPills, FaCalendarDay, FaFileLines, FaPlus, FaHashtag } from 'react-icons/fa6'
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore'
import { db } from '../../firebase/config'
import PageShell from '../../components/ui/PageShell'

export default function Doctor() {
  const { currentUser, userRole } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [searchParams, setSearchParams] = useSearchParams()
  const [stats, setStats] = useState({
    todayAppointments: 0,
    waitingPatients: 0,
    weeklyPrescriptions: 0,
    loading: true
  })
  const [doctorName, setDoctorName] = useState('')

  // Fetch doctor's name from staffData collection
  useEffect(() => {
    if (!currentUser) return

    const fetchDoctorName = async () => {
      try {
        const userDocRef = doc(db, 'staffData', currentUser.uid)
        const userDoc = await getDoc(userDocRef)
        
        if (userDoc.exists()) {
          const userData = userDoc.data()
          const name = userData.fullName || currentUser.displayName || 'Unknown Doctor'
          setDoctorName(name)
        } else {
          setDoctorName(currentUser.displayName || 'Unknown Doctor')
        }
      } catch (error) {
        console.error('Error fetching doctor name:', error)
        setDoctorName(currentUser.displayName || 'Unknown Doctor')
      }
    }

    fetchDoctorName()
  }, [currentUser])

  // Fetch real-time stats
  useEffect(() => {
    if (!doctorName) return

    const today = new Date().toISOString().split('T')[0]
    const weekStart = new Date()
    weekStart.setDate(weekStart.getDate() - 7)

    // Query for today's appointments
    const todayAppointmentsRef = collection(db, 'appointments')
    const todayQuery = query(
      todayAppointmentsRef,
      where('appointmentDate', '==', today),
      where('doctorName', '==', doctorName)
    )

    // Query for waiting patients (tokens generated but not completed)
    const waitingPatientsRef = collection(db, 'appointments')
    const waitingQuery = query(
      waitingPatientsRef,
      where('appointmentDate', '==', today),
      where('doctorName', '==', doctorName)
    )

    // Query for weekly prescriptions
    const weeklyPrescriptionsRef = collection(db, 'prescriptions')
    const weeklyQuery = query(
      weeklyPrescriptionsRef,
      where('doctorId', '==', currentUser.uid)
    )

    // Set up real-time listeners
    const unsubscribeToday = onSnapshot(todayQuery, (snapshot) => {
      const todayCount = snapshot.docs.length
      setStats(prev => ({ ...prev, todayAppointments: todayCount }))
    })

    const unsubscribeWaiting = onSnapshot(waitingQuery, (snapshot) => {
      const waitingCount = snapshot.docs.filter(doc => {
        const data = doc.data()
        return data.status === 'token_generated' || data.status === 'in_progress'
      }).length
      setStats(prev => ({ ...prev, waitingPatients: waitingCount }))
    })

    const unsubscribeWeekly = onSnapshot(weeklyQuery, (snapshot) => {
      const weeklyCount = snapshot.docs.filter(doc => {
        const data = doc.data()
        const createdAt = new Date(data.createdAt)
        return createdAt >= weekStart
      }).length
      setStats(prev => ({ ...prev, weeklyPrescriptions: weeklyCount, loading: false }))
    })

    return () => {
      unsubscribeToday()
      unsubscribeWaiting()
      unsubscribeWeekly()
    }
  }, [doctorName, currentUser])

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
      title="Doctor Dashboard"
      subtitle={`Welcome, ${currentUser?.displayName || 'Doctor'}`}
      icon={<FaUserDoctor className="w-6 h-6 text-slate-800" />}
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
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link to="/doctor/appointments" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <FaCalendar className="w-6 h-6 text-slate-700" />
                <h3 className="text-lg font-semibold">Today's Appointments</h3>
              </div>
              <FaCalendarDay className="w-4 h-4 text-slate-500" />
            </div>
            {stats.loading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-slate-700"></div>
                <p className="text-lg text-slate-600">Loading...</p>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold text-slate-900">{stats.todayAppointments}</p>
                <p className="text-sm text-slate-600 mt-2">
                  {stats.todayAppointments === 0 ? 'No appointments today' :
                    stats.todayAppointments === 1 ? 'appointment scheduled' :
                      'appointments scheduled'}
                </p>
              </>
            )}
            <p className="text-xs text-emerald-700 mt-2">Click to view all appointments →</p>
          </Link>

          <Link to="/doctor/tokens" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <FaHashtag className="w-6 h-6 text-slate-700" />
                <h3 className="text-lg font-semibold">Patient Queue</h3>
              </div>
              <FaHashtag className="w-4 h-4 text-slate-500" />
            </div>
            {stats.loading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-slate-700"></div>
                <p className="text-lg text-slate-600">Loading...</p>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold text-slate-900">{stats.waitingPatients}</p>
                <p className="text-sm text-slate-600 mt-2">
                  {stats.waitingPatients === 0 ? 'No patients waiting' :
                    stats.waitingPatients === 1 ? 'patient waiting' :
                      'patients waiting'}
                </p>
              </>
            )}
            <p className="text-xs text-emerald-700 mt-2">Click to view queue →</p>
          </Link>

          <Link to="/doctor/prescriptions" className="card card-hover p-6 cursor-pointer">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <FaPills className="w-6 h-6 text-slate-700" />
                <h3 className="text-lg font-semibold">Prescriptions</h3>
              </div>
              <FaFileLines className="w-4 h-4 text-slate-500" />
            </div>
            {stats.loading ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-slate-700"></div>
                <p className="text-lg text-slate-600">Loading...</p>
              </div>
            ) : (
              <>
                <p className="text-3xl font-bold text-slate-900">{stats.weeklyPrescriptions}</p>
                <p className="text-sm text-slate-600 mt-2">
                  {stats.weeklyPrescriptions === 0 ? 'No prescriptions this week' : 'prescriptions this week'}
                </p>
              </>
            )}
            <p className="text-xs text-emerald-700 mt-2">Click to manage prescriptions →</p>
          </Link>
        </div>
      )}

      {activeTab === 'actions' && (
        <div className="mt-6">
          <h2 className="section-title mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Link to="/doctor/appointments" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <FaCalendar className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">View Appointments</h3>
                  <p className="text-sm text-slate-600">Manage patient appointments</p>
                </div>
              </div>
            </Link>

            <Link to="/doctor/prescriptions/create" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <FaPlus className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">New Prescription</h3>
                  <p className="text-sm text-slate-600">Create prescription for patient</p>
                </div>
              </div>
            </Link>

            <Link to="/doctor/prescriptions" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <FaFileLines className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">View Prescriptions</h3>
                  <p className="text-sm text-slate-600">Manage all prescriptions</p>
                </div>
              </div>
            </Link>

            <Link to="/doctor/prescriptions/medicines" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <FaPills className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Manage Medicines</h3>
                  <p className="text-sm text-slate-600">Add/edit medicine inventory</p>
                </div>
              </div>
            </Link>

            <Link to="/doctor/tokens" className="card card-hover rounded-xl p-4">
              <div className="flex items-center space-x-3">
                <FaHashtag className="w-5 h-5 text-slate-700" />
                <div>
                  <h3 className="font-semibold">Patient Queue</h3>
                  <p className="text-sm text-slate-600">View and manage patient tokens</p>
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


