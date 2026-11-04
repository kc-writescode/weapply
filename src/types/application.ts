export type YesNo = 'Yes' | 'No' | ''

export interface PersonalInfo {
  namePrefix: string
  firstName: string
  middleName: string
  lastName: string
  nameSuffix: string
  preferredName: string
  email: string
  phoneCountryCode: string
  phone: string
  phoneType: string
  dateOfBirth: string
  streetAddress: string
  addressLine2: string
  city: string
  county: string
  state: string
  zipCode: string
  country: string
  linkedIn: string
  website: string
  github: string
}

export interface PortalAccount {
  email: string
  password: string
}

export interface AuthorizationInfo {
  workAuthorized: YesNo
  sponsorshipRequired: YesNo
  sponsorshipType: string
  sponsorshipDetails: string
  status: string
  citizenship: string
  visaExpiration: string
  visaDetails: string
  employerSpecificAuthorization: YesNo
  over18: YesNo
  backgroundCheck: YesNo
  drugScreen: YesNo
  workFromUnitedStates: YesNo
  nonCompete: YesNo
  nonCompeteDetails: string
  felonyConviction: YesNo
  felonyDetails: string
  driversLicense: YesNo
  driversLicenseState: string
  securityClearanceHeld: YesNo
  securityClearance: string
  relativesAtCompanies: string
}

export interface ExperienceEntry {
  id: string
  jobTitle: string
  company: string
  location: string
  startDate: string
  endDate: string
  current: boolean
  description: string
}

export interface EducationEntry {
  id: string
  school: string
  degree: string
  fieldOfStudy: string
  gpa: string
  startYear: string
  endYear: string
}

export interface LanguageEntry {
  id: string
  language: string
  proficiency: string
}

export interface CertificationEntry {
  id: string
  name: string
  issuer: string
  date: string
}

export interface ReferenceEntry {
  id: string
  name: string
  relationship: string
  email: string
  phone: string
  company: string
}

export interface Preferences {
  targetTitles: string
  yearsOfExperience: string
  employmentTypes: string[]
  workMode: string
  desiredSalary: string
  minimumSalary: string
  currentSalary: string
  preferredLocations: string
  willingToRelocate: YesNo
  travel: string
  overtime: YesNo
  earliestStartDate: string
  noticePeriod: string
  smsOptIn: YesNo
  blacklist: string
  notes: string
}

export interface EeoInfo {
  gender: string
  hispanicLatino: string
  race: string
  veteran: string
  disability: string
}

export interface ApplicationDraft {
  personal: PersonalInfo
  portal: PortalAccount
  authorization: AuthorizationInfo
  experience: ExperienceEntry[]
  education: EducationEntry[]
  languages: LanguageEntry[]
  certifications: CertificationEntry[]
  skills: string
  preferences: Preferences
  references: ReferenceEntry[]
  eeo: EeoInfo
  coverLetter: string
  consent: boolean
}

export interface StoredApplication extends ApplicationDraft {
  id: string
  submittedAt: string
  resumeFileName: string
}

export interface ApplicationSummary {
  id: string
  submittedAt: string
  name: string
  email: string
  phone: string
  targetTitles: string
  location: string
  resumeFileName: string
  hiddenAt?: string
}

export const STEPS = [
  { id: 1, label: 'Personal' },
  { id: 2, label: 'Portal login' },
  { id: 3, label: 'Visa & sponsorship' },
  { id: 4, label: 'Experience' },
  { id: 5, label: 'Preferences' },
  { id: 6, label: 'Disclosures' },
] as const

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois',
  'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts',
  'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota',
  'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming', 'Outside the US',
]

export const NAME_PREFIXES = ['Mr.', 'Mrs.', 'Ms.', 'Mx.', 'Dr.']

export const PHONE_TYPES = ['Mobile', 'Home', 'Work']

