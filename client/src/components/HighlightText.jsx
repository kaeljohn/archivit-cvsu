export function HighlightText({ text = '', query = '' }) {
  const rawText = String(text || '');
  const tokens = String(query || '')
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .filter((t) => t.length >= 2);

  if (!rawText || tokens.length === 0) {
    return rawText;
  }

  const regex = new RegExp(`(${tokens.join('|')})`, 'gi');
  const parts = rawText.split(regex);

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={`${idx}-${part}`} className="search-highlight">
        {part}
      </mark>
    ) : (
      part
    )
  );
}
