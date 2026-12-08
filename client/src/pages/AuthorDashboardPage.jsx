import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, BookmarkMinus, Check, Copy, Pencil, Plus, Trash2, X } from 'lucide-react';
import { deleteCapstone, fetchCapstones, fetchSavedCapstones } from '../api/capstone.api';
import {
  fetchIncomingRequests,
  fetchSentRequests,
  resolveAccessRequest,
} from '../api/accessRequest.api';
import { extractApiError } from '../api/axiosInstance';
import { FeedbackModal } from '../components/FeedbackModal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { buildBibliography } from '../utils/citationUtils';

const STATUS_TABS = ['All', 'Pending', 'Verified', 'Rejected'];

export default function AuthorDashboardPage() {
  const { refreshActionCounts, toggleBookmark } = useAuth();
  const { showToast } = useToast();
  const [myCapstones, setMyCapstones] = useState([]);
  const [savedCapstones, setSavedCapstones] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [copiedBibFormat, setCopiedBibFormat] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ open: false, tone: 'success', title: '', message: '' });

  const fetchDashboardPayloads = useCallback(
    () =>
      Promise.all([
        fetchCapstones({ mine: true, limit: 25 }),
        fetchIncomingRequests(),
        fetchSentRequests(),
        fetchSavedCapstones(),
      ]),
    []
  );

  const applyDashboardPayloads = useCallback(([capRes, incRes, sentRes, savedRes]) => {
    setError('');
    setMyCapstones(capRes?.data?.items || []);
    setIncomingRequests(incRes?.data?.requests || []);
    setSentRequests(sentRes?.data?.requests || []);
    setSavedCapstones(savedRes?.data?.items || []);
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      const results = await fetchDashboardPayloads();
      applyDashboardPayloads(results);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load author dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [fetchDashboardPayloads, applyDashboardPayloads]);

  useEffect(() => {
    let active = true;
    fetchDashboardPayloads()
      .then((results) => {
        if (active) applyDashboardPayloads(results);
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
  }, [fetchDashboardPayloads, applyDashboardPayloads]);

  async function handleDecision(requestId, decision) {
    setBusyId(requestId);
    try {
      await resolveAccessRequest(requestId, decision);
      await Promise.all([loadDashboard(), refreshActionCounts()]);
      setFeedback({
        open: true,
        tone: 'success',
        title: `Access Request ${decision}`,
        message: `The manuscript access request has been marked as ${decision}.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update access request.');
      setError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Update Failed',
        message: msg,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget._id);
    try {
      await deleteCapstone(deleteTarget._id);
      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      await Promise.all([loadDashboard(), refreshActionCounts()]);
      setFeedback({
        open: true,
        tone: 'success',
        title: 'Capstone Deleted',
        message: `"${deletedTitle}" and its associated access requests were removed.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to delete capstone.');
      setDeleteTarget(null);
      setError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Delete Failed',
        message: msg,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyReadingList(format) {
    if (savedCapstones.length === 0) return;
    try {
      const text = buildBibliography(savedCapstones, format);
      await navigator.clipboard.writeText(text);
      setCopiedBibFormat(format);
      showToast(`Exported ${savedCapstones.length} reference(s) as ${format.toUpperCase()}.`);
      window.setTimeout(() => setCopiedBibFormat(''), 1800);
    } catch {
      setCopiedBibFormat('');
    }
  }

  async function handleRemoveSaved(capstoneId) {
    setBusyId(capstoneId);
    try {
      await toggleBookmark(capstoneId);
      setSavedCapstones((prev) => prev.filter((item) => String(item._id) !== String(capstoneId)));
      showToast('Removed from RRL reading list.');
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

  const filteredCapstones =
    statusFilter === 'All'
      ? myCapstones
      : myCapstones.filter((cap) => cap.verificationStatus === statusFilter);

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>My Projects &amp; Access Requests</h1>
          <p className="muted">
            Manage your deposited capstones and approve or decline incoming manuscript requests.
          </p>
        </div>
        <Link to="/submit" className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          <span>Submit Capstone</span>
        </Link>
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
            My Submitted Capstones (
            <span className="mono-metric">{filteredCapstones.length}</span>)
          </h2>
          <div className="filter-tabs" role="tablist" aria-label="Filter submissions by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                className={`filter-tab${statusFilter === tab ? ' is-active' : ''}`}
                onClick={() => setStatusFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {filteredCapstones.length === 0 ? (
          <p className="muted">
            {myCapstones.length === 0
              ? 'You have not submitted any capstones yet.'
              : `No submissions with status "${statusFilter}".`}
          </p>
        ) : (
          filteredCapstones.map((cap) => (
            <div key={cap._id} className="list-row">
              <div className="list-row-main">
                <Link to={`/capstones/${cap._id}`} className="list-row-title">
                  {cap.title}
                </Link>
                <div className="card-badges mt-2">
                  <StatusBadge value={cap.verificationStatus} />
                  <span className="muted text-sm">
                    {cap.projectStatus} · {cap.visibilityMode.replace(/_/g, ' ')}
                  </span>
                </div>
                {cap.verificationRemarks && (
                  <p className="muted mt-2 text-sm">
                    <strong>Review remarks:</strong> {cap.verificationRemarks}
                  </p>
                )}
              </div>
              <div className="row-actions">
                <Link to={`/edit/${cap._id}`} className="btn btn-outline btn-sm">
                  <Pencil size={13} aria-hidden="true" />
                  <span>Edit</span>
                </Link>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => setDeleteTarget(cap)}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <div className="queue-header">
          <h2>
            Incoming Manuscript Requests (
            <span className="mono-metric">{incomingRequests.length}</span>)
          </h2>
        </div>

        {incomingRequests.length === 0 ? (
          <p className="muted">No incoming access requests yet.</p>
        ) : (
          incomingRequests.map((req) => (
            <div key={req._id} className="list-row">
              <div className="list-row-main">
                <div>
                  <strong>{req.requester?.fullName}</strong>{' '}
                  <span className="muted">({req.requester?.email})</span> requested{' '}
                  <strong className="serif-title">{req.capstoneId?.title}</strong>
                </div>
                <p className="muted list-row-meta">Purpose: {req.purpose}</p>
                <StatusBadge value={req.status} />
              </div>
              {req.status === 'Pending' && (
                <div className="row-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busyId === req._id}
                    onClick={() => handleDecision(req._id, 'Approved')}
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    disabled={busyId === req._id}
                    onClick={() => handleDecision(req._id, 'Rejected')}
                  >
                    <X size={14} aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <div className="queue-header">
          <h2>
            Saved RRL Reading List (<span className="mono-metric">{savedCapstones.length}</span>)
          </h2>
          {savedCapstones.length > 0 && (
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleCopyReadingList('apa')}
              >
                {copiedBibFormat === 'apa' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedBibFormat === 'apa' ? 'Copied APA' : 'Export APA List'}</span>
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleCopyReadingList('bibtex')}
              >
                {copiedBibFormat === 'bibtex' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedBibFormat === 'bibtex' ? 'Copied BibTeX' : 'Export BibTeX'}</span>
              </button>
            </div>
          )}
        </div>

        {savedCapstones.length === 0 ? (
          <p className="muted">
            Bookmark studies in the Archive Explorer or Capstone Dossier to build your RRL reading list.
          </p>
        ) : (
          savedCapstones.map((cap) => (
            <div key={cap._id} className="list-row">
              <div className="list-row-main">
                <Link to={`/capstones/${cap._id}`} className="list-row-title">
                  {cap.title}
                </Link>
                <p className="muted list-row-meta">
                  {(cap.authors || []).join(', ')} ·{' '}
                  <span className="mono-metric">{cap.department}</span> ·{' '}
                  <span className="mono-metric">AY {cap.academicYear}</span>
                </p>
              </div>
              <div className="row-actions">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busyId === cap._id}
                  onClick={() => handleRemoveSaved(cap._id)}
                >
                  <BookmarkMinus size={14} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="card page-stack">
        <div className="queue-header">
          <h2>
            Requests I Sent (<span className="mono-metric">{sentRequests.length}</span>)
          </h2>
        </div>

        {sentRequests.length === 0 ? (
          <p className="muted">You have not requested access to any private manuscripts.</p>
        ) : (
          sentRequests.map((req) => (
            <div key={req._id} className="list-row">
              <div className="list-row-main">
                <Link to={`/capstones/${req.capstoneId?._id}`} className="list-row-title">
                  {req.capstoneId?.title}
                </Link>
                <p className="muted mt-1">{req.purpose}</p>
              </div>
              <StatusBadge value={req.status} />
            </div>
          ))
        )}
      </div>

      <FeedbackModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        tone="confirm"
        confirmVariant="danger"
        title="Delete Capstone Submission?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title || ''}" and its manuscript file? This cannot be undone.`}
        confirmLabel="Delete Permanently"
        busy={Boolean(deleteTarget && busyId === deleteTarget._id)}
        onConfirm={confirmDelete}
      />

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
