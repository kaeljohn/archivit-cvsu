const Capstone = require('../models/capstone.model');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { scoreDraftAgainstCorpus } = require('../services/similarity.service');

const checkProposalSimilarity = asyncHandler(async (req, res) => {
  const { draftTitle, draftAbstract } = req.body;

  const corpus = await Capstone.find({
    verificationStatus: { $ne: 'Rejected' },
  })
    .select('_id title abstract tags department academicYear projectStatus')
    .lean();

  const results = scoreDraftAgainstCorpus(draftTitle, draftAbstract, corpus, {
    limit: 10,
    minScore: 5,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, results, 'Proposal similarity check completed.'));
});

module.exports = { checkProposalSimilarity };
