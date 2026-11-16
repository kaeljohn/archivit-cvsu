import { Link } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';

export function CapstoneCard({ capstone }) {
  const snippet =
    capstone.abstract && capstone.abstract.length > 180
      ? `${capstone.abstract.slice(0, 180)}...`
      : capstone.abstract;

  return (
    <article className="card capstone-card">
      <div className="card-badges">
        <StatusBadge value={capstone.department} />
        <StatusBadge value={capstone.projectStatus} />
        <StatusBadge value={capstone.verificationStatus} />
        <StatusBadge value={capstone.visibilityMode} />
      </div>

      <h3 className="card-title">
        <Link to={`/capstones/${capstone._id}`}>{capstone.title}</Link>
      </h3>

      <p className="card-meta">
        <strong>Authors:</strong> {(capstone.authors || []).join(', ')} •{' '}
        <strong>AY:</strong> {capstone.academicYear}
      </p>

      <p className="card-abstract">{snippet}</p>

      {Array.isArray(capstone.tags) && capstone.tags.length > 0 && (
        <div className="tag-row">
          {capstone.tags.map((tag) => (
            <span key={tag} className="tag-chip">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="card-actions">
        <Link to={`/capstones/${capstone._id}`} className="btn btn-outline btn-sm">
          View Study
        </Link>
      </div>
    </article>
  );
}
