import React, { useMemo, useState } from 'react'
import { X, Sparkles, AlertTriangle, Stethoscope } from 'lucide-react'
import { triageSymptoms } from '../utils/aiTriage'

export default function AIAssistModal({ open, onClose, doctors, initialSymptoms = '', onApply }) {
  const [symptoms, setSymptoms] = useState(initialSymptoms || '')
  const [result, setResult] = useState(null)

  const doctorCount = doctors?.length || 0

  const canRun = useMemo(() => symptoms.trim().length > 0, [symptoms])

  if (!open) return null

  const run = () => {
    const r = triageSymptoms({ symptoms, doctors })
    setResult(r)
  }

  const apply = () => {
    if (!result) run()
    const r = result || triageSymptoms({ symptoms, doctors })
    onApply?.({
      symptoms,
      doctorName: r.recommendedDoctorName || '',
      medicines: r.medicines || [],
      recommendedSpecialty: r.recommendedSpecialty || ''
    })
    onClose?.()
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="AI assistance">
      <div className="modal-panel max-w-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 grid place-items-center">
                <Sparkles className="w-5 h-5 text-slate-800" />
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold truncate">AI Assist (Doctor + medicine suggestions)</h3>
                <p className="text-sm text-slate-600 truncate">
                  Uses symptom keywords to suggest a starting doctor.
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            className="w-10 h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 grid place-items-center"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="w-5 h-5 text-slate-700" />
          </button>
        </div>

        <div className="mt-5">
          <label className="text-sm font-semibold text-slate-700">Describe symptoms</label>
          <textarea
            className="input mt-2"
            rows={4}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Example: fever and sore throat since 2 days"
          />
          <p className="text-xs text-slate-500 mt-2">
            Doctors loaded: <span className="font-semibold text-slate-700">{doctorCount}</span>
          </p>
        </div>

        {result ? (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            {result.urgency === 'urgent' ? (
              <div className="flex items-start gap-2 text-rose-800">
                <AlertTriangle className="w-5 h-5 mt-0.5" />
                <div className="min-w-0">
                  <p className="font-bold">Urgent</p>
                  <p className="text-sm">{result.rationale}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-700">{result.rationale}</p>
            )}

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-white border border-slate-200 p-3">
                <p className="text-xs font-semibold text-slate-500">Recommended specialty</p>
                <p className="mt-1 font-bold text-slate-900">{result.recommendedSpecialty || '—'}</p>
              </div>
              <div className="rounded-xl bg-white border border-slate-200 p-3">
                <p className="text-xs font-semibold text-slate-500">Suggested doctor</p>
                <p className="mt-1 font-bold text-slate-900">{result.recommendedDoctorName || '—'}</p>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-white border border-slate-200 p-3">
              <p className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                <Stethoscope className="w-4 h-4" />
                Medicine suggestions (generic)
              </p>
              {result.medicines?.length ? (
                <ul className="mt-2 text-sm text-slate-700 space-y-1">
                  {result.medicines.map((m) => (
                    <li key={m}>- {m}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-600">No medicine suggestions based on the text provided.</p>
              )}
              <p className="mt-3 text-xs text-slate-500">{result.disclaimer}</p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-700">
              Click <span className="font-semibold">Get recommendation</span> to see the suggested doctor and medicine list.
            </p>
            <p className="text-xs text-slate-500 mt-2">
              Disclaimer: This is educational guidance only, not a diagnosis.
            </p>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-end">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-secondary" onClick={run} disabled={!canRun}>
            <Sparkles className="w-4 h-4" />
            Get recommendation
          </button>
          <button type="button" className="btn btn-primary" onClick={apply} disabled={!canRun}>
            Apply to form
          </button>
        </div>
      </div>
    </div>
  )
}

