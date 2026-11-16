const { TfIdf } = require('natural/lib/natural/tfidf');
const stringSimilarity = require('string-similarity');
const { normalizeToString } = require('../utils/textNormalizer');

/**
 * Computes cosine similarity between two sparse term-weight maps.
 * @param {Record<string, number>} vecA
 * @param {Record<string, number>} vecB
 * @returns {number} Value in [0, 1]
 */
function cosineSimilarity(vecA, vecB) {
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const val of Object.values(vecA)) {
    magA += val * val;
  }
  for (const val of Object.values(vecB)) {
    magB += val * val;
  }
  for (const [term, valA] of Object.entries(vecA)) {
    if (vecB[term] !== undefined) {
      dot += valA * vecB[term];
    }
  }

  const denominator = Math.sqrt(magA) * Math.sqrt(magB);
  if (denominator === 0) {
    return 0;
  }
  return dot / denominator;
}

/**
 * Extracts a { term: tfidfWeight } map from a natural.TfIdf document index.
 * @param {natural.TfIdf} tfidf
 * @param {number} docIndex
 * @returns {Record<string, number>}
 */
function extractTfIdfVector(tfidf, docIndex) {
  const vector = {};
  for (const entry of tfidf.listTerms(docIndex)) {
    vector[entry.term] = entry.tfidf;
  }
  return vector;
}

/**
 * Pure scoring engine comparing a draft title + abstract against an in-memory corpus.
 * Combines TF-IDF Cosine Similarity (70% weight) and Title Dice Coefficient (30% weight).
 *
 * @param {string} draftTitle
 * @param {string} draftAbstract
 * @param {Array<{ _id: any, title: string, abstract: string, tags?: string[], department?: string, academicYear?: string, projectStatus?: string }>} corpus
 * @param {{ limit?: number, minScore?: number }} options
 */
function scoreDraftAgainstCorpus(draftTitle, draftAbstract, corpus = [], options = {}) {
  const { limit = 10, minScore = 5 } = options;

  if (!Array.isArray(corpus) || corpus.length === 0) {
    return {
      highestScore: 0,
      matches: [],
    };
  }

  const cleanDraftTitle = String(draftTitle || '').trim();
  const draftNormalized = normalizeToString(`${cleanDraftTitle} ${draftAbstract || ''}`);

  const tfidf = new TfIdf();
  tfidf.addDocument(draftNormalized);

  corpus.forEach((doc) => {
    const tagText = Array.isArray(doc.tags) ? doc.tags.join(' ') : '';
    const docNormalized = normalizeToString(`${doc.title || ''} ${doc.abstract || ''} ${tagText}`);
    tfidf.addDocument(docNormalized);
  });

  const draftVector = extractTfIdfVector(tfidf, 0);

  const scored = corpus.map((doc, idx) => {
    const docVector = extractTfIdfVector(tfidf, idx + 1);
    const abstractCosine = cosineSimilarity(draftVector, docVector);
    const titleDice =
      cleanDraftTitle && doc.title
        ? stringSimilarity.compareTwoStrings(
            cleanDraftTitle.toLowerCase(),
            String(doc.title).toLowerCase()
          )
        : 0;

    const combined = 0.7 * abstractCosine + 0.3 * titleDice;
    const similarityPercentage = Math.min(100, Math.round(combined * 1000) / 10);

    return {
      capstoneId: doc._id,
      title: doc.title,
      department: doc.department,
      academicYear: doc.academicYear,
      projectStatus: doc.projectStatus,
      similarityPercentage,
      titleSimilarity: Math.round(titleDice * 1000) / 10,
      abstractSimilarity: Math.round(abstractCosine * 1000) / 10,
    };
  });

  const ranked = scored
    .filter((item) => item.similarityPercentage >= minScore)
    .sort((a, b) => b.similarityPercentage - a.similarityPercentage)
    .slice(0, limit);

  return {
    highestScore: ranked.length > 0 ? ranked[0].similarityPercentage : 0,
    matches: ranked,
  };
}

module.exports = {
  cosineSimilarity,
  scoreDraftAgainstCorpus,
};
