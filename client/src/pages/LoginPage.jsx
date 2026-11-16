import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { extractApiError } from '../api/axiosInstance';
import { useAuth } from '../hooks/useAuth';
import { isValidCvsuEmail } from '../utils/validators';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isValidCvsuEmail(email)) {
      setError('Please enter a valid @cvsu.edu.ph email address.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ email: email.trim().toLowerCase(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Login failed. Check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth-container">
      <div className="card auth-card">
        <h1>Sign in to ArchivIT</h1>
        <p className="muted">Access the CvSU CEIT Capstone Repository using your @cvsu.edu.ph account.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>CvSU Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="firstname.lastname@cvsu.edu.ph"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="auth-footer">
          Need an account? <Link to="/register">Register here</Link>
        </p>
      </div>
    </section>
  );
}
