import React from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Jobs from './pages/Jobs';
import Tracker from './pages/Tracker';
import CoverLetter from './pages/CoverLetter';

export default function App() {
  return (
    <BrowserRouter>
      <nav className="navbar">
        <span className="brand">🤖 Job Agent</span>
        <NavLink to="/">Dashboard</NavLink>
        <NavLink to="/jobs">Job Suggestions</NavLink>
        <NavLink to="/tracker">Tracker</NavLink>
        <NavLink to="/cover-letter">Cover Letter</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/jobs" element={<Jobs />} />
        <Route path="/tracker" element={<Tracker />} />
        <Route path="/cover-letter" element={<CoverLetter />} />
      </Routes>
    </BrowserRouter>
  );
}
