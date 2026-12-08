import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, ChevronDown, ChevronUp, Download, UserCheck, X } from 'lucide-react';
import {
  batchVerifyCapstones,
  fetchAccessAuditLogs,
  fetchFallbackRequests,
  fetchPendingCapstones,
  fetchUsers,
  updateUserRole,
  verifyCapstoneSubmission,
  verifyUserAccount,
} from '../api/coordinator.api';
import { fetchCapstones } from '../api/capstone.api';
import { resolveAccessRequest } from '../api/accessRequest.api';
import { extractApiError } from '../api/axiosInstance';
import { FeedbackModal } from '../components/FeedbackModal';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { ROLES } from '../utils/constants';

const ASSIGNABLE_ROLES = [ROLES.STUDENT, ROLES.FACULTY, ROLES.COORDINATOR];
const REMARK_PRESETS = [
  'Approved and verified for CEIT archive.',
  'Missing signed approval sheet in PDF.',
  'Abstract requires methodology & scope.',
  'High overlap — revise proposal focus.',
];

export default function CoordinatorPortalPage() {
  const { user, refreshActionCounts } = useAuth();
  const { showToast } = useToast();
  const isCoordinator = user?.role === ROLES.COORDINATOR;

  const [pendingCapstones, setPendingCapstones] = useState([]);
  const [fallbackRequests, setFallbackRequests] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [expandedIds, setExpandedIds] = useState({});
  const [remarksById, setRemarksById] = useState({});
  const [selectedPendingIds, setSelectedPendingIds] = useState([]);
  const [exportingCsv, setExportingCsv] = useState(false);

  const [users, setUsers] = useState([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userVerifiedFilter, setUserVerifiedFilter] = useState('');

  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ open: false, tone: 'success', title: '', message: '' });

  const debouncedYear = useDebounce(academicYearFilter, 350);
  const debouncedUserSearch = useDebounce(userSearch, 350);

  const fetchPortalPayloads = useCallback(
    () =>
      Promise.all([
        fetchPendingCapstones(),
        fetchFallbackRequests(debouncedYear.trim() ? { academicYear: debouncedYear.trim() } : {}),
        fetchAccessAuditLogs({ limit: 20 }),
        isCoordinator
          ? fetchUsers({
              search: debouncedUserSearch.trim() || undefined,
              role: userRoleFilter || undefined,
              isVerified: userVerifiedFilter || undefined,
              limit: 20,
            })
          : Promise.resolve(null),
      ]),
    [debouncedYear, isCoordinator, debouncedUserSearch, userRoleFilter, userVerifiedFilter]
  );

  const applyPortalPayloads = useCallback(([pendingRes, fallbackRes, auditRes, usersRes]) => {
    setError('');
    setPendingCapstones(pendingRes?.data?.items || []);
    setFallbackRequests(fallbackRes?.data?.requests || []);
    setAuditLogs(auditRes?.data?.logs || []);
    if (usersRes) {
      setUsers(usersRes?.data?.items || []);
      setUsersTotal(usersRes?.data?.pagination?.total ?? 0);
    }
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
      const remarks = remarksById[id] || '';
      await verifyCapstoneSubmission(id, decision, remarks);
      setSelectedPendingIds((prev) => prev.filter((item) => item !== id));
      await Promise.all([loadPortal(), refreshActionCounts()]);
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

  async function handleBatchVerify(decision) {
    if (selectedPendingIds.length === 0) return;
    setBusyId('batch');
    try {
      await batchVerifyCapstones(selectedPendingIds, decision);
      const count = selectedPendingIds.length;
      setSelectedPendingIds([]);
      await Promise.all([loadPortal(), refreshActionCounts()]);
      setFeedback({
        open: true,
        tone: 'success',
        title: `Batch ${decision}`,
        message: `${count} selected submission(s) have been marked as ${decision}.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to batch update submissions.');
      setError(msg);
      setFeedback({ open: true, tone: 'error', title: 'Batch Action Failed', message: msg });
    } finally {
      setBusyId(null);
    }
  }

  async function handleFallbackDecision(requestId, decision) {
    setBusyId(requestId);
    try {
      await resolveAccessRequest(requestId, decision);
      await Promise.all([loadPortal(), refreshActionCounts()]);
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

  async function handleRoleChange(targetUser, nextRole) {
    if (!targetUser || targetUser.role === nextRole) return;
    setBusyId(targetUser._id);
    try {
      await updateUserRole(targetUser._id, nextRole);
      await loadPortal();
      setFeedback({
        open: true,
        tone: 'success',
        title: 'User Role Updated',
        message: `${targetUser.fullName} is now assigned the ${nextRole} role.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to update user role.');
      setError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Role Update Failed',
        message: msg,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleManualVerifyUser(account) {
    setBusyId(account._id);
    try {
      await verifyUserAccount(account._id);
      await loadPortal();
      setFeedback({
        open: true,
        tone: 'success',
        title: 'Account Verified',
        message: `${account.fullName} (${account.email}) is now marked as verified.`,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to verify user account.');
      setError(msg);
      setFeedback({ open: true, tone: 'error', title: 'Verification Failed', message: msg });
    } finally {
      setBusyId(null);
    }
  }

  async function handleExportArchiveCsv() {
    setExportingCsv(true);
    try {
      const res = await fetchCapstones({ verificationStatus: 'Verified', limit: 50 });
      const items = res?.data?.items || [];
      const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
      const header = ['Title', 'Authors', 'Adviser', 'Department', 'Academic Year', 'Status', 'Visibility', 'Tags'];
      const rows = items.map((c) => [
        csvCell(c.title),
        csvCell((c.authors || []).join('; ')),
        csvCell(c.adviser),
        csvCell(c.department),
        csvCell(c.academicYear),
        csvCell(c.projectStatus),
        csvCell(c.visibilityMode),
        csvCell((c.tags || []).join('; ')),
      ]);
      const csvContent = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `archivit-ceit-verified-capstones.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${items.length} verified study record(s) to CSV.`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to export archive CSV.'));
    } finally {
      setExportingCsv(false);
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
            Verify pending capstone deposits, review access audit logs, and manage CvSU account roles.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={exportingCsv}
          onClick={handleExportArchiveCsv}
        >
          <Download size={15} aria-hidden="true" />
          <span>{exportingCsv ? 'Exporting...' : 'Export Verified CSV'}</span>
        </button>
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
          {pendingCapstones.length > 0 && (
            <div className="row-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() =>
                  setSelectedPendingIds((prev) =>
                    prev.length === pendingCapstones.length
                      ? []
                      : pendingCapstones.map((c) => c._id)
                  )
                }
              >
                {selectedPendingIds.length === pendingCapstones.length ? 'Clear Selection' : 'Select All'}
              </button>
              {selectedPendingIds.length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busyId === 'batch'}
                  onClick={() => handleBatchVerify('Verified')}
                >
                  <Check size={14} aria-hidden="true" />
                  <span>Verify Selected ({selectedPendingIds.length})</span>
                </button>
              )}
            </div>
          )}
        </div>

        {pendingCapstones.length === 0 ? (
          <p className="muted">All submissions have been reviewed.</p>
        ) : (
          pendingCapstones.map((cap) => {
            const isExpanded = Boolean(expandedIds[cap._id]);
            const isSelected = selectedPendingIds.includes(cap._id);
            return (
              <div key={cap._id} className="list-row">
                <div className="list-row-main">
                  <div className="pending-title-check">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      aria-label={`Select ${cap.title}`}
                      onChange={(e) =>
                        setSelectedPendingIds((prev) =>
                          e.target.checked
                            ? [...prev, cap._id]
                            : prev.filter((item) => item !== cap._id)
                        )
                      }
                    />
                    <Link to={`/capstones/${cap._id}`} className="list-row-title">
                      {cap.title}
                    </Link>
                  </div>
                  <p className="muted list-row-meta">
                    Submitted by <strong>{cap.submittedBy?.fullName}</strong> (
                    <span className="mono-metric">{cap.department}</span> ·{' '}
                    <span className="mono-metric">AY {cap.academicYear}</span>)
                  </p>
                  <div className="card-badges">
                    <StatusBadge value={cap.verificationStatus} />
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        setExpandedIds((prev) => ({ ...prev, [cap._id]: !prev[cap._id] }))
                      }
                    >
                      {isExpanded ? (
                        <ChevronUp size={13} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={13} aria-hidden="true" />
                      )}
                      <span>{isExpanded ? 'Hide Details' : 'Inspect Abstract'}</span>
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="pending-inspect-box mt-2">
                      <p className="text-sm">
                        <strong>Authors:</strong> {(cap.authors || []).join(', ')} ·{' '}
                        <strong>Adviser:</strong> {cap.adviser} ·{' '}
                        <strong>Tier:</strong> {cap.visibilityMode}
                      </p>
                      <p className="text-sm mt-1">{cap.abstract}</p>
                    </div>
                  )}

                  <div className="remark-presets mt-2">
                    {REMARK_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="preset-chip-btn"
                        onClick={() =>
                          setRemarksById((prev) => ({ ...prev, [cap._id]: preset }))
                        }
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  <div className="mt-1">
                    <label className="remarks-inline-field">
                      <span className="sr-only">Review remarks for {cap.title}</span>
                      <input
                        type="text"
                        value={remarksById[cap._id] || ''}
                        onChange={(e) =>
                          setRemarksById((prev) => ({ ...prev, [cap._id]: e.target.value }))
                        }
                        placeholder="Optional review or revision remarks..."
                        maxLength={600}
                      />
                    </label>
                  </div>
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
            );
          })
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

      {isCoordinator && (
        <div className="card page-stack">
          <div className="queue-header">
            <h2>
              User Role Management (<span className="mono-metric">{usersTotal}</span>)
            </h2>
            <div className="queue-filter-group">
              <label className="compact-filter-field">
                <span className="sr-only">Search users by name, email, or university ID</span>
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name, email, or ID"
                />
              </label>
              <label className="role-select-field">
                <span className="sr-only">Filter users by role</span>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                >
                  <option value="">All Roles</option>
                  {ASSIGNABLE_ROLES.map((roleOpt) => (
                    <option key={roleOpt} value={roleOpt}>
                      {roleOpt}
                    </option>
                  ))}
                </select>
              </label>
              <label className="role-select-field">
                <span className="sr-only">Filter users by email verification status</span>
                <select
                  value={userVerifiedFilter}
                  onChange={(e) => setUserVerifiedFilter(e.target.value)}
                >
                  <option value="">All Verification</option>
                  <option value="true">Verified Only</option>
                  <option value="false">Unverified Only</option>
                </select>
              </label>
            </div>
          </div>

          {users.length === 0 ? (
            <p className="muted">No matching CvSU user accounts found.</p>
          ) : (
            users.map((account) => {
              const isSelf = String(account._id) === String(user?._id);
              return (
                <div key={account._id} className="list-row">
                  <div className="list-row-main">
                    <div>
                      <strong>{account.fullName}</strong>{' '}
                      <span className="muted">({account.email})</span>
                    </div>
                    <p className="muted list-row-meta">
                      <span className="mono-metric">{account.universityId}</span> ·{' '}
                      <span className="mono-metric">{account.department}</span> ·{' '}
                      <span>{account.isVerified ? 'Verified Email' : 'Unverified Email'}</span>
                      {isSelf ? ' · Current Account' : ''}
                    </p>
                  </div>
                  <div className="row-actions">
                    {!account.isVerified && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={busyId === account._id}
                        onClick={() => handleManualVerifyUser(account)}
                      >
                        <UserCheck size={14} aria-hidden="true" />
                        <span>Verify Email</span>
                      </button>
                    )}
                    <label className="role-select-field">
                      <span className="sr-only">Assign role for {account.fullName}</span>
                      <select
                        value={account.role}
                        disabled={busyId === account._id || isSelf}
                        onChange={(e) => handleRoleChange(account, e.target.value)}
                      >
                        {ASSIGNABLE_ROLES.map((roleOpt) => (
                          <option key={roleOpt} value={roleOpt}>
                            {roleOpt}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="card page-stack">
        <div className="queue-header">
          <h2>
            RA 10173 Manuscript Access Audit Log (
            <span className="mono-metric">{auditLogs.length}</span>)
          </h2>
        </div>

        {auditLogs.length === 0 ? (
          <p className="muted">No manuscript stream or preview events logged yet.</p>
        ) : (
          auditLogs.map((entry, idx) => (
            <div key={`${entry.capstoneId}-${entry.accessedAt}-${idx}`} className="list-row">
              <div className="list-row-main">
                <div>
                  <strong>{entry.fullName}</strong>{' '}
                  <span className="muted">({entry.role} · {entry.email})</span>
                </div>
                <p className="muted list-row-meta">
                  {entry.action === 'FRONT_MATTER_PREVIEW' ? 'Front-matter previewed' : 'Full PDF streamed'} ·{' '}
                  <Link to={`/capstones/${entry.capstoneId}`} className="serif-title">
                    {entry.capstoneTitle}
                  </Link>
                </p>
              </div>
              <span className="mono-metric text-sm muted">
                {new Date(entry.accessedAt).toLocaleString()}
              </span>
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
