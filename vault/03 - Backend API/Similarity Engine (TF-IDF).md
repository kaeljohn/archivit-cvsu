# Similarity Engine (TF-IDF)

Tags: #backend #nlp #similarity
Parent: [[00 - Home (MOC)]]
Sources: `server/src/services/similarity.service.js`, `server/src/utils/textNormalizer.js`, `server/tests/similarity.test.js`

## Algorithm Pipeline
1. **Text Normalization (`textNormalizer.js`):**
   - Imports CommonJS submodules from `natural` (`natural/lib/natural/tokenizers`, `stemmers`, `util`, `tfidf`) to avoid ESM `afinn-165` dependency pulled by top-level `natural`.
   - Tokenizes lowercase text, drops stopwords and tokens `< 2` chars, applies `PorterStemmer`.
2. **Scoring (`scoreDraftAgainstCorpus`):**
   - Builds `TfIdf` corpus across draft (`title + abstract`) and existing non-rejected [[Capstones Schema]] (`title + abstract + tags`).
   - Computes Cosine Similarity (`70%` weight) + `string-similarity` Dice coefficient on title (`30%` weight).
   - Returns top 10 ranked matches (`>= 5%` threshold) with `highestScore`, `similarityPercentage`, `titleSimilarity`, `abstractSimilarity`.

## Connected Notes
- [[Routes & Middleware Pipeline]]
- [[Capstones Schema]]
