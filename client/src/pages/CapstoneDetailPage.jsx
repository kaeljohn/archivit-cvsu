import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchCapstoneById, getManuscriptStreamUrl } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { AccessRequestForm } from '../components/AccessRequestForm';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';

export default function CapstoneDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [capstone, setCapstone] = useState(null);
  const [access, setAccess] = useState({
    canViewManuscript: false,
    hasManuscript: false,
    hasPendingRequest: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [requestNotice, setRequestNotice] = useState('');

  const loadDetail = useCallback(async () => {
    setError('');
    try {
      const res = await fetchCapstoneById(id);
      setCapstone(res?.data?.capstone || null);
      setAccess(
        res?.data?.access || {
          canViewManuscript: false,
          hasManuscript: false,
          hasPendingRequest: false,
        }
      );
    } catch (err) {
      setError(extractApiError(err, 'Unable to load capstone details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    fetchCapstoneById(id)
      .then((res) => {
        if (!active) return;
        setCapstone(res?.data?.capstone || null);
        setAccess(
          res?.data?.access || {
            canViewManuscript: false,
            hasManuscript: false,
            hasPendingRequest: false,
          }
        );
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
  }, [id]);

  if (loading) {
    return <div className="container">Loading capstone details...</div>;
  }

  if (error || !capstone) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Capstone not found.'}</div>
      </div>
    );
  }

  const isOwner = user && String(capstone.submittedBy?._id || capstone.submittedBy) === String(user._id);

  return (
    <section className="container page-stack">
      <div className="card page-stack">
        <div className="card-badges">
          <StatusBadge value={capstone.department} />
          <StatusBadge value={capstone.projectStatus} />
          <StatusBadge value={capstone.verificationStatus} />
          <StatusBadge value={capstone.visibilityMode} />
        </div>

        <h1>{capstone.title}</h1>

        <p className="card-meta">
          <strong>Authors:</strong> {(capstone.authors || []).join(', ')} •{' '}
          <strong>Adviser:</strong> {capstone.adviser} • <strong>Academic Year:</strong>{' '}
          {capstone.academicYear}
        </p>

        <div>
          <h3>Abstract</h3>
          <p>{capstone.abstract}</p>
        </div>

        {Array.isArray(capstone.tags) && capstone.tags.length > 0 && (
          <div className="tag-row">
            {capstone.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="detail-actions">
          {isOwner && (
            <Link to={`/edit/${capstone._id}`} className="btn btn-outline">
              Edit Capstone
            </Link>
          )}

          {access.canViewManuscript && access.hasManuscript && (
            <a
              href={getManuscriptStreamUrl(capstone._id)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Open Full PDF Manuscript
            </a>
          )}

          {access.canViewManuscript && capstone.githubRepoUrl && (
            <a
              href={capstone.githubRepoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline"
            >
              External Source Repository
            </a>
          )}
        </div>
      </div>

      {!access.canViewManuscript && capstone.visibilityMode === 'REQUEST_ACCESS' && (
        <div className="page-stack">
          {requestNotice && <div className="alert alert-success">{requestNotice}</div>}
          {access.hasPendingRequest ? (
            <div className="card">
              Your access request for this manuscript is currently <strong>Pending</strong> approval.
            </div>
          ) : (
            <AccessRequestForm
              capstoneId={capstone._id}
              onSubmitted={() => {
                setRequestNotice('Access request submitted to the author/coordinator.');
                loadDetail();
              }}
            />
          )}
        </div>
      )}

      {!access.canViewManuscript && capstone.visibilityMode === 'ABSTRACT_ONLY' && (
        <div className="card">
          This study is set to <strong>Abstract Only</strong>. The full PDF manuscript is restricted
          to the authors and CvSU Faculty/Coordinators.
        </div>
      )}
    </section>
  );
}
