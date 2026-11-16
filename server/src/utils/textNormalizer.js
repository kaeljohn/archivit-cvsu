const { WordTokenizer } = require('natural/lib/natural/tokenizers');
const { PorterStemmer } = require('natural/lib/natural/stemmers');
const { stopwords } = require('natural/lib/natural/util');

const tokenizer = new WordTokenizer();
const stopwordSet = new Set(stopwords.map((word) => word.toLowerCase()));

/**
 * Lowercase, tokenize, remove stopwords and non-alphanumeric tokens, and apply Porter stemming.
 * @param {string} text
 * @returns {string[]}
 */
function normalizeText(text = '') {
  if (!text || typeof text !== 'string') {
    return [];
  }

  const tokens = tokenizer.tokenize(text.toLowerCase());
  return tokens
    .filter((token) => /^[a-z0-9]{2,}$/.test(token) && !stopwordSet.has(token))
    .map((token) => PorterStemmer.stem(token));
}

/**
 * Convenience helper returning a space-delimited normalized string for TF-IDF indexing.
 * @param {string} text
 * @returns {string}
 */
function normalizeToString(text = '') {
  return normalizeText(text).join(' ');
}

module.exports = {
  normalizeText,
  normalizeToString,
};
