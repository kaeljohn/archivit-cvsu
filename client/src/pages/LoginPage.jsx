import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react';
import { extractApiError } from '../api/axiosInstance';
import { useAuth } from '../hooks/useAuth';
import { isValidLoginIdentifier } from '../utils/validators';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const trimmedIdentifier = identifier.trim();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const check = isValidLoginIdentifier(identifier);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      await login({
        identifier: check.mode === 'email' ? trimmedIdentifier.toLowerCase() : trimmedIdentifier,
        password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Login failed. Check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card-body">
      <div className="auth-header">
          <h1>Sign in to ArchivIT</h1>
          <p className="muted">
            Sign in with your verified <code>@cvsu.edu.ph</code> email or University / Student ID.
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>CvSU Email or University ID</span>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="juan.delacruz@cvsu.edu.ph or 202400001"
              autoComplete="username"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? (
                  <EyeOff size={16} aria-hidden="true" />
                ) : (
                  <Eye size={16} aria-hidden="true" />
                )}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <LogIn size={16} aria-hidden="true" />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <p className="auth-footer">
          Need an ArchivIT account? <Link to="/register">Register with @cvsu.edu.ph</Link>
        </p>
    </div>
  );
}
