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
            {match.department} • AY {match.academicYear} • {match.projectStatus}
          </p>
        </div>
        <div className={`score-pill ${severityClass}`}>{score}% Match</div>
      </div>

      <div className="progress-track">
        <div className={`progress-fill ${severityClass}`} style={{ width: `${score}%` }} />
      </div>

      <div className="similarity-breakdown">
        <span>Title Similarity: {match.titleSimilarity}%</span>
        <span>Abstract TF-IDF Cosine: {match.abstractSimilarity}%</span>
      </div>
    </article>
  );
}
