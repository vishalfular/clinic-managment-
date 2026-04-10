import { useState, useEffect } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import { Hash, Clock, User, AlertCircle } from 'lucide-react'
import PageShell from './ui/PageShell'

export default function TokenDisplay() {
  const [currentToken, setCurrentToken] = useState(null)
  const [nextToken, setNextToken] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    if (!selectedDate) return

    setLoading(true)
    const appointmentsRef = collection(db, 'appointments')
    const q = query(
      appointmentsRef,
      where('appointmentDate', '==', selectedDate),
      where('status', 'in', ['token_generated', 'in_progress'])
    )
    
               const unsubscribe = onSnapshot(q, (snapshot) => {
        const appointmentsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        
        // Sort by token number
        const sortedAppointments = appointmentsData.sort((a, b) => {
          if (a.tokenNumber && b.tokenNumber) {
            return a.tokenNumber - b.tokenNumber
          }
          if (a.tokenNumber) return -1
          if (b.tokenNumber) return 1
          return 0
        })
        
        // Find current token (in_progress)
        const current = sortedAppointments.find(apt => apt.status === 'in_progress')
        setCurrentToken(current)
        
        // Find next token (first token_generated)
        const next = sortedAppointments.find(apt => apt.status === 'token_generated')
        setNextToken(next)
        
        setLoading(false)
      }, (error) => {
        console.error('Error fetching appointments:', error)
        setLoading(false)
      })

    return () => unsubscribe()
  }, [selectedDate])

  if (loading) {
    return (
      <div className="app-bg flex items-center justify-center">
        <div className="card p-10 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500 mx-auto mb-4"></div>
          <p className="text-lg text-slate-600">Loading queue…</p>
        </div>
      </div>
    )
  }

  return (
    <PageShell
      title="Patient Queue"
      subtitle={new Date(selectedDate).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })}
      icon={<Hash className="w-6 h-6 text-teal-200" />}
      actions={<span className="badge">Live</span>}
      containerClassName="max-w-4xl"
    >
        {/* Current Token */}
        {currentToken && (
          <div className="card p-8 mb-8 text-center border border-emerald-200 bg-emerald-50">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-emerald-700 mb-2">Currently Serving</h2>
              <div className="w-32 h-32 bg-white border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <span className="text-6xl font-bold text-emerald-700">{currentToken.tokenNumber}</span>
              </div>
              <div className="text-center">
                <h3 className="text-3xl font-bold text-slate-900 mb-2">{currentToken.patientName}</h3>
                <p className="text-lg text-slate-600">
                  {currentToken.patientAge} years, {currentToken.patientGender}
                </p>
                <p className="text-slate-600 mt-2">
                  <Clock className="w-4 h-4 inline mr-2 opacity-80" />
                  {currentToken.appointmentTime}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Next Token */}
        {nextToken && (
          <div className="card p-8 mb-8 text-center border border-slate-200 bg-white">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Next Patient</h2>
              <div className="w-24 h-24 bg-slate-50 border border-slate-200 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <span className="text-4xl font-bold text-slate-800">{nextToken.tokenNumber}</span>
              </div>
              <div className="text-center">
                <h3 className="text-2xl font-bold text-slate-900 mb-2">{nextToken.patientName}</h3>
                <p className="text-lg text-slate-600">
                  {nextToken.patientAge} years, {nextToken.patientGender}
                </p>
                <p className="text-slate-600 mt-2">
                  <Clock className="w-4 h-4 inline mr-2 opacity-80" />
                  {nextToken.appointmentTime}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* No Tokens Message */}
        {!currentToken && !nextToken && (
          <div className="card p-12 text-center">
            <div className="w-24 h-24 bg-slate-50 border border-slate-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-12 h-12 text-slate-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">No Active Tokens</h2>
            <p className="text-slate-600 text-lg">
              No patients are currently waiting or being served.
            </p>
          </div>
        )}

        {/* Instructions */}
        <div className="card p-6 text-center">
          <h3 className="text-lg font-semibold mb-4">Instructions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-600">
            <div className="flex items-center justify-center space-x-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
              <span>Green: Currently being served</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-3 h-3 bg-slate-700 rounded-full"></div>
              <span>Slate: Next in line</span>
            </div>
            <div className="flex items-center justify-center space-x-2">
              <div className="w-3 h-3 bg-slate-400 rounded-full"></div>
              <span>Gray: Waiting for token</span>
            </div>
          </div>
        </div>
    </PageShell>
  )
}
