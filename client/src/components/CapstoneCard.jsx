import { Link } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';

export function CapstoneCard({ capstone }) {
  const snippet =
    capstone.abstract && capstone.abstract.length > 180
      ? `${capstone.abstract.slice(0, 180)}...`
      : capstone.abstract;

  const visibleTags = Array.isArray(capstone.tags) ? capstone.tags.slice(0, 4) : [];
  const extraTagCount =
    Array.isArray(capstone.tags) && capstone.tags.length > 4 ? capstone.tags.length - 4 : 0;

  return (
    <article className="card capstone-card">
      <div className="capstone-card-top">
        <span className="capstone-card-dept">
          <span>{capstone.department}</span>
          <span aria-hidden="true">·</span>
          <span className="mono-metric">AY {capstone.academicYear}</span>
          {capstone.projectStatus && (
            <>
              <span aria-hidden="true">·</span>
              <span>{capstone.projectStatus}</span>
            </>
          )}
        </span>
        <StatusBadge value={capstone.visibilityMode} />
      </div>

      <h3 className="card-title">
        <Link to={`/capstones/${capstone._id}`}>{capstone.title}</Link>
      </h3>

      <p className="card-meta">
        <strong>Authors:</strong> {(capstone.authors || []).join(', ')}
        {capstone.adviser ? ` · Adviser: ${capstone.adviser}` : ''}
      </p>

      <p className="card-abstract">{snippet}</p>

      {visibleTags.length > 0 && (
        <div className="tag-row">
          {visibleTags.map((tag) => (
            <span key={tag} className="tag-chip">
              #{tag}
            </span>
          ))}
          {extraTagCount > 0 && <span className="field-hint mono-metric">+{extraTagCount}</span>}
        </div>
      )}
    </article>
  );
}
