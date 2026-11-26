const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const { connectDB, disconnectDB } = require('../config/db.config');
const { env } = require('../config/env.config');
const User = require('../models/user.model');
const Capstone = require('../models/capstone.model');
const { uploadManuscriptToVault } = require('../services/githubVault.service');
const { DEPARTMENTS } = require('../constants/departments.constants');
const {
  PROJECT_STATUSES,
  VISIBILITY_MODES,
  VERIFICATION_STATUSES,
} = require('../constants/capstone.constants');

function wrapTextLines(text, maxChars = 76) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    if ((current ? `${current} ${word}` : word).length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function buildSampleManuscriptPdf(item) {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const green = rgb(0.086, 0.306, 0.153);
  const ink = rgb(0.12, 0.14, 0.13);
  const muted = rgb(0.36, 0.39, 0.37);

  const drawLines = (page, lines, startY, font, size, color = ink, lineGap = 18) => {
    let y = startY;
    for (const line of lines) {
      page.drawText(line, { x: 60, y, size, font, color });
      y -= lineGap;
    }
    return y;
  };

  // Page 1: Institutional Title Page (Front Matter)
  const p1 = doc.addPage([612, 792]);
  p1.drawText('CAVITE STATE UNIVERSITY — CEIT', { x: 60, y: 710, size: 11, font: fontBold, color: green });
  p1.drawText('ArchivIT Institutional Capstone Deposit', { x: 60, y: 690, size: 10, font: fontRegular, color: muted });
  let y1 = drawLines(p1, wrapTextLines(item.title, 46), 610, fontBold, 18, ink, 24);
  y1 -= 28;
  drawLines(
    p1,
    [
      `Authors: ${(item.authors || []).join(', ')}`,
      `Adviser: ${item.adviser}`,
      `Department: ${item.department}`,
      `Academic Year: ${item.academicYear}`,
      `Governance Tier: ${item.visibilityMode}`,
    ],
    y1,
    fontRegular,
    11,
    muted,
    20
  );

  // Page 2: Abstract (Front Matter)
  const p2 = doc.addPage([612, 792]);
  p2.drawText('ABSTRACT', { x: 60, y: 710, size: 14, font: fontBold, color: green });
  drawLines(p2, wrapTextLines(item.abstract, 74), 675, fontRegular, 11.5, ink, 18);

  // Page 3: Approval & Front-Matter End
  const p3 = doc.addPage([612, 792]);
  p3.drawText('APPROVAL SHEET & TABLE OF CONTENTS', { x: 60, y: 710, size: 13, font: fontBold, color: green });
  drawLines(
    p3,
    [
      'Chapter 1 — Introduction & Background of the Study ............ Page 4',
      'Chapter 2 — Review of Related Literature & Architecture ....... Page 5',
      'Chapter 3 — Methodology, Testing & Evaluation ................. Page 6',
      '',
      'Note: Restricted manuscripts truncate public preview after Page 3.',
    ],
    668,
    fontRegular,
    11,
    ink,
    20
  );

  // Pages 4-6: Restricted Full-Text Chapters
  const chapters = [
    ['CHAPTER 1: INTRODUCTION', 'This section outlines the institutional context, problem statement, objectives, and scope of the CvSU CEIT capstone study.'],
    ['CHAPTER 2: SYSTEM ARCHITECTURE', 'This section details the system components, data modeling decisions, security invariants, and hardware/software integration workflow.'],
    ['CHAPTER 3: METHODOLOGY & RESULTS', 'This section summarizes experimental validation, test metrics, and deployment recommendations for Cavite State University.'],
  ];

  for (const [heading, body] of chapters) {
    const page = doc.addPage([612, 792]);
    page.drawText(heading, { x: 60, y: 710, size: 13, font: fontBold, color: green });
    drawLines(page, wrapTextLines(body, 74), 675, fontRegular, 11.5, ink, 18);
  }

  return Buffer.from(await doc.save());
}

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
    previewPageLimit: 3,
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
    previewPageLimit: 3,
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
    previewPageLimit: 3,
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

    const canUploadToVault =
      env.OFFLINE_MODE || Boolean(env.GITHUB_PAT && env.GITHUB_VAULT_OWNER);

    for (const item of SAMPLE_CAPSTONES) {
      let doc = await Capstone.findOne({ title: item.title }).select(
        '+manuscriptStorage.fileName +manuscriptStorage.githubFileSha +manuscriptStorage.githubFilePath'
      );

      if (!doc) {
        doc = new Capstone({ ...item, submittedBy: submitter._id });
        if (canUploadToVault) {
          const pdfBuffer = await buildSampleManuscriptPdf(item);
          const slug = item.department.toLowerCase();
          const uploaded = await uploadManuscriptToVault({
            fileBuffer: pdfBuffer,
            academicYear: item.academicYear,
            capstoneId: doc._id.toString(),
            originalName: `sample-${slug}-manuscript.pdf`,
          });
          doc.manuscriptStorage = uploaded;
        }
        await doc.save();
        console.log(
          `[Seed] Inserted capstone: ${item.title}${canUploadToVault ? ' (with sample PDF)' : ''}`
        );
        continue;
      }

      if (canUploadToVault && !doc.manuscriptStorage?.fileName) {
        const pdfBuffer = await buildSampleManuscriptPdf(item);
        const slug = item.department.toLowerCase();
        const uploaded = await uploadManuscriptToVault({
          fileBuffer: pdfBuffer,
          academicYear: doc.academicYear,
          capstoneId: doc._id.toString(),
          originalName: `sample-${slug}-manuscript.pdf`,
        });
        doc.manuscriptStorage = uploaded;
        doc.previewPageLimit = item.previewPageLimit || 3;
        await doc.save();
        console.log(`[Seed] Attached sample PDF to existing capstone: ${item.title}`);
      } else {
        console.log(`[Seed] Skipping existing capstone: ${item.title}`);
      }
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
