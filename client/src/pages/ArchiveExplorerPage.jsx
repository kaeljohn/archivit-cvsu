import { useEffect, useState } from 'react';
import { fetchCapstones } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { CapstoneCard } from '../components/CapstoneCard';
import { useDebounce } from '../hooks/useDebounce';
import { DEPARTMENTS, PROJECT_STATUSES } from '../utils/constants';

export default function ArchiveExplorerPage() {
  const [keyword, setKeyword] = useState('');
  const [department, setDepartment] = useState('');
  const [projectStatus, setProjectStatus] = useState('');
  const [academicYear, setAcademicYear] = useState('');
  const [tags, setTags] = useState('');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const debouncedKeyword = useDebounce(keyword, 350);

  useEffect(() => {
    let active = true;

    async function loadCapstones() {
      setLoading(true);
      setError('');
      try {
        const res = await fetchCapstones({
          keyword: debouncedKeyword || undefined,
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
  }, [debouncedKeyword, department, projectStatus, academicYear, tags, page]);

  function resetFilters() {
    setKeyword('');
    setDepartment('');
    setProjectStatus('');
    setAcademicYear('');
    setTags('');
    setPage(1);
  }

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>Capstone Archive Explorer</h1>
          <p className="muted">
            Search verified CvSU CEIT capstone studies by keyword, department, academic year, or tag.
          </p>
        </div>
      </div>

      <div className="card filter-bar">
        <input
          type="search"
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          placeholder="Search titles, abstracts, or keywords..."
        />

        <select
          value={department}
          onChange={(e) => {
            setDepartment(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        <select
          value={projectStatus}
          onChange={(e) => {
            setProjectStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          {PROJECT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={academicYear}
          onChange={(e) => {
            setAcademicYear(e.target.value);
            setPage(1);
          }}
          placeholder="AY (e.g. 2025-2026)"
        />

        <input
          type="text"
          value={tags}
          onChange={(e) => {
            setTags(e.target.value);
            setPage(1);
          }}
          placeholder="Tags (comma-separated)"
        />

        <button type="button" className="btn btn-outline" onClick={resetFilters}>
          Reset
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card">Loading capstone archive...</div>
      ) : items.length === 0 ? (
        <div className="card">No verified capstone records matched your current filters.</div>
      ) : (
        <>
          <div className="card-grid">
            {items.map((capstone) => (
              <CapstoneCard key={capstone._id} capstone={capstone} />
            ))}
          </div>

          <div className="pagination">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} studies)
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </>
      )}
    </section>
  );
}
