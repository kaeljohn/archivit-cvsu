import { useRef, useState } from 'react';
import { X } from 'lucide-react';

function normalizeTag(raw) {
  return String(raw || '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase();
}

export function TagChipInput({ tags = [], onChange, maxTags = 12 }) {
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState('');
  const inputRef = useRef(null);

  function commitTokens(tokens) {
    let next = [...tags];
    let duplicateSkipped = false;
    let limitReached = false;

    for (const raw of tokens) {
      const cleaned = normalizeTag(raw);
      if (!cleaned) continue;
      if (next.includes(cleaned)) {
        duplicateSkipped = true;
        continue;
      }
      if (next.length >= maxTags) {
        limitReached = true;
        break;
      }
      next.push(cleaned);
    }

    if (next.length !== tags.length) {
      onChange(next);
    }

    if (limitReached) {
      setHint(`Maximum of ${maxTags} tags reached.`);
    } else if (duplicateSkipped) {
      setHint('Duplicate tag ignored.');
    } else {
      setHint('');
    }
  }

  function handleChange(e) {
    const val = e.target.value;
    if (/[\s,]/.test(val)) {
      const parts = val.split(/[\s,]+/);
      const trailing = parts.pop() || '';
      commitTokens(parts);
      setDraft(trailing);
      return;
    }
    setHint('');
    setDraft(val);
  }

  function handleKeyDown(e) {
    if (e.key === ' ' || e.key === 'Enter' || e.key === ',') {
      if (draft.trim()) {
        e.preventDefault();
        commitTokens([draft]);
        setDraft('');
      } else if (e.key === ' ') {
        e.preventDefault();
      }
      return;
    }

    if (e.key === 'Backspace' && draft === '' && tags.length > 0) {
      e.preventDefault();
      onChange(tags.slice(0, -1));
      setHint('');
    }
  }

  function handleBlur() {
    if (draft.trim()) {
      commitTokens([draft]);
      setDraft('');
    }
  }

  function removeTag(tagToRemove) {
    onChange(tags.filter((t) => t !== tagToRemove));
    setHint('');
    inputRef.current?.focus();
  }

  return (
    <div className="tag-input-wrapper">
      <div
        className="tag-input-box"
        onClick={() => inputRef.current?.focus()}
      >
        {tags.map((tag) => (
          <span key={tag} className="tag-pill">
            <span>#{tag}</span>
            <button
              type="button"
              className="tag-pill-remove"
              aria-label={`Remove tag ${tag}`}
              onClick={(e) => {
                e.stopPropagation();
                removeTag(tag);
              }}
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}

        <input
          ref={inputRef}
          type="text"
          className="tag-inline-input"
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={tags.length === 0 ? 'Type a tag and press Space (e.g. mern tf-idf iot)' : 'Add tag...'}
          aria-label="Add topic tags separated by space"
        />
      </div>

      <div className="field-label-row mt-1">
        <span className="field-hint">
          {hint || 'Press Space to encase a tag · Backspace to remove last tag'}
        </span>
        <span className="field-hint mono-metric">
          {tags.length}/{maxTags}
        </span>
      </div>
    </div>
  );
}
