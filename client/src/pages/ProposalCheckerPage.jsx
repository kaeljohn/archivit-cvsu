import { useState } from 'react';
import { checkProposalSimilarity } from '../api/capstone.api';
import { extractApiError } from '../api/axiosInstance';
import { SimilarityMatchCard } from '../components/SimilarityMatchCard';

export default function ProposalCheckerPage() {
  const [draftTitle, setDraftTitle] = useState('');
  const [draftAbstract, setDraftAbstract] = useState('');
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  async function handleCheck(e) {
    e.preventDefault();
    setError('');
    setChecking(true);

    try {
      const res = await checkProposalSimilarity({
        draftTitle: draftTitle.trim(),
        draftAbstract: draftAbstract.trim(),
      });
      setResult(res?.data || { highestScore: 0, matches: [] });
    } catch (err) {
      setError(extractApiError(err, 'Failed to run proposal similarity check.'));
    } finally {
      setChecking(false);
    }
  }

  return (
    <section className="container page-stack">
      <div className="page-header">
        <div>
          <h1>Proposal Duplicate Checker</h1>
          <p className="muted">
            Compare your draft title and abstract against existing CvSU studies using TF-IDF Cosine
            Similarity and title string distance.
          </p>
        </div>
      </div>

      <form className="card form-stack" onSubmit={handleCheck}>
        {error && <div className="alert alert-error">{error}</div>}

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
          <span>Draft Abstract (min 50 characters)</span>
          <textarea
            rows={6}
            value={draftAbstract}
            onChange={(e) => setDraftAbstract(e.target.value)}
            placeholder="Paste your proposed objectives, methodology, and target beneficiaries..."
            required
            minLength={50}
          />
        </label>

        <button type="submit" className="btn btn-primary" disabled={checking}>
          {checking ? 'Analyzing Similarity...' : 'Check Proposal Similarity'}
        </button>
      </form>

      {result && (
        <div className="page-stack">
          <div className="card">
            <h3>
              Highest Similarity Found: <strong>{result.highestScore}%</strong>
            </h3>
            <p className="muted">
              {result.matches.length === 0
                ? 'No significant matches (>= 5%) were found in the CvSU repository.'
                : `Found ${result.matches.length} comparable study record(s).`}
            </p>
          </div>

          <div className="page-stack">
            {result.matches.map((match) => (
              <SimilarityMatchCard key={match.capstoneId} match={match} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
