
import React, { useEffect, useState } from 'react';
import {
  getApplications,
  addApplication,
  updateApplication,
  deleteApplication
} from '../api';

const STATUSES = [
  'Applied',
  'Interview',
  'Offer',
  'Rejected',
  'pre-filled-review'
];

const EMPTY = {
  company: '',
  jobTitle: '',
  location: '',
  status: 'Applied',
  appliedDate: '',
  notes: ''
};

const PAGE_SIZE = 10;

export default function Tracker() {
  const [apps, setApps] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);

  const load = () =>
    getApplications()
      .then((r) => setApps(r.data))
      .catch(() => {});

  useEffect(() => {
    load();
  }, []);

  // Calculate pagination values
  const totalPages = Math.ceil(apps.length / PAGE_SIZE);

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = startIndex + PAGE_SIZE;

  const currentApps = apps.slice(startIndex, endIndex);

  // Ensure current page is valid after deleting records
  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    } else if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [apps.length, currentPage, totalPages]);

  const handleChange = (e) =>
    setForm((f) => ({
      ...f,
      [e.target.name]: e.target.value
    }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editId) {
        await updateApplication(editId, form);
      } else {
        await addApplication(form);
      }

      setForm(EMPTY);
      setEditId(null);

      await load();

      // Return to first page after adding a new application
      if (!editId) {
        setCurrentPage(1);
      }
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (app) => {
    setEditId(app.id);

    setForm({
      company: app.company || '',
      jobTitle: app.jobTitle || '',
      location: app.location || '',
      status: app.status || 'Applied',
      appliedDate: app.appliedDate || '',
      notes: app.notes || ''
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this application?')) return;

    await deleteApplication(id);
    await load();
  };

  const handleStatusChange = async (app, status) => {
    await updateApplication(app.id, {
      ...app,
      status
    });

    await load();
  };

  // Generate visible page numbers
  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    start = Math.max(1, end - maxVisible + 1);

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    return pages;
  };

  return (
    <div className="page">
      <h1>📋 Application Tracker</h1>

      <div
        className="card"
        style={{ marginBottom: '1.5rem' }}
      >
        <h2>{editId ? 'Edit Application' : 'Add Application'}</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <input
              name="company"
              placeholder="Company *"
              value={form.company}
              onChange={handleChange}
              required
            />

            <input
              name="jobTitle"
              placeholder="Job Title *"
              value={form.jobTitle}
              onChange={handleChange}
              required
            />

            <input
              name="location"
              placeholder="Location"
              value={form.location}
              onChange={handleChange}
            />
          </div>

          <div className="form-row">
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
            >
              {STATUSES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>

            <input
              name="appliedDate"
              type="date"
              value={form.appliedDate}
              onChange={handleChange}
            />

            <input
              name="notes"
              placeholder="Notes"
              value={form.notes}
              onChange={handleChange}
            />
          </div>

          <div
            style={{
              display: 'flex',
              gap: '0.5rem',
              marginTop: '0.5rem'
            }}
          >
            <button
              className="btn btn-primary"
              type="submit"
              disabled={loading}
            >
              {loading ? '...' : editId ? 'Update' : 'Add'}
            </button>

            {editId && (
              <button
                className="btn"
                style={{ background: '#334155' }}
                type="button"
                onClick={() => {
                  setEditId(null);
                  setForm(EMPTY);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {apps.length === 0 && (
        <p style={{ color: '#64748b' }}>
          No applications tracked yet.
        </p>
      )}

      {apps.length > 0 && (
        <>
          {/* Application count */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.8rem',
              color: '#94a3b8',
              fontSize: '0.85rem'
            }}
          >
            <span>
              Showing {startIndex + 1}–{Math.min(endIndex, apps.length)}
              {' '}of {apps.length} applications
            </span>

            <span>
              Page {currentPage} of {totalPages}
            </span>
          </div>

          {/* Applications table */}
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '0.88rem'
              }}
            >
              <thead>
                <tr
                  style={{
                    color: '#64748b',
                    borderBottom: '1px solid #334155'
                  }}
                >
                  {[
                    'Company',
                    'Role',
                    'Location',
                    'Status',
                    'Date',
                    'Notes',
                    ''
                  ].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '0.5rem 0.8rem',
                        textAlign: 'left',
                        fontWeight: 500
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {currentApps.map((a) => (
                  <tr
                    key={a.id}
                    style={{
                      borderBottom: '1px solid #1e293b'
                    }}
                  >
                    <td
                      style={{
                        padding: '0.6rem 0.8rem',
                        fontWeight: 600
                      }}
                    >
                      {a.company}
                    </td>

                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      {a.jobTitle}
                    </td>

                    <td
                      style={{
                        padding: '0.6rem 0.8rem',
                        color: '#94a3b8'
                      }}
                    >
                      {a.location}
                    </td>

                    <td style={{ padding: '0.6rem 0.8rem' }}>
                      <select
                        value={a.status}
                        onChange={(e) =>
                          handleStatusChange(a, e.target.value)
                        }
                        style={{
                          width: 'auto',
                          padding: '2px 6px',
                          fontSize: '0.8rem'
                        }}
                        className={`status-${a.status}`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>

                    <td
                      style={{
                        padding: '0.6rem 0.8rem',
                        color: '#64748b'
                      }}
                    >
                      {a.appliedDate}
                    </td>

                    <td
                      style={{
                        padding: '0.6rem 0.8rem',
                        color: '#94a3b8',
                        maxWidth: 160,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {a.notes}
                    </td>

                    <td
                      style={{
                        padding: '0.6rem 0.8rem',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      <button
                        className="btn btn-sm"
                        style={{
                          background: '#334155',
                          marginRight: 4
                        }}
                        onClick={() => startEdit(a)}
                      >
                        Edit
                      </button>

                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(a.id)}
                      >
                        Del
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.4rem',
                marginTop: '1.5rem'
              }}
            >
              <button
                className="btn btn-sm"
                style={{ background: '#334155' }}
                disabled={currentPage === 1}
                onClick={() =>
                  setCurrentPage((p) => p - 1)
                }
              >
                ← Prev
              </button>

              {getPageNumbers().map((page) => (
                <button
                  key={page}
                  className="btn btn-sm"
                  style={{
                    background:
                      currentPage === page
                        ? '#2563eb'
                        : '#334155',
                    minWidth: '35px'
                  }}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ))}

              <button
                className="btn btn-sm"
                style={{ background: '#334155' }}
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((p) => p + 1)
                }
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
