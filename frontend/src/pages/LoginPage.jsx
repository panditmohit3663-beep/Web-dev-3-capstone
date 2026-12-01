import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'HOD', email: 'hod@syllabustrack.edu', password: 'password123', role: 'hod' },
  { label: 'Teacher', email: 'teacher@syllabustrack.edu', password: 'password123', role: 'teacher' },
  { label: 'Student', email: 'student@syllabustrack.edu', password: 'password123', role: 'student' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submitCredentials(targetEmail, targetPassword) {
    setError('');
    setSubmitting(true);
    try {
      await login(targetEmail, targetPassword);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    submitCredentials(email, password);
  }

  function handleDemoLogin(account) {
    setEmail(account.email);
    setPassword(account.password);
    submitCredentials(account.email, account.password);
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark">ST</span>
          <div>
            <h1>SyllabusTrack</h1>
            <p className="muted-text">Syllabus Coverage &amp; Exam Revision Tracker</p>
          </div>
        </div>

        <h2>Sign in to your account</h2>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="form-field">
            <span>Email Address</span>
            <input
              type="email"
              required
              placeholder="you@syllabustrack.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <div className="demo-box">
          <p className="demo-box-title">Quick Demo Login (Seeded Accounts)</p>
          <div className="demo-buttons">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                className={`btn btn-secondary btn-sm`}
                disabled={submitting}
                onClick={() => handleDemoLogin(acc)}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="auth-footer">
          Don&apos;t have an account? <Link to="/register">Register here</Link>
        </p>
      </div>
    </div>
  );
}
