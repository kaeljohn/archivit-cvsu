import { useState } from 'react';
import { AlertCircle, Send } from 'lucide-react';
import { createAccessRequest } from '../api/accessRequest.api';
import { extractApiError } from '../api/axiosInstance';

export function AccessRequestForm({ capstoneId, onSubmitted }) {
  const [purpose, setPurpose] = useState('');
  const [acceptedNonPlagiarismAgreement, setAcceptedNonPlagiarismAgreement] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (purpose.trim().length < 15) {
      setError('Please describe your academic purpose in at least 15 characters.');
      return;
    }

    if (!acceptedNonPlagiarismAgreement) {
      setError('You must accept the non-plagiarism agreement before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await createAccessRequest({
        capstoneId,
        purpose: purpose.trim(),
        acceptedNonPlagiarismAgreement,
      });
      setPurpose('');
      setAcceptedNonPlagiarismAgreement(false);
      if (onSubmitted) {
        onSubmitted();
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to submit access request.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="card form-stack" onSubmit={handleSubmit}>
      <div>
        <h4 className="section-subtitle">Request Full Manuscript Access</h4>
        <p className="muted text-sm">
          Your request is logged and routed to the capstone author and CEIT coordinator.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <label className="field">
        <span className="field-label-row">
          <span>Academic Purpose (15–500 characters)</span>
          <span className="field-hint mono-metric">{purpose.trim().length}/500</span>
        </span>
        <textarea
          rows={3}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="Explain why you need access to this manuscript for your CvSU research..."
          required
          minLength={15}
          maxLength={500}
        />
      </label>

      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={acceptedNonPlagiarismAgreement}
          onChange={(e) => setAcceptedNonPlagiarismAgreement(e.target.checked)}
        />
        <span>
          I attest that this manuscript will be used solely for academic reference and will not be
          plagiarized or redistributed.
        </span>
      </label>

      <div>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          <Send size={15} aria-hidden="true" />
          <span>{submitting ? 'Submitting Request...' : 'Send Access Request'}</span>
        </button>
      </div>
    </form>
  );
}
