import React, { useEffect, useState, useCallback } from 'react';
import { getJobs, autoApply } from '../api';

const ALL_SITES = ['indeed', 'naukri', 'linkedin', 'glassdoor'];
const STORAGE_KEY = 'blockedCompanies';

const loadBlocked = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || ['Capgemini']; }
  catch { return ['Capgemini']; }
};

const SITE_COLORS = {
  indeed: '#2557a7',
  naukri: '#ff7555',
  linkedin: '#0a66c2',
  glassdoor: '#0caa41',
};

export default function Jobs() {
  const [jobs, setJobs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 9;
  const [location, setLocation] = useState('All');
  const [role, setRole] = useState('Java Full Stack Developer');
  const [country, setCountry] = useState('India');

  // Reset city to All when country changes
  const handleCountryChange = (val) => {
    setCountry(val);
    setLocation('All');
  };
  const [skill, setSkill] = useState('');
  const [sites, setSites] = useState(['indeed', 'naukri']);
  const [hoursOld, setHoursOld] = useState(72);
  const [resultsWanted, setResultsWanted] = useState(10);
  const [remoteOnly, setRemoteOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(loadBlocked);
  const [blockInput, setBlockInput] = useState('');
  const [semiAuto, setSemiAuto] = useState(true);
  const [applyStatus, setApplyStatus] = useState({});

  const fetchJobs = useCallback(() => {
    if (sites.length === 0) { setError('Select at least one job board.'); return; }
    setLoading(true);
    setJobs([]);
    setMeta(null);
    setError('');
    const params = {
      sites: sites.join(','),
      hours_old: hoursOld,
      results: resultsWanted,
      country_indeed: country,
      refresh: 'true',
    };
    if (location !== 'All') params.location = location;
    if (skill.trim()) params.skill = skill.trim();
    if (blocked.length) params.blocked = blocked.join(',');
    if (remoteOnly) params.remote = 'true';
    // Pass custom role as skill override so backend builds the right search term
    if (role.trim() && role.trim() !== 'Java Full Stack Developer') params.role = role.trim();

    getJobs(params)
      .then((r) => {
        setJobs(r.data.jobs || []);
        setMeta(r.data.meta || null);
        setPage(1);
      })
      .catch((err) => {
        setError(err.response?.data?.details || 'Failed to fetch jobs. Is the Python scraper running?');
        setJobs([]);
      })
      .finally(() => setLoading(false));
  }, [location, role, country, skill, sites, hoursOld, resultsWanted, remoteOnly, blocked]);

  useEffect(() => { fetchJobs(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const saveBlocked = (list) => {
    setBlocked(list);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  };

  const addBlocked = () => {
    const val = blockInput.trim();
    if (!val || blocked.map((b) => b.toLowerCase()).includes(val.toLowerCase())) return;
    saveBlocked([...blocked, val]);
    setBlockInput('');
  };

  const removeBlocked = (company) => saveBlocked(blocked.filter((b) => b !== company));

  const toggleSite = (site) => setSites((prev) =>
    prev.includes(site) ? prev.filter((s) => s !== site) : [...prev, site]
  );

  const totalPages = Math.ceil(jobs.length / PAGE_SIZE);
  const paginated = jobs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleAutoApply = async (job) => {
    setApplyStatus((prev) => ({ ...prev, [job.id]: { loading: true, message: '', success: null } }));
    try {
      const res = await autoApply({ applyUrl: job.applyUrl, jobTitle: job.title, company: job.company, semiAuto });
      setApplyStatus((prev) => ({ ...prev, [job.id]: { loading: false, message: res.data.message, success: res.data.success } }));
    } catch (err) {
      setApplyStatus((prev) => ({ ...prev, [job.id]: { loading: false, message: err.response?.data?.message || 'Auto-apply failed.', success: false } }));
    }
  };

  return (
    <div className="page">
      <h1>🔍 Job Suggestions</h1>

      {/* Search Config */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2>⚙️ Search Settings</h2>

        <div className="form-row" style={{ marginBottom: '0.8rem' }}>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '0.3rem' }}>Role / Job Title</label>
            <input
              placeholder="e.g. Java Full Stack Developer"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '0.3rem' }}>Country (for Indeed)</label>
            <input
              placeholder="e.g. India, Canada, USA, UK"
              value={country}
              onChange={(e) => handleCountryChange(e.target.value)}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '0.3rem' }}>City (optional)</label>
            <input
              placeholder={country === 'India' ? 'e.g. Mumbai, Pune' : 'e.g. Toronto, Vancouver'}
              value={location === 'All' ? '' : location}
              onChange={(e) => setLocation(e.target.value.trim() || 'All')}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '0.3rem' }}>Skill Filter</label>
            <input
              placeholder="e.g. Spring Boot"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
            />
          </div>
        </div>

        <div className="form-row" style={{ alignItems: 'flex-end' }}>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '0.3rem' }}>
              Posted within (hours): <strong style={{ color: '#e2e8f0' }}>{hoursOld}h</strong>
            </label>
            <input type="range" min={12} max={720} step={12} value={hoursOld}
              onChange={(e) => setHoursOld(Number(e.target.value))}
              style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#64748b', display: 'block', marginBottom: '0.3rem' }}>
              Results per board: <strong style={{ color: '#e2e8f0' }}>{resultsWanted}</strong>
            </label>
            <input type="range" min={5} max={50} step={5} value={resultsWanted}
              onChange={(e) => setResultsWanted(Number(e.target.value))}
              style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Job Boards</label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {ALL_SITES.map((s) => (
                <label key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', fontSize: '0.82rem', color: sites.includes(s) ? SITE_COLORS[s] : '#64748b' }}>
                  <input type="checkbox" checked={sites.includes(s)} onChange={() => toggleSite(s)} style={{ width: 'auto', cursor: 'pointer' }} />
                  {s}
                </label>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Options</label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#94a3b8', cursor: 'pointer' }}>
              <input type="checkbox" checked={remoteOnly} onChange={(e) => setRemoteOnly(e.target.checked)} style={{ width: 'auto', cursor: 'pointer' }} />
              Remote only
            </label>
          </div>
        </div>
      </div>

      {/* Blocked Companies */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2>🚫 Blocked Companies</h2>
        <p style={{ color: '#64748b', fontSize: '0.82rem', marginBottom: '0.8rem' }}>
          Capgemini is blocked by default (current employer). Jobs from blocked companies are filtered out.
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.8rem' }}>
          <input
            placeholder="Add company to block (e.g. TCS)"
            value={blockInput}
            onChange={(e) => setBlockInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addBlocked()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary btn-sm" onClick={addBlocked} style={{ whiteSpace: 'nowrap' }}>+ Block</button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {blocked.length === 0 && <span style={{ color: '#64748b', fontSize: '0.82rem' }}>No companies blocked.</span>}
          {blocked.map((b) => (
            <span key={b} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', background: '#3b1f1f', color: '#f87171', border: '1px solid #7f1d1d', borderRadius: '20px', padding: '2px 10px', fontSize: '0.78rem' }}>
              {b}
              <button onClick={() => removeBlocked(b)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.9rem', lineHeight: 1, padding: 0 }}>×</button>
            </span>
          ))}
        </div>
      </div>

      {/* Action bar */}
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '1.2rem', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={fetchJobs} style={{ whiteSpace: 'nowrap' }}>🔍 Search Jobs</button>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: '#94a3b8', cursor: 'pointer' }}>
          <input type="checkbox" checked={semiAuto} onChange={(e) => setSemiAuto(e.target.checked)} style={{ width: 'auto', cursor: 'pointer' }} />
          Semi-auto apply mode
        </label>
        {meta && (
          <span style={{ fontSize: '0.8rem', color: '#64748b', marginLeft: 'auto' }}>
            Scraped <strong style={{ color: '#e2e8f0' }}>{meta.totalScraped}</strong> → showing <strong style={{ color: '#38bdf8' }}>{jobs.length}</strong> · page <strong style={{ color: '#e2e8f0' }}>{page}/{totalPages || 1}</strong>
            {Object.keys(meta.errors || {}).length > 0 && (
              <span style={{ color: '#f87171', marginLeft: '0.5rem' }}>
                ⚠️ Errors: {Object.entries(meta.errors).map(([k, v]) => `${k}: ${v}`).join(', ')}
              </span>
            )}
          </span>
        )}
      </div>

      {semiAuto ? (
        <div style={{ background: '#1c2a1c', border: '1px solid #365436', borderRadius: 8, padding: '0.7rem 1rem', marginBottom: '1.2rem', fontSize: '0.82rem', color: '#86efac' }}>
          ✅ <strong>Semi-auto ON</strong> — agent opens browser, pre-fills form, pauses for your review before submitting.
        </div>
      ) : (
        <div style={{ background: '#2a1c1c', border: '1px solid #7f1d1d', borderRadius: 8, padding: '0.7rem 1rem', marginBottom: '1.2rem', fontSize: '0.82rem', color: '#fca5a5' }}>
          ⚠️ <strong>Full-auto ON</strong> — agent fills and submits automatically. Use with caution.
        </div>
      )}

      {loading && (
        <div style={{ textAlign: 'center', padding: '2rem 0' }}>
          <div className="spinner" />
          <p style={{ color: '#64748b', fontSize: '0.85rem', marginTop: '0.5rem' }}>
            Scraping {sites.join(', ')} for "{role}" in {location !== 'All' && location ? location : country}…
          </p>
        </div>
      )}

      {error && <p className="error" style={{ marginBottom: '1rem' }}>❌ {error}</p>}

      {!loading && !error && jobs.length === 0 && (
        <p style={{ color: '#64748b' }}>No jobs found. Try adjusting filters or increasing hours/results, then click Search Jobs.</p>
      )}

      <div className="grid">
        {paginated.map((job) => {
          const status = applyStatus[job.id];
          return (
            <div className="card" key={job.id}>
              {/* Site badge */}
              {job.site && (
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: SITE_COLORS[job.site] || '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.3rem', display: 'block' }}>
                  {job.site}
                </span>
              )}
              <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '0.3rem' }}>{job.title}</div>
              <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
                {job.company} · {job.location}
                {job.isRemote && <span style={{ color: '#4ade80', marginLeft: '0.4rem' }}>· Remote</span>}
                <span style={{ color: '#4ade80', marginLeft: '0.4rem' }}>· {job.type}</span>
              </div>
              {job.salary && (
                <div style={{ fontSize: '0.78rem', color: '#fbbf24', marginBottom: '0.4rem' }}>💰 {job.salary}</div>
              )}
              {job.datePosted && (
                <div style={{ fontSize: '0.72rem', color: '#475569', marginBottom: '0.5rem' }}>
                  📅 {new Date(job.datePosted).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              )}
              <div style={{ marginBottom: '0.8rem' }}>
                {(job.skills || []).map((s) => <span className="badge" key={s}>{s}</span>)}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <a href={job.applyUrl} target="_blank" rel="noreferrer">
                  <button className="btn btn-primary btn-sm">Apply →</button>
                </a>
                {job.boardUrl && job.boardUrl !== job.applyUrl && (
                  <a href={job.boardUrl} target="_blank" rel="noreferrer">
                    <button className="btn btn-sm" style={{ background: '#1e3a5f' }}>View Listing</button>
                  </a>
                )}
                <button
                  className="btn btn-sm"
                  style={{ background: status?.success === true ? '#166534' : status?.success === false ? '#7f1d1d' : '#334155', color: '#fff' }}
                  onClick={() => handleAutoApply(job)}
                  disabled={status?.loading}
                >
                  {status?.loading ? '⏳ Applying…' : '🤖 Auto Apply'}
                </button>
              </div>
              {status?.message && (
                <p style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: status.success ? '#4ade80' : '#f87171', lineHeight: 1.4 }}>
                  {status.message}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '2rem', flexWrap: 'wrap' }}>
          <button className="btn btn-sm" style={{ background: '#334155' }} onClick={() => { setPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={page === 1}>«</button>
          <button className="btn btn-sm" style={{ background: '#334155' }} onClick={() => { setPage((p) => p - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={page === 1}>‹ Prev</button>

          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
            .reduce((acc, p, idx, arr) => {
              if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
              acc.push(p);
              return acc;
            }, [])
            .map((p, i) =>
              p === '...' ? (
                <span key={`e${i}`} style={{ color: '#64748b', padding: '0 0.3rem' }}>…</span>
              ) : (
                <button
                  key={p}
                  className="btn btn-sm"
                  style={{ background: p === page ? '#38bdf8' : '#334155', color: p === page ? '#0f172a' : '#fff', minWidth: 36 }}
                  onClick={() => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                >{p}</button>
              )
            )}

          <button className="btn btn-sm" style={{ background: '#334155' }} onClick={() => { setPage((p) => p + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={page === totalPages}>Next ›</button>
          <button className="btn btn-sm" style={{ background: '#334155' }} onClick={() => { setPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }} disabled={page === totalPages}>»</button>
        </div>
      )}
    </div>
  );
}
