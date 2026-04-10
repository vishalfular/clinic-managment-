import { useState, useEffect } from 'react'
import { useAuth } from '../../../hooks/useAuth'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import LogoutButton from '../../../components/LogoutButton'
import PageShell from '../../../components/ui/PageShell'
import { 
  User, 
  Calendar, 
  Clock, 
  Phone, 
  Mail, 
  Check,
  X,
  AlertTriangle,
  Search,
  CalendarDays,
  CalendarRange,
  CalendarCheck,
  ArrowLeft
} from 'lucide-react'
import { collection, onSnapshot, query, orderBy, updateDoc, doc, getDoc } from 'firebase/firestore'
import { db } from '../../../firebase/config'

export default function DoctorAppointments() {
  const { currentUser } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [filteredAppointments, setFilteredAppointments] = useState([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [viewMode, setViewMode] = useState('today') // today, week, month
  const [searchTerm, setSearchTerm] = useState('')
      const [selectedAppointment, setSelectedAppointment] = useState(null)
  const [showPatientDetails, setShowPatientDetails] = useState(false)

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
          // Use fullName from staffData, fallback to displayName, then to 'Unknown Doctor'
          const name = userData.fullName || currentUser.displayName || 'Unknown Doctor'
          setDoctorName(name)
        } else {
          // Fallback to displayName if no staffData document exists
          setDoctorName(currentUser.displayName || 'Unknown Doctor')
        }
      } catch (error) {
        console.error('Error fetching doctor name:', error)
        setDoctorName(currentUser.displayName || 'Unknown Doctor')
      }
    }

    fetchDoctorName()
  }, [currentUser])

  // Fetch appointments for the logged-in doctor
  useEffect(() => {
    if (!currentUser || !doctorName) return

    toast.success('Loading your appointments...')
    
    // Fetch all appointments and filter client-side to handle name variations
    
    const appointmentsRef = collection(db, 'appointments')
    const q = query(appointmentsRef, orderBy('createdAt', 'desc'))
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const allAppointments = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      
      // Filter appointments for this doctor with multiple name variations
      const doctorAppointments = allAppointments.filter(appointment => {
        const appointmentDoctorName = appointment.doctorName || ''
        const currentDoctorName = doctorName || ''
        
        // Try exact match first
        if (appointmentDoctorName === currentDoctorName) {
          return true
        }
        
        // Try case-insensitive match
        if (appointmentDoctorName.toLowerCase() === currentDoctorName.toLowerCase()) {
          return true
        }
        
        // Try matching without "Dr." prefix
        const cleanAppointmentName = appointmentDoctorName.replace(/^Dr\.\s*/i, '').trim()
        const cleanCurrentName = currentDoctorName.replace(/^Dr\.\s*/i, '').trim()
        if (cleanAppointmentName === cleanCurrentName) {
          return true
        }
        
        // Try matching with "Dr." prefix
        const withDrAppointmentName = appointmentDoctorName.startsWith('Dr.') ? appointmentDoctorName : `Dr. ${appointmentDoctorName}`
        const withDrCurrentName = currentDoctorName.startsWith('Dr.') ? currentDoctorName : `Dr. ${currentDoctorName}`
        if (withDrAppointmentName === withDrCurrentName) {
          return true
        }
        
        return false
      })
      
      setAppointments(doctorAppointments)
      
      if (doctorAppointments.length > 0) {
        toast.success(`Loaded ${doctorAppointments.length} appointments`)
      } else {
        toast.success('No appointments found for you')
      }
    }, (error) => {
      console.error('Error fetching appointments:', error)
      toast.error('Error loading appointments')
    })

    return () => unsubscribe()
  }, [currentUser, doctorName])

  useEffect(() => {
    let filtered = appointments

    // Filter by date based on view mode
    if (viewMode === 'today') {
      filtered = filtered.filter(apt => apt.appointmentDate === selectedDate)
    } else if (viewMode === 'week') {
      const startOfWeek = new Date(selectedDate)
      const endOfWeek = new Date(selectedDate)
      endOfWeek.setDate(endOfWeek.getDate() + 7)
      filtered = filtered.filter(apt => {
        const aptDate = new Date(apt.appointmentDate)
        return aptDate >= startOfWeek && aptDate < endOfWeek
      })
    } else if (viewMode === 'month') {
      const startOfMonth = new Date(selectedDate)
      const endOfMonth = new Date(selectedDate)
      endOfMonth.setMonth(endOfMonth.getMonth() + 1)
      filtered = filtered.filter(apt => {
        const aptDate = new Date(apt.appointmentDate)
        return aptDate >= startOfMonth && aptDate < endOfMonth
      })
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(apt => 
        apt.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.appointmentType.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    setFilteredAppointments(filtered)
  }, [appointments, selectedDate, viewMode, searchTerm])

  const handleViewPatientDetails = (appointment) => {
    setSelectedAppointment(appointment)
    setShowPatientDetails(true)
    toast.success('Patient details opened!')
  }

  const handleSearchChange = (e) => {
    const value = e.target.value
    setSearchTerm(value)
    if (value.trim()) {
      toast.success(`Searching for: "${value}"`)
    }
  }

  const handleViewModeChange = (mode) => {
    setViewMode(mode)
    toast.success(`Viewing appointments: ${mode}`)
  }

  const handleCompleteAppointment = async (appointmentId) => {
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId)
      await updateDoc(appointmentRef, {
        status: 'completed',
        updatedAt: new Date().toISOString()
      })
      toast.success('Appointment marked as completed!')
    } catch (error) {
      console.error('Error completing appointment:', error)
      toast.error(`Error completing appointment: ${error.message}`)
    }
  }

  const handleCancelAppointment = async (appointmentId) => {
    try {
      const appointmentRef = doc(db, 'appointments', appointmentId)
      await updateDoc(appointmentRef, {
        status: 'cancelled',
        updatedAt: new Date().toISOString()
      })
      toast.success('Appointment cancelled successfully!')
    } catch (error) {
      console.error('Error cancelling appointment:', error)
      toast.error(`Error cancelling appointment: ${error.message}`)
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'text-blue-700 bg-blue-50 border border-blue-100'
      case 'completed': return 'text-emerald-700 bg-emerald-50 border border-emerald-100'
      case 'cancelled': return 'text-rose-700 bg-rose-50 border border-rose-100'
      case 'rescheduled': return 'text-amber-700 bg-amber-50 border border-amber-100'
      default: return 'text-slate-700 bg-slate-50 border border-slate-200'
    }
  }

     const getStatusIcon = (status) => {
     switch (status) {
       case 'scheduled': return <Clock className="w-4 h-4" />
       case 'completed': return <Check className="w-4 h-4" />
       case 'cancelled': return <X className="w-4 h-4" />
       case 'rescheduled': return <Calendar className="w-4 h-4" />
       default: return <AlertTriangle className="w-4 h-4" />
     }
   }

  const getAppointmentTypeColor = (type) => {
    switch (type) {
      case 'consultation': return 'text-indigo-700 bg-indigo-50 border border-indigo-100'
      case 'checkup': return 'text-emerald-700 bg-emerald-50 border border-emerald-100'
      case 'emergency': return 'text-rose-700 bg-rose-50 border border-rose-100'
      case 'followup': return 'text-blue-700 bg-blue-50 border border-blue-100'
      default: return 'text-slate-700 bg-slate-50 border border-slate-200'
    }
  }

  const todayAppointments = filteredAppointments.filter(apt => apt.appointmentDate === selectedDate)
  const upcomingAppointments = filteredAppointments.filter(apt => 
    apt.appointmentDate > selectedDate && apt.status === 'scheduled'
  )

  return (
    <PageShell
      title="Patient Appointments"
      subtitle={`Welcome, ${doctorName || 'Doctor'}`}
      icon={<User className="w-6 h-6 text-slate-800" />}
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
      {/* Controls */}
      <div className="card p-4 sm:p-5">
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
            <div className="relative w-full md:w-[320px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search patients…"
                value={searchTerm}
                onChange={handleSearchChange}
                className="input !pl-10 !py-2.5"
              />
            </div>
            
            <div className="inline-flex rounded-2xl border border-slate-200/70 bg-white p-1">
              <button
                onClick={() => handleViewModeChange('today')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'today' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                <span>Today</span>
              </button>
              <button
                onClick={() => handleViewModeChange('week')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'week' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarRange className="w-4 h-4" />
                <span>Week</span>
              </button>
              <button
                onClick={() => handleViewModeChange('month')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'month' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Month</span>
              </button>
            </div>
          </div>
          
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input !py-2.5 w-full sm:w-auto"
          />
        </div>
      </div>

      {/* Today's Appointments */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="section-title flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-700" />
            <span>Today</span>
          </h2>
          <span className="badge">{todayAppointments.length} appointments</span>
        </div>
          
          {todayAppointments.length === 0 ? (
            <div className="card p-10 text-center">
              <Calendar className="w-14 h-14 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No appointments scheduled for today</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {todayAppointments.map((appointment) => (
                <div key={appointment.id} className="card p-6 card-hover">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">{appointment.patientName}</h3>
                      <p className="text-slate-600">{appointment.patientAge || 'N/A'} years old, {appointment.patientGender || 'N/A'}</p>
                    </div>
                    <div className="flex space-x-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${getStatusColor(appointment.status)}`}>
                        {getStatusIcon(appointment.status)}
                        <span className="capitalize">{appointment.status}</span>
                      </span>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getAppointmentTypeColor(appointment.appointmentType)}`}>
                        {appointment.appointmentType}
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-3 mb-4">
                                         <div className="flex items-center space-x-2">
                       <Clock className="w-4 h-4 text-slate-400" />
                       <span className="text-slate-700">{appointment.appointmentTime}</span>
                     </div>
                     <div className="flex items-center space-x-2">
                       <Phone className="w-4 h-4 text-slate-400" />
                       <span className="text-slate-700">{appointment.patientPhone}</span>
                     </div>
                     <div className="flex items-center space-x-2">
                       <Mail className="w-4 h-4 text-slate-400" />
                       <span className="text-slate-700">{appointment.patientEmail}</span>
                     </div>
                  </div>
                  
                  {appointment.symptoms && (
                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-slate-700 mb-1">Symptoms</h4>
                      <p className="text-sm text-slate-600">{appointment.symptoms}</p>
                    </div>
                  )}
                  
                  {appointment.notes && (
                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-slate-700 mb-1">Notes</h4>
                      <p className="text-sm text-slate-600">{appointment.notes}</p>
                    </div>
                  )}
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleViewPatientDetails(appointment)}
                      className="btn btn-secondary flex-1"
                    >
                      View Details
                    </button>
                    {appointment.status === 'scheduled' && (
                      <>
                                                 <button
                           onClick={() => handleCompleteAppointment(appointment.id)}
                           className="btn btn-primary !px-3"
                         >
                           <Check className="w-4 h-4" />
                         </button>
                         <button
                           onClick={() => handleCancelAppointment(appointment.id)}
                           className="btn btn-danger !px-3"
                         >
                           <X className="w-4 h-4" />
                         </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

        {/* Upcoming Appointments */}
        {upcomingAppointments.length > 0 && (
          <div>
            <div className="mt-10 flex items-center justify-between gap-3 mb-4">
              <h2 className="section-title flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-700" />
                <span>Upcoming</span>
              </h2>
              <span className="badge badge-success">{upcomingAppointments.length}</span>
            </div>
            
            <div className="card p-6">
              <div className="space-y-4">
                {upcomingAppointments.slice(0, 5).map((appointment) => (
                  <div key={appointment.id} className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 p-4 rounded-2xl border border-slate-200/70 bg-white hover:bg-slate-50/60 transition-colors">
                    <div>
                      <h3 className="font-semibold">{appointment.patientName}</h3>
                      <p className="text-sm text-slate-600">
                        {new Date(appointment.appointmentDate).toLocaleDateString()} at {appointment.appointmentTime}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getAppointmentTypeColor(appointment.appointmentType)}`}>
                        {appointment.appointmentType}
                      </span>
                      <button
                        onClick={() => handleViewPatientDetails(appointment)}
                        className="btn btn-secondary !py-1.5"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      
      {/* Patient Details Modal */}
      {showPatientDetails && selectedAppointment && (
        <div className="modal-backdrop">
          <div className="modal-panel max-w-5xl">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-xl font-bold">Patient Details</h2>
              <button
                onClick={() => setShowPatientDetails(false)}
                className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 grid place-items-center text-slate-700"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Patient Information */}
              <div className="space-y-4">
                <div className="card p-4">
                  <h3 className="text-lg font-bold mb-3">Patient Information</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-600">Name</span>
                      <span className="font-semibold text-slate-900">{selectedAppointment.patientName}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-600">Age</span>
                      <span className="text-slate-900">{selectedAppointment.patientAge || 'N/A'} years old</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-600">Gender</span>
                      <span className="text-slate-900">{selectedAppointment.patientGender || 'N/A'}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-600">Phone</span>
                      <span className="text-slate-900">{selectedAppointment.patientPhone}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-600">Email</span>
                      <span className="text-slate-900">{selectedAppointment.patientEmail}</span>
                    </div>
                  </div>
                </div>

                <div className="card p-4">
                  <h3 className="text-lg font-bold mb-3">Vital Signs</h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-600">Blood Pressure</span>
                      <p className="font-semibold text-slate-900">{selectedAppointment.vitalSigns?.bloodPressure || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Heart Rate</span>
                      <p className="font-semibold text-slate-900">{selectedAppointment.vitalSigns?.heartRate || 'N/A'} bpm</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Temperature</span>
                      <p className="font-semibold text-slate-900">{selectedAppointment.vitalSigns?.temperature || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-slate-600">Weight</span>
                      <p className="font-semibold text-slate-900">{selectedAppointment.vitalSigns?.weight || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Medical Information */}
              <div className="space-y-4">
                <div className="card p-4">
                  <h3 className="text-lg font-bold mb-3">Medical History</h3>
                  <p className="text-slate-700 text-sm">{selectedAppointment.medicalHistory || 'No medical history available'}</p>
                </div>

                <div className="card p-4">
                  <h3 className="text-lg font-bold mb-3">Current Medications</h3>
                  <p className="text-slate-700 text-sm">{selectedAppointment.medications || 'No medications listed'}</p>
                </div>

                <div className="card p-4">
                  <h3 className="text-lg font-bold mb-3">Current Symptoms</h3>
                  <p className="text-slate-700 text-sm">{selectedAppointment.symptoms || 'No symptoms reported'}</p>
                </div>

                <div className="card p-4">
                  <h3 className="text-lg font-bold mb-3">Appointment Notes</h3>
                  <p className="text-slate-700 text-sm">{selectedAppointment.notes || 'No notes available'}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-200/70">
              <button
                onClick={() => setShowPatientDetails(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
              {selectedAppointment.status === 'scheduled' && (
                <>
                  <button
                    onClick={() => {
                      handleCompleteAppointment(selectedAppointment.id)
                      setShowPatientDetails(false)
                    }}
                    className="btn btn-primary"
                  >
                    Mark Complete
                  </button>
                  <button
                    onClick={() => {
                      handleCancelAppointment(selectedAppointment.id)
                      setShowPatientDetails(false)
                    }}
                    className="btn btn-danger"
                  >
                    Cancel Appointment
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
