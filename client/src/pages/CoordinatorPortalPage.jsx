import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, X } from 'lucide-react';
import {
  fetchFallbackRequests,
  fetchPendingCapstones,
  verifyCapstoneSubmission,
} from '../api/coordinator.api';
import { resolveAccessRequest } from '../api/accessRequest.api';
import { extractApiError } from '../api/axiosInstance';
import { FeedbackModal } from '../components/FeedbackModal';
import { StatusBadge } from '../components/StatusBadge';
import { useDebounce } from '../hooks/useDebounce';

export default function CoordinatorPortalPage() {
  const [pendingCapstones, setPendingCapstones] = useState([]);
  const [fallbackRequests, setFallbackRequests] = useState([]);
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ open: false, tone: 'success', title: '', message: '' });

  const debouncedYear = useDebounce(academicYearFilter, 350);

  const fetchPortalPayloads = useCallback(
    () =>
      Promise.all([
        fetchPendingCapstones(),
        fetchFallbackRequests(debouncedYear.trim() ? { academicYear: debouncedYear.trim() } : {}),
      ]),
    [debouncedYear]
  );

  const applyPortalPayloads = useCallback(([pendingRes, fallbackRes]) => {
    setError('');
    setPendingCapstones(pendingRes?.data?.items || []);
    setFallbackRequests(fallbackRes?.data?.requests || []);
  }, []);

  const loadPortal = useCallback(async () => {
    try {
      const results = await fetchPortalPayloads();
      applyPortalPayloads(results);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load coordinator portal.'));
    } finally {
      setLoading(false);
    }
  }, [fetchPortalPayloads, applyPortalPayloads]);

  useEffect(() => {
    let active = true;
    fetchPortalPayloads()
      .then((results) => {
        if (active) applyPortalPayloads(results);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load coordinator portal.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPortalPayloads, applyPortalPayloads]);

  async function handleVerify(id, decision) {
    setBusyId(id);
    try {
      await verifyCapstoneSubmission(id, decision);
      await loadPortal();
      setFeedback({
        open: true,
        tone: 'success',
        title: `Submission ${decision}`,
        message: `The capstone submission has been marked as ${decision}.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update capstone verification status.');
      setError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Verification Failed',
        message: msg,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleFallbackDecision(requestId, decision) {
    setBusyId(requestId);
    try {
      await resolveAccessRequest(requestId, decision);
      await loadPortal();
      setFeedback({
        open: true,
        tone: 'success',
        title: `Fallback Request ${decision}`,
        message: `The fallback manuscript access request has been ${decision.toLowerCase()}.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to resolve fallback request.');
      setError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Action Failed',
        message: msg,
      });
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className="container page-stack">
        <div className="card page-stack">
          <div className="skeleton-block skeleton-line-sm" />
          <div className="skeleton-block skeleton-panel" />
        </div>
      </div>
    );
  }

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>Faculty &amp; Coordinator Portal</h1>
          <p className="muted">
            Verify pending capstone deposits and handle fallback manuscript access approvals.
          </p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="card page-stack">
        <div className="queue-header">
          <h2>
            Pending Submissions (<span className="mono-metric">{pendingCapstones.length}</span>)
          </h2>
        </div>

        {pendingCapstones.length === 0 ? (
          <p className="muted">All submissions have been reviewed.</p>
        ) : (
          pendingCapstones.map((cap) => (
            <div key={cap._id} className="list-row">
              <div className="list-row-main">
                <Link to={`/capstones/${cap._id}`} className="list-row-title">
                  {cap.title}
                </Link>
                <p className="muted list-row-meta">
                  Submitted by <strong>{cap.submittedBy?.fullName}</strong> (
                  <span className="mono-metric">{cap.department}</span> ·{' '}
                  <span className="mono-metric">AY {cap.academicYear}</span>)
                </p>
                <StatusBadge value={cap.verificationStatus} />
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busyId === cap._id}
                  onClick={() => handleVerify(cap._id, 'Verified')}
                >
                  <Check size={14} aria-hidden="true" />
                  <span>Verify</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  disabled={busyId === cap._id}
                  onClick={() => handleVerify(cap._id, 'Rejected')}
                >
                  <X size={14} aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <div className="queue-header">
          <h2>
            Pending Access Requests — Fallback Queue (
            <span className="mono-metric">{fallbackRequests.length}</span>)
          </h2>
          <label className="compact-filter-field">
            <span className="sr-only">Filter fallback requests by Academic Year</span>
            <input
              type="text"
              value={academicYearFilter}
              onChange={(e) => setAcademicYearFilter(e.target.value)}
              placeholder="Filter AY (e.g. 2024-2025)"
            />
          </label>
        </div>

        {fallbackRequests.length === 0 ? (
          <p className="muted">No pending manuscript access requests.</p>
        ) : (
          fallbackRequests.map((req) => (
            <div key={req._id} className="list-row">
              <div className="list-row-main">
                <div>
                  <strong>{req.requester?.fullName}</strong>{' '}
                  <span className="muted">({req.requester?.email})</span>{' '}
                  <span aria-hidden="true">→</span>{' '}
                  <strong className="serif-title">{req.capstoneId?.title}</strong>
                </div>
                <p className="muted mt-1">Purpose: {req.purpose}</p>
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busyId === req._id}
                  onClick={() => handleFallbackDecision(req._id, 'Approved')}
                >
                  <Check size={14} aria-hidden="true" />
                  <span>Approve Fallback</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  disabled={busyId === req._id}
                  onClick={() => handleFallbackDecision(req._id, 'Rejected')}
                >
                  <X size={14} aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <FeedbackModal
        isOpen={feedback.open}
        onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
        tone={feedback.tone}
        title={feedback.title}
        message={feedback.message}
      />
    </section>
  );
}
