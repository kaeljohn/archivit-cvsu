import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { createCapstone, fetchCapstoneById, updateCapstone } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import {
  DEPARTMENTS,
  MAX_PDF_SIZE_MB,
  PROJECT_STATUSES,
  VISIBILITY_MODES,
} from '../utils/constants';
import { isValidAcademicYear, validatePdfFile } from '../utils/validators';

export default function SubmitEditCapstonePage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    abstract: '',
    authorsText: '',
    adviser: '',
    department: DEPARTMENTS[0],
    academicYear: '2026-2027',
    projectStatus: PROJECT_STATUSES[0],
    tagsText: '',
    visibilityMode: 'REQUEST_ACCESS',
    githubRepoUrl: '',
    coAuthorsAndAdviserConsented: false,
    privacyPolicyAccepted: false,
  });
  const [manuscriptFile, setManuscriptFile] = useState(null);
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) return;

    let active = true;
    async function loadExisting() {
      try {
        const res = await fetchCapstoneById(id);
        const cap = res?.data?.capstone;
        if (!active || !cap) return;
        setForm({
          title: cap.title || '',
          abstract: cap.abstract || '',
          authorsText: (cap.authors || []).join(', '),
          adviser: cap.adviser || '',
          department: cap.department || DEPARTMENTS[0],
          academicYear: cap.academicYear || '2026-2027',
          projectStatus: cap.projectStatus || PROJECT_STATUSES[0],
          tagsText: (cap.tags || []).join(', '),
          visibilityMode: cap.visibilityMode || 'REQUEST_ACCESS',
          githubRepoUrl: cap.githubRepoUrl || '',
          coAuthorsAndAdviserConsented: true,
          privacyPolicyAccepted: true,
        });
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load capstone for editing.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExisting();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0] || null;
    const validation = validatePdfFile(file);
    if (!validation.valid) {
      setError(validation.error);
      setManuscriptFile(null);
      e.target.value = '';
      return;
    }
    setError('');
    setManuscriptFile(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isValidAcademicYear(form.academicYear)) {
      setError('Academic year must match YYYY-YYYY (e.g. 2026-2027).');
      return;
    }

    if (!isEditing && (!form.coAuthorsAndAdviserConsented || !form.privacyPolicyAccepted)) {
      setError('Both legal attestation checkboxes are required before submitting.');
      return;
    }

    const payload = new FormData();
    payload.append('title', form.title.trim());
    payload.append('abstract', form.abstract.trim());
    payload.append('authors', form.authorsText);
    payload.append('adviser', form.adviser.trim());
    payload.append('department', form.department);
    payload.append('academicYear', form.academicYear.trim());
    payload.append('projectStatus', form.projectStatus);
    payload.append('tags', form.tagsText);
    payload.append('visibilityMode', form.visibilityMode);
    if (form.githubRepoUrl.trim()) {
      payload.append('githubRepoUrl', form.githubRepoUrl.trim());
    }
    payload.append('coAuthorsAndAdviserConsented', String(form.coAuthorsAndAdviserConsented));
    payload.append('privacyPolicyAccepted', String(form.privacyPolicyAccepted));

    if (manuscriptFile) {
      payload.append('manuscript', manuscriptFile);
    }

    setSubmitting(true);
    try {
      const res = isEditing ? await updateCapstone(id, payload) : await createCapstone(payload);
      const targetId = res?.data?.capstone?._id || id;
      navigate(`/capstones/${targetId}`);
    } catch (err) {
      setError(extractApiError(err, 'Failed to save capstone project.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="container">Loading capstone editor...</div>;
  }

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>{isEditing ? 'Edit Capstone Submission' : 'Submit New Capstone'}</h1>
          <p className="muted">
            Submissions enter Pending faculty/coordinator verification before appearing publicly.
          </p>
        </div>
      </div>

      <form className="card form-stack" onSubmit={handleSubmit}>
        {error && <div className="alert alert-error">{error}</div>}

        <label className="field">
          <span>Capstone Title</span>
          <input
            type="text"
            value={form.title}
            onChange={(e) => updateField('title', e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Abstract (min 100 characters)</span>
          <textarea
            rows={5}
            value={form.abstract}
            onChange={(e) => updateField('abstract', e.target.value)}
            minLength={100}
            required
          />
        </label>

        <div className="form-row">
          <label className="field">
            <span>Authors (comma-separated)</span>
            <input
              type="text"
              value={form.authorsText}
              onChange={(e) => updateField('authorsText', e.target.value)}
              placeholder="Tipora, Altcre E., Palines, Michael John"
              required
            />
          </label>

          <label className="field">
            <span>Adviser</span>
            <input
              type="text"
              value={form.adviser}
              onChange={(e) => updateField('adviser', e.target.value)}
              required
            />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Department</span>
            <select
              value={form.department}
              onChange={(e) => updateField('department', e.target.value)}
            >
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Academic Year (YYYY-YYYY)</span>
            <input
              type="text"
              value={form.academicYear}
              onChange={(e) => updateField('academicYear', e.target.value)}
              placeholder="2026-2027"
              required
            />
          </label>

          <label className="field">
            <span>Project Status</span>
            <select
              value={form.projectStatus}
              onChange={(e) => updateField('projectStatus', e.target.value)}
            >
              {PROJECT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Visibility Mode</span>
            <select
              value={form.visibilityMode}
              onChange={(e) => updateField('visibilityMode', e.target.value)}
            >
              {VISIBILITY_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Tags (comma-separated)</span>
            <input
              type="text"
              value={form.tagsText}
              onChange={(e) => updateField('tagsText', e.target.value)}
              placeholder="mern, tf-idf, iot"
            />
          </label>
        </div>

        <label className="field">
          <span>External Source Code Repository URL (optional)</span>
          <input
            type="url"
            value={form.githubRepoUrl}
            onChange={(e) => updateField('githubRepoUrl', e.target.value)}
            placeholder="https://github.com/org/capstone-project"
          />
        </label>

        <label className="field">
          <span>Manuscript PDF (optional, max {MAX_PDF_SIZE_MB} MB)</span>
          <input type="file" accept=".pdf,application/pdf" onChange={handleFileChange} />
        </label>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={form.coAuthorsAndAdviserConsented}
            onChange={(e) => updateField('coAuthorsAndAdviserConsented', e.target.checked)}
          />
          <span>
            I confirm that all co-authors and our adviser consented to deposit this manuscript.
          </span>
        </label>

        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={form.privacyPolicyAccepted}
            onChange={(e) => updateField('privacyPolicyAccepted', e.target.checked)}
          />
          <span>
            I accept the <Link to="/terms">RA 10173 Data Privacy &amp; IP Ownership Policy</Link>.
          </span>
        </label>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : isEditing ? 'Update Capstone' : 'Submit Capstone'}
        </button>
      </form>
    </section>
  );
}
