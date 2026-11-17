import * as pdfjsLib from 'pdfjs-dist';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export { pdfjsLib };

function normalizeExtractedText(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanAbstractText(rawPageText) {
  let cleaned = normalizeExtractedText(rawPageText);
  const abstractHeadingMatch = cleaned.match(/\bABSTRACT\b[:\s-]*/i);
  if (abstractHeadingMatch && abstractHeadingMatch.index !== undefined) {
    cleaned = cleaned.slice(abstractHeadingMatch.index + abstractHeadingMatch[0].length);
  }
  const stopSectionMatch = cleaned.match(
    /\b(KEYWORDS|TABLE OF CONTENTS|ACKNOWLEDGMENT|ACKNOWLEDGEMENT|CHAPTER\s+I|CHAPTER\s+1)\b/i
  );
  if (stopSectionMatch && stopSectionMatch.index > 80) {
    cleaned = cleaned.slice(0, stopSectionMatch.index);
  }
  return cleaned.trim();
}

/**
 * Reads up to the first 15 pages of an uploaded PDF, locates the Abstract page
 * (defaulting to the front-matter boundary), and extracts the abstract text
 * so authors do not have to re-type it manually.
 */
export async function extractPdfMetadataAndAbstract(file) {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer.slice(0) });

  try {
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;
    const scanLimit = Math.min(totalPages, 15);
    const pageTexts = [];

    for (let pageNum = 1; pageNum <= scanLimit; pageNum += 1) {
      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();
      const text = normalizeExtractedText(content.items.map((item) => item.str || '').join(' '));
      pageTexts.push({ pageNum, text });
    }

    let abstractMatch = pageTexts.find(
      ({ text }) => /\bABSTRACT\b/i.test(text) && !/\bTABLE OF CONTENTS\b/i.test(text) && text.length >= 120
    );

    if (!abstractMatch) {
      abstractMatch = pageTexts.find(
        ({ text }) => /\bABSTRACT\b/i.test(text) && !/\bTABLE OF CONTENTS\b/i.test(text)
      );
    }

    const abstractEndPage = abstractMatch ? abstractMatch.pageNum : Math.min(totalPages, 5);
    let extractedAbstract = abstractMatch ? cleanAbstractText(abstractMatch.text) : '';

    if (extractedAbstract.length < 100) {
      const combinedFrontMatter = pageTexts
        .slice(0, abstractEndPage)
        .map((entry) => entry.text)
        .join(' ')
        .trim();
      if (combinedFrontMatter.length >= 100) {
        extractedAbstract = combinedFrontMatter.slice(0, 2000);
      }
    }

    return {
      totalPages,
      abstractEndPage,
      extractedAbstract,
      hasSelectableText: pageTexts.some((entry) => entry.text.length >= 40),
    };
  } finally {
    loadingTask.destroy().catch(() => {});
  }
}
