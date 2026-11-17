import { useState } from 'react';
import { AlertCircle, FileSearch } from 'lucide-react';
import { checkProposalSimilarity } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { FeedbackModal } from '../components/FeedbackModal';
import { SimilarityMatchCard } from '../components/SimilarityMatchCard';

export default function ProposalCheckerPage() {
  const [draftTitle, setDraftTitle] = useState('');
  const [draftAbstract, setDraftAbstract] = useState('');
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState({ open: false, tone: 'warning', title: '', message: '' });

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
