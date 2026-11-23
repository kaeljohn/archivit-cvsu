import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookMarked, Compass, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { fetchCapstones } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { CapstoneCard } from '../components/CapstoneCard';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { DEPARTMENTS, PROJECT_STATUSES, ROLES } from '../utils/constants';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'title_asc', label: 'Title (A–Z)' },
  { value: 'year_desc', label: 'Academic Year (Latest)' },
];

export default function ArchiveExplorerPage() {
  const { user, actionCounts } = useAuth();
  const searchInputRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [keywordInput, setKeywordInput] = useState(() => searchParams.get('keyword') || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [orientationDismissed, setOrientationDismissed] = useState(() => {
    try {
      return localStorage.getItem('archivit_orientation_dismissed') === 'true';
    } catch {
      return false;
    }
  });

  const department = searchParams.get('department') || '';
  const projectStatus = searchParams.get('projectStatus') || '';
  const academicYear = searchParams.get('academicYear') || '';
  const tags = searchParams.get('tags') || '';
  const sort = searchParams.get('sort') || 'newest';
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
    function isEditableFocused() {
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    }
    function handleKeyDown(e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isEditableFocused()) return;
      e.preventDefault();
    }
    function handleKeyUp(e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isEditableFocused()) return;
      searchInputRef.current?.focus();
    }
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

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
          sort: sort !== 'newest' ? sort : undefined,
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
  }, [searchParams, department, projectStatus, academicYear, tags, sort, page]);

  function resetFilters() {
    setKeywordInput('');
    setSearchParams({}, { replace: true });
  }

  function dismissOrientation() {
    setOrientationDismissed(true);
    try {
      localStorage.setItem('archivit_orientation_dismissed', 'true');
    } catch {
      // Ignore storage failures
    }
  }

  const activeFilters = [
    searchParams.get('keyword')
      ? { key: 'keyword', label: `Keyword: "${searchParams.get('keyword')}"`, clear: () => { setKeywordInput(''); updateSearchParam('keyword', ''); } }
      : null,
    department
      ? { key: 'department', label: `Dept: ${department}`, clear: () => updateSearchParam('department', '') }
      : null,
    projectStatus
      ? { key: 'projectStatus', label: `Status: ${projectStatus}`, clear: () => updateSearchParam('projectStatus', '') }
      : null,
    academicYear
      ? { key: 'academicYear', label: `AY: ${academicYear}`, clear: () => updateSearchParam('academicYear', '') }
      : null,
    tags
      ? { key: 'tags', label: `Tags: ${tags}`, clear: () => updateSearchParam('tags', '') }
      : null,
  ].filter(Boolean);

  const activeFilterCount = activeFilters.length;
  const isStaff = user && (user.role === ROLES.FACULTY || user.role === ROLES.COORDINATOR);
  const staffPendingTotal = (actionCounts?.pendingCapstones || 0) + (actionCounts?.fallbackRequests || 0);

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

      {!orientationDismissed && (
        <div className="orientation-strip" role="region" aria-label="Quick workflow guide">
          <div className="orientation-strip-copy">
            <Compass size={16} aria-hidden="true" />
            {isStaff ? (
              <span>
                {staffPendingTotal > 0 ? (
                  <>
                    You have <strong className="mono-metric">{staffPendingTotal}</strong> pending
                    verification or fallback item(s) in{' '}
                    <Link to="/coordinator-dash">Coordinator Portal</Link>.
                  </>
                ) : (
                  <>
                    Coordinator queue is clear. View department coverage in{' '}
                    <Link to="/analytics">Research Trends</Link>.
                  </>
                )}
              </span>
            ) : (
              <span>
                Drafting a new capstone? Test uniqueness on{' '}
                <Link to="/checker">Duplicate Checker</Link> or explore topic gaps under{' '}
                <Link to="/analytics">Trends</Link>.
              </span>
            )}
          </div>
          <button
            type="button"
            className="modal-close-btn"
            aria-label="Dismiss quick workflow guide"
            onClick={dismissOrientation}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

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
              <span>Keyword Search (press / to focus)</span>
              <input
                ref={searchInputRef}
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
            <div className="toolbar-controls">
              <label className="sort-select-label">
                <span className="sr-only">Sort studies</span>
                <select
                  value={sort}
                  onChange={(e) =>
                    updateSearchParam('sort', e.target.value === 'newest' ? '' : e.target.value)
                  }
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <span className="mono-metric">
                Page {pagination.page} / {pagination.totalPages}
              </span>
            </div>
          </div>

          {activeFilters.length > 0 && (
            <div className="active-filters-bar" aria-label="Active filters">
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className="active-filter-chip"
                  onClick={f.clear}
                >
                  <span>{f.label}</span>
                  <X size={12} aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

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
                  <CapstoneCard
                    key={capstone._id}
                    capstone={capstone}
                    highlightQuery={searchParams.get('keyword') || ''}
                  />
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
