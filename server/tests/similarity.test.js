const { normalizeText, normalizeToString } = require('../src/utils/textNormalizer');
const { cosineSimilarity, scoreDraftAgainstCorpus } = require('../src/services/similarity.service');

describe('Text Normalizer & TF-IDF Similarity Engine', () => {
  const sampleCorpus = [
    {
      _id: 'cap-1',
      title: 'Centralized Capstone Repository and Duplicate Checker for Cavite State University',
      abstract:
        'A web-based institutional archive using TF-IDF cosine similarity and private GitHub PDF storage to prevent duplicate undergraduate capstone proposals at CvSU.',
      tags: ['capstone', 'tf-idf', 'mern', 'repository'],
      department: 'DIT',
      academicYear: '2025-2026',
      projectStatus: 'Completed',
    },
    {
      _id: 'cap-2',
      title: 'Autonomous Greenhouse Irrigation System with Soil Moisture Telemetry',
      abstract:
        'An embedded Arduino and LoRaWAN sensor network that automates drip irrigation schedules based on real-time soil moisture, ambient temperature, and humidity readings.',
      tags: ['iot', 'arduino', 'agriculture'],
      department: 'DCE',
      academicYear: '2024-2025',
      projectStatus: 'Completed',
    },
  ];

  test('normalizeText removes stopwords and stems tokens', () => {
    const tokens = normalizeText('The automated systems are detecting duplicates in repositories!');
    expect(tokens).not.toContain('the');
    expect(tokens).not.toContain('are');
    expect(tokens).toContain('autom');
    expect(tokens).toContain('duplic');
  });

  test('normalizeToString returns space-delimited stems', () => {
    const output = normalizeToString('Capstone Repository System');
    expect(typeof output).toBe('string');
    expect(output.length).toBeGreaterThan(0);
  });

  test('cosineSimilarity returns 1 for identical vectors and 0 for orthogonal vectors', () => {
    expect(cosineSimilarity({ a: 2, b: 3 }, { a: 2, b: 3 })).toBeCloseTo(1, 5);
    expect(cosineSimilarity({ a: 1 }, { b: 1 })).toBe(0);
    expect(cosineSimilarity({}, { a: 1 })).toBe(0);
  });

  test('scoreDraftAgainstCorpus ranks highly similar proposal above unrelated proposal', () => {
    const result = scoreDraftAgainstCorpus(
      'Capstone Archive and Duplicate Proposal Checker for CvSU',
      'Web portal utilizing TF-IDF and cosine similarity algorithms to detect duplicate capstone proposals and store manuscripts securely in a private repository.',
      sampleCorpus,
      { minScore: 0 }
    );

    expect(result.matches.length).toBeGreaterThanOrEqual(1);
    expect(result.matches[0].capstoneId).toBe('cap-1');
    expect(result.highestScore).toBeGreaterThan(35);

    const agricultureMatch = result.matches.find((m) => m.capstoneId === 'cap-2');
    if (agricultureMatch) {
      expect(result.matches[0].similarityPercentage).toBeGreaterThan(
        agricultureMatch.similarityPercentage
      );
    }
  });

  test('scoreDraftAgainstCorpus handles empty corpus safely', () => {
    const result = scoreDraftAgainstCorpus('Any Title', 'Any sufficiently long abstract text.', []);
    expect(result).toEqual({ highestScore: 0, matches: [] });
  });

  test('detects paraphrased semantic concept matches and explains shared concepts/keywords', () => {
    const result = scoreDraftAgainstCorpus(
      'Automated Plant Watering Controller Using Wireless Sensors',
      'A microcontroller-based farm crop watering platform that reads ambient humidity and soil conditions via wireless sensor nodes.',
      sampleCorpus,
      { minScore: 5 }
    );

    expect(result.matches.length).toBeGreaterThanOrEqual(1);
    const agriMatch = result.matches.find((m) => m.capstoneId === 'cap-2');
    expect(agriMatch).toBeDefined();
    expect(agriMatch.semanticSimilarity).toBeGreaterThan(20);
    expect(agriMatch.matchedConcepts).toEqual(
      expect.arrayContaining(['Smart Agriculture & Irrigation', 'IoT & Sensor Telemetry'])
    );
    expect(Array.isArray(agriMatch.matchedKeywords)).toBe(true);
  });
});
