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

/**
 * Extracts readable (unstemmed) keywords >= 3 chars excluding stopwords.
 * @param {string} text
 * @returns {string[]}
 */
function extractReadableTokens(text = '') {
  if (!text || typeof text !== 'string') return [];
  return tokenizer
    .tokenize(text.toLowerCase())
    .filter((token) => /^[a-z0-9-]{3,}$/.test(token) && !stopwordSet.has(token));
}

const DOMAIN_CONCEPT_CLUSTERS = Object.freeze([
  {
    id: 'concept:agriculture',
    label: 'Smart Agriculture & Irrigation',
    terms: [
      'agricultur', 'farm', 'farmer', 'crop', 'plant', 'greenhous', 'irrig', 'water',
      'soil', 'moistur', 'hydropon', 'coffe', 'leaf', 'rust', 'harvest', 'drip', 'fertig',
    ],
  },
  {
    id: 'concept:iot_telemetry',
    label: 'IoT & Sensor Telemetry',
    terms: [
      'iot', 'sensor', 'microcontrol', 'esp32', 'arduino', 'raspberri', 'mqtt', 'lorawan',
      'telemetri', 'node', 'actuat', 'autom', 'embed', 'hardwar', 'wifi', 'bluetooth',
    ],
  },
  {
    id: 'concept:energy',
    label: 'Energy & Power Management',
    terms: [
      'energi', 'power', 'electr', 'watt', 'kwh', 'hvac', 'solar', 'grid', 'load',
      'consumpt', 'voltag', 'current', 'meter', 'outag', 'batteri',
    ],
  },
  {
    id: 'concept:tracking_rfid',
    label: 'Identification, RFID & Inventory',
    terms: [
      'rfid', 'nfc', 'qr', 'barcod', 'biometr', 'attend', 'inventori', 'equip', 'borrow',
      'asset', 'check', 'card', 'reader', 'scanner', 'track', 'overdu',
    ],
  },
  {
    id: 'concept:ml_vision',
    label: 'Computer Vision & Machine Learning',
    terms: [
      'machin', 'learn', 'neural', 'cnn', 'deep', 'vision', 'imag', 'detect', 'classifi',
      'predict', 'model', 'dataset', 'train', 'recognit', 'nlp', 'ai', 'intellig',
    ],
  },
  {
    id: 'concept:academic_repo',
    label: 'Academic Repository & Plagiarism Check',
    terms: [
      'capston', 'thesi', 'manuscript', 'repositori', 'archiv', 'duplic', 'plagiar',
      'similar', 'tfidf', 'cosin', 'citat', 'abstract', 'propos', 'research', 'librari',
    ],
  },
  {
    id: 'concept:campus_web',
    label: 'Web, Mobile & Campus Platforms',
    terms: [
      'web', 'mobil', 'android', 'pwa', 'react', 'portal', 'dashboard', 'app', 'applic',
      'cloud', 'platform', 'system', 'databas', 'api', 'notif', 'schedul',
    ],
  },
  {
    id: 'concept:security',
    label: 'Cybersecurity & Access Governance',
    terms: [
      'secur', 'auth', 'rbac', 'role', 'encrypt', 'privaci', 'jwt', 'token', 'access',
      'audit', 'permission', 'verif', 'blockchain', 'ident', 'protect',
    ],
  },
  {
    id: 'concept:healthcare',
    label: 'Healthcare & Clinical Support',
    terms: [
      'health', 'medic', 'patient', 'clinic', 'diagnos', 'hospit', 'telemedicin',
      'vital', 'heart', 'puls', 'symptom', 'drug', 'pharmaci', 'wellness',
    ],
  },
  {
    id: 'concept:disaster_env',
    label: 'Disaster & Environmental Monitoring',
    terms: [
      'flood', 'weather', 'rainfal', 'earthquak', 'disast', 'evacu', 'alert', 'air',
      'qualiti', 'pollut', 'wast', 'climat', 'temperatur', 'humid', 'hazard',
    ],
  },
]);

/**
 * Projects normalized text into domain concept vectors + human-readable labels.
 * @param {string} text
 * @returns {{ vector: Record<string, number>, labels: Record<string, string> }}
 */
function extractConceptProfile(text = '') {
  const stems = normalizeText(text);
  const vector = {};
  const labels = {};

  if (stems.length === 0) {
    return { vector, labels };
  }

  const stemSet = new Set(stems);
  for (const cluster of DOMAIN_CONCEPT_CLUSTERS) {
    let hits = 0;
    for (const term of cluster.terms) {
      if (stemSet.has(term)) {
        hits += 1;
      }
    }
    if (hits > 0) {
      vector[cluster.id] = Math.log1p(hits);
      labels[cluster.id] = cluster.label;
    }
  }

  return { vector, labels };
}

/**
 * Extracts character n-gram frequencies for subword morphological similarity.
 * @param {string} text
 * @param {number} n
 * @returns {Record<string, number>}
 */
function extractCharNgrams(text = '', n = 4) {
  const cleaned = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  const grams = {};
  if (cleaned.length < n) return grams;

  for (let i = 0; i <= cleaned.length - n; i += 1) {
    const gram = cleaned.slice(i, i + n);
    if (gram.trim().length >= 3) {
      grams[gram] = (grams[gram] || 0) + 1;
    }
  }
  return grams;
}

module.exports = {
  normalizeText,
  normalizeToString,
  extractReadableTokens,
  extractConceptProfile,
  extractCharNgrams,
};
