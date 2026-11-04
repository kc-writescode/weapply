import { Eye, EyeOff, Plus, Trash2, Upload } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  CLEARANCE_OPTIONS,
  DEGREE_OPTIONS,
  DISABILITY_OPTIONS,
  EMPLOYMENT_TYPES,
  GENDER_OPTIONS,
  HISPANIC_OPTIONS,
  LANGUAGE_LEVELS,
  NAME_PREFIXES,
  NOTICE_PERIODS,
  PHONE_TYPES,
  RACE_OPTIONS,
  SPONSORSHIP_TYPES,
  TRAVEL_OPTIONS,
  US_STATES,
  VETERAN_OPTIONS,
  WORK_AUTH_STATUSES,
  WORK_MODES,
  emptyCertification,
  emptyEducation,
  emptyExperience,
  emptyLanguage,
  emptyReference,
  visaDetailsRequired,
} from '../../types/application';
import type {
  ApplicationDraft,
  AuthorizationInfo,
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  LanguageEntry,
  PersonalInfo,
  PortalAccount,
  Preferences,
  ReferenceEntry,
  YesNo,
} from '../../types/application';

type DraftUpdate = (draft: ApplicationDraft) => ApplicationDraft;

export interface ApplyStepProps {
  step: number;
  draft: ApplicationDraft;
  errors: Record<string, string>;
  resumeName: string;
  passwordConfirm: string;
  showPassword: boolean;
  onShowPassword: (show: boolean) => void;
  onPasswordConfirm: (value: string) => void;
  onChange: (update: DraftUpdate) => void;
  onResume: (file: File | null) => void;
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id?: string;
  label: ReactNode;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="form-group">
      {id ? <label htmlFor={id}>{label}</label> : <span className="field-label">{label}</span>}
      {children}
      {hint && !error ? <p className="field-hint">{hint}</p> : null}
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

function TextInput({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  type = 'text',
  placeholder,
  autoComplete,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        className={error ? 'input-error' : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

function SelectInput({
  id,
  label,
  value,
  onChange,
  error,
  options,
  placeholder = 'Select',
  allowEmpty = true,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  options: readonly string[];
  placeholder?: string;
  allowEmpty?: boolean;
}) {
  return (
    <Field id={id} label={label} error={error}>
      <select
        id={id}
        value={value}
        className={error ? 'input-error' : undefined}
        onChange={(event) => onChange(event.target.value)}
      >
        {allowEmpty ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    </Field>
  );
}

function TextArea({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  placeholder?: string;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <textarea
        id={id}
        value={value}
        rows={4}
        placeholder={placeholder}
        className={error ? 'input-error' : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
    </Field>
  );
}

function YesNo({
  label,
  name,
  value,
  onChange,
  error,
}: {
  label: string;
  name: string;
  value: YesNo;
  onChange: (value: YesNo) => void;
  error?: string;
}) {
  return (
    <div className="form-group">
      <span className="field-label">{label}</span>
      <div className="choice-row" role="radiogroup" aria-label={label}>
        {(['Yes', 'No'] as const).map((option) => (
          <label key={option} className={value === option ? 'choice selected' : 'choice'}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option}
          </label>
        ))}
      </div>
      {error ? <p className="field-error">{error}</p> : null}
    </div>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="link-button danger" onClick={onClick}>
      <Trash2 size={14} /> Remove
    </button>
  );
}

export default function ApplyStep({
  step,
  draft,
  errors,
  resumeName,
  passwordConfirm,
  showPassword,
  onShowPassword,
  onPasswordConfirm,
  onChange,
  onResume,
}: ApplyStepProps) {
  const setPersonal = (patch: Partial<PersonalInfo>) => {
    onChange((current) => ({ ...current, personal: { ...current.personal, ...patch } }));
  };
  const setPortal = (patch: Partial<PortalAccount>) => {
    onChange((current) => ({ ...current, portal: { ...current.portal, ...patch } }));
  };
  const setAuth = (patch: Partial<AuthorizationInfo>) => {
    onChange((current) => ({ ...current, authorization: { ...current.authorization, ...patch } }));
  };
  const setPrefs = (patch: Partial<Preferences>) => {
    onChange((current) => ({ ...current, preferences: { ...current.preferences, ...patch } }));
  };

  return (
    <>
      {Object.keys(errors).length > 0 ? (
        <div className="form-alert">Complete the highlighted questions before continuing.</div>
      ) : null}

      {step === 1 && (
        <>
          <h3 className="modal-title" id="apply-title">Personal information</h3>
          <p className="modal-subtitle">Legal name, date of birth, and address. Workday, Greenhouse, and Lever all ask for these before an application can be submitted.</p>
          <div className="form-row form-row-3">
            <SelectInput id="namePrefix" label="Prefix" value={draft.personal.namePrefix} options={NAME_PREFIXES} onChange={(namePrefix) => setPersonal({ namePrefix })} />
            <TextInput id="firstName" label="Legal first name" value={draft.personal.firstName} autoComplete="given-name" error={errors.firstName} onChange={(firstName) => setPersonal({ firstName })} />
            <TextInput id="middleName" label="Middle name" value={draft.personal.middleName} autoComplete="additional-name" onChange={(middleName) => setPersonal({ middleName })} />
          </div>
          <div className="form-row form-row-3">
            <TextInput id="lastName" label="Legal last name" value={draft.personal.lastName} autoComplete="family-name" error={errors.lastName} onChange={(lastName) => setPersonal({ lastName })} />
            <TextInput id="nameSuffix" label="Suffix" value={draft.personal.nameSuffix} placeholder="Jr., III" onChange={(nameSuffix) => setPersonal({ nameSuffix })} />
            <TextInput id="preferredName" label="Preferred name" value={draft.personal.preferredName} autoComplete="nickname" onChange={(preferredName) => setPersonal({ preferredName })} />
          </div>
          <div className="form-row">
            <TextInput id="email" label="Email" type="email" value={draft.personal.email} autoComplete="email" error={errors.email} onChange={(email) => setPersonal({ email })} />
            <SelectInput id="phoneType" label="Phone type" value={draft.personal.phoneType} options={PHONE_TYPES} allowEmpty={false} onChange={(phoneType) => setPersonal({ phoneType })} />
          </div>
          <div className="form-row-phone">
            <TextInput id="phoneCountryCode" label="Country code" value={draft.personal.phoneCountryCode} placeholder="+1" onChange={(phoneCountryCode) => setPersonal({ phoneCountryCode })} />
            <TextInput id="phone" label="Phone number" type="tel" value={draft.personal.phone} autoComplete="tel" error={errors.phone} placeholder="(555) 000-0000" onChange={(phone) => setPersonal({ phone })} />
          </div>
          <TextInput id="dateOfBirth" label="Date of birth" type="date" value={draft.personal.dateOfBirth} autoComplete="bday" error={errors.dateOfBirth} hint="Background checks and many employer forms ask for this." onChange={(dateOfBirth) => setPersonal({ dateOfBirth })} />
          <TextInput id="country" label="Country" value={draft.personal.country} autoComplete="country-name" error={errors.country} onChange={(country) => setPersonal({ country })} />
          <TextInput id="streetAddress" label="Street address" value={draft.personal.streetAddress} autoComplete="address-line1" error={errors.streetAddress} onChange={(streetAddress) => setPersonal({ streetAddress })} />
          <TextInput id="addressLine2" label="Apartment, suite (optional)" value={draft.personal.addressLine2} autoComplete="address-line2" onChange={(addressLine2) => setPersonal({ addressLine2 })} />
          <div className="form-row form-row-3">
            <TextInput id="city" label="City" value={draft.personal.city} autoComplete="address-level2" error={errors.city} onChange={(city) => setPersonal({ city })} />
            <SelectInput id="state" label="State" value={draft.personal.state} options={US_STATES} error={errors.state} onChange={(state) => setPersonal({ state })} />
            <TextInput id="zipCode" label="ZIP code" value={draft.personal.zipCode} autoComplete="postal-code" error={errors.zipCode} onChange={(zipCode) => setPersonal({ zipCode })} />
          </div>
          <TextInput id="county" label="County (optional)" value={draft.personal.county} hint="Workday often asks for county on US addresses." onChange={(county) => setPersonal({ county })} />
          <TextInput id="linkedIn" label="LinkedIn URL" value={draft.personal.linkedIn} placeholder="https://www.linkedin.com/in/..." error={errors.linkedIn} onChange={(linkedIn) => setPersonal({ linkedIn })} />
          <div className="form-row">
            <TextInput id="website" label="Portfolio or personal site" value={draft.personal.website} error={errors.website} onChange={(website) => setPersonal({ website })} />
            <TextInput id="github" label="GitHub" value={draft.personal.github} error={errors.github} onChange={(github) => setPersonal({ github })} />
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3 className="modal-title" id="apply-title">Application portal login</h3>
          <p className="modal-subtitle">Workday makes every applicant create an account. We use this email and password to create or sign in to Workday, and to sign in where Greenhouse or Lever asks for one.</p>
          <TextInput
            id="portalEmail"
            label="Email for job portals"
            type="email"
            value={draft.portal.email}
            autoComplete="username"
            error={errors.portalEmail}
            hint="Use the same email employers should contact. It can match the email on the previous step."
            onChange={(email) => setPortal({ email })}
          />
          <Field id="portalPassword" label="Application password" error={errors.portalPassword} hint="At least 8 characters with uppercase, lowercase, a number, and a symbol.">
            <div className="password-field">
              <input
                id="portalPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={draft.portal.password}
                className={errors.portalPassword ? 'input-error' : undefined}
                onChange={(event) => setPortal({ password: event.target.value })}
              />
              <button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => onShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>
          <Field id="passwordConfirm" label="Confirm application password" error={errors.passwordConfirm}>
            <input
              id="passwordConfirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={passwordConfirm}
              className={errors.passwordConfirm ? 'input-error' : undefined}
              onChange={(event) => onPasswordConfirm(event.target.value)}
            />
          </Field>
        </>
      )}

      {step === 3 && (
        <>
          <h3 className="modal-title" id="apply-title">Work authorization, visa, and sponsorship</h3>
          <p className="modal-subtitle">These are the questions that stop an application when the answer is missing. Use the same answers you would enter on the employer form.</p>
          <YesNo
            name="workAuthorized"
            label="Are you legally authorized to work in the United States?"
            value={draft.authorization.workAuthorized}
            error={errors.workAuthorized}
            onChange={(workAuthorized) => setAuth({ workAuthorized })}
          />
          <YesNo
            name="sponsorshipRequired"
            label="Will you now or in the future require sponsorship for employment visa status (for example, H-1B)?"
            value={draft.authorization.sponsorshipRequired}
            error={errors.sponsorshipRequired}
            onChange={(sponsorshipRequired) => setAuth({ sponsorshipRequired })}
          />
          <SelectInput
            id="status"
            label="Current work authorization"
            value={draft.authorization.status}
            options={WORK_AUTH_STATUSES}
            error={errors.status}
            onChange={(status) => setAuth({ status })}
          />
          <TextInput id="citizenship" label="Country of citizenship" value={draft.authorization.citizenship} error={errors.citizenship} onChange={(citizenship) => setAuth({ citizenship })} />
          {visaDetailsRequired(draft.authorization.status) && (
            <>
              <TextInput id="visaExpiration" label="Visa or EAD expiration date" type="date" value={draft.authorization.visaExpiration} error={errors.visaExpiration} onChange={(visaExpiration) => setAuth({ visaExpiration })} />
              <YesNo
                name="employerSpecificAuthorization"
                label="Is your work authorization limited to a specific employer?"
                value={draft.authorization.employerSpecificAuthorization}
                error={errors.employerSpecificAuthorization}
                onChange={(employerSpecificAuthorization) => setAuth({ employerSpecificAuthorization })}
              />
              <TextArea
                id="visaDetails"
                label="Visa details"
                value={draft.authorization.visaDetails}
                error={errors.visaDetails}
                placeholder="Receipt numbers, STEM OPT end date, transfer timing, or anything an employer form should repeat."
                onChange={(visaDetails) => setAuth({ visaDetails })}
              />
            </>
          )}
          {draft.authorization.sponsorshipRequired === 'Yes' && (
            <>
              <SelectInput
                id="sponsorshipType"
                label="Sponsorship you need"
                value={draft.authorization.sponsorshipType}
                options={SPONSORSHIP_TYPES}
                error={errors.sponsorshipType}
                onChange={(sponsorshipType) => setAuth({ sponsorshipType })}
              />
              <TextArea
                id="sponsorshipDetails"
                label="Sponsorship details"
                value={draft.authorization.sponsorshipDetails}
                placeholder="Cap-exempt employer, previous H-1B, start date you can transfer, or green card stage."
                onChange={(sponsorshipDetails) => setAuth({ sponsorshipDetails })}
              />
            </>
          )}

          <h4 className="form-section-label">Questions employer forms also ask</h4>
          <YesNo name="over18" label="Are you at least 18 years old?" value={draft.authorization.over18} error={errors.over18} onChange={(over18) => setAuth({ over18 })} />
          <YesNo name="backgroundCheck" label="Are you willing to complete a background check?" value={draft.authorization.backgroundCheck} error={errors.backgroundCheck} onChange={(backgroundCheck) => setAuth({ backgroundCheck })} />
          <YesNo name="drugScreen" label="Are you willing to take a drug test if an employer requires one?" value={draft.authorization.drugScreen} error={errors.drugScreen} onChange={(drugScreen) => setAuth({ drugScreen })} />
          <YesNo name="workFromUnitedStates" label="Will you perform the work from within the United States?" value={draft.authorization.workFromUnitedStates} error={errors.workFromUnitedStates} onChange={(workFromUnitedStates) => setAuth({ workFromUnitedStates })} />
          <YesNo name="nonCompete" label="Are you subject to a non-compete, non-solicit, or other agreement that could restrict a new job?" value={draft.authorization.nonCompete} error={errors.nonCompete} onChange={(nonCompete) => setAuth({ nonCompete })} />
          {draft.authorization.nonCompete === 'Yes' && (
            <TextArea id="nonCompeteDetails" label="Describe the restriction" value={draft.authorization.nonCompeteDetails} error={errors.nonCompeteDetails} onChange={(nonCompeteDetails) => setAuth({ nonCompeteDetails })} />
          )}
          <YesNo name="felonyConviction" label="Have you been convicted of a felony or criminal offense that has not been expunged, sealed, or annulled?" value={draft.authorization.felonyConviction} error={errors.felonyConviction} onChange={(felonyConviction) => setAuth({ felonyConviction })} />
          {draft.authorization.felonyConviction === 'Yes' && (
            <TextArea id="felonyDetails" label="Explanation applications should include" value={draft.authorization.felonyDetails} error={errors.felonyDetails} onChange={(felonyDetails) => setAuth({ felonyDetails })} />
          )}
          <YesNo name="driversLicense" label="Do you have a valid driver's license?" value={draft.authorization.driversLicense} error={errors.driversLicense} onChange={(driversLicense) => setAuth({ driversLicense })} />
          {draft.authorization.driversLicense === 'Yes' && (
            <SelectInput id="driversLicenseState" label="License state" value={draft.authorization.driversLicenseState} options={US_STATES} error={errors.driversLicenseState} onChange={(driversLicenseState) => setAuth({ driversLicenseState })} />
          )}
          <YesNo name="securityClearanceHeld" label="Do you hold an active security clearance?" value={draft.authorization.securityClearanceHeld} error={errors.securityClearanceHeld} onChange={(securityClearanceHeld) => setAuth({ securityClearanceHeld })} />
          {draft.authorization.securityClearanceHeld === 'Yes' && (
            <SelectInput id="securityClearance" label="Clearance level" value={draft.authorization.securityClearance} options={CLEARANCE_OPTIONS} allowEmpty={false} error={errors.securityClearance} onChange={(securityClearance) => setAuth({ securityClearance })} />
          )}
          <TextArea id="relativesAtCompanies" label="Relatives at companies we might apply to (optional)" value={draft.authorization.relativesAtCompanies} hint="Some applications ask if a parent, spouse, or sibling already works there." placeholder="Company, name, and relationship" onChange={(relativesAtCompanies) => setAuth({ relativesAtCompanies })} />
        </>
      )}

      {step === 4 && (
        <>
          <h3 className="modal-title" id="apply-title">Experience and education</h3>
          <p className="modal-subtitle">Structured history so each Workday or Greenhouse work-history section can be filled without opening the resume again.</p>
          {errors.experience ? <div className="form-alert">{errors.experience}</div> : null}
          {draft.experience.map((entry, index) => (
            <ExperienceCard
              key={entry.id}
              entry={entry}
              index={index}
              canRemove={draft.experience.length > 1}
              errors={errors}
              onChange={(patch) => onChange((current) => ({
                ...current,
                experience: current.experience.map((item) => item.id === entry.id ? { ...item, ...patch } : item),
              }))}
              onRemove={() => onChange((current) => ({
                ...current,
                experience: current.experience.filter((item) => item.id !== entry.id),
              }))}
            />
          ))}
          <button type="button" className="btn btn-outline btn-sm add-row-button" onClick={() => onChange((current) => ({ ...current, experience: [...current.experience, emptyExperience()] }))}>
            <Plus size={14} /> Add another role
          </button>

          <h4 className="form-section-label">Education</h4>
          {errors.education ? <div className="form-alert">{errors.education}</div> : null}
          {draft.education.map((entry, index) => (
            <EducationCard
              key={entry.id}
              entry={entry}
              index={index}
              canRemove={draft.education.length > 1}
              errors={errors}
              onChange={(patch) => onChange((current) => ({
                ...current,
                education: current.education.map((item) => item.id === entry.id ? { ...item, ...patch } : item),
              }))}
              onRemove={() => onChange((current) => ({
                ...current,
                education: current.education.filter((item) => item.id !== entry.id),
              }))}
            />
          ))}
          <button type="button" className="btn btn-outline btn-sm add-row-button" onClick={() => onChange((current) => ({ ...current, education: [...current.education, emptyEducation()] }))}>
            <Plus size={14} /> Add another school
          </button>

          <TextArea id="skills" label="Skills" value={draft.skills} error={errors.skills} hint="Comma-separated. These get pasted into skills pickers." placeholder="TypeScript, React, SQL, stakeholder management" onChange={(skills) => onChange((current) => ({ ...current, skills }))} />
          <TextInput id="yearsOfExperience" label="Total years of professional experience" value={draft.preferences.yearsOfExperience} error={errors.yearsOfExperience} onChange={(yearsOfExperience) => setPrefs({ yearsOfExperience })} />

          <h4 className="form-section-label">Languages</h4>
          {draft.languages.map((entry) => (
            <div className="repeat-card" key={entry.id}>
              <div className="repeat-card-header">
                <h4>Language</h4>
                <RemoveButton onClick={() => onChange((current) => ({ ...current, languages: current.languages.filter((item) => item.id !== entry.id) }))} />
              </div>
              <div className="form-row">
                <TextInput id={`lang-${entry.id}`} label="Language" value={entry.language} error={errors[`lang-${entry.id}-language`]} onChange={(language) => updateLanguage(onChange, entry.id, { language })} />
                <SelectInput id={`lang-level-${entry.id}`} label="Proficiency" value={entry.proficiency} options={LANGUAGE_LEVELS} error={errors[`lang-${entry.id}-proficiency`]} onChange={(proficiency) => updateLanguage(onChange, entry.id, { proficiency })} />
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-outline btn-sm add-row-button" onClick={() => onChange((current) => ({ ...current, languages: [...current.languages, emptyLanguage()] }))}>
            <Plus size={14} /> Add a language
          </button>

          <h4 className="form-section-label">Certifications</h4>
          {draft.certifications.map((entry) => (
            <CertificationCard
              key={entry.id}
              entry={entry}
              errors={errors}
              onChange={(patch) => onChange((current) => ({
                ...current,
                certifications: current.certifications.map((item) => item.id === entry.id ? { ...item, ...patch } : item),
              }))}
              onRemove={() => onChange((current) => ({
                ...current,
                certifications: current.certifications.filter((item) => item.id !== entry.id),
              }))}
            />
          ))}
          <button type="button" className="btn btn-outline btn-sm add-row-button" onClick={() => onChange((current) => ({ ...current, certifications: [...current.certifications, emptyCertification()] }))}>
            <Plus size={14} /> Add a certification
          </button>
        </>
      )}

      {step === 5 && (
        <>
          <h3 className="modal-title" id="apply-title">Role, pay, and location</h3>
          <p className="modal-subtitle">Compensation, start date, and work mode are required fields on most corporate applications.</p>
          <TextInput id="targetTitles" label="Target job titles" value={draft.preferences.targetTitles} error={errors.targetTitles} placeholder="Senior Frontend Engineer, Product Designer" onChange={(targetTitles) => setPrefs({ targetTitles })} />
          <div className="form-group">
            <span className="field-label">Employment type</span>
            <div className="choice-row">
              {EMPLOYMENT_TYPES.map((type) => {
                const selected = draft.preferences.employmentTypes.includes(type);
                return (
                  <label key={type} className={selected ? 'choice selected' : 'choice'}>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => onChange((current) => {
                        const has = current.preferences.employmentTypes.includes(type);
                        const employmentTypes = has
                          ? current.preferences.employmentTypes.filter((item) => item !== type)
                          : [...current.preferences.employmentTypes, type];
                        return { ...current, preferences: { ...current.preferences, employmentTypes } };
                      })}
                    />
                    {type}
                  </label>
                );
              })}
            </div>
            {errors.employmentTypes ? <p className="field-error">{errors.employmentTypes}</p> : null}
          </div>
          <div className="form-row">
            <SelectInput id="workMode" label="Work mode" value={draft.preferences.workMode} options={WORK_MODES} allowEmpty={false} error={errors.workMode} onChange={(workMode) => setPrefs({ workMode })} />
            <SelectInput id="travel" label="Travel" value={draft.preferences.travel} options={TRAVEL_OPTIONS} allowEmpty={false} onChange={(travel) => setPrefs({ travel })} />
          </div>
          <div className="form-row form-row-3">
            <TextInput id="desiredSalary" label="Desired annual salary (USD)" type="number" value={draft.preferences.desiredSalary} error={errors.desiredSalary} hint="The number we enter when a form asks for expected pay." onChange={(desiredSalary) => setPrefs({ desiredSalary })} />
            <TextInput id="minimumSalary" label="Minimum you would accept" type="number" value={draft.preferences.minimumSalary} error={errors.minimumSalary} onChange={(minimumSalary) => setPrefs({ minimumSalary })} />
            <TextInput id="currentSalary" label="Current salary (optional)" type="number" value={draft.preferences.currentSalary} error={errors.currentSalary} onChange={(currentSalary) => setPrefs({ currentSalary })} />
          </div>
          <TextInput id="preferredLocations" label="Preferred locations" value={draft.preferences.preferredLocations} error={errors.preferredLocations} placeholder="Austin, TX; New York, NY; Remote US" onChange={(preferredLocations) => setPrefs({ preferredLocations })} />
          <YesNo name="willingToRelocate" label="Are you willing to relocate?" value={draft.preferences.willingToRelocate} error={errors.willingToRelocate} onChange={(willingToRelocate) => setPrefs({ willingToRelocate })} />
          <YesNo name="overtime" label="Are you willing to work overtime when a role requires it?" value={draft.preferences.overtime} error={errors.overtime} onChange={(overtime) => setPrefs({ overtime })} />
          <div className="form-row">
            <TextInput id="earliestStartDate" label="Earliest start date" type="date" value={draft.preferences.earliestStartDate} error={errors.earliestStartDate} onChange={(earliestStartDate) => setPrefs({ earliestStartDate })} />
            <SelectInput id="noticePeriod" label="Notice period" value={draft.preferences.noticePeriod} options={NOTICE_PERIODS} allowEmpty={false} onChange={(noticePeriod) => setPrefs({ noticePeriod })} />
          </div>
          <YesNo name="smsOptIn" label="Can employers text this phone number about your application?" value={draft.preferences.smsOptIn} error={errors.smsOptIn} onChange={(smsOptIn) => setPrefs({ smsOptIn })} />
          <TextInput id="blacklist" label="Companies or keywords to skip" value={draft.preferences.blacklist} placeholder="Current employer, staffing agencies, insurance sales" onChange={(blacklist) => setPrefs({ blacklist })} />
          <TextArea id="notes" label="Anything else every application should know" value={draft.preferences.notes} onChange={(notes) => setPrefs({ notes })} />

          <h4 className="form-section-label">References (optional)</h4>
          <p className="field-hint standalone-hint">Only some applications ask. Add them if you want them used.</p>
          {draft.references.map((entry, index) => (
            <ReferenceCard
              key={entry.id}
              entry={entry}
              index={index}
              errors={errors}
              onChange={(patch) => onChange((current) => ({
                ...current,
                references: current.references.map((item) => item.id === entry.id ? { ...item, ...patch } : item),
              }))}
              onRemove={() => onChange((current) => ({
                ...current,
                references: current.references.filter((item) => item.id !== entry.id),
              }))}
            />
          ))}
          <button type="button" className="btn btn-outline btn-sm add-row-button" onClick={() => onChange((current) => ({ ...current, references: [...current.references, emptyReference()] }))}>
            <Plus size={14} /> Add a reference
          </button>
        </>
      )}

      {step === 6 && (
        <>
          <h3 className="modal-title" id="apply-title">Disclosures, resume, and consent</h3>
          <p className="modal-subtitle">Voluntary self-identification is required on US employer forms. Decline to self-identify is a complete answer and does not change which jobs we submit.</p>
          <SelectInput id="gender" label="Gender" value={draft.eeo.gender} options={GENDER_OPTIONS} error={errors.gender} onChange={(gender) => onChange((current) => ({ ...current, eeo: { ...current.eeo, gender } }))} />
          <SelectInput id="hispanicLatino" label="Are you Hispanic or Latino?" value={draft.eeo.hispanicLatino} options={HISPANIC_OPTIONS} error={errors.hispanicLatino} onChange={(hispanicLatino) => onChange((current) => ({ ...current, eeo: { ...current.eeo, hispanicLatino } }))} />
          <SelectInput id="race" label="Race / ethnicity" value={draft.eeo.race} options={RACE_OPTIONS} error={errors.race} onChange={(race) => onChange((current) => ({ ...current, eeo: { ...current.eeo, race } }))} />
          <SelectInput id="veteran" label="Veteran status" value={draft.eeo.veteran} options={VETERAN_OPTIONS} error={errors.veteran} onChange={(veteran) => onChange((current) => ({ ...current, eeo: { ...current.eeo, veteran } }))} />
          <SelectInput id="disability" label="Disability status" value={draft.eeo.disability} options={DISABILITY_OPTIONS} error={errors.disability} onChange={(disability) => onChange((current) => ({ ...current, eeo: { ...current.eeo, disability } }))} />

          <div className="form-group">
            <span className="field-label">Resume</span>
            <div className={errors.resume ? 'file-upload-area input-error' : 'file-upload-area'}>
              <input id="resume" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" style={{ display: 'none' }} onChange={(event) => onResume(event.target.files?.[0] ?? null)} />
              <label htmlFor="resume" className="file-upload-label">
                <Upload size={24} className="text-grey-light mb-2" />
                <span className="file-upload-text">{resumeName || 'Click to upload your resume'}</span>
                <span className="file-upload-subtext">PDF, DOC, or DOCX up to 5MB</span>
              </label>
            </div>
            {errors.resume ? <p className="field-error">{errors.resume}</p> : null}
          </div>
          <TextArea id="coverLetter" label="Cover letter notes (optional)" value={draft.coverLetter} hint="A short master letter. It is tailored per job later." onChange={(coverLetter) => onChange((current) => ({ ...current, coverLetter }))} />
          <label className="check-row">
            <input type="checkbox" checked={draft.consent} onChange={(event) => onChange((current) => ({ ...current, consent: event.target.checked }))} />
            <span>I confirm this information is accurate and authorize weapply to use it, including my application-portal password, to create accounts and submit job applications on my behalf.</span>
          </label>
          {errors.consent ? <p className="field-error">{errors.consent}</p> : null}
          <div className="review-card">
            <p><strong>{draft.personal.firstName} {draft.personal.lastName}</strong> · {draft.personal.email}</p>
            <p>{draft.preferences.targetTitles || 'No target titles yet'}</p>
            <p>{draft.authorization.status || 'Work authorization not set'} · Sponsorship: {draft.authorization.sponsorshipRequired || '—'}</p>
            <p>Resume: {resumeName || 'not uploaded'}</p>
          </div>
        </>
      )}
    </>
  );
}

function updateLanguage(onChange: (update: DraftUpdate) => void, id: string, patch: Partial<LanguageEntry>) {
  onChange((current) => ({
    ...current,
    languages: current.languages.map((item) => item.id === id ? { ...item, ...patch } : item),
  }));
}

function ExperienceCard({
  entry,
  index,
  canRemove,
  errors,
  onChange,
  onRemove,
}: {
  entry: ExperienceEntry;
  index: number;
  canRemove: boolean;
  errors: Record<string, string>;
  onChange: (patch: Partial<ExperienceEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="repeat-card">
      <div className="repeat-card-header">
        <h4>Role {index + 1}</h4>
        {canRemove ? <RemoveButton onClick={onRemove} /> : null}
      </div>
      <div className="form-row">
        <TextInput id={`title-${entry.id}`} label="Job title" value={entry.jobTitle} error={errors[`exp-${entry.id}-jobTitle`]} onChange={(jobTitle) => onChange({ jobTitle })} />
        <TextInput id={`company-${entry.id}`} label="Company" value={entry.company} error={errors[`exp-${entry.id}-company`]} onChange={(company) => onChange({ company })} />
      </div>
      <TextInput id={`location-${entry.id}`} label="Location" value={entry.location} placeholder="Austin, TX or Remote" onChange={(location) => onChange({ location })} />
      <div className="form-row">
        <TextInput id={`start-${entry.id}`} label="Start" type="month" value={entry.startDate} error={errors[`exp-${entry.id}-startDate`]} onChange={(startDate) => onChange({ startDate })} />
        <TextInput id={`end-${entry.id}`} label="End" type="month" value={entry.current ? '' : entry.endDate} disabled={entry.current} error={errors[`exp-${entry.id}-endDate`]} onChange={(endDate) => onChange({ endDate })} />
      </div>
      <label className="check-row">
        <input
          type="checkbox"
          checked={entry.current}
          onChange={(event) => onChange({ current: event.target.checked, endDate: event.target.checked ? '' : entry.endDate })}
        />
        <span>I currently work here</span>
      </label>
      <TextArea id={`desc-${entry.id}`} label="What you did" value={entry.description} placeholder="The bullets you want copied onto applications." onChange={(description) => onChange({ description })} />
    </div>
  );
}

function EducationCard({
  entry,
  index,
  canRemove,
  errors,
  onChange,
  onRemove,
}: {
  entry: EducationEntry;
  index: number;
  canRemove: boolean;
  errors: Record<string, string>;
  onChange: (patch: Partial<EducationEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="repeat-card">
      <div className="repeat-card-header">
        <h4>School {index + 1}</h4>
        {canRemove ? <RemoveButton onClick={onRemove} /> : null}
      </div>
      <TextInput id={`school-${entry.id}`} label="School" value={entry.school} error={errors[`edu-${entry.id}-school`]} onChange={(school) => onChange({ school })} />
      <div className="form-row">
        <SelectInput id={`degree-${entry.id}`} label="Degree" value={entry.degree} options={DEGREE_OPTIONS} error={errors[`edu-${entry.id}-degree`]} onChange={(degree) => onChange({ degree })} />
        <TextInput id={`field-${entry.id}`} label="Field of study" value={entry.fieldOfStudy} onChange={(fieldOfStudy) => onChange({ fieldOfStudy })} />
      </div>
      <div className="form-row form-row-3">
        <TextInput id={`start-year-${entry.id}`} label="Start year" value={entry.startYear} error={errors[`edu-${entry.id}-startYear`]} onChange={(startYear) => onChange({ startYear })} />
        <TextInput id={`end-year-${entry.id}`} label="End year" value={entry.endYear} error={errors[`edu-${entry.id}-endYear`]} onChange={(endYear) => onChange({ endYear })} />
        <TextInput id={`gpa-${entry.id}`} label="GPA (optional)" value={entry.gpa} placeholder="3.8/4.0" onChange={(gpa) => onChange({ gpa })} />
      </div>
    </div>
  );
}

function CertificationCard({
  entry,
  errors,
  onChange,
  onRemove,
}: {
  entry: CertificationEntry;
  errors: Record<string, string>;
  onChange: (patch: Partial<CertificationEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="repeat-card">
      <div className="repeat-card-header">
        <h4>Certification</h4>
        <RemoveButton onClick={onRemove} />
      </div>
      <TextInput id={`cert-${entry.id}`} label="Name" value={entry.name} error={errors[`cert-${entry.id}-name`]} onChange={(name) => onChange({ name })} />
      <div className="form-row">
        <TextInput id={`issuer-${entry.id}`} label="Issuer" value={entry.issuer} onChange={(issuer) => onChange({ issuer })} />
        <TextInput id={`cert-date-${entry.id}`} label="Date" type="month" value={entry.date} onChange={(date) => onChange({ date })} />
      </div>
    </div>
  );
}

function ReferenceCard({
  entry,
  index,
  errors,
  onChange,
  onRemove,
}: {
  entry: ReferenceEntry;
  index: number;
  errors: Record<string, string>;
  onChange: (patch: Partial<ReferenceEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="repeat-card">
      <div className="repeat-card-header">
        <h4>Reference {index + 1}</h4>
        <RemoveButton onClick={onRemove} />
      </div>
      <div className="form-row">
        <TextInput id={`ref-name-${entry.id}`} label="Name" value={entry.name} error={errors[`ref-${entry.id}-name`]} onChange={(name) => onChange({ name })} />
        <TextInput id={`ref-rel-${entry.id}`} label="Relationship" value={entry.relationship} placeholder="Manager, peer" onChange={(relationship) => onChange({ relationship })} />
      </div>
      <TextInput id={`ref-company-${entry.id}`} label="Company" value={entry.company} onChange={(company) => onChange({ company })} />
      <div className="form-row">
        <TextInput id={`ref-email-${entry.id}`} label="Email" type="email" value={entry.email} error={errors[`ref-${entry.id}-email`]} onChange={(email) => onChange({ email })} />
        <TextInput id={`ref-phone-${entry.id}`} label="Phone" type="tel" value={entry.phone} error={errors[`ref-${entry.id}-phone`]} onChange={(phone) => onChange({ phone })} />
      </div>
    </div>
  );
}
