import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteCapstone, fetchCapstones } from '../api/capstone.api';
import {
  fetchIncomingRequests,
  fetchSentRequests,
  resolveAccessRequest,
} from '../api/accessRequest.api';
import { extractApiError } from '../api/axiosInstance';
import { StatusBadge } from '../components/StatusBadge';

export default function AuthorDashboardPage() {
  const [myCapstones, setMyCapstones] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [capRes, incRes, sentRes] = await Promise.all([
        fetchCapstones({ mine: true, limit: 25 }),
        fetchIncomingRequests(),
        fetchSentRequests(),
      ]);
      setMyCapstones(capRes?.data?.items || []);
      setIncomingRequests(incRes?.data?.requests || []);
      setSentRequests(sentRes?.data?.requests || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load author dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCapstones({ mine: true, limit: 25 }),
      fetchIncomingRequests(),
      fetchSentRequests(),
    ])
      .then(([capRes, incRes, sentRes]) => {
        if (!active) return;
        setMyCapstones(capRes?.data?.items || []);
        setIncomingRequests(incRes?.data?.requests || []);
        setSentRequests(sentRes?.data?.requests || []);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load author dashboard.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleDecision(requestId, decision) {
    try {
      await resolveAccessRequest(requestId, decision);
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update access request.'));
    }
  }

  async function handleDelete(capstoneId) {
    try {
      await deleteCapstone(capstoneId);
      await loadDashboard();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete capstone.'));
    }
  }

  if (loading) {
    return <div className="container">Loading your projects...</div>;
  }

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>My Projects &amp; Access Requests</h1>
          <p className="muted">Manage your submitted capstones and review manuscript requests.</p>
        </div>
        <Link to="/submit" className="btn btn-primary">
          + Submit Capstone
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card page-stack">
        <h2>My Submitted Capstones ({myCapstones.length})</h2>
        {myCapstones.length === 0 ? (
          <p className="muted">You have not submitted any capstones yet.</p>
        ) : (
          myCapstones.map((cap) => (
            <div key={cap._id} className="list-row">
              <div>
                <Link to={`/capstones/${cap._id}`}>
                  <strong>{cap.title}</strong>
                </Link>
                <div className="card-badges">
                  <StatusBadge value={cap.verificationStatus} />
                  <StatusBadge value={cap.visibilityMode} />
                  <StatusBadge value={cap.projectStatus} />
                </div>
              </div>
              <div className="row-actions">
                <Link to={`/edit/${cap._id}`} className="btn btn-outline btn-sm">
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(cap._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <h2>Incoming Manuscript Requests ({incomingRequests.length})</h2>
        {incomingRequests.length === 0 ? (
          <p className="muted">No incoming access requests yet.</p>
        ) : (
          incomingRequests.map((req) => (
            <div key={req._id} className="list-row">
              <div>
                <strong>{req.requester?.fullName}</strong> ({req.requester?.email}) requested{' '}
                <strong>{req.capstoneId?.title}</strong>
                <p className="muted">Purpose: {req.purpose}</p>
                <StatusBadge value={req.status} />
              </div>
              {req.status === 'Pending' && (
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleDecision(req._id, 'Approved')}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDecision(req._id, 'Rejected')}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <h2>Requests I Sent ({sentRequests.length})</h2>
        {sentRequests.length === 0 ? (
          <p className="muted">You have not requested access to any private manuscripts.</p>
        ) : (
          sentRequests.map((req) => (
            <div key={req._id} className="list-row">
              <div>
                <Link to={`/capstones/${req.capstoneId?._id}`}>
                  <strong>{req.capstoneId?.title}</strong>
                </Link>
                <p className="muted">{req.purpose}</p>
              </div>
              <StatusBadge value={req.status} />
            </div>
          ))
        )}
      </div>
    </section>
  );
}
