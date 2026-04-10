import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { addDoc, collection, onSnapshot, query, where } from 'firebase/firestore'
import { Calendar, Clock, Mail, Phone, User, ArrowLeft, Stethoscope, Sparkles } from 'lucide-react'
import { db } from '../../firebase/config'
import AIAssistModal from '../../components/AIAssistModal'

export default function RequestAppointment() {
  const navigate = useNavigate()

  const [doctors, setDoctors] = useState([])
  const [loadingDoctors, setLoadingDoctors] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)

  const [form, setForm] = useState({
    patientName: '',
    patientPhone: '',
    patientEmail: '',
    patientAge: '',
    patientGender: 'Male',
    doctorName: '',
    appointmentDate: new Date().toISOString().split('T')[0],
    appointmentTime: '',
    appointmentType: 'consultation',
    notes: '',
    symptoms: ''
  })

  const timeSlots = useMemo(() => {
    const slots = []
    for (let hour = 11; hour <= 18; hour++) {
      const value = `${hour.toString().padStart(2, '0')}:00`
      const label = hour <= 11 ? '11:00 AM' : hour === 12 ? '12:00 PM' : `${hour - 12}:00 PM`
      slots.push({ value, label })
    }
    return slots
  }, [])

  const maxDate = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() + 7)
    return d.toISOString().split('T')[0]
  }, [])

  useEffect(() => {
    const staffRef = collection(db, 'staffData')
    const q = query(staffRef, where('role', '==', 'doctor'))

    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs
        .map((d) => d.data())
        .map((d) => ({
          id: d.id,
          fullName: d.fullName || d.displayName || 'Doctor',
          specialization: d.specialization || ''
        }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName))

      setDoctors(list)
      setLoadingDoctors(false)
    }, (err) => {
      console.error('Error loading doctors:', err)
      setLoadingDoctors(false)
      toast.error('Unable to load doctors right now')
    })

    return () => unsub()
  }, [])

  const setField = (key, value) => setForm((p) => ({ ...p, [key]: value }))

  const validate = () => {
    if (!form.patientName.trim()) return 'Enter your name'
    if (!form.patientPhone.trim()) return 'Enter your phone number'
    if (!form.patientEmail.trim()) return 'Enter your email'
    if (!form.doctorName.trim()) return 'Select a doctor'
    if (!form.appointmentDate) return 'Select a date'
    if (!form.appointmentTime) return 'Select a time'
    return null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const msg = validate()
    if (msg) {
      toast.error(msg)
      return
    }

    setSubmitting(true)
    try {
      await addDoc(collection(db, 'appointments'), {
        patientName: form.patientName.trim(),
        patientPhone: form.patientPhone.trim(),
        patientEmail: form.patientEmail.trim(),
        patientAge: form.patientAge,
        patientGender: form.patientGender,
        doctorName: form.doctorName,
        appointmentDate: form.appointmentDate,
        appointmentTime: form.appointmentTime,
        appointmentType: form.appointmentType,
        notes: form.notes?.trim?.() || '',
        symptoms: form.symptoms?.trim?.() || '',

        // Keep compatible with existing receptionist workflow
        status: 'scheduled',
        createdAt: new Date().toISOString(),
        createdBy: 'patient_public',
        source: 'patient_portal'
      })

      toast.success('Appointment request sent')
      navigate('/login')
    } catch (err) {
      console.error('Error creating appointment:', err)
      toast.error(err?.message?.includes('permission') ? 'Booking disabled (permission denied)' : 'Unable to submit request')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="app-bg">
      <header className="app-header">
        <div className="app-container py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 grid place-items-center">
              <Stethoscope className="w-5 h-5 text-slate-800" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold truncate">Book an Appointment</h1>
              <p className="text-sm text-slate-600 truncate">Request an appointment from home (no login required)</p>
            </div>
          </div>
          <Link to="/signup" className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>
      </header>

      <main className="app-container py-6 animate-enter">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSubmit} className="lg:col-span-2 card p-6">
            <h2 className="section-title">Patient details</h2>
            <p className="muted mt-1">Fill in your details and pick a doctor & time.</p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-slate-700">Full name</label>
                <div className="relative mt-2">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input className="input !pl-10" value={form.patientName} onChange={(e) => setField('patientName', e.target.value)} placeholder="Your name" />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Phone</label>
                <div className="relative mt-2">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input className="input !pl-10" value={form.patientPhone} onChange={(e) => setField('patientPhone', e.target.value)} placeholder="e.g. 9876543210" />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Email</label>
                <div className="relative mt-2">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="email" className="input !pl-10" value={form.patientEmail} onChange={(e) => setField('patientEmail', e.target.value)} placeholder="you@example.com" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-semibold text-slate-700">Age</label>
                  <input className="input mt-2" value={form.patientAge} onChange={(e) => setField('patientAge', e.target.value)} placeholder="Age" />
                </div>
                <div>
                  <label className="text-sm font-semibold text-slate-700">Gender</label>
                  <select className="input mt-2" value={form.patientGender} onChange={(e) => setField('patientGender', e.target.value)}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-slate-700">Doctor</label>
                <select className="input mt-2" value={form.doctorName} onChange={(e) => setField('doctorName', e.target.value)} disabled={loadingDoctors}>
                  <option value="">{loadingDoctors ? 'Loading doctors…' : 'Select doctor'}</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.fullName}>
                      {d.fullName}{d.specialization ? ` — ${d.specialization}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Appointment type</label>
                <select className="input mt-2" value={form.appointmentType} onChange={(e) => setField('appointmentType', e.target.value)}>
                  <option value="consultation">Consultation</option>
                  <option value="checkup">Checkup</option>
                  <option value="followup">Follow-up</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Date</label>
                <div className="relative mt-2">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="date"
                    className="input !pl-10"
                    min={new Date().toISOString().split('T')[0]}
                    max={maxDate}
                    value={form.appointmentDate}
                    onChange={(e) => setField('appointmentDate', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Time</label>
                <div className="relative mt-2">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <select className="input !pl-10" value={form.appointmentTime} onChange={(e) => setField('appointmentTime', e.target.value)}>
                    <option value="">Select time</option>
                    {timeSlots.map((s) => (
                      <option key={s.value} value={s.value}>{s.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label className="text-sm font-semibold text-slate-700">Symptoms (optional)</label>
                  <button
                    type="button"
                    className="btn btn-secondary !py-1.5 !px-3"
                    onClick={() => setAiOpen(true)}
                    disabled={loadingDoctors}
                    aria-label="Open AI assist"
                  >
                    <Sparkles className="w-4 h-4" />
                    AI assist
                  </button>
                </div>
                <textarea
                  className="input mt-2"
                  rows={3}
                  value={form.symptoms}
                  onChange={(e) => setField('symptoms', e.target.value)}
                  placeholder="Describe your symptoms"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-slate-700">Notes (optional)</label>
                <textarea className="input mt-2" rows={3} value={form.notes} onChange={(e) => setField('notes', e.target.value)} placeholder="Any additional notes" />
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                Your request will be confirmed by the clinic receptionist.
              </p>
              <button className="btn btn-primary" type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Request appointment'}
              </button>
            </div>
          </form>

          <aside className="card p-6 h-fit">
            <h3 className="font-bold">What happens next?</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>- Receptionist receives your request</li>
              <li>- They schedule / confirm the slot</li>
              <li>- You can then visit the clinic at the selected time</li>
            </ul>
            <div className="mt-6">
              <Link className="btn btn-secondary w-full" to="/login">
                Staff login
              </Link>
            </div>
          </aside>
        </div>
      </main>

      <AIAssistModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        doctors={doctors}
        initialSymptoms={form.symptoms}
        onApply={({ symptoms, doctorName, medicines, recommendedSpecialty }) => {
          if (symptoms) setField('symptoms', symptoms)
          if (doctorName) setField('doctorName', doctorName)

          const extra =
            medicines?.length || recommendedSpecialty
              ? `\nAI suggestions: ${recommendedSpecialty ? `Doctor type: ${recommendedSpecialty}. ` : ''}${
                  medicines?.length ? `Medicines: ${medicines.join(', ')}.` : ''
                }`
              : ''

          if (extra.trim()) {
            setField('notes', `${form.notes || ''}${(form.notes || '').trim() ? '\n' : ''}${extra.trim()}`)
          }
        }}
      />
    </div>
  )
}

