import 'dotenv/config'
import admin from 'firebase-admin'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { logger } from 'firebase-functions'
import { DateTime } from 'luxon'
import twilio from 'twilio'

if (!admin.apps.length) {
  admin.initializeApp()
}

function requireEnv(name) {
  const v = process.env[name]
  if (!v) throw new Error(`Missing required env var: ${name}`)
  return v
}

function toE164(phone) {
  if (!phone) return null
  const raw = String(phone).trim()
  if (!raw) return null
  if (raw.startsWith('+')) return raw
  const digits = raw.replace(/[^\d]/g, '')
  if (!digits) return null
  // India-first default: if 10 digits, assume +91. If 12 digits and starts with 91, assume +.
  if (digits.length === 10) return `+91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`
  return `+${digits}`
}

function buildAppointmentDateTime({ appointmentDate, appointmentTime, timeZone }) {
  // appointmentDate: YYYY-MM-DD, appointmentTime: HH:mm
  if (!appointmentDate || !appointmentTime) return null
  const dt = DateTime.fromFormat(`${appointmentDate} ${appointmentTime}`, 'yyyy-MM-dd HH:mm', { zone: timeZone })
  return dt.isValid ? dt : null
}

export const sendAppointmentSmsReminders = onSchedule(
  {
    schedule: 'every 5 minutes',
    timeZone: process.env.CLINIC_TIMEZONE || 'Asia/Kolkata',
    retryCount: 0,
    region: 'asia-south1'
  },
  async () => {
    const timeZone = process.env.CLINIC_TIMEZONE || 'Asia/Kolkata'
    const leadMinutes = Number(process.env.REMINDER_LEAD_MINUTES || 30)

    const accountSid = requireEnv('TWILIO_ACCOUNT_SID')
    const authToken = requireEnv('TWILIO_AUTH_TOKEN')
    const fromNumber = requireEnv('TWILIO_FROM_NUMBER')
    const client = twilio(accountSid, authToken)

    const now = DateTime.now().setZone(timeZone)
    const windowStart = now.plus({ minutes: leadMinutes })
    const windowEnd = windowStart.plus({ minutes: 5 })

    // We only need to scan today & tomorrow (local clinic timezone).
    const datesToCheck = [now.toFormat('yyyy-MM-dd'), now.plus({ days: 1 }).toFormat('yyyy-MM-dd')]

    const db = admin.firestore()
    const appointmentsRef = db.collection('appointments')

    let totalCandidates = 0
    let totalSent = 0
    let totalSkipped = 0
    let totalErrors = 0

    for (const dateStr of datesToCheck) {
      // Keep query simple; do extra filtering in code to avoid index requirements.
      const snap = await appointmentsRef.where('appointmentDate', '==', dateStr).get()

      for (const doc of snap.docs) {
        totalCandidates++
        const data = doc.data() || {}

        const status = data.status || ''
        if (!['scheduled', 'token_generated'].includes(status)) {
          totalSkipped++
          continue
        }

        if (data.reminderSmsSent === true) {
          totalSkipped++
          continue
        }

        const apptDt = buildAppointmentDateTime({
          appointmentDate: data.appointmentDate,
          appointmentTime: data.appointmentTime,
          timeZone
        })
        if (!apptDt) {
          totalSkipped++
          continue
        }

        // Reminder trigger window (e.g., exactly 30 minutes before, within scheduler interval).
        if (apptDt < windowStart || apptDt >= windowEnd) {
          totalSkipped++
          continue
        }

        const to = toE164(data.patientPhone)
        if (!to) {
          totalSkipped++
          continue
        }

        const patientName = data.patientName || 'Patient'
        const doctorName = data.doctorName ? ` with Dr. ${data.doctorName}` : ''
        const apptTimeLocal = apptDt.toFormat('hh:mm a')

        const body =
          `Reminder: Hi ${patientName}, your appointment is at ${apptTimeLocal} today${doctorName}. ` +
          `Please arrive 10 minutes early. — Life Clinic`

        try {
          const msg = await client.messages.create({
            to,
            from: fromNumber,
            body
          })

          await doc.ref.set(
            {
              reminderSmsSent: true,
              reminderSmsSentAt: admin.firestore.FieldValue.serverTimestamp(),
              reminderSmsLeadMinutes: leadMinutes,
              reminderSmsTwilioSid: msg.sid
            },
            { merge: true }
          )

          totalSent++
        } catch (err) {
          totalErrors++
          logger.error('SMS reminder send failed', {
            appointmentId: doc.id,
            patientPhone: data.patientPhone,
            error: String(err?.message || err)
          })
        }
      }
    }

    logger.info('SMS reminder job finished', {
      timeZone,
      leadMinutes,
      now: now.toISO(),
      windowStart: windowStart.toISO(),
      windowEnd: windowEnd.toISO(),
      totalCandidates,
      totalSent,
      totalSkipped,
      totalErrors
    })
  }
)

