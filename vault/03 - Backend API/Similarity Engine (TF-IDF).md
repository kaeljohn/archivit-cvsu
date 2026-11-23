# Similarity Engine (TF-IDF)

Tags: #backend #nlp #similarity
Parent: [[00 - Home (MOC)]]
Sources: `server/src/services/similarity.service.js`, `server/src/utils/textNormalizer.js`, `server/tests/similarity.test.js`

## Algorithm Pipeline
1. **Text Normalization (`textNormalizer.js`):**
   - Imports CommonJS submodules from `natural` (`natural/lib/natural/tokenizers`, `stemmers`, `util`, `tfidf`) to avoid ESM `afinn-165` dependency pulled by top-level `natural`.
   - Tokenizes lowercase text, drops stopwords and tokens `< 2` chars, applies `PorterStemmer`.
2. **Hybrid Semantic + Lexical Scoring (`scoreDraftAgainstCorpus`):**
   - Builds `TfIdf` corpus across draft (`title + abstract`) and existing non-rejected [[Capstones Schema]] (`title + abstract + tags`).
   - Projects text into CEIT domain concept clusters (`extractConceptProfile`) and character 4-grams (`extractCharNgrams`) for paraphrased semantic similarity.
   - Combines Lexical TF-IDF Cosine (`50%`), Semantic Concept + Subword Similarity (`25%`), and `string-similarity` Title Dice (`25%`).
   - Returns top 10 ranked matches (`>= 5%` threshold) with `highestScore`, `similarityPercentage`, `titleSimilarity`, `abstractSimilarity`, `semanticSimilarity`, `matchedKeywords`, and `matchedConcepts`.

## Connected Notes
- [[Routes & Middleware Pipeline]]
- [[Capstones Schema]]
