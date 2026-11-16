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

export function StatusBadge({ value, label }) {
  const tone = STATUS_TONE_MAP[value] || 'badge-neutral';
  return <span className={`badge ${tone}`}>{label || value}</span>;
}