export const WORK_AUTH_STATUSES = [
  'US Citizen',
  'Permanent Resident (Green Card)',
  'H-1B',
  'H-1B1',
  'F-1 OPT',
  'F-1 STEM OPT',
  'F-1 CPT',
  'TN',
  'L-1',
  'E-3',
  'O-1',
  'J-1',
  'EAD (asylum, TPS, or other)',
  'Other',
]

export const SPONSORSHIP_TYPES = [
  'H-1B transfer',
  'H-1B cap / lottery',
  'STEM OPT, then H-1B',
  'O-1',
  'TN',
  'L-1',
  'E-3',
  'Employment-based green card',
  'Other',
]

export const CLEARANCE_OPTIONS = ['None', 'Public Trust', 'Secret', 'Top Secret', 'TS/SCI']

export const DEGREE_OPTIONS = [
  'High school diploma or GED',
  'Associate',
  "Bachelor's",
  "Master's",
  'Doctorate',
  'Bootcamp or certificate',
  'Other',
]

export const EMPLOYMENT_TYPES = ['Full-time', 'Contract', 'Part-time', 'Internship']

export const WORK_MODES = ['Remote', 'Hybrid', 'On-site', 'Open to any']

export const TRAVEL_OPTIONS = ['None', 'Up to 25%', 'Up to 50%', 'Up to 75%', 'Up to 100%']

export const NOTICE_PERIODS = ['Immediately', '2 weeks', '30 days', '60 days', '90 days']

export const LANGUAGE_LEVELS = ['Native', 'Fluent', 'Professional', 'Conversational', 'Basic']

export const GENDER_OPTIONS = ['Male', 'Female', 'Non-binary', 'Decline to self-identify']

export const HISPANIC_OPTIONS = ['Yes', 'No', 'Decline to self-identify']

export const RACE_OPTIONS = [
  'American Indian or Alaska Native',
  'Asian',
  'Black or African American',
  'Native Hawaiian or Other Pacific Islander',
  'White',
  'Two or more races',
  'Decline to self-identify',
]

export const VETERAN_OPTIONS = [
  'I am not a protected veteran',
  'Disabled veteran',
  'Recently separated veteran',
  'Active duty wartime or campaign badge veteran',
  'Armed Forces service medal veteran',
  'I do not wish to answer',
]

export const DISABILITY_OPTIONS = [
  'Yes, I have a disability',
  'No, I do not have a disability',
  'I do not want to answer',
]

export function createId(): string {
  return crypto.randomUUID()
}

export function emptyExperience(): ExperienceEntry {
  return {
    id: createId(),
    jobTitle: '',
    company: '',
    location: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  }
}

export function emptyEducation(): EducationEntry {
  return {
    id: createId(),
    school: '',
    degree: '',
    fieldOfStudy: '',
    gpa: '',
    startYear: '',
    endYear: '',
  }
}

export function emptyLanguage(): LanguageEntry {
  return { id: createId(), language: '', proficiency: '' }
}

export function emptyCertification(): CertificationEntry {
  return { id: createId(), name: '', issuer: '', date: '' }
}

export function emptyReference(): ReferenceEntry {
  return {
    id: createId(),
    name: '',
    relationship: '',
    email: '',
    phone: '',
    company: '',
  }
}

