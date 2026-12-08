import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, FileSearch, FileUp } from 'lucide-react';
import { checkProposalSimilarity } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { FeedbackModal } from '../components/FeedbackModal';
import { SimilarityMatchCard } from '../components/SimilarityMatchCard';
import { extractPdfMetadataAndAbstract } from '../utils/pdfUtils';
import { validatePdfFile } from '../utils/validators';

export default function ProposalCheckerPage() {
  const navigate = useNavigate();
  const pdfInputRef = useRef(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftAbstract, setDraftAbstract] = useState('');
  const [extractingPdf, setExtractingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState('');
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ open: false, tone: 'warning', title: '', message: '' });

  async function handleProposalPdf(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPdfNotice('');

    const validation = validatePdfFile(file);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setExtractingPdf(true);
    try {
      const extracted = await extractPdfMetadataAndAbstract(file);
      if (!draftTitle.trim()) {
        const cleanName = file.name.replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ').trim();
        if (cleanName.length >= 5) setDraftTitle(cleanName);
      }
      if (extracted.extractedAbstract) {
        setDraftAbstract(extracted.extractedAbstract);
        setPdfNotice(
          `Extracted abstract (${extracted.extractedAbstract.length} chars) from "${file.name}".`
        );
      } else {
        setPdfNotice(`Loaded "${file.name}", but no selectable abstract text was found — paste abstract manually.`);
      }
    } catch {
      setError('Unable to read text from that PDF file.');
    } finally {
      setExtractingPdf(false);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  }

  async function handleCheck(e) {
    e.preventDefault();
    setError('');
    setChecking(true);

    try {
      const res = await checkProposalSimilarity({
        draftTitle: draftTitle.trim(),
        draftAbstract: draftAbstract.trim(),
      });
      const data = res?.data || { highestScore: 0, matches: [] };
      setResult(data);

      if ((data.highestScore || 0) >= 60) {
        setFeedback({
          open: true,
          tone: 'warning',
          title: `High Similarity Overlap (${data.highestScore}%)`,
          message:
            'Your proposal closely resembles one or more existing CvSU capstone records. Review the ranked matches on the right before submitting.',
        });
      }
    } catch (err) {
      const msg = extractApiError(err, 'Failed to run proposal similarity check.');
      setError(msg);
      setFeedback({
        open: true,
        tone: 'error',
        title: 'Similarity Check Failed',
        message: msg,
      });
    } finally {
      setChecking(false);
    }
  }

  const highestScore = result?.highestScore || 0;
  const highestTone =
    highestScore >= 60 ? 'alert-error' : highestScore >= 35 ? 'alert-warning' : 'alert-success';

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>Proposal Duplicate Checker</h1>
          <p className="muted">
            Evaluate your draft title and abstract against existing CvSU studies using TF-IDF
            Cosine Similarity and title Dice distance.
          </p>
        </div>
      </div>

      <div className="checker-workspace">
        <form className="card form-stack" onSubmit={handleCheck}>
          <div className="section-heading">
            <h2>Draft Title &amp; Abstract</h2>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {pdfNotice && (
            <div className="alert alert-success" role="status">
              <span>{pdfNotice}</span>
            </div>
          )}

          <div className="checker-pdf-bar">
            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="sr-only"
              id="checker-pdf-upload"
              onChange={handleProposalPdf}
            />
            <label htmlFor="checker-pdf-upload" className="btn btn-outline btn-sm">
              <FileUp size={15} aria-hidden="true" />
              <span>{extractingPdf ? 'Extracting PDF...' : 'Extract Draft from Proposal PDF'}</span>
            </label>
            <span className="field-hint">Optional: auto-fills abstract from Chapter 1 / Proposal PDF</span>
          </div>

          <label className="field">
            <span>Proposed Capstone Title</span>
            <input
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="e.g. Automated Greenhouse Irrigation Monitoring for CvSU Farms"
              required
              minLength={5}
            />
          </label>

          <label className="field">
            <span className="field-label-row">
              <span>Draft Abstract (min 50 characters)</span>
              <span className="field-hint mono-metric">{draftAbstract.trim().length} chars</span>
            </span>
            <textarea
              rows={8}
              value={draftAbstract}
              onChange={(e) => setDraftAbstract(e.target.value)}
              placeholder="Paste your proposed objectives, methodology, and target beneficiaries..."
              required
              minLength={50}
            />
          </label>

          <div className="threshold-legend" aria-label="Similarity score interpretation">
            <span className="threshold-item">
              <span className="threshold-dot low" aria-hidden="true" />
              <span>&lt; 35% Low Overlap</span>
            </span>
            <span className="threshold-item">
              <span className="threshold-dot med" aria-hidden="true" />
              <span>35–59% Review Recommended</span>
            </span>
            <span className="threshold-item">
              <span className="threshold-dot high" aria-hidden="true" />
              <span>&ge; 60% High Overlap Warning</span>
            </span>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={checking}>
              <FileSearch size={16} aria-hidden="true" />
              <span>{checking ? 'Analyzing Similarity...' : 'Check Proposal Similarity'}</span>
            </button>
          </div>
        </form>

        <div className="page-stack">
          {!result ? (
            <div className="card empty-state">
              <h2 className="empty-state-title">Similarity Analysis</h2>
              <p className="muted measure-sm">
                Enter your draft title and abstract on the left to compare against community-submitted
                studies by title Dice and abstract TF-IDF Cosine scores.
              </p>
            </div>
          ) : (
            <>
              <div className={`alert ${highestTone}`} role="status">
                <div>
                  <strong>
                    Highest Similarity Found:{' '}
                    <span className="mono-metric">{result.highestScore}%</span>
                  </strong>
                  <div className="mt-1">
                    {result.matches.length === 0
                      ? 'No significant matches (>= 5%) were found in the CvSU repository.'
                      : `Found ${result.matches.length} comparable study record(s) ranked by overall similarity.`}
                  </div>
                </div>
              </div>

              {result.matches.map((match) => (
                <SimilarityMatchCard key={match.capstoneId} match={match} />
              ))}

              <div className="card checker-proceed-bar">
                <div>
                  <strong>Ready to deposit your study?</strong>
                  <p className="field-hint">
                    Carry this title and abstract straight into the capstone submission form.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    navigate('/submit', {
                      state: {
                        prefillTitle: draftTitle.trim(),
                        prefillAbstract: draftAbstract.trim(),
                      },
                    })
                  }
                >
                  <span>Use Draft in Submission</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <FeedbackModal
        isOpen={feedback.open}
        onClose={() => setFeedback((prev) => ({ ...prev, open: false }))}
        tone={feedback.tone}
        title={feedback.title}
        message={feedback.message}
        confirmLabel="Review Matches"
      />
    </section>
  );
}
