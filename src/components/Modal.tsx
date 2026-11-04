import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import ApplyStep from './apply/ApplySteps';
import { discardApplication, uploadResume, type CreatedApplication } from '../lib/uploadResume';
import {
  STEPS,
  emptyDraft,
  prepareSubmission,
  validateStep,
} from '../types/application';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Modal({ isOpen, onClose }: ModalProps) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(emptyDraft);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (isOpen || !submitted) return;
    setStep(1);
    setDraft(emptyDraft());
    setErrors({});
    setResumeFile(null);
    setPasswordConfirm('');
    setShowPassword(false);
    setSubmitError('');
    setApplicationId('');
    setSubmitted(false);
  }, [isOpen, submitted]);

  if (!isOpen) return null;

  const advance = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validateStep(step, draft, { resume: resumeFile, passwordConfirm });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (step === 1 && !draft.portal.email.trim()) {
      setDraft((current) => ({
        ...current,
        portal: { ...current.portal, email: current.personal.email.trim() },
      }));
    }
    setErrors({});
    setStep((current) => current + 1);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validateStep(6, draft, { resume: resumeFile, passwordConfirm });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !resumeFile) return;

    setSubmitting(true);
    setSubmitError('');
    let created: CreatedApplication | null = null;
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...prepareSubmission(draft),
          resume: { fileName: resumeFile.name },
        }),
      });
      const result = await response.json().catch(() => ({})) as Partial<CreatedApplication> & { error?: string };
      if (!response.ok || !result.id || !result.uploadToken || !result.resumeUpload) {
        throw new Error(result.error || 'Could not save this application');
      }
      created = { id: result.id, uploadToken: result.uploadToken, resumeUpload: result.resumeUpload };
      await uploadResume(resumeFile, created);
      setApplicationId(created.id);
      setSubmitted(true);
      setStep(7);
    } catch (error) {
      if (created) await discardApplication(created);
      setSubmitError(error instanceof Error ? error.message : 'Could not save this application');
    } finally {
      setSubmitting(false);
    }
  };

  const stepMeta = STEPS[step - 1];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content modal-form" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="apply-title">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
          <X size={20} />
        </button>

        {step < 7 && stepMeta && (
          <div className="modal-progress-container">
            <div className="modal-progress-track">
              <div className="modal-progress-bar" style={{ width: `${(step / STEPS.length) * 100}%` }} />
            </div>
            <div className="modal-steps-indicator">Step {step} of {STEPS.length} · {stepMeta.label}</div>
            <div className="step-pills">
              {STEPS.map((item) => (
                <span key={item.id} className={item.id === step ? 'step-pill active' : item.id < step ? 'step-pill done' : 'step-pill'}>
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="modal-body" ref={bodyRef}>
          {submitError ? <div className="form-alert">{submitError}</div> : null}
          {step < 7 ? (
            <form id="apply-step" noValidate onSubmit={step === 6 ? handleSubmit : advance}>
              <ApplyStep
                step={step}
                draft={draft}
                errors={errors}
                resumeName={resumeFile?.name ?? ''}
                passwordConfirm={passwordConfirm}
                showPassword={showPassword}
                onShowPassword={setShowPassword}
                onPasswordConfirm={setPasswordConfirm}
                onChange={(update) => setDraft((current) => update(current))}
                onResume={setResumeFile}
              />
            </form>
          ) : (
            <div className="success-step">
              <div className="success-icon-wrapper">
                <Check size={32} />
              </div>
              <h3 className="modal-title" id="apply-title">Profile saved{draft.personal.firstName ? `, ${draft.personal.firstName}` : ''}</h3>
              <p className="modal-subtitle">
                Your answers are stored for the team that submits Workday, Greenhouse, and Lever applications. The resume is saved with the profile.
              </p>
              <div className="success-card">
                <h4>What happens next</h4>
                <ul>
                  <li>Reference {applicationId}</li>
                  <li>A specialist uses this profile, including visa, sponsorship, and portal login, to complete applications.</li>
                  <li>You can close this window. Reopening the form starts a new profile.</li>
                </ul>
              </div>
              <button type="button" onClick={onClose} className="btn btn-emerald w-full">Back to home</button>
            </div>
          )}
        </div>

        {step < 7 && (
          <div className="modal-footer-buttons">
            {step > 1 ? (
              <button type="button" className="btn btn-outline" onClick={() => { setErrors({}); setStep((current) => current - 1); }}>
                <ArrowLeft size={16} /> Back
              </button>
            ) : <span className="footer-spacer" />}
            <button type="submit" form="apply-step" className="btn btn-emerald flex-center gap-2" disabled={submitting}>
              {step === 6 ? (submitting ? 'Saving…' : 'Save application') : <>Next <ArrowRight size={16} /></>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
