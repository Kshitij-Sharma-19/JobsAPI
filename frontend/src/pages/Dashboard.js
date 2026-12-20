import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getApplications, getJobs } from '../api';

const STATUS_COLORS = {
  Applied: '#38bdf8',
  'pre-filled-review': '#fbbf24',
  Interview: '#a78bfa',
  Offer: '#4ade80',
  Rejected: '#f87171',
};

const STATUS_LABELS = {
  Applied: 'Applied',
  'pre-filled-review': 'Needs Review',
  Interview: 'Interview',
  Offer: 'Offer',
  Rejected: 'Rejected',
};

export default function Dashboard() {
  const [apps, setApps] = useState([]);
  const [jobCount, setJobCount] = useState(null); // null = loading
  const [error, setError] = useState('');

  useEffect(() => {
    getApplications()
      .then((r) => {
        setApps(Array.isArray(r.data) ? r.data : []);
      })
      .catch((err) => {
        console.error('Failed to load applications:', err);
        setError(err.response?.data?.error || err.message || 'Failed to load applications from server');
      });

    const blocked = (() => {
      try {
        return JSON.parse(localStorage.getItem('blockedCompanies')) || ['Capgemini'];
      } catch {
        return ['Capgemini'];
      }
    })();

    getJobs(blocked.length ? { blocked: blocked.join(',') } : {})
      .then((r) => setJobCount(r.data.jobs.length))
      .catch(() => setJobCount(0));
  }, []);

  // Normalize "submitted" -> "Applied" so auto-applied jobs count toward Applied
  const counts = apps.reduce((acc, a) => {
    const rawStatus = a.status || 'Applied';
    const key = rawStatus === 'submitted' ? 'Applied' : rawStatus;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const totalApplied = apps.filter((a) => a.status !== 'failed').length;

  const recent = [...apps]
    .sort(
      (a, b) =>
        new Date(b.appliedDate || b.appliedAt || b.createdAt || 0) -
        new Date(a.appliedDate || a.appliedAt || a.createdAt || 0)
    )
    .slice(0, 5);

  return (
    <div className="page">
      <h1>👋 Welcome back, Kshitij</h1>

      {error && <div className="error" style={{ marginBottom: '1rem' }}>⚠️ {error}</div>}

      <div className="stats">
        <div className="stat-card">
          <div className="num">{totalApplied}</div>
          <div className="label">Total Applied</div>
        </div>
        {Object.entries(STATUS_COLORS).map(([s, c]) => (
          <div className="stat-card" key={s}>
            <div className="num" style={{ color: c }}>{counts[s] || 0}</div>
            <div className="label">{STATUS_LABELS[s] || s}</div>
          </div>
        ))}
        <div className="stat-card">
          <div className="num" style={{ color: '#fb923c' }}>{jobCount === null ? '…' : jobCount}</div>
          <div className="label">Job Matches</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', flexWrap: 'wrap' }}>
        <div className="card">
          <h2>Recent Applications</h2>
          {recent.length === 0 && (
            <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
              No applications yet. <Link to="/tracker" style={{ color: '#38bdf8' }}>Add one →</Link>
            </p>
          )}
          {recent.map((a) => (
            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #334155' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{a.jobTitle}</div>
                <div style={{ color: '#64748b', fontSize: '0.78rem' }}>
                  {a.company}{a.location ? ` · ${a.location}` : ''}
                </div>
              </div>
              <span className={`status-${a.status}`} style={{ fontSize: '0.78rem', alignSelf: 'center' }}>{a.status}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <h2>Quick Actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginTop: '0.5rem' }}>
            <Link to="/jobs"><button className="btn btn-primary" style={{ width: '100%' }}>🔍 Browse Job Suggestions</button></Link>
            <Link to="/cover-letter"><button className="btn btn-primary" style={{ width: '100%', background: '#a78bfa', color: '#0f172a' }}>✍️ Generate Cover Letter</button></Link>
            <Link to="/tracker"><button className="btn btn-primary" style={{ width: '100%', background: '#4ade80', color: '#0f172a' }}>📋 Track Application</button></Link>
          </div>
        </div>
      </div>
    </div>
  );
}