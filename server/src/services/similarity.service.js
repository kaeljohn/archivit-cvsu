const { TfIdf } = require('natural/lib/natural/tfidf');
const stringSimilarity = require('string-similarity');
const {
  normalizeText,
  normalizeToString,
  extractReadableTokens,
  extractConceptProfile,
  extractCharNgrams,
} = require('../utils/textNormalizer');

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
 * Builds a stem -> readable representative word map for human-friendly match explanations.
 */
function buildStemToWordMap(text) {
  const stems = normalizeText(text);
  const words = extractReadableTokens(text);
  const map = {};
  for (let i = 0; i < Math.min(stems.length, words.length); i += 1) {
    if (!map[stems[i]]) {
      map[stems[i]] = words[i];
    }
  }
  return map;
}

/**
 * Pure hybrid scoring engine comparing a draft title + abstract against an in-memory corpus.
 * Combines Lexical TF-IDF Cosine (50%), Semantic Concept + Subword Similarity (25%), and Title Dice (25%).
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
  const draftCombinedText = `${cleanDraftTitle} ${draftAbstract || ''}`.trim();
  const draftNormalized = normalizeToString(draftCombinedText);
  const draftConcept = extractConceptProfile(draftCombinedText);
  const draftNgrams = extractCharNgrams(draftCombinedText);
  const draftStemWords = buildStemToWordMap(draftCombinedText);

  const tfidf = new TfIdf();
  tfidf.addDocument(draftNormalized);

  const docSnapshots = corpus.map((doc) => {
    const tagText = Array.isArray(doc.tags) ? doc.tags.join(' ') : '';
    const docCombined = `${doc.title || ''} ${doc.abstract || ''} ${tagText}`.trim();
    const docNormalized = normalizeToString(docCombined);
    tfidf.addDocument(docNormalized);
    return {
      doc,
      concept: extractConceptProfile(docCombined),
      ngrams: extractCharNgrams(docCombined),
      stemWords: buildStemToWordMap(docCombined),
    };
  });

  const draftVector = extractTfIdfVector(tfidf, 0);

  const scored = docSnapshots.map(({ doc, concept, ngrams, stemWords }, idx) => {
    const docVector = extractTfIdfVector(tfidf, idx + 1);
    const abstractCosine = cosineSimilarity(draftVector, docVector);

    const hasConceptOverlap =
      Object.keys(draftConcept.vector).length > 0 && Object.keys(concept.vector).length > 0;
    const conceptCosine = hasConceptOverlap
      ? cosineSimilarity(draftConcept.vector, concept.vector)
      : 0;
    const ngramCosine = cosineSimilarity(draftNgrams, ngrams);
    const semanticScore = hasConceptOverlap
      ? 0.65 * conceptCosine + 0.35 * ngramCosine
      : ngramCosine;

    const titleDice =
      cleanDraftTitle && doc.title
        ? stringSimilarity.compareTwoStrings(
            cleanDraftTitle.toLowerCase(),
            String(doc.title).toLowerCase()
          )
        : 0;

    const combined = 0.5 * abstractCosine + 0.25 * semanticScore + 0.25 * titleDice;
    const similarityPercentage = Math.min(100, Math.round(combined * 1000) / 10);

    const matchedKeywords = Object.keys(draftVector)
      .filter((stem) => docVector[stem] !== undefined)
      .sort((a, b) => draftVector[b] * docVector[b] - draftVector[a] * docVector[a])
      .slice(0, 6)
      .map((stem) => draftStemWords[stem] || stemWords[stem] || stem);

    const matchedConcepts = Object.keys(draftConcept.vector)
      .filter((cid) => concept.vector[cid] !== undefined)
      .map((cid) => draftConcept.labels[cid]);

    return {
      capstoneId: doc._id,
      title: doc.title,
      department: doc.department,
      academicYear: doc.academicYear,
      projectStatus: doc.projectStatus,
      similarityPercentage,
      titleSimilarity: Math.round(titleDice * 1000) / 10,
      abstractSimilarity: Math.round(abstractCosine * 1000) / 10,
      semanticSimilarity: Math.round(semanticScore * 1000) / 10,
      matchedKeywords,
      matchedConcepts,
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
