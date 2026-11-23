import { useRef, useState } from 'react';
import { X } from 'lucide-react';

export function AuthorChipInput({ authors = [], onChange, maxAuthors = 10 }) {
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState('');
  const inputRef = useRef(null);

  function commitNames(rawList) {
    const next = [...authors];
    let duplicateSkipped = false;
    let limitReached = false;

    for (const raw of rawList) {
      const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
      if (!cleaned) continue;
      if (next.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
        duplicateSkipped = true;
        continue;
      }
      if (next.length >= maxAuthors) {
        limitReached = true;
        break;
      }
      next.push(cleaned);
    }

    if (next.length !== authors.length) {
      onChange(next);
    }

    if (limitReached) {
      setHint(`Maximum of ${maxAuthors} authors reached.`);
    } else if (duplicateSkipped) {
      setHint('Duplicate author ignored.');
    } else {
      setHint('');
    }
  }

  function handleChange(e) {
    const val = e.target.value;
    if (/[,;]/.test(val)) {
      const parts = val.split(/[,;]+/);
      const trailing = parts.pop() || '';
      commitNames(parts);
      setDraft(trailing);
      return;
    }
    setHint('');
    setDraft(val);
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
      e.preventDefault();
      if (draft.trim()) {
        commitNames([draft]);
        setDraft('');
      }
      return;
    }

    if (e.key === 'Backspace' && draft === '' && authors.length > 0) {
      e.preventDefault();
      onChange(authors.slice(0, -1));
      setHint('');
    }
  }

  function handleBlur() {
    if (draft.trim()) {
      commitNames([draft]);
      setDraft('');
    }
  }

  function removeAuthor(nameToRemove) {
    onChange(authors.filter((a) => a !== nameToRemove));
    setHint('');
    inputRef.current?.focus();
  }

  return (
    <div className="tag-input-wrapper">
      <div className="tag-input-box" onClick={() => inputRef.current?.focus()}>
        {authors.map((author) => (
          <span key={author} className="tag-pill">
            <span>{author}</span>
            <button
              type="button"
              className="tag-pill-remove"
              aria-label={`Remove author ${author}`}
              onClick={(e) => {
                e.stopPropagation();
                removeAuthor(author);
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
          placeholder={
            authors.length === 0
              ? 'e.g. Juan Dela Cruz, Maria Santos (press Enter or comma)'
              : 'Add co-author...'
          }
          aria-label="Add author names separated by comma or Enter"
        />
      </div>

      <div className="field-label-row mt-1">
        <span className="field-hint">
          {hint || 'Press Enter or comma to add author · Backspace to remove'}
        </span>
        <span className="field-hint mono-metric">
          {authors.length}/{maxAuthors}
        </span>
      </div>
    </div>
  );
}
