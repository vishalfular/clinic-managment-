import { useState, useEffect } from 'react'
import { useAuth } from '../../../hooks/useAuth'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import LogoutButton from '../../../components/LogoutButton'
import PageShell from '../../../components/ui/PageShell'
import { 
  Hash, 
  Calendar, 
  Clock, 
  Phone, 
  Mail, 
  CheckCircle,
  AlertCircle,
  Clock as ClockIcon,
  ArrowLeft,
  Search,
  Play,
  Check
} from 'lucide-react'
import { collection, onSnapshot, query, where, updateDoc, doc, getDoc } from 'firebase/firestore'
import { db } from '../../../firebase/config'

export default function TokenQueue() {
  const { currentUser } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [filteredAppointments, setFilteredAppointments] = useState([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  

  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [loading, setLoading] = useState(false)
  const [doctorName, setDoctorName] = useState('')
  const [currentToken, setCurrentToken] = useState(null)
  const [error, setError] = useState('')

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
        setError('Error fetching doctor information')
        setDoctorName(currentUser.displayName || 'Unknown Doctor')
      }
    }

    fetchDoctorName()
  }, [currentUser])

    // Fetch appointments for the selected date and doctor
  useEffect(() => {
    if (!selectedDate || !doctorName) {
      return
    }

    setLoading(true)
    setError('')
    
    try {
      const appointmentsRef = collection(db, 'appointments')
      const q = query(
        appointmentsRef, 
        where('appointmentDate', '==', selectedDate),
        where('doctorName', '==', doctorName)
      )
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const appointmentsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        
        // Sort by token number if available, otherwise by creation time
        const sortedAppointments = appointmentsData.sort((a, b) => {
          if (a.tokenNumber && b.tokenNumber) {
            return a.tokenNumber - b.tokenNumber
          }
          if (a.tokenNumber) return -1
          if (b.tokenNumber) return 1
          // Parse dates for comparison
          const dateA = new Date(a.createdAt || 0)
          const dateB = new Date(b.createdAt || 0)
          return dateA - dateB
        })
        
        setAppointments(sortedAppointments)
        setFilteredAppointments(sortedAppointments)
        
        // Set current token (first token_generated or in_progress)
        const current = sortedAppointments.find(apt => 
          apt.status === 'token_generated' || apt.status === 'in_progress'
        )
        setCurrentToken(current)
        
        setLoading(false)
      }, (error) => {
        console.error('Error fetching appointments:', error)
        setError('Error loading appointments')
        setLoading(false)
        toast.error('Error loading appointments')
      })

      return () => unsubscribe()
    } catch (error) {
      console.error('Error fetching appointments:', error)
      setError('Error loading appointments')
      setLoading(false)
      toast.error('Error loading appointments')
    }
  }, [selectedDate, doctorName])



  // Filter appointments based on search and status
  useEffect(() => {
    let filtered = appointments

    if (searchTerm) {
      filtered = filtered.filter(appointment =>
        appointment.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        appointment.patientPhone.includes(searchTerm) ||
        (appointment.tokenNumber && appointment.tokenNumber.toString().includes(searchTerm))
      )
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(appointment => appointment.status === filterStatus)
    }

    setFilteredAppointments(filtered)
  }, [appointments, searchTerm, filterStatus])

  // Update appointment status
  const updateAppointmentStatus = async (appointmentId, newStatus) => {
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId)
      await updateDoc(appointmentRef, {
        status: newStatus,
        updatedAt: new Date().toISOString()
      })
      
      toast.success(`Appointment status updated to ${newStatus}`)
    } catch (error) {
      console.error('Error updating appointment status:', error)
      toast.error('Error updating appointment status')
    }
  }

  // Call next patient
  const callNextPatient = async () => {
    const nextPatient = appointments.find(apt => apt.status === 'token_generated')
    if (nextPatient) {
      await updateAppointmentStatus(nextPatient.id, 'in_progress')
      toast.success(`Calling patient ${nextPatient.patientName} with token ${nextPatient.tokenNumber}`)
    } else {
      toast.info('No more patients waiting')
    }
  }

  // Complete current consultation
  const completeConsultation = async () => {
    if (currentToken && currentToken.status === 'in_progress') {
      await updateAppointmentStatus(currentToken.id, 'completed')
      toast.success(`Consultation completed for ${currentToken.patientName}`)
    }
  }

  // Get status color and icon
  const getStatusInfo = (status) => {
    switch (status) {
      case 'scheduled':
        return { color: 'text-blue-700 bg-blue-50 border border-blue-100', icon: ClockIcon }
      case 'token_generated':
        return { color: 'text-emerald-700 bg-emerald-50 border border-emerald-100', icon: CheckCircle }
      case 'in_progress':
        return { color: 'text-amber-700 bg-amber-50 border border-amber-100', icon: AlertCircle }
      case 'completed':
        return { color: 'text-emerald-700 bg-emerald-50 border border-emerald-100', icon: CheckCircle }
      case 'cancelled':
        return { color: 'text-rose-700 bg-rose-50 border border-rose-100', icon: AlertCircle }
      default:
        return { color: 'text-slate-700 bg-slate-50 border border-slate-200', icon: ClockIcon }
    }
  }

  // Get today's date in readable format
  const getTodayDisplay = () => {
    const today = new Date()
    return today.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  }

  // Get queue statistics
  const getQueueStats = () => {
    const waiting = appointments.filter(apt => apt.status === 'token_generated').length
    const inProgress = appointments.filter(apt => apt.status === 'in_progress').length
    const completed = appointments.filter(apt => apt.status === 'completed').length
    const total = appointments.filter(apt => apt.tokenNumber).length

    return { waiting, inProgress, completed, total }
  }

  const queueStats = getQueueStats()



  return (
    <PageShell
      title="Patient Queue"
      subtitle="View and manage patient tokens for today"
      icon={<Hash className="w-6 h-6 text-slate-800" />}
      actions={
        <div className="flex gap-2">
          <Link to="/doctor" className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <LogoutButton />
        </div>
      }
    >
      {/* Error Display */}
      {error && (
        <div className="form-error mb-6 flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-700" />
          <span>{error}</span>
        </div>
      )}

        



      {/* Current Token Display */}
      {currentToken && (
        <div className="card p-6 mb-6 soft-glow">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center">
                <span className="text-3xl font-bold text-blue-700">{currentToken.tokenNumber}</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">Current Patient</h2>
                <p className="text-base text-slate-800 font-semibold">{currentToken.patientName}</p>
                <p className="text-sm text-slate-600">
                  {currentToken.patientAge} years, {currentToken.patientGender} • {currentToken.appointmentTime}
                </p>
              </div>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {currentToken.status === 'in_progress' && (
                <button onClick={completeConsultation} className="btn btn-primary">
                  <Check className="w-4 h-4" />
                  Complete
                </button>
              )}
              
              <button onClick={callNextPatient} disabled={queueStats.waiting === 0} className="btn btn-secondary">
                <Play className="w-4 h-4" />
                Call next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Date Selection and Stats */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-bold mb-1">Queue</h2>
            <p className="text-slate-600">{getTodayDisplay()}</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="input !py-2.5 !rounded-lg"
            />
            
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-slate-900">{queueStats.total}</div>
                <div className="text-xs text-slate-600">Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-700">{queueStats.waiting}</div>
                <div className="text-xs text-slate-600">Waiting</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-amber-700">{queueStats.inProgress}</div>
                <div className="text-xs text-slate-600">In progress</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-700">{queueStats.completed}</div>
                <div className="text-xs text-slate-600">Completed</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by patient name, phone, or token number…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input !rounded-lg !py-2.5 !pl-10"
              />
            </div>
          </div>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input !rounded-lg !py-2.5"
          >
            <option value="all">All status</option>
            <option value="token_generated">Waiting</option>
            <option value="in_progress">In progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Queue List */}
      <div className="card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center min-h-96">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
                <p className="text-slate-600">Loading queue…</p>
              </div>
            </div>
          ) : filteredAppointments.length === 0 ? (
            <div className="p-8 text-center">
              <div className="text-slate-700 text-lg font-semibold mb-2">No patients in queue</div>
              <div className="text-slate-600 text-sm">
                {searchTerm || filterStatus !== 'all' 
                  ? 'Try adjusting your search or filters.' 
                  : 'No appointments scheduled for the selected date.'}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient</th>
                    <th>Contact</th>
                    <th>Appointment</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAppointments.map((appointment) => {
                    const statusInfo = getStatusInfo(appointment.status)
                    const StatusIcon = statusInfo.icon
                    const isCurrentPatient = currentToken && currentToken.id === appointment.id
                    
                    return (
                      <tr 
                        key={appointment.id} 
                        className={`${
                          isCurrentPatient ? 'bg-blue-50' : ''
                        }`}
                      >
                        <td>
                          {appointment.tokenNumber ? (
                            <div className="flex items-center space-x-2">
                              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                                isCurrentPatient ? 'bg-blue-100' : 'bg-blue-50'
                              }`}>
                                <span className="text-xl font-bold text-blue-700">{appointment.tokenNumber}</span>
                              </div>
                              {isCurrentPatient && (
                                <span className="text-xs bg-blue-700 text-white px-2 py-1 rounded-full">
                                  Current
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="text-slate-400">-</div>
                          )}
                        </td>
                        
                        <td>
                          <div>
                            <div className="font-semibold text-slate-900">{appointment.patientName}</div>
                            <div className="text-sm text-slate-600">
                              {appointment.patientAge} years, {appointment.patientGender}
                            </div>
                          </div>
                        </td>
                        
                        <td>
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2 text-sm">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span className="text-slate-700">{appointment.patientPhone}</span>
                            </div>
                            {appointment.patientEmail && (
                              <div className="flex items-center space-x-2 text-sm">
                                <Mail className="w-3 h-3 text-slate-400" />
                                <span className="text-slate-600">{appointment.patientEmail}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        
                        <td>
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2 text-sm">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span className="text-slate-700">{appointment.appointmentDate}</span>
                            </div>
                            <div className="flex items-center space-x-2 text-sm">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span className="text-slate-400">{appointment.appointmentTime}</span>
                            </div>
                          </div>
                        </td>
                        
                        <td>
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${statusInfo.color}`}>
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {appointment.status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </span>
                        </td>
                        
                        <td>
                          <div className="flex items-center space-x-2">
                            {appointment.status === 'token_generated' && (
                              <button
                                onClick={() => updateAppointmentStatus(appointment.id, 'in_progress')}
                                className="btn btn-secondary !py-1.5 !px-3"
                                title="Start Consultation"
                              >
                                Start
                              </button>
                            )}
                            
                            {appointment.status === 'in_progress' && (
                              <button
                                onClick={() => updateAppointmentStatus(appointment.id, 'completed')}
                                className="btn btn-primary !py-1.5 !px-3"
                                title="Complete Consultation"
                              >
                                Complete
                              </button>
                            )}
                            
                            <Link
                              to={`/doctor/prescriptions/create/${appointment.id}`}
                              className="btn btn-secondary !py-1.5 !px-3"
                              title="Create Prescription"
                            >
                              Prescription
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </PageShell>
  )
}
