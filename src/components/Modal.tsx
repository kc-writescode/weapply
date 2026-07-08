import { useState } from 'react';
import { X, Check, ArrowRight, Upload, Briefcase, MapPin, User, Mail, DollarSign } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Modal({ isOpen, onClose }: ModalProps) {
  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    jobTitles: '',
    salaryRange: '100k-140k',
    workMode: 'remote',
    location: '',
    blacklist: '',
    resumeName: ''
  });

  if (!isOpen) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFormData(prev => ({ ...prev, resumeName: e.target.files![0].name }));
    }
  };

  const nextStep = () => {
    setStep(prev => prev + 1);
  };

  const prevStep = () => {
    setStep(prev => prev - 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(4); // Success step
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          <X size={20} />
        </button>

        {/* Progress Bar */}
        {step < 4 && (
          <div className="modal-progress-container">
            <div className="modal-progress-bar" style={{ width: `${(step / 3) * 100}%` }}></div>
            <div className="modal-steps-indicator">Step {step} of 3</div>
          </div>
        )}

        {step === 1 && (
          <form onSubmit={(e) => { e.preventDefault(); nextStep(); }}>
            <h3 className="modal-title">Let's start with your contact info</h3>
            <p className="modal-subtitle">We will use this to set up your job search profiles.</p>

            <div className="form-group">
              <label htmlFor="name"><User size={16} /> Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                required
                value={formData.name}
                onChange={handleInputChange}
                placeholder="John Doe"
              />
            </div>

            <div className="form-group">
              <label htmlFor="email"><Mail size={16} /> Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                placeholder="john@example.com"
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number (Optional)</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="+1 (555) 000-0000"
              />
            </div>

            <div className="modal-footer-buttons">
              <div></div> {/* Empty div to push next button to the right */}
              <button type="submit" className="btn btn-emerald flex-center gap-2">
                Next <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={(e) => { e.preventDefault(); nextStep(); }}>
            <h3 className="modal-title">What positions are you looking for?</h3>
            <p className="modal-subtitle">We will scan jobs matching these target roles.</p>

            <div className="form-group">
              <label htmlFor="jobTitles"><Briefcase size={16} /> Target Job Titles</label>
              <input
                type="text"
                id="jobTitles"
                name="jobTitles"
                required
                value={formData.jobTitles}
                onChange={handleInputChange}
                placeholder="e.g. Frontend Engineer, Product Manager"
              />
            </div>

            <div className="form-group">
              <label htmlFor="salaryRange"><DollarSign size={16} /> Target Salary Range (USD)</label>
              <select
                id="salaryRange"
                name="salaryRange"
                value={formData.salaryRange}
                onChange={handleInputChange}
              >
                <option value="60k-100k">$60,000 - $100,000</option>
                <option value="100k-140k">$100,000 - $140,000</option>
                <option value="140k-180k">$140,000 - $180,000</option>
                <option value="180k+">$180,000+</option>
              </select>
            </div>

            <div className="form-group">
              <label>Upload Your Resume (PDF / Word)</label>
              <div className="file-upload-area">
                <input
                  type="file"
                  id="resume"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                  required={!formData.resumeName}
                />
                <label htmlFor="resume" className="file-upload-label">
                  <Upload size={24} className="text-grey-light mb-2" />
                  <span className="file-upload-text">
                    {formData.resumeName ? formData.resumeName : "Click to select or drag resume file"}
                  </span>
                  <span className="file-upload-subtext">PDF, DOC, DOCX up to 5MB</span>
                </label>
              </div>
            </div>

            <div className="modal-footer-buttons">
              <button type="button" onClick={prevStep} className="btn btn-outline">
                Back
              </button>
              <button type="submit" className="btn btn-emerald flex-center gap-2">
                Next <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleSubmit}>
            <h3 className="modal-title">Job preferences & restrictions</h3>
            <p className="modal-subtitle">Help us filter out the noise and target the right places.</p>

            <div className="form-group">
              <label htmlFor="workMode"><MapPin size={16} /> Work Environment</label>
              <select
                id="workMode"
                name="workMode"
                value={formData.workMode}
                onChange={handleInputChange}
              >
                <option value="remote">100% Remote</option>
                <option value="hybrid">Hybrid (Local / Commutable)</option>
                <option value="onsite">On-site Only</option>
                <option value="any">Open to Any</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="location">Preferred Locations</label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="e.g. San Francisco, New York, or Remote (US)"
              />
            </div>

            <div className="form-group">
              <label htmlFor="blacklist">Blacklisted Companies / Keywords</label>
              <input
                type="text"
                id="blacklist"
                name="blacklist"
                value={formData.blacklist}
                onChange={handleInputChange}
                placeholder="e.g. current employer, MLM, insurance sales"
              />
            </div>

            <div className="modal-footer-buttons">
              <button type="button" onClick={prevStep} className="btn btn-outline">
                Back
              </button>
              <button type="submit" className="btn btn-emerald">
                Submit & Start Matching
              </button>
            </div>
          </form>
        )}

        {step === 4 && (
          <div className="success-step">
            <div className="success-icon-wrapper">
              <Check size={32} />
            </div>
            <h3 className="modal-title">Awesome, {formData.name.split(' ')[0]}!</h3>
            <p className="modal-subtitle">
              Your profile has been created successfully. Our matching specialists are reviewing your resume (<b>{formData.resumeName}</b>) for <b>{formData.jobTitles}</b> positions.
            </p>
            <div className="success-card">
              <h4>What happens next?</h4>
              <ul>
                <li> We'll review your profile and match you with initial jobs.</li>
                <li> We will send a confirmation email to <b>{formData.email}</b> within 2 hours.</li>
                <li> Once confirmed, we will begin submitting customized applications and uploading screenshot proofs.</li>
              </ul>
            </div>
            <button onClick={onClose} className="btn btn-emerald w-full mt-4">
              Go back to Home
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
