const { connectDB, disconnectDB } = require('../config/db.config');
const User = require('../models/user.model');
const { ROLES } = require('../constants/roles.constants');
const { DEPARTMENTS } = require('../constants/departments.constants');

const DEFAULT_STAFF_ACCOUNTS = [
  {
    fullName: 'Railey Andrei O. Acosta',
    universityId: 'FAC-2026-001',
    email: 'railey.acosta@cvsu.edu.ph',
    passwordHash: 'CvsuCoord#2026!',
    department: DEPARTMENTS.DIT,
    role: ROLES.COORDINATOR,
    isVerified: true,
    acceptedTermsAt: new Date(),
  },
  {
    fullName: 'CEIT Research Adviser',
    universityId: 'FAC-2026-002',
    email: 'ceit.adviser@cvsu.edu.ph',
    passwordHash: 'CvsuFaculty#2026!',
    department: DEPARTMENTS.DCS,
    role: ROLES.FACULTY,
    isVerified: true,
    acceptedTermsAt: new Date(),
  },
];

async function seedCoordinators() {
  await connectDB();
  try {
    for (const account of DEFAULT_STAFF_ACCOUNTS) {
      const existing = await User.findOne({ email: account.email });
      if (existing) {
        console.log(`[Seed] Skipping existing staff account: ${account.email}`);
        continue;
      }
      await User.create(account);
      console.log(`[Seed] Created ${account.role}: ${account.email}`);
    }
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  seedCoordinators()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedCoordinators };
