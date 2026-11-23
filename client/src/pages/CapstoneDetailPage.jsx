import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  ExternalLink,
  FileText,
  Link2,
  Lock,
  Pencil,
  Printer,
  Quote,
  ShieldCheck,
} from 'lucide-react';
import { fetchCapstoneById, getManuscriptStreamUrl } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { AccessRequestForm } from '../components/AccessRequestForm';
import { CitationModal } from '../components/CitationModal';
import { FeedbackModal } from '../components/FeedbackModal';
import { PdfPagePreview } from '../components/PdfPagePreview';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';

export default function CapstoneDetailPage() {
  const { id } = useParams();
  const { user, toggleBookmark } = useAuth();
  const { showToast } = useToast();

  const [capstone, setCapstone] = useState(null);
  const [access, setAccess] = useState({
    canViewManuscript: false,
    hasManuscript: false,
    hasPendingRequest: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [citationOpen, setCitationOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);

  const applyDetailPayload = useCallback((res) => {
    setError('');
    setCapstone(res?.data?.capstone || null);
    setAccess(
      res?.data?.access || {
        canViewManuscript: false,
        hasManuscript: false,
        hasPendingRequest: false,
      }
    );
  }, []);

  const loadDetail = useCallback(async () => {
    try {
      const res = await fetchCapstoneById(id);
      applyDetailPayload(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load capstone details.'));
    } finally {
      setLoading(false);
    }
  }, [id, applyDetailPayload]);

  useEffect(() => {
    let active = true;
    fetchCapstoneById(id)
      .then((res) => {
        if (active) applyDetailPayload(res);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load capstone details.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, applyDetailPayload]);

  if (loading) {
    return (
      <div className="container page-stack">
        <div className="card page-stack">
          <div className="skeleton-block skeleton-line-sm" />
          <div className="skeleton-block skeleton-title" />
          <div className="skeleton-block skeleton-panel-lg" />
        </div>
      </div>
    );
  }

  if (error || !capstone) {
    return (
      <div className="container page-stack">
        <Link to="/" className="breadcrumb-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Archive Explorer</span>
        </Link>
        <div className="alert alert-error" role="alert">
          <span>{error || 'Capstone not found.'}</span>
        </div>
      </div>
    );
  }

  const isOwner =
    user && String(capstone.submittedBy?._id || capstone.submittedBy) === String(user._id);
  const isSaved = Boolean(
    Array.isArray(user?.savedCapstones) &&
      user.savedCapstones.some((savedId) => String(savedId) === String(capstone._id))
  );

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      showToast('Study link copied to clipboard.');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  }

  async function handleToggleSave() {
    if (savingBookmark) return;
    setSavingBookmark(true);
    try {
      const nextSaved = await toggleBookmark(capstone._id);
      showToast(nextSaved ? 'Saved to RRL reading list.' : 'Removed from reading list.');
    } finally {
      setSavingBookmark(false);
    }
  }

  const governanceTier =
    capstone.visibilityMode === 'PUBLIC_ARCHIVE'
      ? {
          className: 'tier-public',
          icon: <ShieldCheck size={18} aria-hidden="true" />,
          title: 'Public Archive Tier',
          copy: 'Full-text manuscript streaming is open to verified CvSU @cvsu.edu.ph accounts.',
        }
      : capstone.visibilityMode === 'REQUEST_ACCESS'
        ? {
            className: 'tier-request',
            icon: <Lock size={18} aria-hidden="true" />,
            title: 'Request Access Tier',
            copy: 'Front pages through the Abstract are previewable below. Full-text chapters require author or coordinator approval with a signed non-plagiarism attestation.',
          }
        : {
            className: 'tier-abstract',
            icon: <Lock size={18} aria-hidden="true" />,
            title: 'Abstract Only Tier',
            copy: 'Front pages through the Abstract are previewable below; full manuscript chapters are restricted to the authors and CvSU Faculty/Coordinators.',
          };

  return (
    <section className="container page-stack">
      <div>
        <Link to="/" className="breadcrumb-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Archive Explorer</span>
        </Link>
      </div>

      <article className="card dossier-sheet page-stack">
        <div className="dossier-institutional-row">
          <div className="dossier-seal-meta">
            <img
              src="/cvsu-seal.png"
              alt="Cavite State University Seal"
              width="24"
              height="24"
              className="dossier-seal"
            />
            <span className="muted text-sm">Community-Contributed Record · CvSU CEIT</span>
          </div>

          <div className="card-badges">
            <StatusBadge value={capstone.projectStatus} />
            <StatusBadge value={capstone.verificationStatus} />
            <StatusBadge value={capstone.visibilityMode} />
          </div>
        </div>

        <h1 className="dossier-title">{capstone.title}</h1>

        <dl className="bibliographic-grid">
          <div className="bib-item">
            <dt>Authors</dt>
            <dd>{(capstone.authors || []).join(', ')}</dd>
          </div>
          <div className="bib-item">
            <dt>Adviser</dt>
            <dd>{capstone.adviser}</dd>
          </div>
          <div className="bib-item">
            <dt>Department</dt>
            <dd className="mono-metric">{capstone.department}</dd>
          </div>
          <div className="bib-item">
            <dt>Academic Year</dt>
            <dd className="mono-metric">{capstone.academicYear}</dd>
          </div>
        </dl>

        <div>
          <h2 className="section-subtitle">Abstract</h2>
          <p className="dossier-abstract">{capstone.abstract}</p>
        </div>

        {Array.isArray(capstone.tags) && capstone.tags.length > 0 && (
          <div className="tag-row">
            {capstone.tags.map((tag) => (
              <Link key={tag} to={`/?tags=${encodeURIComponent(tag)}`} className="tag-chip tag-chip-link">
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {capstone.verificationRemarks && (
          <div
            className={`alert ${capstone.verificationStatus === 'Rejected' ? 'alert-error' : 'alert-success'}`}
            role="status"
          >
            <div>
              <strong>Coordinator Review Remarks</strong>
              <div className="mt-1">{capstone.verificationRemarks}</div>
            </div>
          </div>
        )}

        <div className={`governance-banner ${governanceTier.className}`}>
          {governanceTier.icon}
          <div>
            <strong>{governanceTier.title}</strong>
            <div className="text-sm mt-1">{governanceTier.copy}</div>
          </div>
        </div>

        <div className="detail-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setCitationOpen(true)}
          >
            <Quote size={15} aria-hidden="true" />
            <span>Cite Study</span>
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleCopyLink}
          >
            {copiedLink ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
            <span>{copiedLink ? 'Link Copied' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            className={`btn btn-outline${isSaved ? ' is-saved-btn' : ''}`}
            disabled={savingBookmark}
            aria-pressed={isSaved}
            onClick={handleToggleSave}
          >
            <Bookmark size={15} aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
            <span>{isSaved ? 'Saved in Reading List' : 'Save to Reading List'}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={() => window.print()}
          >
            <Printer size={15} aria-hidden="true" />
            <span>Print Dossier</span>
          </button>

          {isOwner && (
            <Link to={`/edit/${capstone._id}`} className="btn btn-outline">
              <Pencil size={15} aria-hidden="true" />
              <span>Edit Capstone</span>
            </Link>
          )}

          {access.canViewManuscript && access.hasManuscript && (
            <a
              href={getManuscriptStreamUrl(capstone._id)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              <FileText size={16} aria-hidden="true" />
              <span>Open Full PDF in New Tab</span>
            </a>
          )}

          {access.canViewManuscript && capstone.githubRepoUrl && (
            <a
              href={capstone.githubRepoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline"
            >
              <ExternalLink size={15} aria-hidden="true" />
              <span>External Source Repository</span>
            </a>
          )}
        </div>

        {access.hasManuscript && (
          <PdfPagePreview
            capstoneId={capstone._id}
            previewOnly={!access.canViewManuscript}
            titleLabel={
              access.canViewManuscript
                ? 'Full Manuscript Reader'
                : 'Front Page → Abstract Preview (Restricted Chapters Locked)'
            }
          />
        )}

        {Array.isArray(capstone.accessAuditLogs) && capstone.accessAuditLogs.length > 0 && (
          <div className="audit-log-panel">
            <h2 className="section-subtitle">RA 10173 Manuscript Access Audit Log</h2>
            <div className="audit-log-list">
              {capstone.accessAuditLogs.map((entry, idx) => (
                <div key={`${entry.accessedAt}-${idx}`} className="audit-log-row">
                  <span>
                    <strong>{entry.fullName}</strong>{' '}
                    <span className="muted">({entry.role})</span>
                  </span>
                  <span className="mono-metric text-sm">
                    {entry.action === 'FRONT_MATTER_PREVIEW' ? 'Preview' : 'Full Stream'} ·{' '}
                    {new Date(entry.accessedAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </article>

      {!access.canViewManuscript && capstone.visibilityMode === 'REQUEST_ACCESS' && (
        <div className="page-stack">
          {access.hasPendingRequest ? (
            <div className="alert alert-warning" role="status">
              <span>
                Your access request for this manuscript is currently <strong>Pending</strong>. It
                can be approved by the submitting author (
                <strong>{capstone.submittedBy?.fullName || 'Author'}</strong>) or a CvSU CEIT
                Faculty/Coordinator fallback approver.
              </span>
            </div>
          ) : (
            <AccessRequestForm
              capstoneId={capstone._id}
              onSubmitted={() => {
                setRequestModalOpen(true);
                loadDetail();
              }}
            />
          )}
        </div>
      )}

      <FeedbackModal
        isOpen={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        tone="success"
        title="Access Request Submitted"
        message="Your manuscript access request and non-plagiarism attestation have been logged and sent to the author/coordinator."
      />

      <CitationModal
        isOpen={citationOpen}
        onClose={() => setCitationOpen(false)}
        capstone={capstone}
      />
    </section>
  );
}
