import { useState } from 'react';
import { Clock, DollarSign, Briefcase, Zap } from 'lucide-react';

export default function Calculator() {
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(12);
  const [hourlyRate, setHourlyRate] = useState<number>(50);

  const hoursSavedPerMonth = hoursPerWeek * 4;
  const timeValueSaved = hoursSavedPerMonth * hourlyRate;
  
  // Assumptions:
  // - weapply applies to ~80 highly targeted roles/month
  // - Traditional application response rate: ~2%
  // - weapply tailored application response rate: ~15%
  const traditionalInterviews = Math.max(1, Math.round(hoursPerWeek * 4 * 0.03));
  const weapplyInterviews = Math.round(80 * 0.15); // ~12 interviews
  
  return (
    <div className="calculator-container">
      <div className="calculator-inputs">
        <h3 className="calculator-title">See Your Potential Savings</h3>
        <p className="calculator-subtitle">Slide to adjust your current job search effort and hourly value.</p>
        
        <div className="slider-group">
          <div className="slider-header">
            <span>Hours spent searching & applying / week</span>
            <span className="slider-val">{hoursPerWeek} hrs</span>
          </div>
          <input 
            type="range" 
            min="4" 
            max="40" 
            value={hoursPerWeek} 
            onChange={(e) => setHoursPerWeek(Number(e.target.value))}
            className="calculator-slider"
          />
        </div>

        <div className="slider-group">
          <div className="slider-header">
            <span>Your desired hourly rate ($)</span>
            <span className="slider-val">${hourlyRate}/hr</span>
          </div>
          <input 
            type="range" 
            min="15" 
            max="150" 
            value={hourlyRate} 
            onChange={(e) => setHourlyRate(Number(e.target.value))}
            className="calculator-slider"
          />
        </div>
      </div>

      <div className="calculator-results">
        <div className="result-card">
          <div className="result-icon-wrapper">
            <Clock size={20} className="text-emerald" />
          </div>
          <div>
            <span className="result-label">Time Saved Monthly</span>
            <h4 className="result-value">{hoursSavedPerMonth} hours</h4>
          </div>
        </div>

        <div className="result-card">
          <div className="result-icon-wrapper">
            <DollarSign size={20} className="text-emerald" />
          </div>
          <div>
            <span className="result-label">Value of Time Saved</span>
            <h4 className="result-value">${timeValueSaved.toLocaleString()}</h4>
          </div>
        </div>

        <div className="result-card">
          <div className="result-icon-wrapper">
            <Briefcase size={20} className="text-emerald" />
          </div>
          <div>
            <span className="result-label">Avg. Monthly Applications</span>
            <h4 className="result-value">80 tailored</h4>
          </div>
        </div>

        <div className="result-card highlight">
          <div className="result-icon-wrapper">
            <Zap size={20} className="text-emerald-bright" />
          </div>
          <div>
            <span className="result-label text-emerald-bright">Est. Monthly Interviews</span>
            <h4 className="result-value text-white">{weapplyInterviews} vs {traditionalInterviews} (Traditional)</h4>
          </div>
        </div>
      </div>
    </div>
  );
}
