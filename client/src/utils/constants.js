export const ROLES = Object.freeze({
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  COORDINATOR: 'Coordinator',
});

export const DEPARTMENTS = Object.freeze(['DIT', 'DCS', 'DCE']);

export const VISIBILITY_MODES = Object.freeze([
  { value: 'PUBLIC_ARCHIVE', label: 'Public Archive (Verified CvSU Users)' },
  { value: 'REQUEST_ACCESS', label: 'Request Access (Author / Coordinator Approval)' },
  { value: 'ABSTRACT_ONLY', label: 'Abstract Only (Private Manuscript)' },
]);

export const PROJECT_STATUSES = Object.freeze(['Proposed', 'Ongoing', 'Completed']);

export const VERIFICATION_STATUSES = Object.freeze(['Pending', 'Verified', 'Rejected']);

export const MAX_PDF_SIZE_MB = 15;
export const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_MB * 1024 * 1024;
