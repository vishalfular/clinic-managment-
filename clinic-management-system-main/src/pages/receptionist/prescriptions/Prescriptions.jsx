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
  Search,
  Filter,
  FileText,
  Pill,
  Eye,
  Download,
  Printer,
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  CalendarCheck,
  FileDown,
  Users,
  CheckCircle,
  AlertTriangle
} from 'lucide-react'
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore'
import { db } from '../../../firebase/config'
import { downloadPrescriptionPDF } from './PrescriptionPdfGenerator'

export default function ReceptionistPrescriptions() {
  const { currentUser } = useAuth()
  const [prescriptions, setPrescriptions] = useState([])
  const [filteredPrescriptions, setFilteredPrescriptions] = useState([])
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
  const [viewMode, setViewMode] = useState('today') // today, week, month, all
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterDoctor, setFilterDoctor] = useState('all')
  const [loading, setLoading] = useState(false)
  const [doctors, setDoctors] = useState([])

  // Fetch prescriptions
  useEffect(() => {
    if (!currentUser) return

    setLoading(true)
    
    const prescriptionsRef = collection(db, 'prescriptions')
    const q = query(prescriptionsRef, orderBy('createdAt', 'desc'))
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const prescriptionsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))
      setPrescriptions(prescriptionsData)
      setLoading(false)
      
      if (prescriptionsData.length > 0) {
        toast.success(`Loaded ${prescriptionsData.length} prescriptions`)
      } else {
        toast.success('No prescriptions found')
      }
    }, (error) => {
      console.error('Error fetching prescriptions:', error)
      toast.error('Error loading prescriptions')
      setLoading(false)
    })

    return () => unsubscribe()
  }, [currentUser])

  // Fetch doctors
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const staffRef = collection(db, 'staffData')
        const staffQuery = query(staffRef, where('role', '==', 'doctor'))
        
        const unsubscribe = onSnapshot(staffQuery, (snapshot) => {
          const doctorsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }))
          setDoctors(doctorsData)
        })

        return () => unsubscribe()
      } catch (error) {
        console.error('Error fetching doctors:', error)
      }
    }

    fetchDoctors()
  }, [])

  useEffect(() => {
    let filtered = prescriptions

    // Filter by date based on view mode
    if (viewMode === 'today') {
      filtered = filtered.filter(prescription => prescription.prescriptionDate === selectedDate)
    } else if (viewMode === 'week') {
      const startOfWeek = new Date(selectedDate)
      const endOfWeek = new Date(selectedDate)
      endOfWeek.setDate(endOfWeek.getDate() + 7)
      filtered = filtered.filter(prescription => {
        const prescriptionDate = new Date(prescription.prescriptionDate)
        return prescriptionDate >= startOfWeek && prescriptionDate < endOfWeek
      })
    } else if (viewMode === 'month') {
      const startOfMonth = new Date(selectedDate)
      const endOfMonth = new Date(selectedDate)
      endOfMonth.setMonth(endOfMonth.getMonth() + 1)
      filtered = filtered.filter(prescription => {
        const prescriptionDate = new Date(prescription.prescriptionDate)
        return prescriptionDate >= startOfMonth && prescriptionDate < endOfMonth
      })
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(prescription => 
        prescription.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prescription.doctorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        prescription.diagnosis.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    // Filter by status
    if (filterStatus !== 'all') {
      filtered = filtered.filter(prescription => prescription.status === filterStatus)
    }

    // Filter by doctor
    if (filterDoctor !== 'all') {
      filtered = filtered.filter(prescription => prescription.doctorName === filterDoctor)
    }

    setFilteredPrescriptions(filtered)
  }, [prescriptions, selectedDate, viewMode, searchTerm, filterStatus, filterDoctor])

  const handlePrintPrescription = (prescription) => {
    // Implement print functionality
    toast.success(`Printing prescription for ${prescription.patientName}`)
  }

  const handleDownloadPDF = (prescription) => {
    try {
      const success = downloadPrescriptionPDF(prescription)
      if (success) {
        toast.success(`PDF downloaded for ${prescription.patientName}`)
      } else {
        toast.error(`Failed to generate PDF for ${prescription.patientName}`)
      }
    } catch (error) {
      console.error('PDF generation error:', error)
      toast.error(`Error generating PDF for ${prescription.patientName}`)
    }
  }

  const handleDownloadAllPDFs = () => {
    try {
      let successCount = 0
      let errorCount = 0
      
      filteredPrescriptions.forEach((prescription, index) => {
        setTimeout(() => {
          try {
            const success = downloadPrescriptionPDF(prescription)
            if (success) {
              successCount++
            } else {
              errorCount++
            }
          } catch (error) {
            errorCount++
            console.error(`Error downloading PDF for ${prescription.patientName}:`, error)
          }
        }, index * 1000) // Delay each download by 1 second
      })
      
      toast.success(`Started downloading ${filteredPrescriptions.length} prescriptions`)
      
      // Show final result after all downloads
      setTimeout(() => {
        if (errorCount === 0) {
          toast.success(`Successfully downloaded ${successCount} prescriptions`)
        } else {
          toast.error(`Downloaded ${successCount} prescriptions, failed ${errorCount}`)
        }
      }, (filteredPrescriptions.length + 2) * 1000)
      
    } catch (error) {
      console.error('Bulk download error:', error)
      toast.error('Error starting bulk download')
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-emerald-700 bg-emerald-50 border border-emerald-100'
      case 'completed': return 'text-blue-700 bg-blue-50 border border-blue-100'
      case 'discontinued': return 'text-rose-700 bg-rose-50 border border-rose-100'
      case 'pending': return 'text-amber-700 bg-amber-50 border border-amber-100'
      default: return 'text-slate-700 bg-slate-50 border border-slate-200'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'active': return <Pill className="w-4 h-4" />
      case 'completed': return <FileText className="w-4 h-4" />
      case 'discontinued': return <AlertTriangle className="w-4 h-4" />
      case 'pending': return <Clock className="w-4 h-4" />
      default: return <FileText className="w-4 h-4" />
    }
  }

  const todayPrescriptions = filteredPrescriptions.filter(prescription => prescription.prescriptionDate === selectedDate)

  return (
    <PageShell
      title="Prescriptions"
      subtitle="View and manage patient prescriptions"
      icon={<FileText className="w-6 h-6 text-slate-800" />}
      actions={
        <div className="flex gap-2">
          <Link to="/receptionist" className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <button onClick={handleDownloadAllPDFs} className="btn btn-primary">
            <FileDown className="w-4 h-4" />
            Download PDFs
          </button>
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
                placeholder="Search patients, doctors, or diagnosis…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input !pl-10 !py-2.5"
              />
            </div>
            
            <div className="inline-flex rounded-2xl border border-slate-200/70 bg-white p-1">
              <button
                onClick={() => setViewMode('today')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'today' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                Today
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'week' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarRange className="w-4 h-4" />
                Week
              </button>
              <button
                onClick={() => setViewMode('month')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'month' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                Month
              </button>
              <button
                onClick={() => setViewMode('all')}
                className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-2 text-sm font-semibold ${
                  viewMode === 'all' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <FileText className="w-4 h-4" />
                All
              </button>
            </div>

            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input !py-2.5">
              <option value="all">All status</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="discontinued">Discontinued</option>
              <option value="pending">Pending</option>
            </select>

            <select value={filterDoctor} onChange={(e) => setFilterDoctor(e.target.value)} className="input !py-2.5">
              <option value="all">All doctors</option>
              {doctors.map(doctor => (
                <option key={doctor.id} value={doctor.fullName}>
                  {doctor.fullName}
                </option>
              ))}
            </select>
          </div>
          
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input !py-2.5 w-full sm:w-auto"
          />
        </div>
      </div>

      {/* Today's Prescriptions */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="section-title flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-700" />
            Today
          </h2>
          <span className="badge">{todayPrescriptions.length} prescriptions</span>
        </div>
          
          {loading ? (
            <div className="card p-10 text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-800 mx-auto"></div>
              <p className="text-slate-600 mt-4">Loading prescriptions…</p>
            </div>
          ) : todayPrescriptions.length === 0 ? (
            <div className="card p-10 text-center">
              <FileText className="w-14 h-14 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-600">No prescriptions for today</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {todayPrescriptions.map((prescription) => (
                <div key={prescription.id} className="card p-6 card-hover">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-semibold">{prescription.patientName}</h3>
                      <p className="text-slate-600">{prescription.patientAge || 'N/A'} years old, {prescription.patientGender || 'N/A'}</p>
                    </div>
                    <div className="flex space-x-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${getStatusColor(prescription.status)}`}>
                        {getStatusIcon(prescription.status)}
                        <span className="capitalize">{prescription.status}</span>
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-300">{prescription.prescriptionDate}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-300">Dr. {prescription.doctorName}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-300">{prescription.patientPhone}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Mail className="w-4 h-4 text-slate-400" />
                      <span className="text-slate-300">{prescription.patientEmail}</span>
                    </div>
                  </div>
                  
                  {prescription.diagnosis && (
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-slate-300 mb-1">Diagnosis:</h4>
                      <p className="text-sm text-slate-400">{prescription.diagnosis}</p>
                    </div>
                  )}
                  
                  <div className="mb-4">
                    <h4 className="text-sm font-medium text-slate-300 mb-1">Medicines ({prescription.medicines?.length || 0}):</h4>
                    <div className="space-y-1">
                      {prescription.medicines?.slice(0, 3).map((medicine, index) => (
                        <p key={index} className="text-sm text-slate-400">
                          • {medicine.name} - {medicine.dosage}
                        </p>
                      ))}
                      {prescription.medicines?.length > 3 && (
                        <p className="text-sm text-slate-400">+{prescription.medicines.length - 3} more medicines</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Link to={`/receptionist/prescriptions/view/${prescription.id}`} className="btn btn-secondary flex-1">
                      <Eye className="w-4 h-4" />
                      <span>View</span>
                    </Link>
                    <button
                      onClick={() => handlePrintPrescription(prescription)}
                      className="btn btn-secondary !px-3"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownloadPDF(prescription)}
                      className="btn btn-primary !px-3"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
      </div>

      {/* All Prescriptions Table */}
      {filteredPrescriptions.length > 0 && (
        <div className="mt-10">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="section-title flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-700" />
              All prescriptions
            </h2>
            <span className="badge">{filteredPrescriptions.length}</span>
          </div>
          
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Diagnosis</th>
                    <th>Medicines</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPrescriptions.map((prescription) => (
                    <tr key={prescription.id}>
                      <td>
                        <div>
                          <p className="font-semibold text-slate-900">{prescription.patientName}</p>
                          <p className="text-sm text-slate-500">{prescription.patientPhone}</p>
                        </div>
                      </td>
                      <td className="text-slate-700">{prescription.doctorName}</td>
                      <td className="text-slate-700">{prescription.prescriptionDate}</td>
                      <td className="text-slate-700">{prescription.diagnosis || 'N/A'}</td>
                      <td className="text-slate-700">{prescription.medicines?.length || 0} medicines</td>
                      <td>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 w-fit ${getStatusColor(prescription.status)}`}>
                          {getStatusIcon(prescription.status)}
                          <span className="capitalize">{prescription.status}</span>
                        </span>
                      </td>
                      <td>
                        <div className="flex gap-2">
                          <Link to={`/receptionist/prescriptions/view/${prescription.id}`} className="btn btn-secondary !py-1.5 !px-3">
                            View
                          </Link>
                          <button onClick={() => handleDownloadPDF(prescription)} className="btn btn-primary !py-1.5 !px-3">
                            PDF
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}