export function emptyDraft(): ApplicationDraft {
  return {
    personal: {
      namePrefix: '',
      firstName: '',
      middleName: '',
      lastName: '',
      nameSuffix: '',
      preferredName: '',
      email: '',
      phoneCountryCode: '+1',
      phone: '',
      phoneType: 'Mobile',
      dateOfBirth: '',
      streetAddress: '',
      addressLine2: '',
      city: '',
      county: '',
      state: '',
      zipCode: '',
      country: 'United States',
      linkedIn: '',
      website: '',
      github: '',
    },
    portal: {
      email: '',
      password: '',
    },
    authorization: {
      workAuthorized: '',
      sponsorshipRequired: '',
      sponsorshipType: '',
      sponsorshipDetails: '',
      status: '',
      citizenship: '',
      visaExpiration: '',
      visaDetails: '',
      employerSpecificAuthorization: '',
      over18: '',
      backgroundCheck: '',
      drugScreen: '',
      workFromUnitedStates: '',
      nonCompete: '',
      nonCompeteDetails: '',
      felonyConviction: '',
      felonyDetails: '',
      driversLicense: '',
      driversLicenseState: '',
      securityClearanceHeld: '',
      securityClearance: 'None',
      relativesAtCompanies: '',
    },
    experience: [emptyExperience()],
    education: [emptyEducation()],
    languages: [],
    certifications: [],
    skills: '',
    preferences: {
      targetTitles: '',
      yearsOfExperience: '',
      employmentTypes: ['Full-time'],
      workMode: 'Remote',
      desiredSalary: '',
      minimumSalary: '',
      currentSalary: '',
      preferredLocations: '',
      willingToRelocate: '',
      travel: 'None',
      overtime: '',
      earliestStartDate: '',
      noticePeriod: '2 weeks',
      smsOptIn: '',
      blacklist: '',
      notes: '',
    },
    references: [],
    eeo: {
      gender: '',
      hispanicLatino: '',
      race: '',
      veteran: '',
      disability: '',
    },
    coverLetter: '',
    consent: false,
  }
}

export function passwordProblems(password: string): string | null {
  if (password.length < 8) return 'Use at least 8 characters'
  if (!/[a-z]/.test(password)) return 'Include a lowercase letter'
  if (!/[A-Z]/.test(password)) return 'Include an uppercase letter'
  if (!/\d/.test(password)) return 'Include a number'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Include a symbol'
  return null
}

export function visaDetailsRequired(status: string): boolean {
  return status !== '' && status !== 'US Citizen' && status !== 'Permanent Resident (Green Card)'
}

function filled(value: string): boolean {
  return value.trim().length > 0
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

function phoneDigits(value: string): string {
  return value.replace(/\D/g, '')
}

function looksLikeUrl(value: string): boolean {
  const trimmed = value.trim()
  if (!trimmed) return true
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    const url = new URL(withProtocol)
    return url.hostname.includes('.')
  } catch {
    return false
  }
}

function requireYesNo(errors: Record<string, string>, key: string, value: YesNo, message: string) {
  if (value !== 'Yes' && value !== 'No') errors[key] = message
}

function requireText(errors: Record<string, string>, key: string, value: string, message: string) {
  if (!filled(value)) errors[key] = message
}

function positiveMoney(value: string): boolean {
  const amount = Number(value)
  return value.trim() !== '' && !Number.isNaN(amount) && amount > 0
}

function experienceIsBlank(entry: ExperienceEntry): boolean {
  return !filled(entry.jobTitle)
    && !filled(entry.company)
    && !filled(entry.location)
    && !entry.startDate
    && !entry.endDate
    && !filled(entry.description)
}

function educationIsBlank(entry: EducationEntry): boolean {
  return !filled(entry.school)
    && !filled(entry.degree)
    && !filled(entry.fieldOfStudy)
    && !filled(entry.gpa)
    && !entry.startYear
    && !entry.endYear
}

function languageIsBlank(entry: LanguageEntry): boolean {
  return !filled(entry.language) && !filled(entry.proficiency)
}

function certificationIsBlank(entry: CertificationEntry): boolean {
  return !filled(entry.name) && !filled(entry.issuer) && !entry.date
}

function referenceIsBlank(entry: ReferenceEntry): boolean {
  return !filled(entry.name)
    && !filled(entry.relationship)
    && !filled(entry.email)
    && !filled(entry.phone)
    && !filled(entry.company)
}

export interface StepCheck {
  resume: File | null
  passwordConfirm: string
}

