import { MAX_PDF_SIZE_BYTES, MAX_PDF_SIZE_MB } from './constants';

export const CVSU_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@cvsu\.edu\.ph$/i;
export const ACADEMIC_YEAR_REGEX = /^\d{4}-\d{4}$/;

export function isValidCvsuEmail(email) {
  return CVSU_EMAIL_REGEX.test(String(email || '').trim());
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
