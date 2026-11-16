const { connectDB, disconnectDB } = require('../config/db.config');
const User = require('../models/user.model');
const Capstone = require('../models/capstone.model');
const { DEPARTMENTS } = require('../constants/departments.constants');
const {
  PROJECT_STATUSES,
  VISIBILITY_MODES,
  VERIFICATION_STATUSES,
} = require('../constants/capstone.constants');

const SAMPLE_CAPSTONES = [
  {
    title: 'Smart Campus IoT Energy Monitoring and Automated Load Control for CvSU Buildings',
    abstract:
      'This study designs an Internet of Things energy monitoring architecture using ESP32 microcontroller nodes, current sensors, and an MQTT dashboard to measure real-time classroom electricity consumption across Cavite State University buildings and reduce idle HVAC power draw.',
    authors: ['Juan Dela Cruz', 'Maria Santos'],
    adviser: 'Engr. Elena Reyes',
    department: DEPARTMENTS.DCE,
    academicYear: '2025-2026',
    projectStatus: PROJECT_STATUSES.COMPLETED,
    tags: ['iot', 'esp32', 'energy-monitoring', 'mqtt'],
    visibilityMode: VISIBILITY_MODES.PUBLIC_ARCHIVE,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    legalAttestation: { coAuthorsAndAdviserConsented: true, privacyPolicyAccepted: true },
  },
  {
    title: 'CvSU Student Attendance and Laboratory Equipment Inventory Using RFID and Progressive Web Apps',
    abstract:
      'A progressive web application integrated with RFID smart card readers to automate student attendance logging, laboratory equipment borrowing, and overdue alert notifications for Cavite State University computer laboratories.',
    authors: ['Carlo Mendoza', 'Patricia Villanueva'],
    adviser: 'Prof. Railey Acosta',
    department: DEPARTMENTS.DIT,
    academicYear: '2025-2026',
    projectStatus: PROJECT_STATUSES.COMPLETED,
    tags: ['rfid', 'pwa', 'inventory', 'attendance'],
    visibilityMode: VISIBILITY_MODES.REQUEST_ACCESS,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    legalAttestation: { coAuthorsAndAdviserConsented: true, privacyPolicyAccepted: true },
  },
  {
    title: 'Machine Learning Crop Disease Detection for Cavite Coffee Farmers via Mobile Computer Vision',
    abstract:
      'This research develops an offline-capable convolutional neural network mobile application trained on Robusta coffee leaf datasets from Indang, Cavite to classify leaf rust and pest damage in real time for local smallholder farmers.',
    authors: ['Mark Bautista', 'Angela Ramos'],
    adviser: 'Dr. Liza Navarro',
    department: DEPARTMENTS.DCS,
    academicYear: '2024-2025',
    projectStatus: PROJECT_STATUSES.COMPLETED,
    tags: ['machine-learning', 'computer-vision', 'agriculture', 'mobile'],
    visibilityMode: VISIBILITY_MODES.ABSTRACT_ONLY,
    verificationStatus: VERIFICATION_STATUSES.VERIFIED,
    legalAttestation: { coAuthorsAndAdviserConsented: true, privacyPolicyAccepted: true },
  },
];

async function seedSampleCapstones() {
  await connectDB();
  try {
    let submitter = await User.findOne();
    if (!submitter) {
      submitter = await User.create({
        fullName: 'Seed Student',
        universityId: '202400000',
        email: 'seed.student@cvsu.edu.ph',
        passwordHash: 'CvsuSeed#2026!',
        department: DEPARTMENTS.DIT,
        isVerified: true,
        acceptedTermsAt: new Date(),
      });
    }

    for (const item of SAMPLE_CAPSTONES) {
      const exists = await Capstone.findOne({ title: item.title });
      if (exists) {
        console.log(`[Seed] Skipping existing capstone: ${item.title}`);
        continue;
      }
      await Capstone.create({ ...item, submittedBy: submitter._id });
      console.log(`[Seed] Inserted capstone: ${item.title}`);
    }
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  seedSampleCapstones()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedSampleCapstones };
