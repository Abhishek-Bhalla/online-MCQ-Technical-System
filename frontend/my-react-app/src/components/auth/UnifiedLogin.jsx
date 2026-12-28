import React, { useEffect, useState } from 'react';
import { Row, Col, Form, Button, Alert } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../../styles/auth.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3023';

const UnifiedLogin = ({ initialRole = 'student' }) => {
  const [role, setRole] = useState(initialRole);
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setRole(initialRole);
    setError('');
  }, [initialRole]);

  const switchRole = (nextRole) => {
    if (nextRole === role || loading) return;
    setRole(nextRole);
    setError('');
    setPassword('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (role === 'student') {
        const res = await axios.post(`${API_BASE}/api/student/login`, {
          userId,
          password,
        });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('student', JSON.stringify(res.data.student));
        navigate('/student');
      } else {
        const res = await axios.post(`${API_BASE}/api/faculty/login`, {
          email,
          password,
        });
        localStorage.setItem('token', res.data.token);
        navigate('/success');
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (role === 'student'
            ? 'Invalid credentials. Please try again.'
            : 'Login failed. Please check your credentials.')
      );
    } finally {
      setLoading(false);
    }
  };

  const isStudent = role === 'student';

  return (
    <Row className="auth-container g-0">
      <Col md={6} className="auth-left-panel d-none d-md-flex">
        <div className="auth-brand-content">
          <h1 className="auth-brand-title">AssessX</h1>
          <p className="auth-brand-subtitle">
            {isStudent
              ? 'Access your quizzes and track your progress'
              : 'Manage quizzes, students, and track performance'}
          </p>
        </div>
      </Col>

      <Col md={6} className="auth-right-panel">
        <div className="auth-form-wrapper">
          <div className="auth-form-container">
            {/* Mobile Brand Header */}
            <div className="d-md-none text-center mb-3">
              <span className="auth-mobile-brand">AssessX</span>
            </div>

            {/* Sliding Role Toggle */}
            <div className="auth-role-toggle mb-4" role="tablist" aria-label="Select login role">
              <div
                className={`auth-role-slider ${isStudent ? 'is-student' : 'is-faculty'}`}
                aria-hidden="true"
              />
              <button
                type="button"
                role="tab"
                aria-selected={isStudent}
                className={`auth-role-tab ${isStudent ? 'active' : ''}`}
                onClick={() => switchRole('student')}
                disabled={loading}
              >
                Student
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isStudent}
                className={`auth-role-tab ${!isStudent ? 'active' : ''}`}
                onClick={() => switchRole('faculty')}
                disabled={loading}
              >
                Faculty
              </button>
            </div>

            <h2 className="auth-form-title mb-2">
              {isStudent ? 'Student Login' : 'Faculty Login'}
            </h2>
            <p className="auth-form-subtitle mb-4">
              Enter your credentials to access your dashboard
            </p>

            {error && (
              <Alert variant="danger" className="auth-alert">
                {error}
              </Alert>
            )}

            <Form onSubmit={handleLogin}>
              {isStudent ? (
                <Form.Group className="mb-3">
                  <Form.Label className="auth-label">User ID</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter your user ID"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="auth-input"
                    required
                    disabled={loading}
                  />
                </Form.Group>
              ) : (
                <Form.Group className="mb-3">
                  <Form.Label className="auth-label">Work Email</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input"
                    required
                    disabled={loading}
                  />
                </Form.Group>
              )}

              <Form.Group className="mb-3">
                <Form.Label className="auth-label">Password</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input"
                  required
                  disabled={loading}
                />
              </Form.Group>

              {isStudent ? (
                <Form.Check
                  type="checkbox"
                  id="student-terms-check"
                  label={
                    <span className="auth-checkbox-label">
                      Accept <a href="#" className="auth-link">Terms of Service</a> and{' '}
                      <a href="#" className="auth-link">Privacy Policy</a>
                    </span>
                  }
                  className="mb-4"
                  required
                />
              ) : (
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <Link to="/authenticate" className="auth-link">
                    Don&apos;t have an account? Sign Up
                  </Link>
                </div>
              )}

              <Button
                type="submit"
                className="auth-primary-btn w-100"
                variant="primary"
                disabled={loading}
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </Form>
          </div>
        </div>
      </Col>
    </Row>
  );
};

export default UnifiedLogin;