export function validateStep(
  step: number,
  draft: ApplicationDraft,
  extras: StepCheck,
): Record<string, string> {
  const errors: Record<string, string> = {}

  if (step === 1) {
    const person = draft.personal
    requireText(errors, 'firstName', person.firstName, 'Enter your legal first name')
    requireText(errors, 'lastName', person.lastName, 'Enter your legal last name')
    if (!isEmail(person.email)) errors.email = 'Enter a valid email address'
    if (phoneDigits(person.phone).length < 10) errors.phone = 'Enter a phone number with at least 10 digits'
    if (!person.dateOfBirth) {
      errors.dateOfBirth = 'Enter your date of birth'
    } else {
      const dob = new Date(`${person.dateOfBirth}T00:00:00`)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      if (Number.isNaN(dob.getTime()) || dob >= today) errors.dateOfBirth = 'Enter a valid date of birth'
    }
    requireText(errors, 'streetAddress', person.streetAddress, 'Enter your street address')
    requireText(errors, 'city', person.city, 'Enter your city')
    requireText(errors, 'state', person.state, 'Select your state')
    requireText(errors, 'zipCode', person.zipCode, 'Enter your ZIP or postal code')
    if (person.country.trim().toLowerCase() === 'united states' && person.state !== 'Outside the US') {
      if (!/^\d{5}(-\d{4})?$/.test(person.zipCode.trim())) errors.zipCode = 'Enter a 5-digit ZIP code'
    }
    requireText(errors, 'country', person.country, 'Enter your country')
    if (person.linkedIn && !looksLikeUrl(person.linkedIn)) errors.linkedIn = 'Enter a valid LinkedIn URL'
    if (person.website && !looksLikeUrl(person.website)) errors.website = 'Enter a valid URL'
    if (person.github && !looksLikeUrl(person.github)) errors.github = 'Enter a valid GitHub URL'
  }

  if (step === 2) {
    if (!isEmail(draft.portal.email)) errors.portalEmail = 'Enter the email to use on job portals'
    const problem = passwordProblems(draft.portal.password)
    if (problem) errors.portalPassword = problem
    const local = draft.portal.email.split('@')[0]?.trim() ?? ''
    if (local.length > 2 && draft.portal.password.toLowerCase().includes(local.toLowerCase())) {
      errors.portalPassword = 'Password cannot contain your email name. Workday rejects that.'
    }
    if (draft.portal.password !== extras.passwordConfirm) errors.passwordConfirm = 'Passwords do not match'
  }

  if (step === 3) {
    const auth = draft.authorization
    requireYesNo(errors, 'workAuthorized', auth.workAuthorized, 'Answer the work authorization question')
    requireYesNo(errors, 'sponsorshipRequired', auth.sponsorshipRequired, 'Answer the sponsorship question')
    requireText(errors, 'status', auth.status, 'Select your current work authorization')
    requireText(errors, 'citizenship', auth.citizenship, 'Enter your country of citizenship')
    if (visaDetailsRequired(auth.status)) {
      if (!auth.visaExpiration) errors.visaExpiration = 'Enter the visa or EAD expiration date'
      requireYesNo(
        errors,
        'employerSpecificAuthorization',
        auth.employerSpecificAuthorization,
        'Answer whether this authorization is limited to one employer',
      )
      if (auth.status === 'Other') requireText(errors, 'visaDetails', auth.visaDetails, 'Describe your work authorization')
    }
    if (auth.sponsorshipRequired === 'Yes') {
      requireText(errors, 'sponsorshipType', auth.sponsorshipType, 'Select the sponsorship you need')
    }
    requireYesNo(errors, 'over18', auth.over18, 'Answer whether you are 18 or older')
    requireYesNo(errors, 'backgroundCheck', auth.backgroundCheck, 'Answer the background check question')
    requireYesNo(errors, 'drugScreen', auth.drugScreen, 'Answer the drug test question')
    requireYesNo(errors, 'workFromUnitedStates', auth.workFromUnitedStates, 'Answer whether you will work from the US')
    requireYesNo(errors, 'nonCompete', auth.nonCompete, 'Answer the non-compete question')
    if (auth.nonCompete === 'Yes') {
      requireText(errors, 'nonCompeteDetails', auth.nonCompeteDetails, 'Describe the restriction')
    }
    requireYesNo(errors, 'felonyConviction', auth.felonyConviction, 'Answer the conviction question')
    if (auth.felonyConviction === 'Yes') {
      requireText(errors, 'felonyDetails', auth.felonyDetails, 'Add the explanation the application asks for')
    }
    requireYesNo(errors, 'driversLicense', auth.driversLicense, 'Answer the driver license question')
    if (auth.driversLicense === 'Yes') {
      requireText(errors, 'driversLicenseState', auth.driversLicenseState, 'Select the license state')
    }
    requireYesNo(errors, 'securityClearanceHeld', auth.securityClearanceHeld, 'Answer the clearance question')
    if (auth.securityClearanceHeld === 'Yes' && (!auth.securityClearance || auth.securityClearance === 'None')) {
      errors.securityClearance = 'Select the clearance level'
    }
  }

  if (step === 4) {
    const jobs = draft.experience.filter((entry) => !experienceIsBlank(entry))
    if (jobs.length === 0) errors.experience = 'Add at least one role'
    for (const entry of jobs) {
      if (!filled(entry.jobTitle)) errors[`exp-${entry.id}-jobTitle`] = 'Enter the job title'
      if (!filled(entry.company)) errors[`exp-${entry.id}-company`] = 'Enter the company'
      if (!entry.startDate) errors[`exp-${entry.id}-startDate`] = 'Enter a start date'
      if (!entry.current && !entry.endDate) errors[`exp-${entry.id}-endDate`] = 'Enter an end date or mark this role as current'
      if (entry.startDate && entry.endDate && !entry.current && entry.endDate < entry.startDate) {
        errors[`exp-${entry.id}-endDate`] = 'End date must be after the start date'
      }
    }

    const schools = draft.education.filter((entry) => !educationIsBlank(entry))
    if (schools.length === 0) errors.education = 'Add at least one school'
    for (const entry of schools) {
      if (!filled(entry.school)) errors[`edu-${entry.id}-school`] = 'Enter the school'
      if (!filled(entry.degree)) errors[`edu-${entry.id}-degree`] = 'Select a degree'
      if (entry.startYear && !/^\d{4}$/.test(entry.startYear)) errors[`edu-${entry.id}-startYear`] = 'Use a 4-digit year'
      if (entry.endYear && !/^\d{4}$/.test(entry.endYear)) errors[`edu-${entry.id}-endYear`] = 'Use a 4-digit year'
      if (/^\d{4}$/.test(entry.startYear) && /^\d{4}$/.test(entry.endYear) && entry.endYear < entry.startYear) {
        errors[`edu-${entry.id}-endYear`] = 'End year must be after the start year'
      }
    }

    for (const entry of draft.languages) {
      if (languageIsBlank(entry)) continue
      if (!filled(entry.language)) errors[`lang-${entry.id}-language`] = 'Enter the language'
      if (!filled(entry.proficiency)) errors[`lang-${entry.id}-proficiency`] = 'Select a proficiency'
    }

    for (const entry of draft.certifications) {
      if (certificationIsBlank(entry)) continue
      if (!filled(entry.name)) errors[`cert-${entry.id}-name`] = 'Enter the certification name'
    }

    requireText(errors, 'skills', draft.skills, 'List the skills employers should see')
    if (!/^\d{1,2}$/.test(draft.preferences.yearsOfExperience.trim())) {
      errors.yearsOfExperience = 'Enter total years of professional experience'
    }
  }

  if (step === 5) {
    const prefs = draft.preferences
    requireText(errors, 'targetTitles', prefs.targetTitles, 'Enter at least one target job title')
    if (prefs.employmentTypes.length === 0) errors.employmentTypes = 'Select at least one employment type'
    requireText(errors, 'workMode', prefs.workMode, 'Select a work mode')
    if (!positiveMoney(prefs.desiredSalary)) errors.desiredSalary = 'Enter the annual salary to put on applications'
    if (prefs.minimumSalary && !positiveMoney(prefs.minimumSalary)) {
      errors.minimumSalary = 'Enter a valid minimum salary'
    } else if (positiveMoney(prefs.minimumSalary) && positiveMoney(prefs.desiredSalary) && Number(prefs.minimumSalary) > Number(prefs.desiredSalary)) {
      errors.minimumSalary = 'Minimum must be at or below the desired salary'
    }
    if (prefs.currentSalary && !positiveMoney(prefs.currentSalary)) errors.currentSalary = 'Enter a valid current salary'
    requireText(errors, 'preferredLocations', prefs.preferredLocations, 'Enter preferred cities, states, or Remote US')
    requireYesNo(errors, 'willingToRelocate', prefs.willingToRelocate, 'Answer whether you will relocate')
    requireYesNo(errors, 'overtime', prefs.overtime, 'Answer the overtime question')
    requireYesNo(errors, 'smsOptIn', prefs.smsOptIn, 'Answer whether employers can text you')
    if (!prefs.earliestStartDate) errors.earliestStartDate = 'Enter the earliest date you can start'

    for (const entry of draft.references) {
      if (referenceIsBlank(entry)) continue
      if (!filled(entry.name)) errors[`ref-${entry.id}-name`] = 'Enter the reference name'
      if (!isEmail(entry.email)) errors[`ref-${entry.id}-email`] = 'Enter a valid email'
      if (phoneDigits(entry.phone).length < 10) errors[`ref-${entry.id}-phone`] = 'Enter a phone number'
    }
  }

  if (step === 6) {
    requireText(errors, 'gender', draft.eeo.gender, 'Select a response, including decline')
    requireText(errors, 'hispanicLatino', draft.eeo.hispanicLatino, 'Select a response, including decline')
    requireText(errors, 'race', draft.eeo.race, 'Select a response, including decline')
    requireText(errors, 'veteran', draft.eeo.veteran, 'Select a response, including decline')
    requireText(errors, 'disability', draft.eeo.disability, 'Select a response, including decline')
    if (!extras.resume) errors.resume = 'Upload a resume'
    else if (!/\.(pdf|doc|docx)$/i.test(extras.resume.name)) errors.resume = 'Upload a PDF, DOC, or DOCX file'
    else if (extras.resume.size > 5 * 1024 * 1024) errors.resume = 'Resume must be 5MB or smaller'
    if (!draft.consent) errors.consent = 'Confirm we can use this information to apply on your behalf'
  }

  return errors
}

function trimDeep<T>(value: T): T {
  if (typeof value === 'string') return value.trim() as T
  if (Array.isArray(value)) return value.map((item) => trimDeep(item)) as T
  if (value && typeof value === 'object') {
    const next: Record<string, unknown> = {}
    for (const [key, nested] of Object.entries(value)) next[key] = trimDeep(nested)
    return next as T
  }
  return value
}

export function prepareSubmission(draft: ApplicationDraft): ApplicationDraft {
  const password = draft.portal.password
  const trimmed = trimDeep(draft)
  return {
    ...trimmed,
    portal: { ...trimmed.portal, password },
    experience: trimmed.experience.filter((entry) => !experienceIsBlank(entry)),
    education: trimmed.education.filter((entry) => !educationIsBlank(entry)),
    languages: trimmed.languages.filter((entry) => !languageIsBlank(entry)),
    certifications: trimmed.certifications.filter((entry) => !certificationIsBlank(entry)),
    references: trimmed.references.filter((entry) => !referenceIsBlank(entry)),
  }
}
