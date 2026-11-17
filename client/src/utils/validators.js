import { MAX_PDF_SIZE_BYTES, MAX_PDF_SIZE_MB } from './constants';

export const CVSU_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@cvsu\.edu\.ph$/i;
export const UNIVERSITY_ID_REGEX = /^[a-zA-Z0-9._-]{4,32}$/;
export const ACADEMIC_YEAR_REGEX = /^\d{4}-\d{4}$/;

export function isValidCvsuEmail(email) {
  return CVSU_EMAIL_REGEX.test(String(email || '').trim());
}

export function isValidLoginIdentifier(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return { valid: false, mode: null, error: 'Enter your @cvsu.edu.ph email or University ID.' };
  }
  if (raw.includes('@')) {
    if (!CVSU_EMAIL_REGEX.test(raw)) {
      return {
        valid: false,
        mode: 'email',
        error: 'Email addresses must belong to @cvsu.edu.ph.',
      };
    }
    return { valid: true, mode: 'email', error: null };
  }
  if (!UNIVERSITY_ID_REGEX.test(raw)) {
    return {
      valid: false,
      mode: 'universityId',
      error: 'Enter a valid University/Student ID (e.g. 202400001 or FAC-2026-001).',
    };
  }
  return { valid: true, mode: 'universityId', error: null };
}

export function isValidAcademicYear(year) {
  return ACADEMIC_YEAR_REGEX.test(String(year || '').trim());
}

/**
 * Validates a PDF file before uploading to prevent >15MB payloads.
 * @param {File | null} file
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validatePdfFile(file) {
  if (!file) {
    return { valid: true, error: null };
  }

  const isPdfMime = file.type === 'application/pdf';
  const isPdfExt = file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfMime || !isPdfExt) {
    return { valid: false, error: 'Only .pdf documents (application/pdf) are allowed.' };
  }

  if (file.size > MAX_PDF_SIZE_BYTES) {
    return {
      valid: false,
      error: `PDF exceeds the strict ${MAX_PDF_SIZE_MB} MB file size limit.`,
    };
  }

  return { valid: true, error: null };
}
