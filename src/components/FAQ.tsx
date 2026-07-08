import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
}

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs: FAQItem[] = [
    {
      question: "How does weapply work?",
      answer: "You upload your resume and specify your target roles, locations, salary range, and company preferences. Our system matches you to open roles, and our team of specialists + AI customize your resume and cover letter for each specific application, submitting them directly to employers. You get real-time screenshot proof of every application."
    },
    {
      question: "Is this fully automated or are there humans involved?",
      answer: "We use a hybrid approach. AI assists in scanning job listings and suggests tailoring for resume keywords to clear ATS filters. However, a dedicated human recruiting specialist reviews every application, resume, and cover letter before submission to ensure perfect quality."
    },
    {
      question: "How do you guarantee applications are actually submitted?",
      answer: "Transparency is our core value. In your weapply dashboard, you get screenshot proof of the final submission page for every application, along with the date, job description, and the customized PDF resume/cover letter used."
    },
    {
      question: "Who handles the interview requests?",
      answer: "We set up a clean, dedicated email for your applications. When recruiters reach out with interview requests, we forward them to you instantly. You take over the communication to schedule and attend the interview—we handle the tedious application pipeline so you can focus on prep."
    },
    {
      question: "Can I blacklist certain companies or industries?",
      answer: "Absolutely. During onboarding, you can specify companies (e.g., your current employer), industries, keywords, or job types you want to avoid. We will never submit applications to any matches on your blacklist."
    }
  ];

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="faq-wrapper">
      <div className="faq-header">
        <h2 className="faq-title">Frequently Asked Questions</h2>
        <p className="faq-subtitle">Everything you need to know about weapply.</p>
      </div>
      <div className="faq-list">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div key={index} className={`faq-item ${isOpen ? 'open' : ''}`}>
              <button 
                className="faq-question" 
                onClick={() => toggleFAQ(index)}
                aria-expanded={isOpen}
              >
                <span>{faq.question}</span>
                {isOpen ? <ChevronUp size={18} className="faq-icon" /> : <ChevronDown size={18} className="faq-icon" />}
              </button>
              <div className={`faq-answer-container ${isOpen ? 'show' : ''}`}>
                <div className="faq-answer">{faq.answer}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
