import React, { useEffect, useMemo, useState } from 'react';
import '../../../styles/dashboard.css';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function StudentDashboard() {
  const [student] = useState(JSON.parse(localStorage.getItem('student') || 'null'));
  const [quizzes, setQuizzes] = useState({ overall: [], active: [], upcoming: [], completed: [] });
  const [notifs, setNotifs] = useState([]);
  const [results, setResults] = useState([]);
  const [activeTab, setActiveTab] = useState('Overall');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => {
      setSidebarOpen(window.innerWidth >= 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!student) return;
    fetchAll();
  }, [student]);

  async function fetchAll() {
    setRefreshing(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };
      const [q, n, r] = await Promise.all([
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3023'}/api/quizzes/my`, { headers }),
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3023'}/api/notifications/my`, { headers }),
        axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:3023'}/api/results/my`, { headers }),
      ]);
      setQuizzes(q.data);
      setNotifs(n.data);
      setResults(r.data);
    } catch (err) {
      console.error(err);
    } finally {
      setRefreshing(false);
    }
  }

  async function markRead(id) {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3023'}/api/notifications/${id}/read`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        fetchAll();
      } else {
        const errData = await res.json();
        console.error('Failed to mark notification read:', errData.message);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('student');
    window.location.href = '/student/login';
  }

  const unreadCount = notifs.filter((n) => !n.read).length;

  const avgScore = useMemo(() => {
    if (!results.length) return null;
    const total = results.reduce((acc, item) => acc + (Number(item.percentage) || 0), 0);
    return Math.round(total / results.length);
  }, [results]);

  const tabs = {
    Overall: quizzes.overall || [],
    'Active Quizzes': quizzes.active || [],
    'Upcoming Quizzes': quizzes.upcoming || [],
    'Completed Quizzes': quizzes.completed || [],
  };

  const filteredQuizzes = useMemo(() => {
    const list = tabs[activeTab] || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.subject?.toLowerCase().includes(q)
    );
  }, [activeTab, quizzes, searchQuery]);

  const initials = useMemo(() => {
    const name = student?.name || 'S';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }, [student]);

  function getStatus(q) {
    const now = new Date();
    const start = q.startTime ? new Date(q.startTime) : null;
    const end = q.endTime ? new Date(q.endTime) : null;
    if (start && end) {
      if (now >= start && now <= end) return 'Active';
      if (now > end) return 'Completed';
    }
    return 'Upcoming';
  }

  function formatDate(dateVal) {
    if (!dateVal) return 'TBD';
    return new Date(dateVal).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  function renderCard(q) {
    const status = getStatus(q);
    const hasAttempted =
      results.some((r) => r.quiz?._id === q._id) ||
      results.some((r) => r.subject === q.subject);
    const matchedResult =
      results.find((r) => r.quiz?._id === q._id) ||
      results.find((r) => r.subject === q.subject);

    return (
      <article className="cs-quiz-card" key={q._id}>
        <div>
          <div className="cs-quiz-card-top">
            <span className="cs-subject-tag" title={q.subject || 'Technical Quiz'}>
              {q.subject || 'Technical Quiz'}
            </span>
            <span className={`cs-status-badge ${status.toLowerCase()}`}>
              {status === 'Active' && <span className="cs-live-dot" />}
              {status}
            </span>
          </div>

          <h4 className="cs-quiz-title">{q.title}</h4>

          <div className="cs-quiz-meta">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>
              {status === 'Upcoming'
                ? `Starts: ${formatDate(q.startTime)}`
                : `Due: ${formatDate(q.endTime)}`}
            </span>
          </div>
        </div>

        <div>
          {status === 'Active' &&
            (hasAttempted ? (
              <button className="cs-card-btn cs-card-btn-muted" disabled>
                Already Attempted
              </button>
            ) : (
              <button
                className="cs-card-btn cs-card-btn-primary"
                onClick={() => navigate(`/quiz/subject/${encodeURIComponent(q.subject)}/start`)}
              >
                Start Quiz
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            ))}

          {status === 'Upcoming' && (
            <button className="cs-card-btn cs-card-btn-muted" disabled>
              Not Started Yet
            </button>
          )}

          {status === 'Completed' &&
            (hasAttempted && matchedResult ? (
              <button
                className="cs-card-btn cs-card-btn-outline"
                onClick={() => navigate(`/quiz/${q._id}/result/${matchedResult._id}`)}
              >
                View Result
              </button>
            ) : (
              <button className="cs-card-btn cs-card-btn-muted" disabled>
                Not Attempted
              </button>
            ))}
        </div>
      </article>
    );
  }

  function FeedbackCard({ result }) {
    const pct = Number(result.percentage) || 0;
    const barColor = pct >= 70 ? '#059669' : pct >= 40 ? '#2563eb' : '#dc2626';

    return (
      <article className="cs-perf-card">
        <div className="d-flex justify-content-between align-items-start gap-2">
          <div>
            <span className="cs-subject-tag">
              {result.quiz?.subject || result.subject || 'General'}
            </span>
            <h5 className="cs-quiz-title mt-2 mb-0">{result.quiz?.title || 'Quiz'}</h5>
          </div>
          <span
            className="cs-status-badge"
            style={{
              backgroundColor: pct >= 70 ? '#ecfdf5' : pct >= 40 ? '#eff6ff' : '#fef2f2',
              color: barColor,
            }}
          >
            {pct}%
          </span>
        </div>

        <div className="cs-quiz-meta mb-0">
          <span>Attempted {formatDate(result.attemptedAt || result.createdAt)}</span>
        </div>

        <div>
          <div className="d-flex justify-content-between small mb-1">
            <span style={{ color: '#64748b', fontWeight: 500 }}>Score</span>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>
              {result.score} / {result.total}
            </span>
          </div>
          <div className="cs-progress-track">
            <div
              className="cs-progress-fill"
              style={{ width: `${Math.min(100, Math.max(0, pct))}%`, backgroundColor: barColor }}
            />
          </div>
        </div>

        <button
          onClick={() => navigate(`/result/${result._id}/feedback`)}
          className="cs-card-btn cs-card-btn-outline mt-1"
        >
          View Feedback
        </button>
      </article>
    );
  }

  const navIcons = {
    Overall: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
    'Active Quizzes': (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
      </svg>
    ),
    'Upcoming Quizzes': (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
    'Completed Quizzes': (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
  };

  return (
    <div className="cs-shell">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`cs-sidebar ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        <div className="cs-brand">
          <div className="cs-brand-left">
            <div className="cs-brand-logo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
            <div>
              <div className="cs-brand-title">AssessX</div>
              <div className="cs-brand-sub">Student Portal</div>
            </div>
          </div>

          <button
            className="sidebar-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <div className="cs-nav-label">Assessments</div>
        <ul className="cs-nav-list">
          {Object.keys(tabs).map((tab) => (
            <li key={tab}>
              <button
                className={`cs-nav-btn ${activeTab === tab ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveTab(tab);
                  if (window.innerWidth < 768) {
                    setSidebarOpen(false);
                  }
                }}
              >
                <span className="cs-nav-btn-left">
                  {navIcons[tab]}
                  <span>{tab}</span>
                </span>
                <span className="cs-nav-count">{tabs[tab].length}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="cs-sidebar-notifs">
          <div className="cs-nav-label px-0 d-flex justify-content-between align-items-center">
            <span>Recent Alerts</span>
            {unreadCount > 0 && <span className="cs-badge-dot">{unreadCount}</span>}
          </div>
          {notifs.slice(0, 3).map((n) => (
            <div key={n._id} className={`cs-notif-mini ${!n.read ? 'is-unread' : ''}`}>
              <div className="d-flex justify-content-between align-items-start gap-1">
                <strong style={{ color: '#0f172a' }}>{n.title}</strong>
                {!n.read && (
                  <button className="cs-notif-mark-btn" onClick={() => markRead(n._id)}>
                    Mark read
                  </button>
                )}
              </div>
              <div className="mt-1" style={{ color: '#64748b' }}>{n.message}</div>
            </div>
          ))}
          {notifs.length === 0 && (
            <div className="small" style={{ color: '#94a3b8' }}>No notifications</div>
          )}
        </div>

        <div className="cs-sidebar-footer">
          <div className="cs-profile-card">
            <div className="cs-avatar">{initials}</div>
            <div style={{ minWidth: 0 }}>
              <div className="cs-profile-name text-truncate">{student?.name || 'Student'}</div>
              <div className="cs-profile-id text-truncate">{student?.userId || 'Student ID'}</div>
            </div>
          </div>

          <button className="cs-logout-btn" onClick={logout}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      <main className="cs-main">
        <header className="cs-topbar">
          <div className="cs-greeting-wrap">
            <button
              className="sidebar-toggle-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              ☰
            </button>
            <div>
              <h1 className="cs-greeting">Welcome back, {student?.name || 'Student'}</h1>
              <div className="cs-subtitle">
                Your personalised AssessX quiz & performance hub
              </div>
            </div>
          </div>

          <div className="cs-topbar-actions">
            <div className="cs-search-box">
              <span className="cs-search-icon">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                className="cs-search-input"
                placeholder="Search quizzes or subjects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="position-relative">
              <button
                className="cs-icon-btn"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span>Alerts</span>
                {unreadCount > 0 && <span className="cs-badge-dot">{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="cs-notif-dropdown">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <strong style={{ fontSize: '0.9rem' }}>Notifications</strong>
                    <button
                      className="cs-notif-mark-btn"
                      onClick={() => setNotifOpen(false)}
                    >
                      Close
                    </button>
                  </div>
                  {notifs.length === 0 ? (
                    <div className="small py-3 text-center" style={{ color: '#94a3b8' }}>
                      You're all caught up
                    </div>
                  ) : (
                    notifs.map((n) => (
                      <div key={n._id} className={`cs-notif-mini ${!n.read ? 'is-unread' : ''}`}>
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <strong>{n.title}</strong>
                          {!n.read && (
                            <button className="cs-notif-mark-btn" onClick={() => markRead(n._id)}>
                              Mark read
                            </button>
                          )}
                        </div>
                        <div className="mt-1" style={{ color: '#64748b' }}>{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <button className="cs-icon-btn" onClick={fetchAll} disabled={refreshing}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" />
                <polyline points="1 20 1 14 7 14" />
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
              <span>{refreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        </header>

        {/* KPI Summary Cards */}
        <section className="cs-kpi-grid" aria-label="Dashboard summary">
          <div className="cs-kpi-card">
            <div className="cs-kpi-icon blue">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </div>
            <div>
              <div className="cs-kpi-value">{(quizzes.overall || []).length}</div>
              <div className="cs-kpi-label">Total Quizzes</div>
            </div>
          </div>

          <div className="cs-kpi-card">
            <div className="cs-kpi-icon emerald">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <div>
              <div className="cs-kpi-value">{(quizzes.active || []).length}</div>
              <div className="cs-kpi-label">Active Now</div>
            </div>
          </div>

          <div className="cs-kpi-card">
            <div className="cs-kpi-icon amber">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <div>
              <div className="cs-kpi-value">{results.length}</div>
              <div className="cs-kpi-label">Attempted</div>
            </div>
          </div>

          <div className="cs-kpi-card">
            <div className="cs-kpi-icon indigo">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <div>
              <div className="cs-kpi-value">{avgScore !== null ? `${avgScore}%` : '—'}</div>
              <div className="cs-kpi-label">Average Score</div>
            </div>
          </div>
        </section>

        {/* Quizzes Section */}
        <section>
          <div className="cs-section-header">
            <h2 className="cs-section-title">
              <span>{activeTab}</span>
              <span className="cs-section-pill">{filteredQuizzes.length}</span>
            </h2>
          </div>

          <div className="cs-quiz-grid">
            {filteredQuizzes.length === 0 ? (
              <div className="cs-empty-state">
                {searchQuery
                  ? `No quizzes match "${searchQuery}".`
                  : 'No quizzes in this section yet.'}
              </div>
            ) : (
              filteredQuizzes.map(renderCard)
            )}
          </div>
        </section>

        {/* Performance Section */}
        <section className="cs-perf-section">
          <div className="cs-section-header">
            <h2 className="cs-section-title">
              <span>Performance &amp; Feedback</span>
              <span className="cs-section-pill">{results.length}</span>
            </h2>
          </div>

          <div className="cs-perf-grid">
            {results.length === 0 ? (
              <div className="cs-empty-state">
                No results yet. Complete an active quiz to see your score and feedback here.
              </div>
            ) : (
              results.map((r) => <FeedbackCard key={r._id} result={r} />)
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
