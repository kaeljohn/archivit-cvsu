import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookOpen, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { HighlightText } from './HighlightText';
import { StatusBadge } from './StatusBadge';

export function CapstoneCard({ capstone, highlightQuery = '', onBookmarkChange }) {
  const { user, toggleBookmark } = useAuth();
  const { showToast } = useToast();
  const [savingBookmark, setSavingBookmark] = useState(false);

  const isSaved = Boolean(
    Array.isArray(user?.savedCapstones) &&
      user.savedCapstones.some((id) => String(id) === String(capstone._id))
  );

  async function handleBookmark() {
    if (savingBookmark) return;
    setSavingBookmark(true);
    try {
      const nextSaved = await toggleBookmark(capstone._id);
      showToast(nextSaved ? 'Saved to RRL reading list.' : 'Removed from reading list.');
      if (onBookmarkChange) {
        onBookmarkChange(capstone._id, nextSaved);
      }
    } finally {
      setSavingBookmark(false);
    }
  }

  const snippet =
    capstone.abstract && capstone.abstract.length > 180
      ? `${capstone.abstract.slice(0, 180)}...`
      : capstone.abstract;

  const visibleTags = Array.isArray(capstone.tags) ? capstone.tags.slice(0, 3) : [];
  const extraTagCount =
    Array.isArray(capstone.tags) && capstone.tags.length > 3 ? capstone.tags.length - 3 : 0;

  const previewLimit = capstone.previewPageLimit || 5;
  const readingCue =
    capstone.visibilityMode === 'PUBLIC_ARCHIVE'
      ? { open: true, label: 'Full Text Open' }
      : capstone.visibilityMode === 'REQUEST_ACCESS'
        ? { open: false, label: `${previewLimit}p Preview · Request Access` }
        : { open: false, label: `${previewLimit}p Preview · Abstract Only` };

  return (
    <article className="card capstone-card">
      <div className="capstone-card-top">
        <span className="capstone-card-dept">
          <span>{capstone.department}</span>
          <span aria-hidden="true">·</span>
          <span className="mono-metric">AY {capstone.academicYear}</span>
          {capstone.projectStatus && (
            <>
              <span aria-hidden="true">·</span>
              <span>{capstone.projectStatus}</span>
            </>
          )}
        </span>
        <div className="card-badges">
          <StatusBadge value={capstone.visibilityMode} />
          <button
            type="button"
            className={`bookmark-btn${isSaved ? ' is-saved' : ''}`}
            disabled={savingBookmark}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove from reading list' : 'Save to reading list'}
            title={isSaved ? 'Saved to reading list' : 'Save to reading list'}
            onClick={handleBookmark}
          >
            <Bookmark size={14} aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <h3 className="card-title">
        <Link to={`/capstones/${capstone._id}`}>
          <HighlightText text={capstone.title} query={highlightQuery} />
        </Link>
      </h3>

      <p className="card-meta">
        <strong>Authors:</strong> {(capstone.authors || []).join(', ')}
        {capstone.adviser ? ` · Adviser: ${capstone.adviser}` : ''}
      </p>

      <p className="card-abstract">
        <HighlightText text={snippet} query={highlightQuery} />
      </p>

      <div className="capstone-card-footer">
        <div className="tag-row">
          {visibleTags.map((tag) => (
            <Link key={tag} to={`/?tags=${encodeURIComponent(tag)}`} className="tag-chip tag-chip-link">
              #{tag}
            </Link>
          ))}
          {extraTagCount > 0 && <span className="field-hint mono-metric">+{extraTagCount}</span>}
        </div>
        <span className="card-reading-cue mono-metric">
          {readingCue.open ? (
            <BookOpen size={12} aria-hidden="true" />
          ) : (
            <Lock size={12} aria-hidden="true" />
          )}
          <span>{readingCue.label}</span>
        </span>
      </div>
    </article>
  );
}
