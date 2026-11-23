export function formatApaAuthors(authors = []) {
  if (!Array.isArray(authors) || authors.length === 0) return 'CvSU CEIT Authors';
  const formatted = authors.map((name) => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return parts[0] || '';
    const last = parts[parts.length - 1];
    const initials = parts
      .slice(0, -1)
      .map((part) => `${part[0].toUpperCase()}.`)
      .join(' ');
    return `${last}, ${initials}`;
  });

  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
  return `${formatted.slice(0, -1).join(', ')}, & ${formatted[formatted.length - 1]}`;
}

export function buildCitations(capstone) {
  const authors =
    Array.isArray(capstone?.authors) && capstone.authors.length
      ? capstone.authors
      : ['CvSU CEIT Author'];
  const year = String(capstone?.academicYear || '2026').split('-').pop() || '2026';
  const title = String(capstone?.title || 'Untitled Capstone Study').trim();
  const dept = capstone?.department || 'CEIT';
  const firstLast = (authors[0].trim().split(/\s+/).pop() || 'author')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const bibKey = `${firstLast}${year}archivit`;

  const apa = `${formatApaAuthors(authors)} (${year}). ${title} [Undergraduate capstone manuscript, Cavite State University — ${dept}]. ArchivIT Institutional Repository.`;

  const ieeeAuthors = authors
    .map((name) => {
      const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
      if (parts.length <= 1) return parts[0] || '';
      const last = parts[parts.length - 1];
      const initials = parts
        .slice(0, -1)
        .map((part) => `${part[0].toUpperCase()}.`)
        .join(' ');
      return `${initials} ${last}`;
    })
    .join(', ');

  const ieee = `${ieeeAuthors}, "${title}," Undergraduate capstone thesis, Dept. of ${dept}, Cavite State University, Indang, Cavite, ${year}.`;

  const bibtex = `@misc{${bibKey},\n  author       = {${authors.join(' and ')}},\n  title        = {${title}},\n  year         = {${year}},\n  howpublished = {Undergraduate Capstone Manuscript, Cavite State University (${dept})},\n  note         = {Archived in ArchivIT CEIT Repository (AY ${capstone?.academicYear || year})}\n}`;

  return { apa, ieee, bibtex };
}

export function buildBibliography(capstones = [], format = 'apa') {
  return capstones
    .map((cap) => buildCitations(cap)[format] || buildCitations(cap).apa)
    .join('\n\n');
}
