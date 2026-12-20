const express = require('express');
const router = express.Router();
const { applyToJob, DEFAULT_CANDIDATE } = require('../agents/applyAgent');
const { db } = require('../db/firebase.js');

const COLLECTION = 'applications';

const PROFILE = {
  name: 'Kshitij Sharma',
  title: 'Java Full Stack Developer',
  skills: ['Java', 'Spring Boot', 'Microservices', 'Angular', 'React.js', 'MySQL', 'Docker', 'Kubernetes', 'AWS'],
  preferredLocations: ['Mumbai', 'Navi Mumbai', 'Thane', 'Pune', 'Bangalore', 'Noida', 'Gurugram'],
  experience: '0-1 years',
};

const JOBSPY_URL = process.env.JOBSPY_SERVICE_URL || 'http://localhost:8000';
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const cache = new Map();

function buildSearchTerm(role, skill) {
  const base = role && role.trim() ? role.trim() : PROFILE.title;
  if (skill && skill.trim()) {
    return `${base} ${skill.trim()}`;
  }
  return base;
}

function applyLocalFilters(jobs, { location, skill, blocked }) {
  let results = [...jobs];
  if (blocked) {
    const blockedList = blocked.split(',').map((b) => b.trim().toLowerCase()).filter(Boolean);
    results = results.filter((j) => !blockedList.includes((j.company || '').toLowerCase()));
  }
  if (location) {
    const locLower = location.toLowerCase();
    results = results.filter((j) => (j.location || '').toLowerCase().includes(locLower));
  }
  if (skill) {
    const skillLower = skill.toLowerCase();
    results = results.filter((j) =>
      (j.skills || []).some((s) => s.toLowerCase().includes(skillLower)) ||
      (j.title || '').toLowerCase().includes(skillLower)
    );
  }
  return results.map((job, idx) => ({ ...job, id: idx + 1 }));
}

// GET /api/jobs
// Params: location, role, skill, blocked, sites, hours_old, results, country_indeed, remote, refresh
router.get('/', async (req, res) => {
  const {
    location = '',
    role = '',
    skill = '',
    blocked = '',
    sites = 'indeed,naukri',
    hours_old = '72',
    results = '10',
    country_indeed = 'India',
    remote,
    refresh,
  } = req.query;

  const targetLocation = location.trim() || '';
  const searchTerm = buildSearchTerm(role, skill);

  const cacheKey = JSON.stringify({ searchTerm, targetLocation, sites, hours_old, results, country_indeed, remote });

  try {
    let scraperData;
    const cached = cache.get(cacheKey);

    if (!refresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      scraperData = cached.data;
    } else {
      const params = new URLSearchParams({
        search_term: searchTerm,
        location: targetLocation || country_indeed, // use country name as location fallback so JobSpy searches country-wide
        sites,
        results_wanted: String(results),
        hours_old: String(hours_old),
        country_indeed,
      });
      if (remote !== undefined) params.set('is_remote', String(remote));
      if (process.env.JOBSPY_PROXIES) params.set('proxies', process.env.JOBSPY_PROXIES);

      const response = await fetch(`${JOBSPY_URL}/scrape?${params.toString()}`, {
        signal: AbortSignal.timeout(60000),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`JobSpy service returned ${response.status}: ${text}`);
      }

      scraperData = await response.json();
      if (Array.isArray(scraperData.jobs) && scraperData.jobs.length > 0) {
        cache.set(cacheKey, { timestamp: Date.now(), data: scraperData });
      }
    }

    // Only apply city-level location filter if user explicitly picked a city (not 'All')
    const filteredJobs = applyLocalFilters(scraperData.jobs || [], {
      location: location.trim(),
      skill: skill.trim(),
      blocked,
    });

    res.json({
      profile: PROFILE,
      jobs: filteredJobs,
      meta: {
        searchTerm,
        location: targetLocation || country_indeed,
        totalScraped: (scraperData.jobs || []).length,
        errors: scraperData.errors || {},
        warnings: scraperData.warnings || {},
      },
    });
  } catch (err) {
    console.error('JobSpy fetch error:', err);
    res.status(502).json({
      error: 'Failed to fetch jobs from Python JobSpy service',
      details: err.message,
      hint: `Ensure the Python scraper is running at ${JOBSPY_URL}`,
    });
  }
});

// POST /api/jobs/auto-apply
router.post('/auto-apply', async (req, res) => {
  try {
    const {
      applyUrl,
      jobTitle,
      title,
      company = '',
      location = '',
      candidate = {},
      semiAuto = false,
    } = req.body || {};

    const resolvedTitle = jobTitle || title;
    if (!applyUrl || !resolvedTitle) {
      return res.status(400).json({
        success: false,
        message: 'applyUrl and jobTitle (or title) are required.',
      });
    }

    const mergedCandidate = { ...DEFAULT_CANDIDATE, ...candidate };
    const result = await applyToJob(
      { applyUrl, jobTitle: resolvedTitle, company },
      mergedCandidate,
      { semiAuto: Boolean(semiAuto) }
    );

    const now = new Date().toISOString();
    const id = String(Date.now());
    const record = {
      id,
      jobTitle: resolvedTitle,
      company,
      location,
      applyUrl,
      semiAuto: Boolean(semiAuto),
      success: result.success,
      message: result.message,
      status: result.success ? (semiAuto ? 'pre-filled-review' : 'submitted') : 'failed',
      appliedDate: now.split('T')[0],
      appliedAt: now,
      createdAt: now,
      notes: '',
    };

    await db.collection(COLLECTION).doc(id).set(record);

    return res.status(200).json({
      success: result.success,
      message: result.message,
      application: record,
    });
  } catch (err) {
    console.error('Auto-apply route error:', err);
    return res.status(500).json({
      success: false,
      message: `Internal error during auto-apply: ${err.message}`,
    });
  }
});

module.exports = router;