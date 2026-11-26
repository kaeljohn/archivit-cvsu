import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, MailCheck, UserPlus } from 'lucide-react';
import { registerUser, resendVerificationOtp, verifyEmailOtp } from '../api/auth.api';
import { extractApiError } from '../api/axiosInstance';
import { FeedbackModal } from '../components/FeedbackModal';
import { PrivacyPolicyModal } from '../components/PrivacyPolicyModal';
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
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [feedback, setFeedback] = useState({
    open: false,
    tone: 'success',
    title: '',
    message: '',
    redirectToLogin: false,
  });
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((sec) => sec - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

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
      const offlineOtp = res?.data?.offlineOtp;
      const baseMsg =
        res?.message || 'Registration successful! Enter the 6-digit OTP sent to your CvSU email.';
      const msg = offlineOtp ? `${baseMsg} Offline OTP: ${offlineOtp}` : baseMsg;
      setStatusMessage(msg);
      setStep('verify');
      setResendCooldown(60);
      setFeedback({
        open: true,
        tone: 'success',
        title: offlineOtp ? 'Offline Verification Code Ready' : 'Verification Code Sent',
        message: msg,
        redirectToLogin: false,
      });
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
      setFeedback({
        open: true,
        tone: 'success',
        title: 'Email Verified',
        message: 'Your @cvsu.edu.ph account is now verified. You may sign in to ArchivIT.',
        redirectToLogin: true,
      });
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
      const offlineOtp = res?.data?.offlineOtp;
      const baseMsg = res?.message || 'A fresh OTP has been sent to your CvSU email.';
      const msg = offlineOtp ? `${baseMsg} Offline OTP: ${offlineOtp}` : baseMsg;
      setStatusMessage(msg);
      setResendCooldown(60);
      setFeedback({
        open: true,
        tone: 'success',
        title: offlineOtp ? 'Offline OTP Ready' : 'OTP Re-Dispatched',
        message: msg,
        redirectToLogin: false,
      });
    } catch (err) {
      setError(extractApiError(err, 'Unable to resend OTP.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-card-body">
      <div className="auth-header">
          <h1>{step === 'register' ? 'Create CvSU Account' : 'Verify Your CvSU Email'}</h1>
          <p className="muted">
            {step === 'register'
              ? 'Register optionally with your CvSU student/faculty ID and @cvsu.edu.ph email.'
              : `Enter the 6-digit verification OTP sent to ${form.email}.`}
          </p>
        </div>

        <div className="step-indicator" aria-label="Registration steps">
          <div className={`step-pill${step === 'register' ? ' is-active' : ''}`}>
            1. Account Details
          </div>
          <div className={`step-pill${step === 'verify' ? ' is-active' : ''}`}>
            2. Email OTP Verification
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {statusMessage && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {step === 'register' ? (
          <form className="form-stack" onSubmit={handleRegister}>
            <label className="field">
              <span>Full Name</span>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                placeholder="Juan Dela Cruz"
                autoComplete="name"
                required
              />
            </label>

            <div className="form-row">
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
            </div>

            <label className="field">
              <span className="field-label-row">
                <span>CvSU Email</span>
                <span className="field-hint">@cvsu.edu.ph required</span>
              </span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="juan.delacruz@cvsu.edu.ph"
                autoComplete="email"
                required
              />
            </label>

            <label className="field">
              <span>Password (min 8 characters)</span>
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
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

            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={form.acceptedTerms}
                onChange={(e) => updateField('acceptedTerms', e.target.checked)}
              />
              <span>
                I accept the{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setPolicyOpen(true)}
                >
                  RA 10173 Data Privacy Notice &amp; Terms of Service
                </button>
                .
              </span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <UserPlus size={16} aria-hidden="true" />
              <span>{submitting ? 'Creating Account...' : 'Register & Send OTP'}</span>
            </button>
          </form>
        ) : (
          <form className="form-stack" onSubmit={handleVerifyOtp}>
            <label className="field">
              <span>6-Digit OTP</span>
              <input
                type="text"
                className="mono-metric"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
                minLength={6}
                placeholder="123456"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <MailCheck size={16} aria-hidden="true" />
              <span>{submitting ? 'Verifying...' : 'Verify Email'}</span>
            </button>
            <button
              type="button"
              className="btn btn-outline"
              disabled={submitting || resendCooldown > 0}
              onClick={handleResendOtp}
            >
              {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
            </button>
          </form>
        )}

        <p className="auth-footer">
          Already verified? <Link to="/login">Sign in</Link>
        </p>

        <PrivacyPolicyModal
          isOpen={policyOpen}
          onClose={() => setPolicyOpen(false)}
          onAccept={() => updateField('acceptedTerms', true)}
        />

        <FeedbackModal
          isOpen={feedback.open}
          onClose={() => {
            const shouldRedirect = feedback.redirectToLogin;
            setFeedback((prev) => ({ ...prev, open: false }));
            if (shouldRedirect) {
              navigate('/login');
            }
          }}
          tone={feedback.tone}
          title={feedback.title}
          message={feedback.message}
          confirmLabel={feedback.redirectToLogin ? 'Proceed to Sign In' : 'OK'}
        />
      </div>
  );
}
