import { Link } from 'react-router-dom';

export function SimilarityMatchCard({ match }) {
  const score = match.similarityPercentage || 0;
  const severityClass =
    score >= 60 ? 'score-high' : score >= 35 ? 'score-medium' : 'score-low';

  return (
    <article className="card similarity-card">
      <div className="similarity-header">
        <div>
          <h4>
            <Link to={`/capstones/${match.capstoneId}`}>{match.title}</Link>
          </h4>
          <p className="card-meta">
            <span className="mono-metric">{match.department}</span> ·{' '}
            <span className="mono-metric">AY {match.academicYear}</span> · {match.projectStatus}
          </p>
        </div>
        <div className={`score-pill ${severityClass}`}>{score}% Match</div>
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Overall similarity ${score}%`}
      >
        <div className={`progress-fill ${severityClass}`} style={{ width: `${score}%` }} />
      </div>

      <div className="similarity-breakdown">
        <span>
          Title Dice: <strong className="mono-metric">{match.titleSimilarity}%</strong>
        </span>
        <span>
          TF-IDF Cosine: <strong className="mono-metric">{match.abstractSimilarity}%</strong>
        </span>
        {match.semanticSimilarity !== undefined && (
          <span>
            Semantic Concept: <strong className="mono-metric">{match.semanticSimilarity}%</strong>
          </span>
        )}
      </div>

      {(match.matchedConcepts?.length > 0 || match.matchedKeywords?.length > 0) && (
        <div className="similarity-explain">
          {match.matchedConcepts?.length > 0 && (
            <div className="tag-row">
              {match.matchedConcepts.map((concept) => (
                <span key={concept} className="concept-chip">
                  {concept}
                </span>
              ))}
            </div>
          )}
          {match.matchedKeywords?.length > 0 && (
            <p className="field-hint mt-1">
              Shared terms:{' '}
              <span className="mono-metric">{match.matchedKeywords.join(', ')}</span>
            </p>
          )}
        </div>
      )}
    </article>
  );
}
