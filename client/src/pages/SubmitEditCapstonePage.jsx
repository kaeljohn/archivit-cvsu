import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, FileUp, Save, Trash2 } from 'lucide-react';
import {
  checkTitleHint,
  createCapstone,
  fetchCapstoneById,
  updateCapstone,
} from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { AuthorChipInput } from '../components/AuthorChipInput';
import { FeedbackModal } from '../components/FeedbackModal';
import { PdfPagePreview } from '../components/PdfPagePreview';
import { PrivacyPolicyModal } from '../components/PrivacyPolicyModal';
import { TagChipInput } from '../components/TagChipInput';
import { useDebounce } from '../hooks/useDebounce';
import {
  DEPARTMENTS,
  MAX_PDF_SIZE_MB,
  PROJECT_STATUSES,
  VISIBILITY_MODES,
} from '../utils/constants';
import { extractPdfMetadataAndAbstract } from '../utils/pdfUtils';
import { isValidAcademicYear, validatePdfFile } from '../utils/validators';

export default function SubmitEditCapstonePage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const location = useLocation();
  const navigate = useNavigate();
  const alertRef = useRef(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(() => ({
    title: !isEditing ? location.state?.prefillTitle || '' : '',
    abstract: !isEditing ? location.state?.prefillAbstract || '' : '',
    authors: [],
    adviser: '',
    department: DEPARTMENTS[0],
    academicYear: '2026-2027',
    projectStatus: PROJECT_STATUSES[0],
    tags: [],
    visibilityMode: 'REQUEST_ACCESS',
    previewPageLimit: 5,
    githubRepoUrl: '',
    coAuthorsAndAdviserConsented: false,
    privacyPolicyAccepted: false,
  }));

  const [titleHints, setTitleHints] = useState([]);
  const debouncedTitle = useDebounce(form.title, 450);

  const [manuscriptFile, setManuscriptFile] = useState(null);
  const [pdfMeta, setPdfMeta] = useState(null);
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [showAbstractEditor, setShowAbstractEditor] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const [policyOpen, setPolicyOpen] = useState(false);
  const [feedback, setFeedback] = useState({
    open: false,
    tone: 'success',
    title: '',
    message: '',
    targetId: null,
  });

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
          authors: Array.isArray(cap.authors) ? cap.authors : [],
          adviser: cap.adviser || '',
          department: cap.department || DEPARTMENTS[0],
          academicYear: cap.academicYear || '2026-2027',
          projectStatus: cap.projectStatus || PROJECT_STATUSES[0],
          tags: Array.isArray(cap.tags) ? cap.tags : [],
          visibilityMode: cap.visibilityMode || 'REQUEST_ACCESS',
          previewPageLimit: cap.previewPageLimit || 5,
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

  useEffect(() => {
    const trimmed = debouncedTitle.trim();
    if (trimmed.length < 5) {
      return undefined;
    }
    let active = true;
    checkTitleHint(trimmed, isEditing ? id : undefined)
      .then((res) => {
        if (active) setTitleHints(res?.data?.matches || []);
      })
      .catch(() => {
        if (active) setTitleHints([]);
      });
    return () => {
      active = false;
    };
  }, [debouncedTitle, isEditing, id]);

  const visibleTitleHints = debouncedTitle.trim().length >= 5 ? titleHints : [];

  function showError(message) {
    setError(message);
    setTimeout(() => {
      alertRef.current?.focus();
      alertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 0);
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function processSelectedPdf(file) {
    const validation = validatePdfFile(file);
    if (!validation.valid) {
      showError(validation.error);
      setManuscriptFile(null);
      setPdfMeta(null);
      return;
    }

    setError('');
    setManuscriptFile(file);
    setExtractingPdf(true);

    try {
      const extracted = await extractPdfMetadataAndAbstract(file);
      setPdfMeta(extracted);
      updateField('previewPageLimit', extracted.abstractEndPage);

      if (extracted.extractedAbstract && extracted.extractedAbstract.length >= 100) {
        updateField('abstract', extracted.extractedAbstract);
        setShowAbstractEditor(false);
      } else {
        setShowAbstractEditor(true);
      }
    } catch {
      setPdfMeta(null);
      setShowAbstractEditor(true);
    } finally {
      setExtractingPdf(false);
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    processSelectedPdf(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] || null;
    if (file) {
      processSelectedPdf(file);
    }
  }

  function clearSelectedPdf() {
    setManuscriptFile(null);
    setPdfMeta(null);
    setShowAbstractEditor(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isValidAcademicYear(form.academicYear)) {
      showError('Academic year must match YYYY-YYYY (e.g. 2026-2027).');
      return;
    }

    if (form.abstract.trim().length < 100) {
      setShowAbstractEditor(true);
      showError(
        'Abstract text must be at least 100 characters. Please attach a text-selectable PDF or enter the abstract below.'
      );
      return;
    }

    if (form.authors.length === 0) {
      showError('Please add at least one author.');
      return;
    }

    if (!isEditing && (!form.coAuthorsAndAdviserConsented || !form.privacyPolicyAccepted)) {
      showError('Both legal attestation checkboxes are required before submitting.');
      return;
    }

    const payload = new FormData();
    payload.append('title', form.title.trim());
    payload.append('abstract', form.abstract.trim());
    payload.append('authors', JSON.stringify(form.authors));
    payload.append('adviser', form.adviser.trim());
    payload.append('department', form.department);
    payload.append('academicYear', form.academicYear.trim());
    payload.append('projectStatus', form.projectStatus);
    payload.append('tags', JSON.stringify(form.tags));
    payload.append('visibilityMode', form.visibilityMode);
    payload.append('previewPageLimit', String(form.previewPageLimit));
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
      setFeedback({
        open: true,
        tone: 'success',
        title: isEditing ? 'Capstone Updated' : 'Capstone Submitted',
        message: isEditing
          ? 'Your capstone record and manuscript settings have been updated.'
          : 'Your submission has been deposited and queued for faculty/coordinator verification.',
        targetId,
      });
    } catch (err) {
      const msg = extractApiError(err, 'Failed to save capstone project.');
      showError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Submission Failed',
        message: msg,
        targetId: null,
      });
    } finally {
      setSubmitting(false);
    }
  }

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

  const isPublicPreview = form.visibilityMode === 'PUBLIC_ARCHIVE';
  const maxPageCap = pdfMeta?.totalPages ? Math.min(15, pdfMeta.totalPages) : 15;

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>{isEditing ? 'Edit Capstone Submission' : 'Submit New Capstone'}</h1>
          <p className="muted">
            Attach your manuscript PDF to extract the abstract and set visibility permissions.
          </p>
        </div>
      </div>

      <form
        className="page-stack"
        onSubmit={(e) => e.preventDefault()}
        noValidate
      >
        {error && (
          <div ref={alertRef} tabIndex={-1} className="alert alert-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="card form-section-card">
          <div className="section-heading">
            <h2>Manuscript PDF</h2>
          </div>

          <div
            className={`file-dropzone${isDragging ? ' is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <FileUp size={22} aria-hidden="true" className="accent-icon" />
            <strong>
              {manuscriptFile
                ? manuscriptFile.name
                : 'Drag and drop your PDF manuscript here, or click to browse'}
            </strong>
            <span className="field-hint">
              {extractingPdf ? (
                'Reading front matter and abstract...'
              ) : manuscriptFile ? (
                <span className="inline-icon-row">
                  <CheckCircle2 size={14} aria-hidden="true" />
                  <span className="mono-metric">
                    {(manuscriptFile.size / (1024 * 1024)).toFixed(2)} MB
                  </span>
                  {pdfMeta ? ` · ${pdfMeta.totalPages} pages` : ''}
                </span>
              ) : (
                `PDF only (.pdf), max ${MAX_PDF_SIZE_MB} MB`
              )}
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleFileChange}
            />
          </div>

          {manuscriptFile && (
            <div className="preview-boundary-bar">
              <div>
                {isPublicPreview ? (
                  <span>
                    <strong>Public Archive:</strong> Verified CvSU users will see the full PDF.
                  </span>
                ) : (
                  <span>
                    <strong>Restricted Preview Boundary:</strong> Viewers will see{' '}
                    <strong className="mono-metric">Page 1 → Page {form.previewPageLimit}</strong>{' '}
                    (Front Page up to Abstract).
                  </span>
                )}
              </div>

              <div className="stepper-controls">
                {!isPublicPreview && (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={form.previewPageLimit <= 1}
                      onClick={() =>
                        updateField('previewPageLimit', Math.max(1, form.previewPageLimit - 1))
                      }
                      aria-label="Decrease abstract end page"
                    >
                      -
                    </button>
                    <span className="mono-metric text-xs">
                      End: Pg {form.previewPageLimit}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={form.previewPageLimit >= maxPageCap}
                      onClick={() =>
                        updateField(
                          'previewPageLimit',
                          Math.min(maxPageCap, form.previewPageLimit + 1)
                        )
                      }
                      aria-label="Increase abstract end page"
                    >
                      +
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={clearSelectedPdf}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>Remove PDF</span>
                </button>
              </div>
            </div>
          )}

          {manuscriptFile && (
            <PdfPagePreview
              file={manuscriptFile}
              maxPreviewPages={isPublicPreview ? null : form.previewPageLimit}
              titleLabel={
                isPublicPreview
                  ? 'Viewer Preview (Public Archive — Full Manuscript)'
                  : `Viewer Preview (Front Page → Page ${form.previewPageLimit})`
              }
            />
          )}

          <div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              aria-expanded={showAbstractEditor}
              onClick={() => setShowAbstractEditor((prev) => !prev)}
            >
              {showAbstractEditor ? (
                <ChevronUp size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
              <span>{showAbstractEditor ? 'Hide Abstract Text' : 'Edit Abstract Text'}</span>
              {form.abstract.trim().length >= 100 && (
                <span className="mono-metric accent-icon">
                  ({form.abstract.trim().length} chars)
                </span>
              )}
            </button>
          </div>

          {showAbstractEditor && (
            <label className="field">
              <span className="field-label-row">
                <span>Abstract Text (indexed for search &amp; duplicate checking, min 100 chars)</span>
                <span className="field-hint mono-metric">{form.abstract.trim().length} chars</span>
              </span>
              <textarea
                rows={5}
                value={form.abstract}
                onChange={(e) => updateField('abstract', e.target.value)}
                placeholder="Auto-filled when you attach a text-selectable PDF, or paste your abstract here if submitting without a PDF."
                minLength={100}
                required
              />
            </label>
          )}
        </div>

        <div className="card form-section-card">
          <div className="section-heading">
            <h2>Study Details</h2>
          </div>

          <label className="field">
            <span>Capstone Title</span>
            <input
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              required
            />
          </label>

          {visibleTitleHints.length > 0 && (
            <div className="alert alert-warning" role="status">
              <div>
                <strong>Similar existing title(s) detected:</strong>
                <ul className="title-hint-list mt-1">
                  {visibleTitleHints.map((hint) => (
                    <li key={hint._id}>
                      <Link to={`/capstones/${hint._id}`} target="_blank" rel="noreferrer">
                        {hint.title}
                      </Link>{' '}
                      <span className="muted mono-metric">
                        ({hint.department} · AY {hint.academicYear})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <div className="form-row">
            <div className="field">
              <span>Authors</span>
              <AuthorChipInput
                authors={form.authors}
                onChange={(nextAuthors) => updateField('authors', nextAuthors)}
              />
            </div>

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

            <div className="field">
              <span>Tags</span>
              <TagChipInput
                tags={form.tags}
                onChange={(nextTags) => updateField('tags', nextTags)}
              />
            </div>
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
        </div>

        <div className="card form-section-card">
          <div className="section-heading">
            <h2>RA 10173 &amp; Co-Author Attestations</h2>
          </div>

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
              I accept the{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => setPolicyOpen(true)}
              >
                RA 10173 Data Privacy &amp; IP Ownership Policy
              </button>
              .
            </span>
          </label>

          <div>
            <button
              type="button"
              onClick={handleSubmit}
              className="btn btn-primary"
              disabled={submitting || extractingPdf}
            >
              <Save size={16} aria-hidden="true" />
              <span>{submitting ? 'Saving...' : isEditing ? 'Update Capstone' : 'Submit Capstone'}</span>
            </button>
          </div>
        </div>
      </form>

      <PrivacyPolicyModal
        isOpen={policyOpen}
        onClose={() => setPolicyOpen(false)}
        onAccept={() => updateField('privacyPolicyAccepted', true)}
      />

      <FeedbackModal
        isOpen={feedback.open}
        onClose={() => {
          const targetId = feedback.targetId;
          setFeedback((prev) => ({ ...prev, open: false }));
          if (targetId) {
            navigate(`/capstones/${targetId}`);
          }
        }}
        tone={feedback.tone}
        title={feedback.title}
        message={feedback.message}
        confirmLabel={feedback.targetId ? 'View Capstone Dossier' : 'Close'}
      />
    </section>
  );
}
