import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser, resendVerificationOtp, verifyEmailOtp } from '../api/auth.api';
import { extractApiError } from '../api/axiosInstance';
import { DEPARTMENTS } from '../utils/constants';
import { isValidCvsuEmail } from '../utils/validators';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [step, setStep] = useState('register'); // 'register' | 'verify'
  const [form, setForm] = useState({
    fullName: '',
    universityId: '',
    email: '',
    password: '',
    department: DEPARTMENTS[0],
    acceptedTerms: false,
  });
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setStatusMessage('');

    if (!isValidCvsuEmail(form.email)) {
      setError('Only @cvsu.edu.ph email addresses are eligible to register.');
      return;
    }

    if (!form.acceptedTerms) {
      setError('You must accept the RA 10173 Data Privacy Policy & Terms of Service.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerUser({
        ...form,
        email: form.email.trim().toLowerCase(),
      });
      setStatusMessage(
        res?.message || 'Registration successful! Enter the 6-digit OTP sent to your CvSU email.'
      );
      setStep('verify');
    } catch (err) {
      setError(extractApiError(err, 'Unable to register account.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await verifyEmailOtp({
        email: form.email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      navigate('/login');
    } catch (err) {
      setError(extractApiError(err, 'Invalid or expired verification OTP.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendOtp() {
    setError('');
    setStatusMessage('');
    setSubmitting(true);
    try {
      const res = await resendVerificationOtp({
        email: form.email.trim().toLowerCase(),
      });
      setStatusMessage(res?.message || 'A fresh OTP has been sent to your CvSU email.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to resend OTP.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="container auth-container">
      <div className="card auth-card">
        <h1>{step === 'register' ? 'Create CvSU Account' : 'Verify Your CvSU Email'}</h1>

        {error && <div className="alert alert-error">{error}</div>}
        {statusMessage && <div className="alert alert-success">{statusMessage}</div>}

        {step === 'register' ? (
          <form className="form-stack" onSubmit={handleRegister}>
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Juan Dela Cruz"
                required
              />
            </label>

            <label className="field">
              <span>University / Student ID</span>
              <input
                type="text"
                value={form.universityId}
                onChange={(e) => updateField('universityId', e.target.value)}
                placeholder="202400001"
                required
              />
            </label>

            <label className="field">
              <span>CvSU Email</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="juan.delacruz@cvsu.edu.ph"
                required
              />
            </label>

            <label className="field">
              <span>Department</span>
              <select
                value={form.department}
                onChange={(e) => updateField('department', e.target.value)}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Password (min 8 characters)</span>
              <input
                type="password"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
                minLength={8}
                required
              />
            </label>

            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={form.acceptedTerms}
                onChange={(e) => updateField('acceptedTerms', e.target.checked)}
              />
              <span>
                I accept the <Link to="/terms">RA 10173 Data Privacy Notice &amp; Terms of Service</Link>.
              </span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating Account...' : 'Register & Send OTP'}
            </button>
          </form>
        ) : (
          <form className="form-stack" onSubmit={handleVerifyOtp}>
            <p className="muted">
              Enter the 6-digit verification OTP dispatched to <strong>{form.email}</strong>.
            </p>
            <label className="field">
              <span>6-Digit OTP</span>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                minLength={6}
                placeholder="123456"
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Verifying...' : 'Verify Email'}
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting}
              onClick={handleResendOtp}
            >
              Resend OTP
            </button>
          </form>
        )}

        <p className="auth-footer">
          Already verified? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </section>
  );
}
