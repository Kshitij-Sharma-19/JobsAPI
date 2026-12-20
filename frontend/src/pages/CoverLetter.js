
import React, { useState } from 'react';
import { generateCoverLetter } from '../api';

const DEFAULT_PROFILE = `
Name: Kshitij Sharma
Title: Java Full Stack Developer
Email: kshitijsharma856@gmail.com | Phone: +91-8652187950 | Location: Mumbai, India
LinkedIn: linkedin.com/in/kshitij-sharma19 | GitHub: github.com/Kshitij-Sharma-19

Skills: Java, Spring Boot, Spring Cloud, Microservices, Angular, React.js, Redux, MySQL, Oracle, PostgreSQL,
MongoDB, Apache Kafka, Docker, Kubernetes, AWS, JWT, Spring Security, Hibernate/JPA, OpenFeign, Resilience4j

Experience:
- Software Engineer at Capgemini (Jul 2025–Present): Angular Case Manager for Nordic financial platform,
  Spring Boot microservices, Splunk monitoring, Docker/Kubernetes deployments.
- SDE Intern at Capgemini (Feb–Jul 2025): Full-stack Java + React development, Eureka, API Gateway, JWT.

Education: B.E. E&CS, Thakur College of Engineering & Technology, Mumbai (CGPA: 9.27, 2021–2025)

Projects: Movie Booking System (Spring Boot microservices + React + Stripe + AWS),
Khoj AI (Python NLP course finder), KMart+ (React + Redux + Firebase e-commerce)

Certifications: AWS Certified Cloud Practitioner (CLF-C02), 5-star Java on HackerRank, 250+ DSA problems
`;

function formatCoverLetter(text) {
  if (!text) return null;

  const cleaned = text.replace(/["“”]/g, '');
  const lines = cleaned.split('\n');

  return lines.map((line, lineIdx) => {
    const normalizedLine = line.replace(/^\s*\*\s+/, '• ');
    const parts = normalizedLine.split(/(\*\*[^*]+\*\*)/g);

    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, partIdx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={partIdx}>{part.slice(2, -2)}</strong>
          ) : (
            <React.Fragment key={partIdx}>{part}</React.Fragment>
          )
        )}
        {lineIdx < lines.length - 1 && '\n'}
      </React.Fragment>
    );
  });
}

export default function CoverLetter() {
  const [form, setForm] = useState({
    jobTitle: '',
    company: '',
    jobDescription: '',
    profileSummary: DEFAULT_PROFILE
  });

  const [showProfile, setShowProfile] = useState(false);
  const [letter, setLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleChange = (e) => {
    setForm((f) => ({
      ...f,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setLetter('');

    try {
      const res = await generateCoverLetter(form);
      setLetter(res.data.coverLetter);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        'Failed to generate. Check your API key.'
      );
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    navigator.clipboard.writeText(letter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="page">
      <h1>✍️ Cover Letter Generator</h1>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <form onSubmit={handleSubmit}>

          {/* Candidate Profile Editor */}
          <div style={{ marginBottom: '1.2rem' }}>
            <button
              type="button"
              className="btn btn-sm"
              style={{ background: '#334155', width: '100%' }}
              onClick={() => setShowProfile(!showProfile)}
            >
              {showProfile
                ? '− Hide Candidate Profile'
                : '+ Edit Candidate Profile'}
            </button>

            {showProfile && (
              <div style={{ marginTop: '1rem' }}>
                <label
                  htmlFor="profileSummary"
                  style={{
                    display: 'block',
                    marginBottom: '0.5rem',
                    fontWeight: '600'
                  }}
                >
                  Your Profile Summary
                </label>

                <textarea
                  id="profileSummary"
                  name="profileSummary"
                  value={form.profileSummary}
                  onChange={handleChange}
                  rows={16}
                  placeholder="Enter your professional profile, skills, experience, education and projects..."
                  style={{
                    width: '100%',
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    lineHeight: '1.6'
                  }}
                />

                <p style={{
                  fontSize: '0.8rem',
                  color: '#64748b',
                  marginTop: '0.4rem'
                }}>
                  This information will be used by AI to tailor your
                  cover letter to the job description.
                </p>

                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ background: '#475569', marginTop: '0.5rem' }}
                  onClick={() =>
                    setForm(f => ({
                      ...f,
                      profileSummary: DEFAULT_PROFILE
                    }))
                  }
                >
                  ↺ Reset to Default Profile
                </button>
              </div>
            )}
          </div>

          <div className="form-row">
            <input
              name="jobTitle"
              placeholder="Job Title *"
              value={form.jobTitle}
              onChange={handleChange}
              required
            />

            <input
              name="company"
              placeholder="Company *"
              value={form.company}
              onChange={handleChange}
              required
            />
          </div>

          <div style={{ marginBottom: '0.8rem' }}>
            <textarea
              name="jobDescription"
              placeholder="Paste job description (optional but recommended)"
              value={form.jobDescription}
              onChange={handleChange}
              rows={5}
            />
          </div>

          <button
            className="btn btn-primary"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Generating...' : '✨ Generate'}
          </button>
        </form>
      </div>

      {loading && <div className="spinner" />}
      {error && <p className="error">{error}</p>}

      {letter && (
        <div className="card">
          <h2>
            Generated Cover Letter
            <button
              className="btn btn-sm copy-btn"
              style={{ background: '#334155' }}
              onClick={copy}
            >
              {copied ? '✅ Copied' : '📋 Copy'}
            </button>
          </h2>

          <div className="cover-letter-box">
            {formatCoverLetter(letter)}
          </div>
        </div>
      )}

      {!letter && !loading && (
        <div className="card" style={{
          color: '#64748b',
          fontSize: '0.85rem'
        }}>
          <p>💡 Your profile (Kshitij Sharma — Java Full Stack Developer) is pre-loaded.</p>
          <p style={{ marginTop: '0.4rem' }}>
            Edit your profile whenever needed, then enter the job title
            and company to generate a tailored cover letter.
          </p>
          <p style={{ marginTop: '0.4rem' }}>
            ⚠️ Requires a Gemini API key set in backend <code>.env</code>
          </p>
        </div>
      )}
    </div>
  );
}
