import { useState } from 'react';
import { 
  ArrowRight, X, Shield, Clock, Eye, Sparkles, 
  Menu, FileText, Send 
} from 'lucide-react';
import Calculator from './components/Calculator';
import FAQ from './components/FAQ';
import Modal from './components/Modal';
import AdminDashboard from './components/AdminDashboard';
import MasterDashboard from './components/MasterDashboard';

export default function App() {
  const path = window.location.pathname;
  if (path === '/master' || path.startsWith('/master/')) return <MasterDashboard />;
  if (path === '/admin' || path.startsWith('/admin/')) return <AdminDashboard />;
  return <MarketingSite />;
}

function MarketingSite() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setIsMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenModal = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      {/* Header */}
      <header className="navbar">
        <div className="container">
          <a href="#" className="logo" onClick={() => scrollToSection('top')}>
            weapply<span className="logo-dot"></span>
          </a>

          <nav className="nav-links">
            <a href="#how-it-works" onClick={(e) => { e.preventDefault(); scrollToSection('how-it-works'); }} className="nav-link">How it Works</a>
            <a href="#calculator" onClick={(e) => { e.preventDefault(); scrollToSection('calculator'); }} className="nav-link">Savings Calculator</a>
            <a href="#comparison" onClick={(e) => { e.preventDefault(); scrollToSection('comparison'); }} className="nav-link">Why Us</a>
            <a href="#faqs" onClick={(e) => { e.preventDefault(); scrollToSection('faqs'); }} className="nav-link">FAQs</a>
          </nav>

          <div className="nav-cta">
            <button onClick={handleOpenModal} className="btn btn-emerald btn-sm">Get Started</button>
            <button 
              className="mobile-nav-toggle" 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero" id="top">
        <div className="container">
          <div className="hero-content">
            <span className="badge">weapply</span>
            <h1 className="hero-title">
              Jobs that match for you.<br />
              <span className="text-emerald">Automated. Transparent.</span>
            </h1>
            <p className="hero-subtitle">
              weapply finds, tailors, and submits applications to jobs that match your exact profile. Skip the tedious forms and let us handle your application pipeline.
            </p>
            <div className="hero-buttons">
              <button onClick={handleOpenModal} className="btn btn-emerald flex-center gap-2">
                Get Started <ArrowRight size={18} />
              </button>
              <button onClick={() => scrollToSection('how-it-works')} className="btn btn-outline">
                How It Works
              </button>
            </div>

            {/* Trust Stats */}
            <div className="trust-stats">
              <div className="stat-card">
                <div className="stat-number">45+ hrs</div>
                <div className="stat-label">Saved per month</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">15.4%</div>
                <div className="stat-label">Avg. interview rate</div>
              </div>
              <div className="stat-card">
                <div className="stat-number">100%</div>
                <div className="stat-label">Transparent proof (Screenshots)</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section className="section section-alt" id="how-it-works">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">How weapply Works</h2>
            <p className="section-subtitle">A simple, transparent process built to secure you interviews without the headache.</p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">01</div>
              <div className="step-icon-wrapper">
                <FileText size={24} />
              </div>
              <h3 className="step-title">Share Profile & Preferences</h3>
              <p className="step-desc">Upload your resume and outline your target salary, remote preferences, role types, and blacklisted companies.</p>
            </div>

            <div className="step-card">
              <div className="step-number">02</div>
              <div className="step-icon-wrapper">
                <Sparkles size={24} />
              </div>
              <h3 className="step-title">Human + AI Optimization</h3>
              <p className="step-desc">Our specialists adjust key terms in your resume for each job to bypass ATS filters, while writing a custom cover letter.</p>
            </div>

            <div className="step-card">
              <div className="step-number">03</div>
              <div className="step-icon-wrapper">
                <Eye size={24} />
              </div>
              <h3 className="step-title">Transparent Applications</h3>
              <p className="step-desc">We submit applications on your behalf and upload screenshot proofs to your dashboard. You receive forwarded interview links.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Savings Calculator Section */}
      <section className="section" id="calculator">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Reclaim Your Time</h2>
            <p className="section-subtitle">Job hunting is a full-time job. Let's look at how much you save with our reverse recruiters.</p>
          </div>
          <Calculator />
        </div>
      </section>

      {/* Features & Benefits Section */}
      <section className="section section-alt">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Built for Quality, Driven by Results</h2>
            <p className="section-subtitle">We don't just bulk-apply. We focus on high-impact roles that fit your criteria perfectly.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Shield size={20} />
              </div>
              <h3 className="feature-title">Human-in-the-Loop Quality</h3>
              <p className="feature-desc">No mindless bot applications that get rejected instantly. A certified specialist verifies every form entry to ensure accuracy.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Send size={20} />
              </div>
              <h3 className="feature-title">Screenshot Submission Proof</h3>
              <p className="feature-desc">Verify our work at any time. Every application is logged in your dashboard with screenshot proofs of completion.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <Clock size={20} />
              </div>
              <h3 className="feature-title">Real-Time Syncing</h3>
              <p className="feature-desc">Get email alerts the second a recruiter clicks on your tailored links or schedules an initial screener call.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Section */}
      <section className="section" id="comparison">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">The weapply Difference</h2>
            <p className="section-subtitle">How we stand out against traditional job boards and fully automated bots.</p>
          </div>

          <div className="comparison-wrapper">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th className="comparison-weapply">weapply</th>
                  <th className="comparison-traditional">Traditional Search</th>
                  <th className="comparison-traditional">Auto-Bots</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="comparison-feature">Resume & Cover Letter Customization</td>
                  <td className="comparison-weapply">Yes (Tailored per job)</td>
                  <td className="comparison-traditional">Manual effort</td>
                  <td className="comparison-traditional">Generic template</td>
                </tr>
                <tr>
                  <td className="comparison-feature">Human Quality Verification</td>
                  <td className="comparison-weapply">Yes (Recruiting Specialist QA)</td>
                  <td className="comparison-traditional">Yes</td>
                  <td className="comparison-traditional">None (Frequent errors)</td>
                </tr>
                <tr>
                  <td className="comparison-feature">Screenshot Proof of Submission</td>
                  <td className="comparison-weapply">Yes (100% Transparent)</td>
                  <td className="comparison-traditional">N/A</td>
                  <td className="comparison-traditional">Rarely</td>
                </tr>
                <tr>
                  <td className="comparison-feature">Spam Filtering & Blacklists</td>
                  <td className="comparison-weapply">Yes (Exclude competitors/MLMs)</td>
                  <td className="comparison-traditional">Manual</td>
                  <td className="comparison-traditional">No filtering</td>
                </tr>
                <tr>
                  <td className="comparison-feature">Average Interview Conversion Rate</td>
                  <td className="comparison-weapply">12% - 16%</td>
                  <td className="comparison-traditional">2% - 3%</td>
                  <td className="comparison-traditional">&lt; 1%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="section" id="faqs">
        <div className="container">
          <FAQ />
        </div>
      </section>

      {/* Bottom CTA Block */}
      <section className="cta-block">
        <div className="container">
          <div className="cta-block-content">
            <h2 className="cta-block-title">Double your interview invitations.</h2>
            <p className="cta-block-subtitle">
              Join hundreds of job seekers who landed interviews at leading companies without the stress of manual forms.
            </p>
            <button onClick={handleOpenModal} className="btn btn-emerald flex-center gap-2">
              Launch Your Search Now <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container footer-container">
          <div>
            &copy; {new Date().getFullYear()} weapply. All rights reserved.
          </div>
          <div className="footer-links">
            <a href="#" onClick={(e) => { e.preventDefault(); handleOpenModal(); }} className="footer-link">Privacy Policy</a>
            <a href="#" onClick={(e) => { e.preventDefault(); handleOpenModal(); }} className="footer-link">Terms of Service</a>
            <a href="mailto:support@weapply.com" className="footer-link">Contact Support</a>
            <a href="/admin" className="footer-link">Admin</a>
          </div>
        </div>
      </footer>

      {/* Lead Capture Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
