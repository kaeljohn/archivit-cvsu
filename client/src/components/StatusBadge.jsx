const STATUS_TONE_MAP = {
  Verified: 'badge-success',
  Approved: 'badge-success',
  Completed: 'badge-success',
  PUBLIC_ARCHIVE: 'badge-success',
  Pending: 'badge-warning',
  Ongoing: 'badge-info',
  Proposed: 'badge-info',
  REQUEST_ACCESS: 'badge-warning',
  Rejected: 'badge-danger',
  ABSTRACT_ONLY: 'badge-neutral',
};

const STATUS_LABEL_MAP = {
  PUBLIC_ARCHIVE: 'Public Archive',
  REQUEST_ACCESS: 'Request Access',
  ABSTRACT_ONLY: 'Abstract Only',
};

export function StatusBadge({ value, label }) {
  const tone = STATUS_TONE_MAP[value] || 'badge-neutral';
  const displayLabel = label || STATUS_LABEL_MAP[value] || value;
  return <span className={`badge ${tone}`}>{displayLabel}</span>;
}
