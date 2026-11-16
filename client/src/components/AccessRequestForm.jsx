import { useState } from 'react';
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
      <h4>Request Full Manuscript Access</h4>
      {error && <div className="alert alert-error">{error}</div>}

      <label className="field">
        <span>Academic Purpose (15–500 characters)</span>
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

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Submitting Request...' : 'Send Access Request'}
      </button>
    </form>
  );
}
