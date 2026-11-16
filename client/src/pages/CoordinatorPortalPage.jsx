import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchFallbackRequests,
  fetchPendingCapstones,
  verifyCapstoneSubmission,
} from '../api/coordinator.api';
import { resolveAccessRequest } from '../api/accessRequest.api';
import { extractApiError } from '../api/axiosInstance';
import { StatusBadge } from '../components/StatusBadge';

export default function CoordinatorPortalPage() {
  const [pendingCapstones, setPendingCapstones] = useState([]);
  const [fallbackRequests, setFallbackRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPortal = useCallback(async () => {
    setError('');
    try {
      const [pendingRes, fallbackRes] = await Promise.all([
        fetchPendingCapstones(),
        fetchFallbackRequests(),
      ]);
      setPendingCapstones(pendingRes?.data?.items || []);
      setFallbackRequests(fallbackRes?.data?.requests || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load coordinator portal.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchPendingCapstones(), fetchFallbackRequests()])
      .then(([pendingRes, fallbackRes]) => {
        if (!active) return;
        setPendingCapstones(pendingRes?.data?.items || []);
        setFallbackRequests(fallbackRes?.data?.requests || []);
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
  }, []);

  async function handleVerify(id, decision) {
    try {
      await verifyCapstoneSubmission(id, decision);
      await loadPortal();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update capstone verification status.'));
    }
  }

  async function handleFallbackDecision(requestId, decision) {
    try {
      await resolveAccessRequest(requestId, decision);
      await loadPortal();
    } catch (err) {
      setError(extractApiError(err, 'Failed to resolve fallback request.'));
    }
  }

  if (loading) {
    return <div className="container">Loading coordinator portal...</div>;
  }

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>Faculty &amp; Coordinator Portal</h1>
          <p className="muted">
            Verify pending capstone deposits and handle fallback manuscript access approvals for
            graduated cohorts.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card page-stack">
        <h2>Pending Submissions ({pendingCapstones.length})</h2>
        {pendingCapstones.length === 0 ? (
          <p className="muted">All submissions have been reviewed.</p>
        ) : (
          pendingCapstones.map((cap) => (
            <div key={cap._id} className="list-row">
              <div>
                <Link to={`/capstones/${cap._id}`}>
                  <strong>{cap.title}</strong>
                </Link>
                <p className="muted">
                  Submitted by {cap.submittedBy?.fullName} ({cap.department} • AY {cap.academicYear})
                </p>
                <StatusBadge value={cap.verificationStatus} />
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleVerify(cap._id, 'Verified')}
                >
                  Verify
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleVerify(cap._id, 'Rejected')}
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <h2>Pending Access Requests — Fallback Queue ({fallbackRequests.length})</h2>
        {fallbackRequests.length === 0 ? (
          <p className="muted">No pending manuscript access requests.</p>
        ) : (
          fallbackRequests.map((req) => (
            <div key={req._id} className="list-row">
              <div>
                <strong>{req.requester?.fullName}</strong> ({req.requester?.email}) →{' '}
                <strong>{req.capstoneId?.title}</strong>
                <p className="muted">Purpose: {req.purpose}</p>
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleFallbackDecision(req._id, 'Approved')}
                >
                  Approve Fallback
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleFallbackDecision(req._id, 'Rejected')}
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
