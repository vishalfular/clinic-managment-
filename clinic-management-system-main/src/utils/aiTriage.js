const normalize = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const countHits = (text, keywords) => {
  if (!text) return 0
  let score = 0
  for (const kw of keywords) {
    if (!kw) continue
    if (text.includes(kw)) score += 1
  }
  return score
}

const SPECIALTY_RULES = [
  {
    specialty: 'Emergency',
    keywords: [
      'chest pain',
      'severe chest pain',
      'shortness of breath',
      'breathing difficulty',
      'difficulty breathing',
      'unconscious',
      'faint',
      'seizure',
      'stroke',
      'slurred speech',
      'one sided weakness',
      'bleeding',
      'severe bleeding'
    ],
    priority: 100
  },
  {
    specialty: 'ENT',
    keywords: ['ear pain', 'earache', 'sore throat', 'throat pain', 'sinus', 'nose bleed', 'tonsil'],
    priority: 40
  },
  {
    specialty: 'Dermatology',
    keywords: ['rash', 'itch', 'itching', 'acne', 'eczema', 'psoriasis', 'hives', 'skin', 'fungal'],
    priority: 35
  },
  {
    specialty: 'Gynecology',
    keywords: ['pregnant', 'pregnancy', 'missed period', 'period pain', 'pcod', 'pcos', 'vaginal', 'uterus'],
    priority: 35
  },
  {
    specialty: 'Orthopedics',
    keywords: ['back pain', 'knee pain', 'joint pain', 'fracture', 'sprain', 'shoulder pain', 'bone pain'],
    priority: 30
  },
  {
    specialty: 'Gastroenterology',
    keywords: ['stomach', 'abdominal pain', 'diarrhea', 'vomit', 'vomiting', 'nausea', 'constipation', 'acidity'],
    priority: 30
  },
  {
    specialty: 'Pulmonology',
    keywords: ['asthma', 'wheezing', 'cough', 'breathless', 'breathlessness', 'lung'],
    priority: 28
  },
  {
    specialty: 'Cardiology',
    keywords: ['palpitations', 'high bp', 'hypertension', 'heart', 'chest tightness'],
    priority: 28
  },
  {
    specialty: 'Ophthalmology',
    keywords: ['eye', 'red eye', 'vision', 'blur', 'blurry', 'watering', 'conjunctivitis'],
    priority: 25
  },
  {
    specialty: 'Dentistry',
    keywords: ['tooth', 'toothache', 'gum', 'jaw pain', 'cavity'],
    priority: 25
  },
  {
    specialty: 'Pediatrics',
    keywords: ['child', 'infant', 'baby', 'newborn', 'pediatric', 'paediatric'],
    priority: 20
  },
  {
    specialty: 'General Physician',
    keywords: ['fever', 'cold', 'flu', 'headache', 'body ache', 'fatigue', 'weakness', 'viral'],
    priority: 10
  }
]

const MEDICINE_SUGGESTIONS = [
  {
    when: ['fever', 'headache', 'body ache'],
    items: ['Paracetamol (as advised)']
  },
  {
    when: ['cold', 'runny nose', 'sneezing', 'allergy', 'itch'],
    items: ['Antihistamine (as advised)']
  },
  {
    when: ['diarrhea', 'loose motion', 'vomiting', 'dehydration'],
    items: ['ORS / electrolyte fluids']
  },
  {
    when: ['acidity', 'heartburn', 'gas'],
    items: ['Antacid (as advised)']
  },
  {
    when: ['cough', 'sore throat'],
    items: ['Warm fluids, lozenges (supportive care)']
  }
]

function pickDoctorBySpecialty(doctors, specialty) {
  if (!Array.isArray(doctors) || doctors.length === 0) return null
  const normSpecialty = normalize(specialty)
  if (!normSpecialty) return doctors[0]?.fullName || null

  const exact = doctors.find((d) => normalize(d.specialization).includes(normSpecialty))
  if (exact) return exact.fullName

  const fallback = doctors.find((d) => normalize(d.specialization).includes('general'))
  return fallback?.fullName || doctors[0]?.fullName || null
}

function buildMedicineList(symptomsText) {
  const norm = normalize(symptomsText)
  const meds = new Set()
  for (const rule of MEDICINE_SUGGESTIONS) {
    if (countHits(norm, rule.when.map(normalize)) > 0) {
      for (const item of rule.items) meds.add(item)
    }
  }
  return [...meds]
}

export function triageSymptoms({ symptoms, doctors }) {
  const text = normalize(symptoms)

  if (!text) {
    return {
      recommendedSpecialty: null,
      recommendedDoctorName: null,
      medicines: [],
      urgency: 'normal',
      rationale: 'Add a few symptoms to get a recommendation.',
      disclaimer:
        'This is educational guidance only and not a medical diagnosis. For emergencies or severe symptoms, contact local emergency services.'
    }
  }

  let best = { specialty: 'General Physician', score: 0, priority: 0 }
  for (const rule of SPECIALTY_RULES) {
    const score = countHits(text, rule.keywords.map(normalize))
    const priority = rule.priority || 0
    if (score === 0) continue
    if (priority > best.priority || (priority === best.priority && score > best.score)) {
      best = { specialty: rule.specialty, score, priority }
    }
  }

  const urgency = best.specialty === 'Emergency' ? 'urgent' : 'normal'
  const recommendedSpecialty = best.specialty === 'Emergency' ? 'General Physician' : best.specialty
  const recommendedDoctorName = pickDoctorBySpecialty(doctors, recommendedSpecialty)
  const medicines = buildMedicineList(text)

  const rationale =
    urgency === 'urgent'
      ? 'Your symptoms may be serious. Please seek urgent medical care.'
      : `Based on your symptoms, starting with ${recommendedSpecialty} is likely appropriate.`

  return {
    recommendedSpecialty,
    recommendedDoctorName,
    medicines,
    urgency,
    rationale,
    disclaimer:
      'This is educational guidance only and not a medical diagnosis. Do not start/stop medicines without a clinician’s advice. For emergencies, contact local emergency services.'
  }
}

