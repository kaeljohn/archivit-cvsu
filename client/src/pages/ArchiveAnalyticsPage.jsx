import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowUpRight, Compass, Layers } from 'lucide-react';
import { fetchArchiveAnalytics } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';

export default function ArchiveAnalyticsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchArchiveAnalytics()
      .then((res) => {
        if (active) setData(res?.data || null);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Failed to load archive analytics.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="container page-stack">
        <div className="card page-stack">
          <div className="skeleton-block skeleton-line-sm" />
          <div className="skeleton-block skeleton-panel-lg" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container page-stack">
        <div className="alert alert-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{error || 'Analytics unavailable.'}</span>
        </div>
      </div>
    );
  }

  const { totals, byDepartment = [], byAcademicYear = [], topTags = [], recentVerified = [] } = data;
  const maxDept = Math.max(1, ...byDepartment.map((d) => d.count));
  const maxYear = Math.max(1, ...byAcademicYear.map((y) => y.count));
  const emergingTags = topTags.filter((t) => t.count <= 1);
  const saturatedTags = topTags.filter((t) => t.count > 1);

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>CEIT Research Trends &amp; Topic Gaps</h1>
          <p className="muted">
            Institutional ledger of verified CvSU CEIT capstone deposits across departments, academic
            years, and topic saturation.
          </p>
        </div>
        <Link to="/checker" className="btn btn-primary btn-sm">
          <Compass size={15} aria-hidden="true" />
          <span>Check Draft Proposal</span>
        </Link>
      </div>

      <div className="analytics-kpi-grid">
        <div className="card analytics-kpi-card">
          <span className="field-hint">Verified Archive</span>
          <strong className="analytics-kpi-value mono-metric">{totals?.verified ?? 0}</strong>
        </div>
        <div className="card analytics-kpi-card">
          <span className="field-hint">Completed Studies</span>
          <strong className="analytics-kpi-value mono-metric">{totals?.completed ?? 0}</strong>
        </div>
        <div className="card analytics-kpi-card">
          <span className="field-hint">Ongoing / Proposed</span>
          <strong className="analytics-kpi-value mono-metric">
            {(totals?.ongoing ?? 0) + (totals?.proposed ?? 0)}
          </strong>
        </div>
        <div className="card analytics-kpi-card">
          <span className="field-hint">Pending Review</span>
          <strong className="analytics-kpi-value mono-metric">{totals?.pending ?? 0}</strong>
        </div>
      </div>

      <div className="analytics-grid">
        <article className="card page-stack">
          <div className="section-heading">
            <h2>Deposits by Department</h2>
          </div>
          {byDepartment.length === 0 ? (
            <p className="muted">No verified studies recorded yet.</p>
          ) : (
            <div className="ledger-bars">
              {byDepartment.map((row) => (
                <Link
                  key={row.department}
                  to={`/?department=${encodeURIComponent(row.department)}`}
                  className="ledger-bar-row"
                >
                  <span className="ledger-bar-label mono-metric">{row.department}</span>
                  <div className="ledger-bar-track">
                    <div
                      className="ledger-bar-fill"
                      style={{ width: `${Math.round((row.count / maxDept) * 100)}%` }}
                    />
                  </div>
                  <span className="ledger-bar-count mono-metric">{row.count}</span>
                </Link>
              ))}
            </div>
          )}
        </article>

        <article className="card page-stack">
          <div className="section-heading">
            <h2>Deposits by Academic Year</h2>
          </div>
          {byAcademicYear.length === 0 ? (
            <p className="muted">No academic year breakdown available yet.</p>
          ) : (
            <div className="ledger-bars">
              {byAcademicYear.map((row) => (
                <Link
                  key={row.academicYear}
                  to={`/?academicYear=${encodeURIComponent(row.academicYear)}`}
                  className="ledger-bar-row"
                >
                  <span className="ledger-bar-label mono-metric">{row.academicYear}</span>
                  <div className="ledger-bar-track">
                    <div
                      className="ledger-bar-fill"
                      style={{ width: `${Math.round((row.count / maxYear) * 100)}%` }}
                    />
                  </div>
                  <span className="ledger-bar-count mono-metric">{row.count}</span>
                </Link>
              ))}
            </div>
          )}
        </article>
      </div>

      <article className="card page-stack">
        <div className="section-heading">
          <h2>Topic Saturation &amp; Research Gaps</h2>
          <p className="muted text-sm">
            Click any topic tag to explore matching studies in the Archive Explorer.
          </p>
        </div>

        {topTags.length === 0 ? (
          <p className="muted">No topic tags indexed yet.</p>
        ) : (
          <div className="analytics-grid">
            <div>
              <h3 className="section-subtitle">Frequently Explored Topics</h3>
              <div className="tag-row mt-2">
                {(saturatedTags.length > 0 ? saturatedTags : topTags.slice(0, 6)).map((item) => (
                  <Link
                    key={item.tag}
                    to={`/?tags=${encodeURIComponent(item.tag)}`}
                    className="tag-chip tag-chip-link"
                  >
                    <span>#{item.tag}</span>
                    <strong className="mono-metric">({item.count})</strong>
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <h3 className="section-subtitle">Emerging / Under-Explored Niches</h3>
              <div className="tag-row mt-2">
                {(emergingTags.length > 0 ? emergingTags : topTags.slice(-6)).map((item) => (
                  <Link
                    key={item.tag}
                    to={`/?tags=${encodeURIComponent(item.tag)}`}
                    className="concept-chip tag-chip-link"
                  >
                    <span>#{item.tag}</span>
                    <strong className="mono-metric">({item.count})</strong>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </article>

      <article className="card page-stack">
        <div className="queue-header">
          <h2>
            <Layers size={17} aria-hidden="true" /> Recently Verified Capstones
          </h2>
          <Link to="/" className="btn btn-outline btn-sm">
            <span>Browse Full Archive</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {recentVerified.length === 0 ? (
          <p className="muted">No verified capstones yet.</p>
        ) : (
          recentVerified.map((cap) => (
            <div key={cap._id} className="list-row">
              <div className="list-row-main">
                <Link to={`/capstones/${cap._id}`} className="list-row-title">
                  {cap.title}
                </Link>
                <p className="muted list-row-meta">
                  <span className="mono-metric">{cap.department}</span> ·{' '}
                  <span className="mono-metric">AY {cap.academicYear}</span> · {cap.projectStatus}
                </p>
              </div>
            </div>
          ))
        )}
      </article>
    </section>
  );
}
