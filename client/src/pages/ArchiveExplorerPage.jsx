import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookMarked, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { fetchCapstones } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { CapstoneCard } from '../components/CapstoneCard';
import { useDebounce } from '../hooks/useDebounce';
import { DEPARTMENTS, PROJECT_STATUSES } from '../utils/constants';

export default function ArchiveExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [keywordInput, setKeywordInput] = useState(() => searchParams.get('keyword') || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const department = searchParams.get('department') || '';
  const projectStatus = searchParams.get('projectStatus') || '';
  const academicYear = searchParams.get('academicYear') || '';
  const tags = searchParams.get('tags') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedKeyword = useDebounce(keywordInput, 350);

  function updateSearchParam(key, value, resetPage = true) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        if (resetPage) {
          next.delete('page');
        }
        return next;
      },
      { replace: true }
    );
  }

  useEffect(() => {
    const currentUrlKeyword = searchParams.get('keyword') || '';
    if (debouncedKeyword !== currentUrlKeyword) {
      updateSearchParam('keyword', debouncedKeyword.trim(), true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedKeyword]);

  useEffect(() => {
    let active = true;
    const activeKeyword = searchParams.get('keyword') || '';

    async function loadCapstones() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchCapstones({
          keyword: activeKeyword || undefined,
          department: department || undefined,
          projectStatus: projectStatus || undefined,
          academicYear: academicYear || undefined,
          tags: tags || undefined,
          page,
          limit: 12,
        });
        if (!active) return;
        setItems(res?.data?.items || []);
        setPagination(res?.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      } catch (err) {
        if (!active) return;
        setError(extractApiError(err, 'Failed to load capstone archive.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCapstones();
    return () => {
      active = false;
    };
  }, [searchParams, department, projectStatus, academicYear, tags, page]);

  function resetFilters() {
    setKeywordInput('');
    setSearchParams({}, { replace: true });
  }

  const activeFilterCount = [keywordInput, department, projectStatus, academicYear, tags].filter(
    Boolean
  ).length;

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>Capstone Archive Explorer</h1>
          <p className="muted">
            Browse voluntarily submitted CvSU CEIT capstone studies across DIT, DCS, and DCE.
          </p>
        </div>
      </div>

      <div className="mobile-filter-bar">
        <button
          type="button"
          className="btn btn-outline btn-sm"
          aria-expanded={mobileFiltersOpen}
          aria-controls="archive-filter-rail"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
        >
          <SlidersHorizontal size={15} aria-hidden="true" />
          <span>
            {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </span>
        </button>
        {activeFilterCount > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
            <RotateCcw size={14} aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="explorer-layout">
        <aside
          id="archive-filter-rail"
          aria-label="Archive catalog filters"
          className={`filter-rail${mobileFiltersOpen ? ' is-open' : ''}`}
        >
          <div className="filter-rail-header">
            <h2 className="filter-rail-title">
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>Faceted Filters</span>
            </h2>
            {activeFilterCount > 0 && (
              <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
                Reset
              </button>
            )}
          </div>

          <div className="form-stack">
            <label className="field">
              <span>Keyword Search</span>
              <input
                type="search"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Titles, abstracts, keywords..."
              />
            </label>

            <label className="field">
              <span>Department</span>
              <select
                value={department}
                onChange={(e) => updateSearchParam('department', e.target.value)}
              >
                <option value="">All Departments</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Project Status</span>
              <select
                value={projectStatus}
                onChange={(e) => updateSearchParam('projectStatus', e.target.value)}
              >
                <option value="">All Statuses</option>
                {PROJECT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Academic Year</span>
              <input
                type="text"
                value={academicYear}
                onChange={(e) => updateSearchParam('academicYear', e.target.value)}
                placeholder="e.g. 2025-2026"
              />
            </label>

            <label className="field">
              <span>Topic Tags</span>
              <input
                type="text"
                value={tags}
                onChange={(e) => updateSearchParam('tags', e.target.value)}
                placeholder="iot, tf-idf, mern"
              />
            </label>
          </div>
        </aside>

        <div className="page-stack">
          <div className="catalog-toolbar">
            <span>
              {loading ? (
                'Querying repository index...'
              ) : (
                <>
                  Showing <strong className="mono-metric">{items.length}</strong> of{' '}
                  <strong className="mono-metric">{pagination.total}</strong> verified study record(s)
                </>
              )}
            </span>
            <span className="mono-metric">
              Page {pagination.page} / {pagination.totalPages}
            </span>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="catalog-list" aria-busy="true" aria-label="Loading capstone archive">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="card page-stack skeleton-stack">
                  <div className="skeleton-block skeleton-line-sm" />
                  <div className="skeleton-block skeleton-title" />
                  <div className="skeleton-block skeleton-line-md" />
                  <div className="skeleton-block skeleton-panel" />
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="card empty-state">
              <span className="empty-state-glyph" aria-hidden="true">
                {activeFilterCount > 0 ? <Search size={22} /> : <BookMarked size={22} />}
              </span>
              <h2 className="empty-state-title">No verified capstone records found</h2>
              <p className="muted empty-state-desc">
                No repository entries matched your active search or filter criteria. Try clearing
                one or more filters to browse the full verified catalog.
              </p>
              {activeFilterCount > 0 && (
                <button type="button" className="btn btn-outline btn-sm" onClick={resetFilters}>
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Reset All Filters</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="catalog-list">
                {items.map((capstone) => (
                  <CapstoneCard key={capstone._id} capstone={capstone} />
                ))}
              </div>

              <div className="pagination">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 1}
                  onClick={() => updateSearchParam('page', String(Math.max(1, page - 1)), false)}
                >
                  Previous
                </button>
                <span className="mono-metric">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} studies)
                </span>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => updateSearchParam('page', String(page + 1), false)}
                >
                  Next
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
